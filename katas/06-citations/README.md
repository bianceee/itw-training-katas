# Kata 06 · Answer with citations, rendered safely

**Level 2/5** · ~20 min · Scribe roadmap: chatbot grounded in legal sources

## Goal

A lawyer can't trust an answer without its sources. The LLM returns text with markers like `[1]`. Write the `<Answer text sources />` component:

```tsx
<Answer
  text="Le préavis est de six mois [1], sauf clause contraire [2]."
  sources={[{ title: 'Code de commerce, art. L145-9', url: 'https://www.legifrance.gouv.fr/...' }, ...]}
/>
```

- `[n]` → a link `<a href={sources[n-1].url} title={sources[n-1].title}>[n]</a>`
- `[n]` with no source `n` → plain text, unchanged
- The text is **never** parsed as HTML (it comes from an LLM: treat it as untrusted)
- A source URL that isn't `http://` or `https://` (e.g. `javascript:`) → no link
- Below the answer: an `<ol aria-label="Sources">` with **only the cited** sources, in order of **first citation**, no duplicates. Nothing cited → no list

## Schema

```
"six mois [1], sauf clause [2]. Voir [1]."
   split(/(\[\d+\])/)
→ ["six mois ", "[1]", ", sauf clause ", "[2]", ". Voir ", "[1]", "."]
→  text        <a>     text              <a>     text       <a>    text
Sources: 1, 2   (first appearance, deduped)
```

## Real-life analogy

Footnotes in a law book. Every superscript number points to a footnote at the bottom. A number with no footnote is just a number. And you photocopy the page, you don't let the page rewrite your photocopier (no HTML).

## What to build

In `starter.tsx`:

- [ ] Plain text rendered as it is
- [ ] `[n]` → link with the source's `href` and `title`
- [ ] Unknown `[n]` → stays text
- [ ] HTML in the text is shown as text, never run
- [ ] `javascript:` URL → no link
- [ ] Sources list: only cited, first-citation order, no duplicates, none → no list

## Hints

<details>
<summary>Hint 1: split with a capture group</summary>

`'a [1] b'.split(/(\[\d+\])/)` → `['a ', '[1]', ' b']`. The parentheses keep the markers in the result.
</details>

<details>
<summary>Hint 2: React escapes strings for you</summary>

Return an array of strings and `<a>` elements. React renders strings as text, so `<img onerror>` stays text. Never use `dangerouslySetInnerHTML`.
</details>

<details>
<summary>Hint 3: the cited list</summary>

```ts
const cited: number[] = [];
// while mapping: if (!cited.includes(n)) cited.push(n);
```
</details>

## Common mistakes

**`dangerouslySetInnerHTML` with a regex replace.** It works in the demo and is an XSS hole: the LLM output can contain anything a document or a user injected.

**`sources[n]`.** Citations start at 1, arrays at 0.
