# Kata 15 · Tableau de produits triable

**Niveau 2/5** · ~20 min · React + TypeScript · Contexte : back-office d'une boutique

## Objectif

Le tableau affiche les produits dans l'ordre reçu. **Complète `<ProductTable products />`** : un clic sur un en-tête trie par cette colonne, un 2e clic inverse l'ordre.

```tsx
<ProductTable products={[{ id: 'p1', name: 'Vélo de ville', price: 129, stock: 3 }, …]} />
```

## Schéma

```mermaid
stateDiagram-v2
    [*] --> AucunTri
    AucunTri --> Croissant : clic colonne X
    Croissant --> Décroissant : clic même colonne
    Décroissant --> Croissant : clic même colonne
    Croissant --> Croissant : clic autre colonne Y
    Décroissant --> Croissant : clic autre colonne Y
```

```
état   : sort = null | { key: 'name' | 'price' | 'stock', direction: 'ascending' | 'descending' }
dérivé : rows = copie de products, triée selon sort   (pas de useState pour rows !)
```

## Analogie

Une pile de fiches posée sur le bureau d'une collègue. Tu ne tries **pas sa pile** : tu fais une photocopie, et tu tries la copie. Si elle ajoute une fiche, tu refais la copie.

## À construire

Dans `starter.tsx` :

- [ ] Au départ : ordre reçu, chaque `<th>` a `aria-sort="none"`
- [ ] Clic sur le bouton d'un en-tête → tri **croissant** ; ce `<th>` passe à `aria-sort="ascending"`
- [ ] 2e clic sur le même → **décroissant** (`aria-sort="descending"`)
- [ ] Clic sur une autre colonne → croissant sur celle-ci ; l'ancienne revient à `"none"`
- [ ] Prix et stock triés **comme des nombres** (9 avant 10) ; noms triés **à la française** (« casque » avant « Écouteurs » avant « Vélo »)
- [ ] La prop `products` n'est **jamais modifiée**, et un nouveau produit reçu en prop apparaît à sa place

Une flèche ▲ ▼ est un bonus : mets-la dans un `<span aria-hidden="true">`.

## Indices

<details>
<summary>Indice 1 : un seul état</summary>

```tsx
type SortKey = 'name' | 'price' | 'stock';
const [sort, setSort] = useState<{ key: SortKey; direction: 'ascending' | 'descending' } | null>(null);
```

La liste triée, elle, se calcule au rendu.
</details>

<details>
<summary>Indice 2 : trier une copie</summary>

`products.sort(...)` trie **sur place** : ça modifie la prop. Utilise `[...products].sort(...)`.
</details>

<details>
<summary>Indice 3 : comparer selon le type</summary>

Nombres : `a.price - b.price`. Texte : `a.name.localeCompare(b.name, 'fr')`. Pour l'ordre décroissant, inverse le signe du résultat.
</details>

<details>
<summary>Indice 4 : la valeur de aria-sort</summary>

`aria-sort={sort?.key === column.key ? sort.direction : 'none'}`
</details>

## Erreurs fréquentes

**`.sort()` sans comparateur.** Il compare des textes : `[10, 9, 129].sort()` donne `[10, 129, 9]`.

**`a.name < b.name`.** Les majuscules passent avant les minuscules, et « É » après « V ». `localeCompare` connaît les règles du français.

**`useState(products)` pour la liste triée.** Le state garde la 1re valeur : un produit ajouté plus tard n'apparaît jamais.

**Un `onClick` sur le `<th>`.** Un `<th>` n'est pas focusable : au clavier, impossible de trier. Mets un `<button>` dedans.
