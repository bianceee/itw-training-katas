# Kata 02 · Split a document into translation chunks

**Level 2/5** · ~20 min · Scribe roadmap: automatic PDF translation

## Goal

An LLM can only translate so much text per call. Write `chunkDocument(text, maxChars)`: it returns chunks of at most `maxChars` characters, cut at **natural boundaries**, in order, losing nothing.

```ts
chunkDocument('Article 1.\n\nArticle 2. Le contrat...', 500);
// → ['Article 1.\n\nArticle 2. Le contrat...']
```

Rules, from best cut to worst:
1. **Paragraphs** (separated by a blank line) are packed together, joined with `\n\n`, while the chunk stays ≤ `maxChars`
2. A paragraph **too long** for one chunk is cut into **sentences** (after `.` `!` `?`), packed and joined with a space
3. A **sentence** too long is cut every `maxChars` characters (last resort)

No empty chunks. Blank text → `[]`.

## Schema

```mermaid
flowchart TB
    T["text"] --> P["split on blank lines → paragraphs"]
    P --> F{"paragraph ≤ max?"}
    F -- yes --> K["keep whole"]
    F -- no --> S["split into sentences (hard-cut the huge ones)"] --> PS["pack sentences with ' '"]
    K --> PK["pack everything with '\n\n'"]
    PS --> PK
```

## Real-life analogy

Packing books into boxes. Put whole books in a box while they fit. A book too big for any box? Split it by chapters. A chapter still too big? Cut it with scissors, last resort.

## What to build

In `starter.ts`:

- [ ] Blank text → `[]`, short text → one trimmed chunk
- [ ] Paragraphs packed together while they fit, joined with `\n\n`
- [ ] A paragraph that fits is never cut
- [ ] A long paragraph is cut at sentence ends
- [ ] A huge sentence is hard-cut; every chunk ≤ `maxChars`
- [ ] Nothing lost, nothing reordered

## Hints

<details>
<summary>Hint 1: one "pack" helper does most of the work</summary>

```ts
function pack(pieces: string[], separator: string, max: number): string[]
```

Keep a `current` string. For each piece, try `current + separator + piece`. If it fits, keep it. If not, push `current` and start again with `piece`.
</details>

<details>
<summary>Hint 2: splitting</summary>

```ts
text.split(/\n\s*\n/)            // paragraphs
paragraph.split(/(?<=[.!?])\s+/) // sentences, punctuation kept
```

Trim, and filter out empty strings.
</details>

<details>
<summary>Hint 3: the hard cut</summary>

```ts
const parts = [];
for (let i = 0; i < sentence.length; i += max) parts.push(sentence.slice(i, i + max));
```
</details>

## Common mistakes

**Off by one on the separator.** `current.length + piece.length <= max` forgets the 2 characters of `\n\n`. Measure the joined string.

**Pushing an empty `current`** on the first piece. Check `if (current)` before pushing.

**Interview talking point:** real systems count **tokens**, not characters, and add an overlap between chunks so the model keeps context. Say it, then keep characters for the kata.
