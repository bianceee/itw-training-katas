# Kata 04 · How the solution works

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

## A worker pool in 15 lines

```mermaid
flowchart LR
    Q["next = 0..N"] --> W1["worker 1"] & W2["worker 2"] & W3["worker 3"]
    W1 & W2 & W3 --> R["results[index]"]
    W1 -. "fails after retries" .-> F["failed = true → all workers stop taking new chunks"]
```

Each worker is an `async` loop. When its `await` finishes, it takes the next index right away: that's why a free slot is reused immediately.

## Why each line matters

| Line | Without it |
|---|---|
| `results[index] =` | results in finish order |
| `Math.min(concurrency, chunks.length)` | idle workers (harmless, but say it) |
| `attempt >= retries` → throw | infinite retries on a permanent error |
| `backoffMs * 2 ** attempt` | retrying a 429 instantly makes it worse |
| `failed` flag | 197 more calls after the job is already lost |

## Interview talking points

- Only retry what can succeed: 429, 503, timeouts. A 400 (bad request) fails the same way every time.
- Add **jitter** (`× (0.5 + Math.random())`) so all clients don't retry at the same millisecond.
- On the server this is a **job**: BullMQ/SQS queue, one job per document, the chunks as sub-tasks, progress stored so the UI can poll or receive it over SSE. If a worker crashes, finished chunks are kept and only the rest is redone.
- Libraries: `p-limit` does the concurrency part. Say you know it, then write it by hand since that's the exercise.
