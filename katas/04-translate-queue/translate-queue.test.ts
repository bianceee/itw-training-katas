import { afterEach, describe, test, vi } from "vitest";
import { must } from "../_shared/must.js";
import { translateAll } from "./starter.js";

type Call = {
  chunk: string;
  resolve: (text: string) => void;
  reject: (error: unknown) => void;
};

function fakeApi() {
  const calls: Call[] = [];
  let inFlight = 0;
  let maxInFlight = 0;
  const translate = vi.fn(
    (chunk: string) =>
      new Promise<string>((resolve, reject) => {
        inFlight++;
        maxInFlight = Math.max(maxInFlight, inFlight);
        const end = () => inFlight--;
        calls.push({
          chunk,
          resolve: (text) => (end(), resolve(text)),
          reject: (error) => (end(), reject(error)),
        });
      }),
  );
  return { calls, translate, max: () => maxInFlight };
}

afterEach(() => vi.useRealTimers());

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
const show = (value: unknown) => JSON.stringify(value);

describe("translateAll", () => {
  test("empty list → [], no call", async () => {
    const api = fakeApi();
    const result = await translateAll([], api.translate);
    must(
      show(result) === "[]" && api.translate.mock.calls.length === 0,
      `Empty list gave ${show(result)} with ${api.translate.mock.calls.length} call(s).`,
    );
  });

  test("results in input order", async () => {
    const api = fakeApi();
    const promise = translateAll(["a", "b", "c"], api.translate, {
      backoffMs: 0,
    });
    await flush();
    must(
      api.calls.length === 3,
      `3 chunks, concurrency 3: ${api.calls.length} call(s) started. Expected 3.`,
    );
    api.calls[2].resolve("C");
    api.calls[0].resolve("A");
    api.calls[1].resolve("B");
    const result = await promise;
    must(
      show(result) === show(["A", "B", "C"]),
      `Calls finished in order c, a, b, the result is ${show(result)}. Expected ["A","B","C"]: write results[index].`,
    );
  });

  test("at most 3 in flight, a free slot is reused right away", async () => {
    const api = fakeApi();
    const promise = translateAll(["a", "b", "c", "d", "e"], api.translate, {
      backoffMs: 0,
    });
    await flush();
    must(
      api.calls.length === 3,
      `5 chunks: ${api.calls.length} call(s) started at once. Expected 3.`,
    );
    api.calls[0].resolve("A");
    await flush();
    must(
      api.calls.length === 4,
      `Chunk a finished while b and c are still running. ${api.calls.length} call(s) started. Expected 4: start d right away, don't wait for the whole batch.`,
    );
    api.calls
      .slice(1)
      .forEach((call) => call.resolve(call.chunk.toUpperCase()));
    await flush();
    api.calls
      .slice(4)
      .forEach((call) => call.resolve(call.chunk.toUpperCase()));
    await promise;
    must(
      api.max() <= 3,
      `Up to ${api.max()} calls were in flight at once. The limit is 3.`,
    );
  });

  test("onProgress after each success", async () => {
    const api = fakeApi();
    const progress: string[] = [];
    const promise = translateAll(["a", "b"], api.translate, {
      onProgress: (done, total) => progress.push(`${done}/${total}`),
    });
    await flush();
    must(
      api.calls.length === 2,
      `2 chunks: ${api.calls.length} call(s) started. Expected 2.`,
    );
    api.calls[1].resolve("B");
    await flush();
    must(
      show(progress) === show(["1/2"]),
      `After the first success onProgress got ${show(progress)}. Expected ["1/2"].`,
    );
    api.calls[0].resolve("A");
    await promise;
    must(
      show(progress) === show(["1/2", "2/2"]),
      `onProgress got ${show(progress)}. Expected ["1/2","2/2"].`,
    );
  });

  test("retries with backoff 100 ms, then 200 ms", async () => {
    vi.useFakeTimers();
    let attempts = 0;
    const translate = vi.fn(async () => {
      attempts++;
      if (attempts < 3) throw new Error("429");
      return "OK";
    });
    const promise = translateAll(["a"], translate, {
      retries: 2,
      backoffMs: 100,
    });
    await vi.advanceTimersByTimeAsync(0);
    must(
      attempts === 1,
      `Right after start, ${attempts} attempt(s). Expected 1.`,
    );
    await vi.advanceTimersByTimeAsync(99);
    must(
      attempts === 1,
      `Retried after ${99} ms. Wait backoffMs * 2 ** 0 = 100 ms first.`,
    );
    await vi.advanceTimersByTimeAsync(1);
    must(
      attempts === 2,
      `After 100 ms, ${attempts} attempt(s). Expected 2 (first retry).`,
    );
    await vi.advanceTimersByTimeAsync(199);
    must(
      attempts === 2,
      "The second retry came before 200 ms. Double the wait each time: backoffMs * 2 ** attempt.",
    );
    await vi.advanceTimersByTimeAsync(1);
    must(
      show(await promise) === show(["OK"]),
      'After two retries the third attempt succeeds: expected ["OK"].',
    );
  });

  test("a final failure rejects and starts nothing new", async () => {
    const api = fakeApi();
    const promise = translateAll(["a", "b", "c", "d", "e"], api.translate, {
      concurrency: 2,
      retries: 0,
    });
    const outcome = promise.then(
      () => "resolved",
      (error: Error) => error.message,
    );
    await flush();
    must(
      api.calls.length === 2,
      `5 chunks, concurrency 2: ${api.calls.length} call(s) started. Expected 2.`,
    );
    api.calls[0].reject(new Error("400 bad chunk"));
    await flush();
    api.calls[1].resolve("B");
    await flush();
    must(
      (await outcome) === "400 bad chunk",
      `Chunk a failed with retries: 0. translateAll ${(await outcome) === "resolved" ? "resolved" : `rejected with "${await outcome}"`}. It should reject with "400 bad chunk".`,
    );
    must(
      api.calls.length === 2,
      `After the failure, ${api.calls.length - 2} more chunk(s) started. Expected none: stop the workers.`,
    );
  });
});
