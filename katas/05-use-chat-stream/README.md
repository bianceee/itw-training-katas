# Kata 05 · useChatStream: a streaming chatbot answer

**Level 4/5** · ~30 min · Scribe roadmap: the dedicated chatbot

## Goal

LLM answers arrive **token by token**. Write the hook behind Scribe's chat panel:

```tsx
const { messages, status, send, stop } = useChatStream(streamAnswer);
// streamAnswer(question, { signal }) → Promise<ReadableStream<Uint8Array>>  (like fetch(...).body)
```

| `status` | When |
|---|---|
| `'idle'` | no answer in progress (also after Stop) |
| `'streaming'` | an answer is arriving |
| `'error'` | the stream failed (keep the partial answer) |

- `send(question)`: adds `{ role: 'user', text }` and an empty `{ role: 'assistant', text: '' }`, then fills the assistant message as bytes arrive
- Bytes → text with **one** `TextDecoder` and `{ stream: true }` (an "é" can be split across two chunks)
- `stop()`: aborts, status `'idle'`, the partial answer stays, later bytes are ignored
- Unmount aborts the request
- Blank question, or a `send` while streaming → ignored

## Schema

```mermaid
sequenceDiagram
    participant UI
    participant H as useChatStream
    participant API as LLM API
    UI->>H: send("Délai de préavis ?")
    H->>API: streamAnswer(q, { signal })
    API-->>H: bytes "Le dél"
    API-->>H: bytes "ai est de 3 mois"
    Note over H: decoder.decode(bytes, { stream: true }) → append to last message
    UI->>H: stop()
    Note over H: controller.abort() + reader.cancel() → status idle, text kept
```

## Real-life analogy

A court stenographer reading a live transcript to you through a phone. You write each word down as it comes (append). You can hang up (stop): what you wrote stays. A word cut in half by the line (é split in two bytes) is only written once both halves arrive.

## What to build

In `starter.ts`:

- [ ] `send` adds the user message + an empty assistant message, status `'streaming'`, calls `streamAnswer(question, { signal })`
- [ ] Text appears live in the last message, status `'idle'` when the stream ends
- [ ] A character split across two chunks is decoded right
- [ ] `stop()`: signal aborted, status `'idle'`, partial text kept, later bytes ignored
- [ ] Stream error → `'error'`, partial text kept
- [ ] Unmount aborts; blank question ignored

## Hints

<details>
<summary>Hint 1: reading a stream</summary>

```ts
const reader = stream.getReader();
const decoder = new TextDecoder();
while (true) {
  const { done, value } = await reader.read();
  if (done) break;
  const text = decoder.decode(value, { stream: true });
  // append text
}
```
</details>

<details>
<summary>Hint 2: append to the last message, immutably</summary>

```ts
setMessages((prev) => {
  const last = prev[prev.length - 1];
  return [...prev.slice(0, -1), { ...last, text: last.text + text }];
});
```

Always the function form: many chunks arrive before React re-renders.
</details>

<details>
<summary>Hint 3: where the AbortController lives</summary>

In a ref: `send` creates it, `stop` and the unmount cleanup abort it. Set it back to `null` when the stream is over, so the next `send` is allowed.
</details>

<details>
<summary>Hint 4: stop must also stop the read</summary>

A server can ignore the abort and keep sending. Check `signal.aborted` in the loop, and call `reader.cancel()` when the signal aborts:

```ts
signal.addEventListener('abort', () => reader.cancel());
```

In the `catch`, an aborted request is not an error.
</details>

## Common mistakes

**`new TextDecoder()` inside the loop**, or `decode(value)` without `{ stream: true }`: "é" becomes "��".

**`setMessages([...messages, ...])`** inside the loop: `messages` is the value from when `send` was called. Every chunk overwrites the previous one.
