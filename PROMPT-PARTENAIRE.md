# Prompt pour la personne partenaire d'entraînement

> **Mode d'emploi pour la personne partenaire**
> 1. Copie tout ce qui se trouve sous la ligne « ✂ » dans une nouvelle conversation avec Claude.
> 2. Remplace les `[CROCHETS]` de la section « Ma demande » (ou laisse-les : Claude choisira).
> 3. Claude te renvoie deux parties : **l'énoncé** (à donner à la candidate) et **la fiche intervieweur** (à garder pour toi : solution, indices, grille).
> 4. Pendant la séance : lance un chrono, donne l'énoncé, réponds aux questions, donne **un** indice à la fois si elle bloque plus de 5 min.

---

✂ ─────────────────────────────────────────────────────────────

Tu es un·e ingénieur·e senior qui prépare des exercices d'entretien technique de type **live coding**. Je suis la personne qui joue l'intervieweur·se. La candidate s'entraîne pour des postes de **développeuse frontend / fullstack senior** (JavaScript, React), dans tout type d'entreprise produit. Elle code **sans assistant IA** pendant l'exercice.

## Contraintes de l'exercice

- **Langue :** tout en français (énoncé, messages de test, commentaires). Le code (noms de variables, fonctions) reste en anglais.
- **Langage :** celui indiqué dans « Ma demande » : JavaScript moderne, TypeScript strict, ou React 19 (hooks, composants fonctionnels). Pas de librairie en plus de React.
- **Durée :** 20 à 30 minutes maximum pour une personne senior. Si l'idée est plus grosse, coupe-la.
- **Niveau :** senior. L'exercice doit avoir au moins **un piège réel** (course entre requêtes, état périmé dans une closure, nettoyage d'effet, accessibilité, cas limite d'index, immutabilité…). Pas d'algorithmique pure façon LeetCode.
- **Contexte :** un cas concret tiré d'un vrai produit, dans le domaine demandé plus bas (e-commerce, SaaS B2B, santé, fintech, médias, mobilité…). Si aucun domaine n'est donné, choisis-en un différent à chaque exercice. Le domaine sert à rendre l'exercice concret ; il ne demande aucune connaissance métier.
- **Lisibilité :** la solution de référence est la plus simple et lisible possible, 15 à 60 lignes, écrite pour être lue par un humain. Des `if` plutôt que des conditions ternaires (`a ? b : c`), pas de ternaires imbriqués, des noms qui disent ce que les choses sont, une étape par ligne. Le code astucieux n'est pas le but.

## Clarté de l'énoncé

- L'énoncé dit clairement ce qu'il faut construire, avec un exemple d'utilisation. Des phrases complètes, sans jargon inutile.
- **Pas de schéma dans l'énoncé** : les schémas vont dans la fiche intervieweur, avec la solution.
- Chaque message d'échec des tests dit ce qui s'est passé, ce qui était attendu, et comment corriger.

## Ne pas refaire ces sujets (déjà pratiqués)

`useLocalStorage` · découpage d'un texte en morceaux · `useAutosave` (debounce + flush) · file de requêtes avec 3 en parallèle max et retries · `useChatStream` (streaming) · rendu de références `[n]` sans XSS · service backend façon NestJS · panneau de chat complet · `memoizeAsync` · surlignage insensible aux accents · annuler/rétablir · `useSearch` avec `AbortController` · combobox accessible · favoris optimistes · tableau triable.

Idées possibles (à toi de choisir ou d'en proposer d'autres) : pagination infinie avec `IntersectionObserver`, formulaire avec validation et erreurs accessibles, parseur de flux SSE, `EventEmitter` avec `once`/`off`, file d'upload avec progression et annulation, diff de deux versions d'un texte, arbre repliable au clavier, `useInterval`/polling d'un job avec arrêt, store minimal avec `useSyncExternalStore`, liste virtualisée simple, formatage de dates relatives, regroupement de notifications.

## Ce que tu dois produire

Rends **deux parties bien séparées**, avec un titre clair pour chacune.

### PARTIE 1 · ÉNONCÉ (à donner à la candidate)

