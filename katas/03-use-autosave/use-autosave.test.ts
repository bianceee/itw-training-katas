import { beforeEach, describe, test, vi } from "vitest";
import { act, renderHook } from "../_shared/react.js";
import { must } from "../_shared/must.js";
import { useAutosave } from "./starter.js";

type Call = {
  value: string;
  resolve: () => void;
  reject: (error: unknown) => void;
};

function setup(initial = "Le") {
  const calls: Call[] = [];
  const save = vi.fn(
    (value: string) =>
      new Promise<void>((resolve, reject) =>
        calls.push({ value, resolve, reject }),
      ),
  );
  const hook = renderHook((props) => useAutosave(props.value, save, 800), {
    initialProps: { value: initial },
  });
  return { calls, save, ...hook };
}

const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));
const settle = (fn: () => void) => act(async () => fn());

beforeEach(() => vi.useFakeTimers());

describe("useAutosave", () => {
  test("mount: no save, idle", () => {
    const { result, save } = setup();
    must(
      result.current === "idle",
      `On mount the status is ${JSON.stringify(result.current)}. Expected "idle".`,
    );
    wait(2000);
    must(
      save.mock.calls.length === 0,
      `Nothing changed, but save was called ${save.mock.calls.length} time(s). Skip the initial value.`,
    );
  });

  test("fast changes → one save with the latest value", () => {
    const { result, rerender, save } = setup();
    rerender({ value: "Le b" });
    wait(300);
    rerender({ value: "Le ba" });
    wait(300);
    rerender({ value: "Le bail" });
    must(
      result.current === "pending",
      `While the user types, the status is ${JSON.stringify(result.current)}. Expected "pending".`,
    );
    must(
      save.mock.calls.length === 0,
      `save was called before the user stopped typing (${save.mock.calls.length} call(s)). Clear the timer in the cleanup.`,
    );
    wait(800);
    must(
      save.mock.calls.length === 1 && save.mock.calls[0][0] === "Le bail",
      `After 800 ms of quiet, save was called with ${JSON.stringify(save.mock.calls.map((call) => call[0]))}. Expected once, with "Le bail".`,
    );
  });

  test("saving, then saved", async () => {
    const { result, rerender, calls } = setup();
    rerender({ value: "Le bail" });
    wait(800);
    must(
      result.current === "saving",
      `During the save the status is ${JSON.stringify(result.current)}. Expected "saving".`,
    );
    must(calls.length === 1, "save was not called after the delay.");
    await settle(() => calls[0].resolve());
    must(
      result.current === "saved",
      `After a successful save the status is ${JSON.stringify(result.current)}. Expected "saved".`,
    );
  });

  test("a failed save shows error", async () => {
    const { result, rerender, calls } = setup();
    rerender({ value: "Le bail" });
    wait(800);
    must(calls.length === 1, "save was not called after the delay.");
    await settle(() => calls[0].reject(new Error("500")));
    must(
      result.current === "error",
      `After a failed save the status is ${JSON.stringify(result.current)}. Expected "error".`,
    );
  });

  test("a late answer from an older save is ignored", async () => {
    const { result, rerender, calls } = setup();
    rerender({ value: "Le b" });
    wait(800);
    rerender({ value: "Le bail" });
    wait(800);
    must(
      calls.length === 2,
      `Two pauses should make 2 saves, got ${calls.length}.`,
    );
    await settle(() => calls[1].resolve());
    await settle(() => calls[0].reject(new Error("timeout")));
    must(
      result.current === "saved",
      `The newest save succeeded, then the older one failed late: the status is ${JSON.stringify(result.current)}. Only the latest save may set it.`,
    );
  });

  test("unmount with an unsaved change saves it right away", () => {
    const { rerender, unmount, save } = setup();
    rerender({ value: "Le bail est signé" });
    wait(200);
    unmount();
    must(
      save.mock.calls.length === 1 &&
        save.mock.calls[0][0] === "Le bail est signé",
      `The document closed 200 ms after the last edit. save calls: ${JSON.stringify(save.mock.calls.map((call) => call[0]))}. Expected one call with "Le bail est signé".`,
    );
  });
});
