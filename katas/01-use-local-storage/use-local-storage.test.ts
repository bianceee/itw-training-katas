import { beforeEach, describe, test, vi } from "vitest";
import { act, renderHook } from "../_shared/react.js";
import { must } from "../_shared/must.js";
import { useLocalStorage } from "./starter.js";

const show = (value: unknown) => JSON.stringify(value);
const fromOtherTab = (key: string, newValue: string | null) =>
  act(() => {
    window.dispatchEvent(new StorageEvent("storage", { key, newValue }));
  });

beforeEach(() => window.localStorage.clear());

describe("useLocalStorage", () => {
  test("reads the saved value, bad JSON falls back", () => {
    window.localStorage.setItem("todos", '["milk"]');
    const saved = renderHook(() => useLocalStorage<string[]>("todos", []));
    must(
      show(saved.result.current[0]) === '["milk"]',
      `localStorage has ["milk"], the hook returned ${show(saved.result.current[0])}.`,
    );
    window.localStorage.setItem("broken", "{oops");
    const broken = renderHook(() =>
      useLocalStorage<string[]>("broken", ["default"]),
    );
    must(
      show(broken.result.current[0]) === '["default"]',
      `With invalid JSON the hook returned ${show(broken.result.current[0])}. It should return initialValue.`,
    );
  });

  test("saves every change as JSON", () => {
    const { result } = renderHook(() => useLocalStorage<string[]>("todos", []));
    act(() => result.current[1](["bread"]));
    must(
      window.localStorage.getItem("todos") === '["bread"]',
      `After setValue(["bread"]) localStorage has ${show(window.localStorage.getItem("todos"))}.`,
    );
  });

  test("setValue accepts a function, twice in a row", () => {
    const { result } = renderHook(() => useLocalStorage<string[]>("todos", []));
    act(() => {
      result.current[1]((prev) => [...prev, "a"]);
      result.current[1]((prev) => [...prev, "b"]);
    });
    must(
      show(result.current[0]) === '["a","b"]',
      `Two function updates gave ${show(result.current[0])}. Expected ["a","b"]. Pass the function to React's setState.`,
    );
    must(
      window.localStorage.getItem("todos") === '["a","b"]',
      `After two function updates localStorage has ${show(window.localStorage.getItem("todos"))}. Save the computed value, not the function.`,
    );
  });

  test("another tab: parses newValue, null resets, other keys ignored", () => {
    const { result } = renderHook(() => useLocalStorage<string[]>("todos", []));
    fromOtherTab("todos", '["from B"]');
    must(
      Array.isArray(result.current[0]),
      `After a storage event the value is ${show(result.current[0])} (a ${typeof result.current[0]}). event.newValue is a string: JSON.parse it.`,
    );
    must(
      show(result.current[0]) === '["from B"]',
      `After a storage event the value is ${show(result.current[0])}. Expected ["from B"].`,
    );
    fromOtherTab("other", '["nope"]');
    must(
      show(result.current[0]) === '["from B"]',
      `An event for another key changed the value to ${show(result.current[0])}. Check event.key.`,
    );
    fromOtherTab("todos", null);
    must(
      show(result.current[0]) === "[]",
      `newValue null (key removed) gave ${show(result.current[0])}. It should go back to initialValue.`,
    );
  });

  test("sync: false ignores other tabs, toggling back works", () => {
    const { result, rerender } = renderHook(
      (props) => useLocalStorage<string[]>("todos", [], { sync: props.sync }),
      { initialProps: { sync: false } },
    );
    fromOtherTab("todos", '["x"]');
    must(
      show(result.current[0]) === "[]",
      `With sync: false a storage event changed the value to ${show(result.current[0])}.`,
    );
    rerender({ sync: true });
    fromOtherTab("todos", '["y"]');
    must(
      show(result.current[0]) === '["y"]',
      `After switching sync to true, a storage event gave ${show(result.current[0])}. Put sync in the deps.`,
    );
  });

  test("the listener is removed on unmount", () => {
    const add = vi.spyOn(window, "addEventListener");
    const remove = vi.spyOn(window, "removeEventListener");
    const { unmount } = renderHook(() =>
      useLocalStorage<string[]>("todos", []),
    );
    const added = add.mock.calls
      .filter(([type]) => type === "storage")
      .map(([, handler]) => handler);
    must(added.length > 0, 'No "storage" listener was added.');
    unmount();
    const removed = remove.mock.calls
      .filter(([type]) => type === "storage")
      .map(([, handler]) => handler);
    must(
      added.every((handler) => removed.includes(handler)),
      'After unmount, the "storage" listener is still there. Return () => window.removeEventListener("storage", sameHandler) from the effect.',
    );
  });
});