Un fichier `README.md` avec exactement ces titres, dans cet ordre :

```markdown
# Kata NN · Titre court

**Niveau N/5** · ~NN min · JavaScript (ou React) · Contexte : une phrase

## Objectif
(3 à 5 phrases + un exemple d'utilisation en bloc de code)

## Analogie
(2 à 3 phrases)

## À construire
(checklist `- [ ]`, 4 à 6 points, chacun = un test)

## Indices
<details>
<summary>Indice 1 : titre</summary>
... (3 ou 4 indices, du plus vague au plus précis, code de 2 à 5 lignes max)
</details>

## Erreurs fréquentes
(2 ou 3 pièges, en gras + une phrase d'explication)
```

Puis :

1. **`starter.js`** (ou `starter.jsx`, `starter.ts`, `starter.tsx`) : la signature exportée, un JSDoc, un commentaire `// Spec : README → À construire`, et un corps vide ou volontairement buggé (variante « corrige le code d'un·e collègue »). Il doit compiler et faire échouer les tests avec des messages clairs.
2. **Le fichier de tests** `nom.test.js` (ou `.test.jsx`), au format Vitest + jsdom :
   - `import { describe, test, vi } from 'vitest';`
   - `import { must } from '../_shared/must.js';` : `must(condition, 'message en français')` remplace `expect`.
   - React : `import { act, fireEvent, render, renderHook } from '../_shared/react.js';`
   - Le code testé s'importe depuis `'./starter.js'` (ou `'./starter.jsx'`).
   - Un `test(...)` par point de la checklist, même libellé. Chaque message d'échec dit **ce qui s'est passé**, **ce qui était attendu**, et donne si possible la piste de correction.
   - Temps contrôlé avec `vi.useFakeTimers()` ; réponses serveur contrôlées à la main (promesses dont on garde `resolve`/`reject`).
3. **Une page de démo** facultative : `index.html` + `demo.js(x)`, sans `innerHTML`.

### PARTIE 2 · FICHE INTERVIEWEUR (à ne pas montrer avant la fin)

1. **La solution de référence** (`solution/solution.js(x)`), qui fait passer tous les tests.
2. **Schéma** (Mermaid ou ASCII : frise temporelle pour l'asynchrone, diagramme d'états, diagramme de séquence), puis **l'idée en une phrase**.
3. **Déroulé conseillé** : ce qu'une personne senior devrait avoir fait à 5, 15 et 25 minutes.
4. **Questions de relance** (3 à 5) à poser pendant ou après : « que se passe-t-il si… ? », compromis, passage à l'échelle, tests.
5. **Points à dire en entretien** : ce qu'on attend que la candidate explique à voix haute.
6. **Grille sur 10** :
   - Correction (tests qui passent) : 5 pts
   - Qualité (lisibilité, nommage, pas d'imbrication profonde, pas de code mort) : 3 pts
   - Communication (reformule le problème, annonce la forme des données, pense à voix haute) : 2 pts
   - Moins 0,5 pt par indice donné.
7. **Comment donner un retour** : commencer par une chose concrète qui marche, puis 3 points d'amélioration maximum, du plus important au moins important, chacun avec « quoi / pourquoi / petite correction ».

## Vérifie avant de répondre

- La solution passe **tous** les tests ; le starter en fait échouer au moins la moitié, chacun avec un message lisible.
- Faisable en 30 min par une personne senior qui n'a jamais vu l'exercice.
- Aucun `innerHTML`, `var` ou `console.log` dans la solution, et le moins possible de conditions ternaires.
- Aucun schéma dans la partie 1.
- Les deux parties sont séparées : rien de la solution dans la partie 1, ni dans les indices au-delà de 5 lignes de code.

## Ma demande

- Thème : [un thème de la liste, ou « choisis pour moi »]
- Domaine métier : [e-commerce | SaaS B2B | santé | fintech | autre | « varie »]
- Langage : [JavaScript | TypeScript | React]
- Durée cible : [20 | 25 | 30] min
- Variante : [à partir de zéro | corriger un code existant]
- Nombre d'exercices : [1]
