# Kata 03 · How the solution works

## Schema

```mermaid
sequenceDiagram
    participant U as user
    participant H as useAutosave
    participant S as server
    U->>H: "H", "Hi", "Hi t" (fast)
    Note over H: each change restarts the 800 ms timer → pending
    H->>S: save("Hi t") → saving
    U->>H: "Hi te"
    H->>S: save("Hi te") (save #2)
    S-->>H: save #2 OK → saved
    S-->>H: save #1 fails (late) → ignored
```

## Four refs, one job each

| Ref | Why a ref, not state |
|---|---|
| `lastSaved` | compared in the effect, never displayed |
| `unsaved` | read by the unmount cleanup, which only sees the first render's variables |
| `saveCount` | "is this the latest save?" without re-rendering |
| `saveRef` | the latest `save` without restarting the timer |

```mermaid
stateDiagram-v2
    idle --> pending: value changes
    pending --> pending: value changes (timer restarts)
    pending --> saving: delay elapsed
    saving --> saved: latest save OK
    saving --> error: latest save fails
    saved --> pending: value changes
    error --> pending: value changes
```

## Why each line matters

| Line | Without it |
|---|---|
| `Object.is(value, lastSaved.current)` | a save on mount (and on StrictMode's second run) |
| `return () => clearTimeout(timer)` | every keystroke saves: no debounce |
| `id === saveCount.current` | a slow old failure shows "error" over a newer success |
| unmount cleanup | closing the doc within 800 ms of typing loses the last words |

## Interview talking points

- Debounce on the client, **idempotent** `PUT /drafts/:id` on the server: saving the same text twice is harmless.
- Version numbers (`If-Match` / `version` field) so two tabs can't silently overwrite each other: the server rejects a stale version with 409.
- Unmount flush is best effort. For the tab closing, use `navigator.sendBeacon` or `fetch(..., { keepalive: true })` in `pagehide`.
