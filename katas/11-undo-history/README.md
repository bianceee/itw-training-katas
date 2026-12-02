# Kata 11 · Annuler / rétablir dans l'éditeur

**Niveau 4/5** · ~25 min · JavaScript · Contexte : l'outil de rédaction de contrats

## Objectif

Dans l'éditeur, Ctrl+Z doit annuler **un mot**, pas une lettre. Écris `createHistory(initial, options)` : un historique avec annuler, rétablir, et le regroupement de la frappe rapide.

```js
const history = createHistory('', { groupMs: 1000, limit: 100 });

history.push('L');      // t = 0 ms
history.push('Le');     // t = 200 ms → regroupé avec 'L' (une seule étape)
history.undo();         // → ''
history.redo();         // → 'Le'
history.current;        // 'Le'
history.canUndo;        // true
history.canRedo;        // false
```

| Membre | Rôle |
|---|---|
| `current` | l'état affiché |
| `canUndo` / `canRedo` | booléens, pour griser les boutons |
| `push(value)` | nouvel état |
| `undo()` / `redo()` | se déplacent, **renvoient** `current` ; ne font rien au bout |

## Schéma

```
states : [ ''  , 'Le' , 'Le bail' ]
                          ▲ index

undo  → index - 1         redo → index + 1
push après un undo → on coupe tout ce qui est après index, puis on ajoute

Regroupement (groupMs = 1000) :
t=0     push('L')     → nouvelle étape
t=200   push('Le')    → remplace 'L'   (< 1000 ms depuis le dernier push)
t=2000  push('Le b')  → nouvelle étape (> 1000 ms)
undo() puis push()    → TOUJOURS une nouvelle étape
```

## Analogie

Un carnet de brouillons. Tant que tu écris d'un trait, tu restes sur la même page. Tu fais une pause : nouvelle page. Tu reviens deux pages en arrière et tu écris : les pages suivantes sont arrachées.

## À construire

Dans `starter.js` :

- [ ] `push`, `undo`, `redo`, `current`, `canUndo`, `canRedo` ; `undo`/`redo` au bout ne font rien
- [ ] `push` après un `undo` efface le futur (plus de `redo` possible)
- [ ] `push` d'une valeur identique à `current` est ignoré
- [ ] Un `push` à moins de `groupMs` du `push` précédent **remplace** l'état courant (une seule étape)
- [ ] Après un `undo` ou un `redo`, le `push` suivant n'est **jamais** regroupé
- [ ] `limit` : au maximum `limit` états gardés, les plus anciens sont oubliés

L'heure vient de `Date.now()`.

## Indices

<details>
<summary>Indice 1 : la forme des données</summary>

```js
let states = [initial];
let index = 0;
let lastPushAt = -Infinity;
```

`current` est `states[index]`. Utilise des getters : `get current() { return states[index]; }`.
</details>

<details>
<summary>Indice 2 : push en 4 lignes</summary>

1. Couper le futur : `states = states.slice(0, index + 1)`
2. Regroupé ? remplacer `states[index]`. Sinon, `states.push(value)`
3. Appliquer la limite : `states = states.slice(-limit)`
4. `index = states.length - 1`, `lastPushAt = Date.now()`
</details>

<details>
<summary>Indice 3 : casser le regroupement</summary>

Dans `undo` et `redo`, remets `lastPushAt = -Infinity`. Le prochain `push` sera forcément une nouvelle étape.
</details>

## Erreurs fréquentes

**Regrouper juste après un `undo`.** Le `push` remplace l'état vers lequel on vient de revenir : il disparaît de l'historique.

**Oublier de couper le futur.** `redo` ramène alors un texte qui n'a plus de sens.

**Mesurer le regroupement depuis le premier `push` du groupe.** La règle ici : depuis le **précédent** `push`. Taper sans pause fait une seule étape.
