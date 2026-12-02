# Kata 12 · Solution expliquée

## L'idée en une phrase

Chaque exécution de l'effet possède **son** timer et **son** `AbortController`. Le cleanup les tue tous les deux.

```
effet(query)
  ├─ vide ? → IDLE, fin
  ├─ controller = new AbortController()
  ├─ timer 300 ms → loading → search(trimmed, signal)
  │                   .then  → si pas aborted : success
  │                   .catch → si pas aborted : error
  └─ cleanup → clearTimeout + abort   (nouvelle requête OU démontage)
```

## Points à dire en entretien

1. « Un seul objet d'état : `status`, `results` et `error` changent ensemble, pas d'état incohérent entre deux `setState`. »
2. « Le cleanup gère trois cas d'un coup : frappe rapide, nouvelle requête, démontage. »
3. « `abort()` économise le réseau ; le test `aborted` garantit l'ordre. Les deux sont nécessaires. »
4. « `search` dans une ref : un parent qui passe une fonction inline ne relance pas la recherche à chaque rendu. »
5. « Je garde les anciens résultats pendant `loading` : pas de clignotement. »
6. En vrai projet : TanStack Query fait tout ça (cache, annulation, dédoublonnage). Savoir l'écrire montre qu'on comprend ce qu'il fait.
