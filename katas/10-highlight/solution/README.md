# Kata 10 · Solution expliquée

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

## L'idée en une phrase

Un **masque** de booléens, un par caractère : on coche chaque occurrence de chaque terme, puis on regroupe.

```
1. plier texte et requête (caractère par caractère → mêmes index)
2. pour chaque terme, pour chaque position : mask.fill(true, i, i + term.length)
3. parcourir le texte : même valeur de masque → même segment
```

## Points à dire en entretien

1. « Je sépare le calcul (segments) de l'affichage (`<mark>`) : c'est testable sans DOM et sans XSS possible. »
2. « Je plie caractère par caractère, sinon `normalize('NFD')` change la longueur et décale tous les index. »
3. « Le masque gère gratuitement les chevauchements et les zones collées : pas de tri ni de fusion d'intervalles. »
4. « `indexOf` plutôt qu'une regex : pas d'échappement à oublier. »
5. Limites : `œ`/`oe` et les ligatures ne sont pas pliés. `split('')` (et pas `[...text]`) garde les mêmes index que `text[i]`, même avec des emoji. Pour un vrai moteur : tokenisation et stemming côté serveur.
