# Kata 03 · useAutosave for the drafting tool

**Level 3/5** · ~25 min · Scribe roadmap: multi-document drafting web app

## Goal

A lawyer types a contract. Nobody clicks "Save". Write `useAutosave(value, save, delay)`: it saves the text once the user **stops typing** for `delay` ms, and shows the status.

```tsx
const status = useAutosave(text, (value) => api.saveDraft(id, value), 800);
// 'idle' | 'pending' | 'saving' | 'saved' | 'error'
```

| `status` | When |
|---|---|
| `'idle'` | nothing changed since mount |
| `'pending'` | changed, waiting for the user to stop typing |
| `'saving'` | `save(value)` is on its way |
| `'saved'` | the **latest** save succeeded |
| `'error'` | the **latest** save failed |

**No lost edits:** if the component unmounts (user closes the document) with a change not saved yet, save it **right away**.

## Schema

```mermaid
sequenceDiagram
    participant U as user
    participant H as useAutosave
    participant S as server
    U->>H: "L", "Le", "Le b" (fast)
    Note over H: each change restarts the 800 ms timer → pending
    H->>S: save("Le b") → saving
    U->>H: "Le ba"
    H->>S: save("Le ba") (save #2)
    S-->>H: save #2 OK → saved
    S-->>H: save #1 fails (late) → ignored
```

## Real-life analogy

A secretary who files your notes. She waits until you put the pen down (debounce), then files the latest page. If you leave the room mid-sentence, she files what's on the desk before locking up (flush on unmount).

## What to build

In `starter.ts`:

- [ ] Mount: no save, status `'idle'`
- [ ] Fast changes → **one** save with the **latest** value, after `delay` ms; `'pending'` while waiting
- [ ] `'saving'`, then `'saved'` or `'error'`
- [ ] A late answer from an **older** save doesn't change the status
- [ ] Unmount with an unsaved change → `save(latest)` called right away

## Hints

<details>
<summary>Hint 1: debounce = a timer per effect run</summary>

```ts
useEffect(() => {
  setStatus('pending');
  const timer = setTimeout(() => runSave(value), delay);
  return () => clearTimeout(timer);
}, [value, delay]);
```

Every change runs the cleanup first, so the previous timer never fires.
</details>

<details>
<summary>Hint 2: skip the first value</summary>

Keep the last saved value in a ref, starting with the initial value. In the effect: `if (Object.is(value, lastSaved.current)) return;`
</details>

<details>
<summary>Hint 3: only the latest save sets the status</summary>

A counter in a ref:

```ts
const id = ++saveCount.current;
save(value).then(() => { if (id === saveCount.current) setStatus('saved'); });
```
</details>

<details>
<summary>Hint 4: flush on unmount</summary>

Keep the unsaved value in a ref (`pending.current = value` when it changes, `null` once saved). A second effect with `[]` deps returns a cleanup that saves `pending.current` if there is one. Keep `save` in a ref too, so this cleanup calls the latest one.
</details>

## Common mistakes

**`save` in the debounce deps.** A parent passes `(v) => api.save(id, v)`: a new function on every render restarts the timer forever. Keep it in a ref.

**`setStatus` in the unmount cleanup.** The component is gone; just call `save`.
