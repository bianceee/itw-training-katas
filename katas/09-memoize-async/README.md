# Kata 09 · Mettre en cache les appels à l'API des sources

**Niveau 3/5** · ~20 min · JavaScript · Contexte : le chatbot cite des articles de loi, chaque article est demandé 10 fois

## Objectif

Le chatbot affiche des citations. Pour chaque citation, il appelle `fetchArticle(id)`. Le même article est demandé plusieurs fois, parfois **en même temps**. Écris `memoizeAsync(fn, options)` : une version de `fn` qui ne refait pas un appel déjà fait.

```js
const getArticle = memoizeAsync(fetchArticle, { ttl: 60_000 });

await getArticle('L145-9'); // réseau
await getArticle('L145-9'); // cache, fetchArticle n'est pas rappelée
```

| Option | Défaut | Rôle |
|---|---|---|
| `ttl` | `60_000` | durée de vie d'une entrée, en ms, comptée **depuis l'appel** |
| `key` | `(...args) => JSON.stringify(args)` | calcule la clé de cache à partir des arguments |

## Schéma

```
appel A ──► cache ? ── non ──► fn(...args) ──► promesse P ──► cache[clé] = { P, expiresAt }
appel B ──► cache ? ── oui ──► renvoie P (même si P n'est pas encore résolue)

P échoue ──► supprimer cache[clé]  (le prochain appel réessaie)
```

```mermaid
sequenceDiagram
    participant A as citation 1
    participant B as citation 2
    participant M as memoizeAsync
    participant S as serveur
    A->>M: get("L145-9")
    M->>S: fetchArticle("L145-9")
    B->>M: get("L145-9") (pendant l'appel)
    Note over M: même promesse, pas de 2e requête
    S-->>M: article
    M-->>A: article
    M-->>B: article
```

## Analogie

Une greffière qui note chaque demande d'archive. Si quelqu'un demande un dossier déjà parti chercher, elle dit « il arrive, je vous le donne aussi ». Si le coursier revient bredouille, elle raye la demande : la prochaine personne relancera la recherche.

## À construire

Dans `starter.js` :

- [ ] Mêmes arguments → `fn` appelée **une fois**, même résultat
- [ ] Deux appels **simultanés** (avant la réponse) → une seule requête
- [ ] Un **échec** n'est pas mis en cache : l'appel suivant rappelle `fn`
- [ ] Après `ttl` ms, l'entrée expire → nouvel appel
- [ ] Option `key` : clé personnalisée (ex. `(doc) => doc.id`)

## Indices

<details>
<summary>Indice 1 : on met en cache la promesse, pas la valeur</summary>

Si tu attends la valeur avant de remplir le cache, deux appels simultanés partent tous les deux. Stocke la promesse **tout de suite**, dans une `Map`.
</details>

<details>
<summary>Indice 2 : la forme d'une entrée</summary>

```js
cache.set(cacheKey, { promise, expiresAt: Date.now() + ttl });
```

Au moment de lire : l'entrée existe **et** `expiresAt > Date.now()`.
</details>

<details>
<summary>Indice 3 : ne pas garder un échec</summary>

Accroche un `.catch` à la promesse : il supprime l'entrée, puis **relance** l'erreur (`throw error`) pour que l'appelant la reçoive quand même.
</details>

## Erreurs fréquentes

**`await fn()` puis `cache.set`.** Le cache se remplit trop tard : les appels simultanés passent tous.

**`.catch` qui avale l'erreur.** Sans `throw error`, l'appelant reçoit `undefined` au lieu d'un échec.

**Un vieil échec qui efface une entrée récente.** Si l'entrée a expiré et a été remplacée, le `.catch` de l'ancienne promesse ne doit pas supprimer la nouvelle. Vérifie que c'est bien ta promesse avant de `delete`.
