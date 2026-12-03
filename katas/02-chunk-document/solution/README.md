# Kata 02 · How the solution works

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

## One helper, used twice

`pack(pieces, separator, max)` is greedy: it fills the current chunk until the next piece doesn't fit.

| Level | Pieces | Separator |
|---|---|---|
| inside a long paragraph | sentences (huge ones hard-cut first) | `' '` |
| document | paragraphs and paragraph parts | `'\n\n'` |

```
[P1 30][P2 40][P3 200 → S1 S2 S3][P4 20]     max = 100
 └── chunk 1: P1\n\nP2 ──┘ └ S1 S2 ┘ └ S3\n\nP4 ┘
```

## Why each line matters

| Line | Without it |
|---|---|
| measure `joined.length` | chunks 2 chars over the limit |
| `if (current)` before push | an empty first chunk |
| `(?<=[.!?])` lookbehind | the full stop disappears from the sentence |
| hard cut | an infinite or oversized chunk on a 10 000-char table row |

## Interview talking points

- Tokens, not characters: use the model's tokenizer, keep a safety margin for the prompt and the answer (a translation is often longer than the source, French is ~15-20% longer than English).
- Overlap: repeat the last sentence of chunk N at the start of N+1 so the model keeps context, then drop it from the output.
- Keep structure: chunk on the PDF's layout blocks (headings, tables) so you can put the translation back in place.
