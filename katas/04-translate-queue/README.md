# Kata 04 · Translate every chunk: max 3 at a time, with retries

**Level 3/5** · ~30 min · Scribe roadmap: automatic PDF translation

## Goal

Kata 02 cut a contract into chunks. Now translate them. The LLM API allows **3 calls at a time** and fails now and then (429, timeouts). Write:

```ts
const french = await translateAll(chunks, translate, {
  concurrency: 3,   // max calls in flight
  retries: 2,       // extra attempts per chunk
  backoffMs: 200,   // wait 200 ms, then 400 ms, ... before each retry
  onProgress: (done, total) => setProgress(done / total),
});
```

- Results in the **same order** as `chunks`, whatever order the calls finish in
- Never more than `concurrency` calls in flight, and a free slot is **reused right away** (not batches of 3)
- A failed call is retried up to `retries` times, waiting `backoffMs × 2^attempt` before each retry
- A chunk that still fails → `translateAll` rejects with that error, and **no new chunk starts**
- `onProgress(done, total)` after each chunk succeeds

## Schema

```
slots   ┌─ chunk 0 ──────┐┌─ chunk 3 ─────┐
        ├─ chunk 1 ────────────┐┌─ chunk 4 ──┐
        └─ chunk 2 ──┐┌✕ retry (wait 200 ms) ┐┌─ chunk 2 ─┐
time ──────────────────────────────────────────────────►
```

Not this (batches wait for the slowest call):

```
        [0 1 2] all done → [3 4 5] all done → ...
```

## Real-life analogy

A bakery with 3 ovens. When a tray is done, the next tray goes in **that oven right away**. A burnt tray? Wait a bit, try again, twice at most. Still burnt? Close the shop for the day: no new trays.

## What to build

In `starter.ts`:

- [ ] Empty list → `[]`, no call
- [ ] Results in input order
- [ ] At most `concurrency` in flight, a free slot is reused immediately
- [ ] `onProgress(done, total)` after each success
- [ ] Retries with backoff `backoffMs × 2^attempt`
- [ ] Final failure rejects and starts nothing new

## Hints

<details>
<summary>Hint 1: workers, not batches</summary>

Start `concurrency` "workers". Each one loops: take the next index, translate it, store the result, repeat.

```ts
let next = 0;
async function worker() {
  while (next < chunks.length) {
    const index = next++;
    results[index] = await translateWithRetry(chunks[index]);
  }
}
await Promise.all(Array.from({ length: concurrency }, worker));
```

JavaScript is single-threaded: `next++` can't race.
</details>

<details>
<summary>Hint 2: retry loop</summary>

```ts
for (let attempt = 0; ; attempt++) {
  try {
    return await translate(chunk);
  } catch (error) {
    if (attempt >= retries) throw error;
    await sleep(backoffMs * 2 ** attempt);
  }
}
```

`const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));`
</details>

<details>
<summary>Hint 3: stop after a failure</summary>

A `failed` flag: set it in a `catch` before re-throwing, and check it in the `while`.
</details>

## Common mistakes

**`chunks.map(translate)` + `Promise.all`.** 200 calls at once: the API answers 429 to most of them.

**Batches of 3.** Correct but slow: one slow chunk blocks the next two.

**`results.push(...)`.** Order follows finish time, not input order. Write to `results[index]`.
