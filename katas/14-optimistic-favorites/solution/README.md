# Kata 14 · Solution expliquée

## Schéma

```
t=0    toggle(A)  → UI : A ★    api(A, true)  …
t=10   toggle(B)  → UI : A ★ B ★ api(B, true)  …
t=300  B OK       → rien à faire
t=600  A échoue   → UI : A ☆ B ★   ← on remet A seul, B reste
```

```mermaid
sequenceDiagram
    participant U as UI
    participant H as useFavorites
    participant S as serveur
    U->>H: toggle(A)
    H->>U: A ★ (tout de suite)
    H->>S: setFavorite(A, true)
    U->>H: toggle(B)
    H->>U: B ★
    H->>S: setFavorite(B, true)
    S-->>H: B OK
    S--xH: A échoue
    H->>U: A ☆ (B reste ★), error
```

## L'idée en une phrase

On écrit d'abord, on appelle ensuite ; en cas d'échec, on remet **un seul id** à sa valeur d'avant **ce** clic.

```
toggle(id)
  ├─ wasFavorite = favorites.has(id)
  ├─ error = null
  ├─ setOne(id, !wasFavorite)          ← UI immédiate
  └─ api.setFavorite(id, !wasFavorite)
        .catch → setOne(id, wasFavorite) + error

setOne = setFavorites(prev => new Set(prev) ± id)   ← forme fonctionnelle
```

## Points à dire en entretien

1. « Optimiste = on parie sur le succès ; 99 % des clics réussissent, l'UI ne doit pas payer pour le 1 %. »
2. « Le rollback est ciblé et fonctionnel : il part de l'état le plus récent, il ne restaure pas une photo. »
3. « Remettre la valeur d'avant ce clic, c'est juste même avec des requêtes croisées ; inverser ne l'est pas. »
4. « `new Set(previous)` : jamais de mutation, sinon React ne voit rien. »
5. React 19 a `useOptimistic` pour les actions ; ici le hook à la main montre qu'on comprend le mécanisme. En vrai : TanStack Query `onMutate` / `onError` font le même travail.
6. Limite connue : deux requêtes en vol pour le même id peuvent arriver au serveur dans le désordre. Solution sérieuse : une file par id, ou un numéro de version côté serveur.
