# Kata 09 · Solution expliquée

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
