# Kata 05 · How the solution works

## Schema

```mermaid
sequenceDiagram
    participant UI
    participant H as useChatStream
    participant API as LLM API
    UI->>H: send("How do I reset my password?")
    H->>API: streamAnswer(q, { signal })
    API-->>H: bytes "Le dél"
    API-->>H: bytes "ai est de 3 mois"
    Note over H: decoder.decode(bytes, { stream: true }) → append to last message
    UI->>H: stop()
    Note over H: controller.abort() + reader.cancel() → status idle, text kept
```

## The read loop

```mermaid
flowchart TB
    S["send(q)"] --> C["controller in a ref"] --> A["await streamAnswer(q, { signal })"]
    A --> R["reader.read()"]
    R --> D{"done or aborted?"}
    D -- no --> T["decoder.decode(value, { stream: true })"] --> M["setMessages(prev => appendToLast)"] --> R
    D -- yes --> E["status idle (unless aborted)"]
    X["stop() / unmount"] --> AB["abort → reader.cancel()"] --> R
```

## Why each line matters

| Line | Without it |
|---|---|
| one `TextDecoder`, `{ stream: true }` | accents split across chunks become `��` |
| `setMessages((prev) => ...)` | each chunk overwrites the last one (stale `messages`) |
| `reader.cancel()` on abort | a server that ignores the abort keeps the loop alive |
| `if (!current.signal.aborted)` in `catch` | Stop shows an error |
| `controller.current === current` in `finally` | a finished old stream would clear a newer controller |

## Interview talking points

- Transport: **SSE** (`text/event-stream`, one direction, auto-reconnect, works through proxies) is the usual choice for LLM answers. WebSocket only if you need two-way traffic.
- The server streams from the LLM SDK and forwards; it should stop the LLM call when the client disconnects (saves tokens = money).
- Render markdown progressively, and keep the scroll pinned to the bottom only if the user hasn't scrolled up.
- Accessibility: an `aria-live="polite"` region, but announce the full answer at the end, not every token.
