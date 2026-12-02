import { describe, test, vi } from "vitest";
import { act, renderHook } from "../_shared/react.js";
import { must } from "../_shared/must.js";
import { useChatStream, type StreamAnswer } from "./starter.js";

const encoder = new TextEncoder();
const tick = () => new Promise((resolve) => setTimeout(resolve, 0));
const show = (value: unknown) => JSON.stringify(value);

// A stream you push bytes into by hand. It ignores the abort signal, like many servers.
function setup() {
  let controller!: ReadableStreamDefaultController<Uint8Array>;
  const stream = new ReadableStream<Uint8Array>({
    start: (c) => void (controller = c),
  });
  let signal: AbortSignal | undefined;
  const streamAnswer = vi.fn<StreamAnswer>(async (_question, options) => {
    signal = options?.signal;
    return stream;
  });
  const hook = renderHook(() => useChatStream(streamAnswer));
  const step = (fn: () => void) =>
    act(async () => {
      try {
        fn();
      } catch {
        /* stream already closed */
      }
      await tick();
    });
  return {
    ...hook,
    streamAnswer,
    signal: () => signal,
    push: (text: string | Uint8Array) =>
      step(() =>
        controller.enqueue(
          typeof text === "string" ? encoder.encode(text) : text,
        ),
      ),
    close: () => step(() => controller.close()),
    fail: () => step(() => controller.error(new Error("connection lost"))),
    send: (question: string) =>
      act(async () => {
        void hook.result.current.send(question);
        await tick();
      }),
  };
}

const lastText = (messages: { text: string }[]) =>
  messages[messages.length - 1]?.text;

describe("useChatStream", () => {
  test("send adds both messages, streams, passes a signal", async () => {
    const chat = setup();
    await chat.send("How do I reset my password?");
    const { messages, status } = chat.result.current;
    must(
      show(messages) ===
        show([
          { role: "user", text: "How do I reset my password?" },
          { role: "assistant", text: "" },
        ]),
      `After send, messages are ${show(messages)}. Expected the user message, then an empty assistant message.`,
    );
    must(
      status === "streaming",
      `After send the status is ${show(status)}. Expected "streaming".`,
    );
    must(
      chat.streamAnswer.mock.calls[0]?.[0] === "How do I reset my password?",
      "streamAnswer was not called with the question.",
    );
    must(
      chat.signal() instanceof AbortSignal,
      "streamAnswer got no signal. Pass { signal: controller.signal }.",
    );
  });

  test("text appears live, idle at the end", async () => {
    const chat = setup();
    await chat.send("Password?");
    must(
      chat.streamAnswer.mock.calls.length === 1,
      "streamAnswer was not called.",
    );
    await chat.push("Trois ");
    must(
      lastText(chat.result.current.messages) === "Trois ",
      `After the first chunk the answer is ${show(lastText(chat.result.current.messages))}. Expected "Trois ".`,
    );
    await chat.push("mois.");
    must(
      lastText(chat.result.current.messages) === "Trois mois.",
      `After two chunks the answer is ${show(lastText(chat.result.current.messages))}. Expected "Trois mois.". Use setMessages(prev => ...).`,
    );
    await chat.close();
    must(
      chat.result.current.status === "idle",
      `After the stream ended the status is ${show(chat.result.current.status)}. Expected "idle".`,
    );
  });

  test("a character split across two chunks is decoded right", async () => {
    const chat = setup();
    await chat.send("Password?");
    must(
      chat.streamAnswer.mock.calls.length === 1,
      "streamAnswer was not called.",
    );
    const bytes = encoder.encode("é");
    await chat.push(bytes.slice(0, 1));
    await chat.push(bytes.slice(1));
    must(
      lastText(chat.result.current.messages) === "é",
      `"é" arrived in 2 chunks and became ${show(lastText(chat.result.current.messages))}. Use ONE TextDecoder and decode(value, { stream: true }).`,
    );
  });

  test("stop aborts, keeps the partial text, ignores later bytes", async () => {
    const chat = setup();
    await chat.send("Password?");
    must(
      chat.streamAnswer.mock.calls.length === 1,
      "streamAnswer was not called.",
    );
    await chat.push("Trois ");
    await act(async () => {
      chat.result.current.stop();
      await tick();
    });
    must(
      chat.signal()?.aborted === true,
      "After stop(), the signal is not aborted.",
    );
    must(
      chat.result.current.status === "idle",
      `After stop() the status is ${show(chat.result.current.status)}. Expected "idle", not an error.`,
    );
    await chat.push("mois.");
    must(
      lastText(chat.result.current.messages) === "Trois ",
      `Bytes that arrived after stop() changed the answer to ${show(lastText(chat.result.current.messages))}. Expected "Trois ".`,
    );
  });

  test("a stream error shows error, keeps the partial text", async () => {
    const chat = setup();
    await chat.send("Password?");
    must(
      chat.streamAnswer.mock.calls.length === 1,
      "streamAnswer was not called.",
    );
    await chat.push("Trois ");
    await chat.fail();
    must(
      chat.result.current.status === "error",
      `After the stream failed the status is ${show(chat.result.current.status)}. Expected "error".`,
    );
    must(
      lastText(chat.result.current.messages) === "Trois ",
      `After the failure the answer is ${show(lastText(chat.result.current.messages))}. Keep the partial "Trois ".`,
    );
  });

  test("unmount aborts, blank question ignored", async () => {
    const blank = setup();
    await blank.send("   ");
    must(
      blank.streamAnswer.mock.calls.length === 0 &&
        blank.result.current.messages.length === 0,
      "A blank question was sent. Trim it and return early.",
    );
    const chat = setup();
    await chat.send("Password?");
    must(chat.signal() instanceof AbortSignal, "streamAnswer got no signal.");
    chat.unmount();
    must(
      chat.signal()?.aborted === true,
      "After unmount the request is not aborted. Return () => controller.current?.abort() from an effect.",
    );
  });
});
