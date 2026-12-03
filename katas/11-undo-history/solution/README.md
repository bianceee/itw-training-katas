# Kata 11 · Solution expliquée

## Schéma

```
states : [ ''  , 'Bo' , 'Bonjour' ]
                          ▲ index

undo  → index - 1         redo → index + 1
push après un undo → on coupe tout ce qui est après index, puis on ajoute

Regroupement (groupMs = 1000) :
t=0     push('B')     → nouvelle étape
t=200   push('Bo')    → remplace 'B'   (< 1000 ms depuis le dernier push)
t=2000  push('Bon')  → nouvelle étape (> 1000 ms)
undo() puis push()    → TOUJOURS une nouvelle étape
```

## L'idée en une phrase

Un tableau d'états et un curseur. `push` coupe le futur, puis ajoute ou remplace (regroupement).

```
push(v)
  ├─ v === current ? → rien
  ├─ couper : states.slice(0, index + 1)
  ├─ moins de groupMs depuis le dernier push → remplacer states[index]
  │  sinon                                  → ajouter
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
