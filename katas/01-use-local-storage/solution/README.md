# Kata 01 · How the solution works

## Schema

```mermaid
sequenceDiagram
    participant A as Tab A
    participant LS as localStorage
    participant B as Tab B (useLocalStorage)
    A->>LS: setItem("todos", '[{"text":"x"}]')
    LS-->>B: "storage" event { key, newValue: string }
    Note over B: JSON.parse(newValue) → setState
    Note over B: unmount / sync off → removeEventListener
```

## Two effects, two jobs

| Effect | Job | Deps |
|---|---|---|
| `setItem(key, JSON.stringify(value))` | save every change | `[key, value]` |
| `storage` listener | receive other tabs' changes | `[key, sync]` |

```mermaid
flowchart LR
    S["setValue(prev => next)"] --> R["React state"] --> E1["effect: setItem"]
    O["other tab"] --> EV["storage event (string)"] --> P["JSON.parse"] --> R
```

## Why each line matters

| Line | Without it |
|---|---|
| `JSON.parse(event.newValue)` | state becomes a string → `todos.map is not a function` |
| `return () => removeEventListener(..., onStorage)` | listeners pile up (twice under StrictMode), setState after unmount |
| `if (!sync) return` + `sync` in deps | the checkbox does nothing |
| returning React's `setValue` | `prev => next` works for free, no stale closure |

## Does saving in an effect loop?

No. The `storage` event only fires in **other** tabs, and only when the value changes. Writing back the value you just received changes nothing.

## Interview talking points

- "A listener means a cleanup." Say it out loud before you type.
- "Heavy sync" (Ecair part 4): debounce the `setItem` effect, or sync only on `visibilitychange`. Kata 03 builds the debounce.
- `useSyncExternalStore` is the React 18+ API for subscribing to an external store; mention it as the next step.
