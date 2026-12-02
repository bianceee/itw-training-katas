# Kata 11 · Solution expliquée

## L'idée en une phrase

Un tableau d'états et un curseur. `push` coupe le futur, puis ajoute ou remplace (regroupement).

```
push(v)
  ├─ v === current ? → rien
  ├─ couper : states.slice(0, index + 1)
  ├─ < groupMs depuis le dernier push ? remplacer states[index] : ajouter
  ├─ limite : states.slice(-limit)
  └─ index = dernier, lastPushAt = now

undo / redo → bouger index, lastPushAt = -Infinity (casse le regroupement)
```

## Points à dire en entretien

1. « Un tableau + un index plutôt que deux piles : moins de cas à gérer. »
2. « Les getters gardent l'état privé dans la closure : personne ne peut écrire `history.current = …`. »
3. « Regrouper juste après un `undo` écraserait l'état vers lequel on revient : je remets `lastPushAt` à `-Infinity`. »
4. « La limite borne la mémoire : un document de 50 pages × 10 000 frappes, ça compte. »
5. Pour aller plus loin : stocker des diffs plutôt que des textes entiers ; mémoriser la position du curseur avec chaque état.
