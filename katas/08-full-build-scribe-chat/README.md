# Kata 08 · Full build: the Scribe chat panel

**Level 5/5** · ~60 min · Everything: streaming (05) + citations (06) + effects and cleanup (01) · interview-level

## Goal

Build `<ScribeChat ask={ask} />`, the chat panel next to the lawyer's document. This is the size of a real live-coding round: talk out loud while you build, commit to small steps.

```ts
type Ask = (question: string, options: { signal: AbortSignal }) =>
  Promise<{ sources: Source[]; stream: ReadableStream<Uint8Array> }>;
```

## Spec

| # | Behaviour |
|---|---|
| 1 | Empty state: the text **"Ask a question about your documents."** |
| 2 | A `<form>` with a textbox labelled **"Question"** and a **"Send"** button. Enter submits. Blank → nothing |
| 3 | On send: `ask(question, { signal })`, the textbox is cleared, the question appears in the conversation (`role="log"`) |
| 4 | The answer streams in live. `[n]` markers are links to `sources[n-1]` (http/https only), as in kata 06 |
| 5 | While streaming: **"Send"** is disabled and a **"Stop"** button is shown. Stop aborts and keeps the partial answer |
| 6 | A failure: an element with `role="alert"` and a **"Retry"** button that re-asks the same question (replacing the failed turn) |
| 7 | Unmount aborts the request |

## Schema

```
┌──────────────────────────────────────────┐
│ role="log"                               │
│  You: Quel est le délai de préavis ?     │
│  Scribe: Six mois [1], sauf clause [2]▍  │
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

## How to run the round (say this out loud)

1. "I'll restate the spec and list the states: idle, streaming, error."
2. "Data first: a list of turns `{ question, answer, sources }`, a status, an AbortController in a ref."
3. Build the static form → send without streaming → streaming → citations → stop → error/retry. Run `npm run check 08` after each step.
4. Out of time? Say what's missing and how you'd do it.

## What to build

In `starter.tsx`:

- [ ] Empty state, labelled form, blank ignored
- [ ] Send: `ask` called with a signal, textbox cleared, question in the log
- [ ] Live answer with citation links
- [ ] Send disabled + Stop while streaming; Stop keeps the partial answer
- [ ] Error alert + Retry
- [ ] Unmount aborts

## Hints

<details>
<summary>Hint 1: the state</summary>

```ts
type Turn = { question: string; answer: string; sources: Source[] };
const [turns, setTurns] = useState<Turn[]>([]);
const [status, setStatus] = useState<'idle' | 'streaming' | 'error'>('idle');
const controller = useRef<AbortController | null>(null);
```
</details>

<details>
<summary>Hint 2: update the last turn</summary>

```ts
const updateLast = (change: (turn: Turn) => Partial<Turn>) =>
  setTurns((prev) => [...prev.slice(0, -1), { ...prev[prev.length - 1], ...change(prev[prev.length - 1]) }]);
```
</details>

<details>
<summary>Hint 3: reuse your katas</summary>

The read loop is kata 05. The citation rendering is kata 06: make it a small `AnswerText` component in the same file.
</details>

<details>
<summary>Hint 4: Retry</summary>

Keep the failed question in the last turn. Retry = drop the last turn, then `send(lastTurn.question)`.
</details>

## Common mistakes

**`<button onClick>` without a form.** Enter doesn't submit. Use `<form onSubmit>` and `event.preventDefault()`.

**Building everything before running the checks.** In the real round, show something working at minute 15.
