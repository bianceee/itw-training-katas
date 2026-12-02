import { describe, test, vi } from "vitest";
import { act, fireEvent, render, screen } from "../_shared/react.js";
import { must } from "../_shared/must.js";
import { ChatPanel, type Ask, type Source } from "./starter.js";

const encoder = new TextEncoder();
const tick = () => new Promise((resolve) => setTimeout(resolve, 0));
const SOURCES: Source[] = [
  {
    title: "Help center: Reset your password",
    url: "https://help.example.com/reset-password",
  },
];

// Each ask() call gets its own stream you push into by hand. It ignores the abort, like many servers.
function setup({ failFirst = false } = {}) {
  const streams: {
    push: (text: string) => Promise<void>;
    close: () => Promise<void>;
    signal: AbortSignal;
  }[] = [];
  const ask = vi.fn<Ask>(async (_question, { signal }) => {
    if (failFirst && ask.mock.calls.length === 1) throw new Error("503");
    let controller!: ReadableStreamDefaultController<Uint8Array>;
    const stream = new ReadableStream<Uint8Array>({
      start: (c) => void (controller = c),
    });
    const step = (fn: () => void) =>
      act(async () => {
        try {
          fn();
        } catch {
          /* closed */
        }
        await tick();
      });
    streams.push({
      signal,
      push: (text) => step(() => controller.enqueue(encoder.encode(text))),
      close: () => step(() => controller.close()),
    });
    return { sources: SOURCES, stream };
  });
  const view = render(<ChatPanel ask={ask} />);
  const box = () =>
    screen.queryByRole("textbox", {
      name: "Question",
    }) as HTMLInputElement | null;
  const submit = async (text: string) => {
    const input = box();
    must(
      input !== null,
      'No textbox labelled "Question". Use <label htmlFor="..."> + <input id="...">.',
    );
    fireEvent.change(input!, { target: { value: text } });
    await act(async () => {
      fireEvent.submit(input!.closest("form")!);
      await tick();
    });
  };
  const log = () => screen.queryByRole("log");
  return { ask, streams, view, box, submit, log };
}

const button = (name: string) =>
  screen.queryByRole("button", { name }) as HTMLButtonElement | null;

describe("ChatPanel", () => {
  test("empty state and a labelled form; blank is ignored", async () => {
    const chat = setup();
    must(
      screen.queryByText("Ask a question about your documents.") !== null,
      'The empty state text "Ask a question about your documents." is missing.',
    );
    must(button("Send") !== null, 'No "Send" button.');
    await chat.submit("   ");
    must(chat.ask.mock.calls.length === 0, "A blank question was sent.");
  });

  test("send: ask with a signal, textbox cleared, question in the log", async () => {
    const chat = setup();
    await chat.submit("How do I reset my password?");
    must(
      chat.ask.mock.calls[0]?.[0] === "How do I reset my password?",
      "Submitting the form did not call ask() with the question. Use <form onSubmit> and preventDefault.",
    );
    must(
      chat.ask.mock.calls[0][1]?.signal instanceof AbortSignal,
      "ask() got no signal.",
    );
    must(
      chat.box()?.value === "",
      `After sending, the textbox still holds ${JSON.stringify(chat.box()?.value)}. Clear it.`,
    );
    must(
      chat.log()?.textContent?.includes("How do I reset my password?"),
      'The question is not shown inside role="log".',
    );
  });

  test("the answer streams in live, with citation links", async () => {
    const chat = setup();
    await chat.submit("Password?");
    must(chat.streams.length === 1, "ask() was not called.");
    await chat.streams[0].push("In Settings ");
    must(
      chat.log()?.textContent?.includes("In Settings"),
      "The first chunk of the answer is not visible yet. Append as you read.",
    );
    await chat.streams[0].push("[1].");
    const link = chat.log()?.querySelector("a");
    must(
      link?.getAttribute("href") === SOURCES[0].url,
      `[1] is not a link to the first source (found ${JSON.stringify(link?.getAttribute("href") ?? null)}). Keep the sources from ask() and render [n] as in kata 06.`,
    );
  });

  test("Send disabled and Stop while streaming; Stop keeps the partial answer", async () => {
    const chat = setup();
    await chat.submit("Password?");
    must(chat.streams.length === 1, "ask() was not called.");
    await chat.streams[0].push("In Settings");
    must(
      button("Send")?.disabled === true,
      'While streaming, "Send" is not disabled.',
    );
    must(
      button("Stop") !== null,
      'While streaming, there is no "Stop" button.',
    );
    await act(async () => {
      fireEvent.click(button("Stop")!);
      await tick();
    });
    must(
      chat.streams[0].signal.aborted,
      'Clicking "Stop" did not abort the signal.',
    );
    await chat.streams[0].push(" et plus");
    must(
      chat.log()?.textContent?.includes("In Settings") &&
        !chat.log()?.textContent?.includes("et plus"),
      "After Stop, the partial answer should stay and later bytes be ignored.",
    );
    must(
      button("Send")?.disabled === false && button("Stop") === null,
      'After Stop, "Send" should be enabled again and "Stop" hidden.',
    );
  });

  test("a failure shows an alert; Retry re-asks the same question", async () => {
    const chat = setup({ failFirst: true });
    await chat.submit("Password?");
    must(chat.ask.mock.calls.length === 1, "ask() was not called.");
    must(
      screen.queryByRole("alert") !== null,
      'ask() failed but no role="alert" element is shown.',
    );
    must(button("Retry") !== null, 'No "Retry" button in the error state.');
    await act(async () => {
      fireEvent.click(button("Retry")!);
      await tick();
    });
    must(
      chat.ask.mock.calls.length === 2 &&
        chat.ask.mock.calls[1][0] === "Password?",
      `Retry called ask() with ${JSON.stringify(chat.ask.mock.calls[1]?.[0])}. Expected the same question.`,
    );
    await chat.streams[0].push("In Settings.");
    await chat.streams[0].close();
    must(
      screen.queryByRole("alert") === null,
      "After a successful retry the alert is still shown.",
    );
    const questions = chat.log()?.textContent?.split("Password?").length ?? 0;
    must(
      questions === 2,
      "After Retry the question appears more than once in the log. Replace the failed turn.",
    );
  });

  test("unmount aborts the request", async () => {
    const chat = setup();
    await chat.submit("Password?");
    must(chat.streams.length === 1, "ask() was not called.");
    chat.view.unmount();
    must(
      chat.streams[0].signal.aborted,
      "After unmount the request is not aborted.",
    );
  });
});
