# Kata 10 · Surligner les termes recherchés

**Niveau 3/5** · ~25 min · JavaScript · Contexte : recherche dans un article du centre d'aide

## Objectif

Une personne cherche « reglages compte » dans un article d'aide. Il faut surligner « Réglages » et « compte », **sans toucher au texte d'origine**. Écris `highlight(text, query)` : il découpe le texte en segments.

```js
highlight('Les Réglages du compte', 'compte reglages');
// [
//   { text: 'Les ', match: false },
//   { text: 'Réglages', match: true },
//   { text: ' du ', match: false },
//   { text: 'compte', match: true },
// ]
```

Pas de HTML ici : le composant qui affiche les `<mark>` viendra après. Une fonction pure, facile à tester.

## Schéma

```
texte    L e s   R é g l a g e s   d u   c o m p t e
plié     l e s   r e g l a g e s   d u   c o m p t e   ← même longueur, mêmes index
masque   . . . . ■ ■ ■ ■ ■ ■ ■ ■ . . . . ■ ■ ■ ■ ■ ■
segments [Les ][Réglages][ du ][compte]
```

1. **Plier** texte et requête : minuscules, sans accents, **caractère par caractère** (les index restent alignés).
2. Pour chaque terme : trouver toutes ses positions, cocher le **masque**.
3. Regrouper les caractères voisins qui ont la même valeur dans le masque.

## Analogie

Tu poses un calque sur la page. Avec un feutre, tu colories chaque mot trouvé. Deux coups de feutre qui se touchent font une seule tache. À la fin, tu lis la page originale à travers le calque.

## À construire

Dans `starter.js` :

- [ ] Requête vide (ou que des espaces) → un seul segment non surligné (texte vide → `[]`)
- [ ] Insensible à la casse : `compte` trouve `Compte`
- [ ] Insensible aux accents, dans les deux sens : `preferences` trouve `préférences`, `réglages` trouve `reglages`
- [ ] Plusieurs termes séparés par des espaces, dans n'importe quel ordre
- [ ] Les zones qui se chevauchent ou se touchent fusionnent en **un** segment
- [ ] Caractères spéciaux (`(b)`, `v2.1-beta.`) cherchés tels quels ; aucun segment vide ; les segments recollés redonnent le texte

## Indices

<details>
<summary>Indice 1 : plier un caractère</summary>

```js
const fold = (char) => char.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
```

`'é'.normalize('NFD')` donne `'e'` + un accent séparé. `\p{M}` enlève l'accent.
</details>

<details>
<summary>Indice 2 : pourquoi caractère par caractère ?</summary>

`'réglages'.normalize('NFD')` fait **9** caractères au lieu de 8. Les index ne correspondent plus au texte d'origine. Plie chaque caractère séparément, puis `join('')` : même longueur.
</details>

<details>
<summary>Indice 3 : toutes les positions d'un terme</summary>

```js
let index = folded.indexOf(term);
while (index !== -1) {
  // cocher mask[index] … mask[index + term.length - 1]
  index = folded.indexOf(term, index + 1);
}
```

`indexOf` ne connaît pas les regex : pas besoin d'échapper `(` ou `.`.
</details>

<details>
<summary>Indice 4 : du masque aux segments</summary>

Parcours le texte. Si `mask[i]` est le même que pour le segment en cours, ajoute le caractère. Sinon, commence un nouveau segment.
</details>

## Erreurs fréquentes

**`new RegExp(query)` sans échapper.** `(b)` devient un groupe, `.` attrape tout. `indexOf` évite le problème.

**Normaliser tout le texte d'un coup.** La longueur change, tous les index après le premier accent sont décalés.

**Boucler terme par terme en découpant le texte.** Les chevauchements (« paie » dans « paiement ») donnent des segments en double. Le masque règle ça.
