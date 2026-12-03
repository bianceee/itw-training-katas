# Kata 08 · How the solution works

## Schema

```
┌──────────────────────────────────────────┐
│ role="log"                               │
│  You: How do I reset my password?        │
│  Assistant: In Settings [1], then Security [2]▍ │
│ ──────────────────────────────────────── │
│ role="alert": Something went wrong [Retry]│
│ [Question ______________] [Send] [Stop]  │
└──────────────────────────────────────────┘
```

```mermaid
stateDiagram-v2
    idle --> streaming: send
    streaming --> idle: stream done / Stop
    streaming --> error: failure
    error --> streaming: Retry
```

## Shape

| Piece | From |
|---|---|
| `turns[]` + `status` + controller ref | kata 05 |
| read loop with one `TextDecoder`, `reader.cancel()` on abort | kata 05 |
| `AnswerText` (split on `[n]`, safe URLs) | kata 06 |
| unmount cleanup | kata 01 |
| `<form onSubmit>` + `<label htmlFor>` | accessibility basics |

```mermaid
flowchart TB
    F["form submit"] --> S["send(q)"] --> T["push turn {q, '', []}"] --> A["await ask(q, signal)"]
    A --> SRC["set sources on last turn"] --> L["read loop → append answer"]
    L --> D["idle"]
    A -. throws .-> E["error → alert + Retry"]
    E --> R["drop last turn → send(q)"]
```

## Why each line matters

| Line | Without it |
|---|---|
| `event.preventDefault()` | the page reloads on Enter |
| `controller.current` guard in `send` | a double-click starts two streams writing into the same turn |
| sources saved before the loop | `[1]` stays plain text until the end |
| Retry drops the failed turn | the conversation shows the failed half-answer twice |
| `role="log"` + `aria-live="polite"` | screen readers never hear the answer |

## Interview talking points (if time is left)

- Persist conversations server-side; reload restores them.
- Scroll: stick to the bottom while streaming unless the user scrolled up.
- Markdown rendering of the answer with a sanitizer, never raw HTML.
- Feedback buttons (👍/👎 + "wrong source") feed the eval set.
- Split into `useChatStream` + `<Conversation>` + `<Composer>` once it works, not before.
