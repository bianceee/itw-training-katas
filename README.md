# Interview training katas

15 timed live-coding katas to prepare for **senior frontend / fullstack interviews**, at any company: React hooks, async JavaScript, streaming chat, safe rendering, accessibility, and a NestJS-style backend.

Do them **without AI assistants**, like the real round.

## How to start

1. `npm install` (Node 20+)
2. `npm run kata 01`. The demo page opens and the checks re-run every time you save `starter.ts(x)`.
3. **Every kata has a timer.** It starts with `npm run kata`, counts toward the kata's target (top right of the page: green, amber at 75%, red over time), can be paused from the page, and stops when every check passes. Your time and grade are saved.
4. When everything is ✓: `npm run progress` for what's next.

## Commands

| Command | What it does |
|---|---|
| `npm run kata 03` | Opens kata 03 (live reload), runs its checks on save, starts the timer |
| `npm run kata 03 15` | Same, with a 15 min target instead of the kata's own (practice under pressure) |
| `npm run check 03` | Runs the checks once: ✓/✕ checklist + TypeScript |
| `npm run hint 03` | Next hint only |
| `npm run grade 03` | Score out of 10 (offline; add `OPENAI_API_KEY` to `.env` for a review) |
| `npm run reveal 03` | Shows the solution, after an "are you sure?" |
| `npm run progress` | Done / started katas, best times and grades |
| `npm run job <link>` | Prepare for a specific job offer (see below) |

## The katas

| # | Kata | Topic | Level | Timer |
|---|---|---|---|---|
| 01 | `useLocalStorage` done right (the Ecair exercise) | React foundations | 2/5 | 20 min |
| 02 | Split a document into translation chunks | PDF translation | 2/5 | 20 min |
| 03 | `useAutosave` for a document editor | Effects, debounce | 3/5 | 25 min |
| 04 | Translate chunks: max 3 at a time, with retries | PDF translation | 3/5 | 30 min |
| 05 | `useChatStream`: a streaming chatbot answer | Chatbot | 4/5 | 30 min |
| 06 | Answer with citations, rendered safely | Safe rendering | 2/5 | 20 min |
| 07 | A NestJS-style translation jobs API | NestJS backend | 3/5 | 30 min |
| 08 | **Full build:** a chat panel | Everything | 5/5 | 60 min |

### Katas en français (senior, ≤ 30 min, JavaScript et React)

| # | Kata | Langage | Niveau | Timer |
|---|---|---|---|---|
| 09 | `memoizeAsync` : cache des appels, requêtes en vol, TTL | JavaScript | 3/5 | 20 min |
| 10 | Surligner les termes recherchés (casse, accents) | JavaScript | 3/5 | 25 min |
| 11 | Annuler / rétablir avec regroupement de la frappe | JavaScript | 4/5 | 25 min |
| 12 | `useSearch` : debounce, `AbortController`, courses | React | 4/5 | 25 min |
| 13 | Sélecteur de document accessible au clavier (combobox) | React | 4/5 | 30 min |
| 14 | Favoris optimistes avec retour arrière ciblé | React | 4/5 | 25 min |
| 15 | Tableau de produits triable (`aria-sort`, tri sans muter) | React + TypeScript | 2/5 | 20 min |

Ordre conseillé : 15 → 09 → 10 → 12 → 14 → 11 → 13. Les katas 12 et 14 partent d'un code « qui marche à moitié » : on corrige, comme en revue de code.

Suggested order: 01 → 06 → 02 → 03 → 04 → 05 → 07 → 08. Each one ends with "Interview talking points" in its solution: that's what you say while you code.

## Train for a specific job offer

```bash
npm run job https://example.com/jobs/frontend-senior
```

1. Reads the offer (sites that need a login, like LinkedIn: copy the offer text into a file and run `npm run job offer.txt`).
2. Lists the topics it asks for and the katas that train them, easiest first.
3. Lists what the offer asks for that no kata covers yet.
4. Writes `offres/<name>.md` (gitignored): the plan, plus a prompt to paste into Claude to generate katas tailored to that offer.
5. With `OPENAI_API_KEY` in `.env`: also the live-coding exercises and questions this interview is likely to include.

Schemas are in each kata's `solution/README.md`, not in the statement: try first, then compare.

## Talking while you code

1. Restate the problem and the states before typing.
2. Say the data shape first.
3. Run the checks early: something working at minute 10 beats a perfect plan.
4. Stuck? Say what you'd look up, then try the simplest version.
