# Kata 06 · How the solution works

## Schema

```
"Abort it [1], in the cleanup [2]. See [1]."
   split(/(\[\d+\])/)
→ ["Abort it ", "[1]", ", in the cleanup ", "[2]", ". See ", "[1]", "."]
→  text        <a>     text              <a>     text       <a>    text
Sources: 1, 2   (first appearance, deduped)
```

## Split, map, let React escape

| Part | Rendered as |
|---|---|
| plain string | text (React escapes `<`, `>`, `&`) |
| `[n]`, source exists, URL is http(s) | `<a href title>[n]</a>` |
| `[n]`, no source or unsafe URL | text |

`Number(undefined)` is `NaN`, and `sources[NaN - 1]` is `undefined`: plain parts fall through to "text" with no extra `if`.

## Why each line matters

| Line | Without it |
|---|---|
| capture group in `split` | the markers vanish |
| `isSafeUrl` | `href="javascript:..."` runs code on click |
| `number - 1` | every citation points to the next source |
| `cited.includes` | a source cited twice is listed twice |

## Interview talking points

- **Grounding**: the backend sends the sources it retrieved (RAG) with stable ids; the prompt asks the model to cite them; the client only links ids that really exist. A citation to a source that wasn't retrieved is a hallucination signal worth logging.
- Evals: measure citation precision (does the cited passage support the sentence?) on a test set of real user questions.
- For streaming (kata 05), a marker can arrive in pieces (`[`, `1]`). Re-parse the full text on every chunk: it's cheap.
