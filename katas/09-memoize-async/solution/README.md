# Kata 09 · Solution expliquée

## Schéma

```
appel A ──► cache ? ── non ──► fn(...args) ──► promesse P ──► cache[clé] = { P, expiresAt }
appel B ──► cache ? ── oui ──► renvoie P (même si P n'est pas encore résolue)

P échoue ──► supprimer cache[clé]  (le prochain appel réessaie)
```

```mermaid
sequenceDiagram
    participant A as carte 1
    participant B as carte 2
    participant M as memoizeAsync
    participant S as serveur
    A->>M: get("sku-42")
    M->>S: fetchProduct("sku-42")
    B->>M: get("sku-42") (pendant l'appel)
    Note over M: même promesse, pas de 2e requête
    S-->>M: produit
    M-->>A: produit
    M-->>B: produit
```

## L'idée en une phrase

On met en cache **la promesse** dès l'appel, avec une date d'expiration. Si elle échoue, on l'enlève.

```
Map<clé, { promise, expiresAt }>

get(args)
  ├─ entrée valide ? ──► renvoyer entry.promise
  └─ sinon ──► promise = fn(args).catch(supprimer si c'est la mienne ; relancer)
              cache.set(clé, { promise, expiresAt: now + ttl })
```

## Points à dire en entretien

1. « Je stocke la promesse, pas la valeur : ça déduplique les requêtes en vol gratuitement. »
2. « Un échec ne doit pas être mis en cache, sinon une panne de 2 secondes casse la page pendant une minute. »
3. « Le `.catch` relance l'erreur : le cache est transparent pour l'appelant. »
4. « Je vérifie `cache.get(clé)?.promise === promise` avant de supprimer : une vieille requête ne doit pas effacer une plus récente. »
5. Pour aller plus loin : limite de taille (LRU, la `Map` garde l'ordre d'insertion), `stale-while-revalidate`, annulation avec `AbortSignal`.
