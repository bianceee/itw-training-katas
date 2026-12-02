# Kata 13 · Sélecteur de document accessible au clavier

**Niveau 4/5** · ~30 min · React · Contexte : choisir un fichier à partager, sans souris

## Objectif

Beaucoup de gens travaillent au clavier ou avec un lecteur d'écran. Construis `<DocumentPicker documents onSelect />` : un champ qui filtre une liste, navigable avec les flèches, conforme au motif **combobox** (ARIA).

```jsx
<DocumentPicker
  documents={[{ id: 'd1', title: 'Plan de lancement — Q3' }, …]}
  onSelect={(doc) => shareFile(doc.id)}
/>
```

Le HTML attendu (les tests le lisent) :

```html
<input role="combobox" aria-expanded="true" aria-controls="ID_LISTE"
       aria-activedescendant="ID_OPTION_ACTIVE" />
<ul role="listbox" id="ID_LISTE">
  <li role="option" id="ID_OPTION" aria-selected="false">Plan de lancement — Q3</li>
  <li role="option" id="ID_OPTION_ACTIVE" aria-selected="true">Révision du plan</li>
</ul>
```

## Schéma

```mermaid
stateDiagram-v2
    [*] --> Fermé
    Fermé --> Ouvert : taper / ↓ / ↑
    Ouvert --> Ouvert : ↓ ↑ (option active, boucle)
    Ouvert --> Fermé : Entrée sur une option → onSelect
    Ouvert --> Fermé : clic sur une option → onSelect
    Ouvert --> Fermé : Échap
```

```
état : text, open, activeIndex (-1 = aucune)
dérivé (pas de state !) : options = documents filtrés par text
                          expanded = open && options.length > 0
```

## Analogie

Un ascenseur. Le texte choisit l'immeuble (le filtre). Les flèches déplacent la cabine d'étage en étage ; en haut, on repart en bas. Entrée ouvre les portes. Échap : on descend sans s'arrêter.

## À construire

Dans `starter.jsx` :

- [ ] Taper filtre les titres (insensible à la casse) et ouvre la liste ; `aria-expanded` suit
- [ ] ↓ / ↑ déplacent l'option active, en **boucle** ; `aria-activedescendant` et `aria-selected="true"` suivent
- [ ] Taper remet l'option active à « aucune »
- [ ] Entrée sur l'option active → `onSelect(doc)`, le champ prend son titre, la liste se ferme
- [ ] Échap ferme la liste, le texte ne change pas
- [ ] Clic sur une option → même chose qu'Entrée

Le focus reste **dans le champ** : on ne déplace jamais le focus vers les `<li>`.

## Indices

<details>
<summary>Indice 1 : trois états, le reste est dérivé</summary>

```jsx
const [text, setText] = useState('');
const [open, setOpen] = useState(false);
const [activeIndex, setActiveIndex] = useState(-1);
const options = documents.filter((doc) => doc.title.toLowerCase().includes(text.trim().toLowerCase()));
```

Ne mets pas `options` dans un `useState` : il serait vite désynchronisé.
</details>

<details>
<summary>Indice 2 : des ids stables</summary>

`const listId = useId();` puis l'id d'une option : `` `${listId}-${doc.id}` ``.
</details>

<details>
<summary>Indice 3 : la boucle des flèches</summary>

```js
const next = activeIndex === -1 ? (step === 1 ? 0 : count - 1) : (activeIndex + step + count) % count;
```

Pense à `event.preventDefault()` : sinon ↑ déplace le curseur au début du champ.
</details>

<details>
<summary>Indice 4 : une seule fonction pour choisir</summary>

`choose(doc)` : `onSelect(doc)`, `setText(doc.title)`, `setOpen(false)`, `setActiveIndex(-1)`. Entrée et clic l'appellent tous les deux.
</details>

## Erreurs fréquentes

**Déplacer le focus sur les `<li>`.** Le motif combobox garde le focus dans l'input ; `aria-activedescendant` dit au lecteur d'écran quelle option est active.

**`aria-expanded={open}` alors que la liste est vide.** Le lecteur d'écran annonce une liste qui n'existe pas. Utilise `open && options.length > 0`.

**Garder `activeIndex` après un nouveau filtre.** L'index pointe alors sur un autre document : Entrée choisit le mauvais fichier.
