# Kata 01 · useLocalStorage done right (the Ecair exercise)

**Level 2/5** · ~20 min · React foundations: effects, cleanup, function updates

## Goal

The starter is **your own Ecair hook**. Fix it so it passes the checks.

```ts
const [todos, setTodos] = useLocalStorage<Todo[]>('todos', [], { sync });
setTodos((prev) => [...prev, todo]); // function form works
```

- Read the saved value on mount (bad JSON → `initialValue`)
- Save every change to `localStorage` as JSON
- `setValue` accepts a value **or** a function `(prev) => next`
- Other tabs: listen to the `storage` event, **parse** `newValue` (`null` → `initialValue`)
- `sync: false` → no listener. Toggling `sync` adds or removes it
- Unmount → the listener is removed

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

## Real-life analogy

A shared whiteboard in the office. Every time someone writes on it, you get a text message (the `storage` event). The message is a **photo** of the board (a string): you still have to read it (`JSON.parse`). When you leave the company (unmount), you unsubscribe, or you keep getting texts forever.

## What to build

In `starter.ts`:

- [ ] Initial value read from `localStorage`, bad JSON → `initialValue`
- [ ] Every change written to `localStorage` as JSON
- [ ] `setValue(prev => next)` works, twice in a row too
- [ ] `storage` event for this key → parsed value; `null` → `initialValue`; other keys ignored
- [ ] `sync: false` ignores other tabs
- [ ] The listener is removed on unmount (same function as the one added)

## Hints

<details>
<summary>Hint 1: the effect needs a named handler and a cleanup</summary>

`removeEventListener` only works with **the same function** you passed to `addEventListener`.

```ts
useEffect(() => {
  const onStorage = (event: StorageEvent) => { /* ... */ };
  window.addEventListener('storage', onStorage);
  return () => window.removeEventListener('storage', onStorage);
}, [key]);
```
</details>

<details>
<summary>Hint 2: event.newValue is a string (or null)</summary>

```ts
if (event.key !== key) return;
setValue(event.newValue === null ? initialValue : JSON.parse(event.newValue));
```
</details>

<details>
<summary>Hint 3: let React handle the function form</summary>

`useState`'s setter already accepts `(prev) => next`. Return it as is, and save in an effect:

```ts
useEffect(() => {
  localStorage.setItem(key, JSON.stringify(value));
}, [key, value]);
```
</details>

<details>
<summary>Hint 4: sync off</summary>

Start the effect with `if (!sync) return;` and add `sync` to the dependency array. React runs the cleanup when `sync` changes.
</details>

## Common mistakes

**`useEffect(..., [])` with `key` inside.** The listener keeps the first key forever. Put every value you read in the deps.

**Anonymous function in `addEventListener`.** You can never remove it. Under StrictMode it's added twice.

**Saying "I use AI so I don't know this".** Say instead: "I'm rusty without AI, let me talk it through: I need a listener, so I need a cleanup."
