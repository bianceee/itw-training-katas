# Kata 15 · Solution expliquée

## L'idée en une phrase

Un seul état (`sort`) ; la liste triée est **dérivée** au rendu, à partir d'une **copie** de la prop.

```
clic(X) : sort = (même colonne et croissant) ? X décroissant : X croissant
rendu   : rows = sort ? [...products].sort(comparer selon X, signe selon direction) : products
th      : aria-sort = sort.key === X ? sort.direction : 'none'
```

## Points à dire en entretien

1. « Je ne stocke pas la liste triée : une seule source de vérité, et un produit ajouté apparaît tout seul. »
2. « `Array.prototype.sort` trie sur place, donc je copie avant : on ne mute jamais une prop. »
3. « Comparateur par type : soustraction pour les nombres, `localeCompare('fr')` pour le texte (accents, casse). »
4. « Un `<button>` dans le `<th>` pour le clavier, et `aria-sort` pour le lecteur d'écran. La flèche est en `aria-hidden`. »
5. Pour aller plus loin : `useMemo` si la liste fait des milliers de lignes (à mesurer d'abord), un 3e clic qui revient à l'ordre reçu, un type générique `SortableTable<T>` avec des colonnes en props.
