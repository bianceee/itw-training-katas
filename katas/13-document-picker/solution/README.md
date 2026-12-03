# Kata 13 · Solution expliquée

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

## L'idée en une phrase

Trois états (`text`, `open`, `activeIndex`), tout le reste est **dérivé** au rendu ; le focus ne quitte jamais l'input.

```
options  = documents filtrés par text        (dérivé)
expanded = open && options.length > 0       (dérivé)
active   = options[activeIndex]             (dérivé)

onChange → text, open = true, activeIndex = -1
↓ / ↑    → move(±1) en boucle
Entrée   → choose(active)
Échap    → open = false
clic     → choose(doc)
```

## Points à dire en entretien

1. « Je dérive `options` au rendu au lieu de le stocker : une seule source de vérité. »
2. « Motif combobox WAI-ARIA : le focus reste dans l'input, `aria-activedescendant` annonce l'option active. »
3. « `useId` donne des ids uniques même avec deux pickers sur la page, et compatibles SSR. »
4. « `preventDefault` sur ↑/↓ : sinon le curseur saute dans le champ. »
5. Pour aller plus loin : fermer au `blur` (avec `onMouseDown={e => e.preventDefault()}` sur les options pour que le clic passe), `scrollIntoView({ block: 'nearest' })` sur l'option active, surligner le texte trouvé (kata 10).
