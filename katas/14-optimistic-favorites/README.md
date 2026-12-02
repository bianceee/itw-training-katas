# Kata 14 · Favoris optimistes, avec retour arrière ciblé

**Niveau 4/5** · ~25 min · React · Contexte : épingler des décisions dans un dossier

## Objectif

Cliquer sur ☆ met 600 ms à réagir : le hook attend le serveur. **Corrige `useFavorites(initialIds, api)`** pour qu'il soit optimiste : l'étoile change **tout de suite**, et revient en arrière si le serveur refuse.

```jsx
const { favorites, toggle, error } = useFavorites(['d1'], api);
favorites.has('d1');      // true  (un Set)
toggle('d2');             // ★ immédiat, puis api.setFavorite('d2', true)
// si le serveur échoue : d2 redevient ☆, error = l'Error reçue
```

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

## Analogie

Tu ranges un dossier dans l'armoire avant que la secrétaire confirme. Si elle dit non, tu ressors **ce dossier-là**. Tu ne remets pas toute l'armoire comme elle était il y a 5 minutes.

## À construire

Dans `starter.jsx` :

- [ ] `toggle(id)` change `favorites` **avant** la réponse du serveur, et appelle `api.setFavorite(id, nouvelleValeur)`
- [ ] Échec → **cet** id revient à sa valeur d'avant ; `error` contient l'`Error`
- [ ] Un `toggle` suivant remet `error` à `null`
- [ ] Les autres changements faits pendant ce temps sont **gardés** (pas de photo de tout l'état)
- [ ] Double clic rapide sur le même id, puis le 1er appel échoue → l'id reste dans l'état du **2e** clic

## Indices

<details>
<summary>Indice 1 : une fonction pour un seul id</summary>

```jsx
function setOne(id, isFavorite) {
  setFavorites((previous) => {
    const next = new Set(previous);
    isFavorite ? next.add(id) : next.delete(id);
    return next;
  });
}
```

La forme fonctionnelle part de l'état **le plus récent**, pas de celui du clic.
</details>

<details>
<summary>Indice 2 : se souvenir de la valeur d'avant</summary>

Dans `toggle` : `const wasFavorite = favorites.has(id);`. En cas d'échec : `setOne(id, wasFavorite)`.
</details>

<details>
<summary>Indice 3 : pourquoi pas `setOne(id, !favorites.has(id))` dans le catch ?</summary>

Après un double clic, « inverser » dans le catch inverse le **2e** clic. Remettre la valeur d'avant **ce** clic est toujours juste : si le 1er appel (☆→★) échoue alors que le 2e (★→☆) est en route, on remet ☆, ce que l'utilisatrice voit déjà.
</details>

## Erreurs fréquentes

**`const snapshot = favorites` puis `setFavorites(snapshot)` dans le catch.** Efface tous les clics faits pendant l'appel.

**Muter le `Set` (`favorites.add(id)`).** Même référence → React ne rerend pas. Toujours `new Set(previous)`.

**`await` avant `setFavorites`.** C'est exactement le bug de départ : l'UI attend le réseau.
