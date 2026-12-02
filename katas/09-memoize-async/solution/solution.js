// Kata 09 · Solution

const byJson = (...args) => JSON.stringify(args);

export function memoizeAsync(fn, { ttl = 60_000, key = byJson } = {}) {
  const cache = new Map();

  return function memoized(...args) {
    const cacheKey = key(...args);
    const entry = cache.get(cacheKey);
    if (entry && entry.expiresAt > Date.now()) return entry.promise;

    const promise = fn(...args).catch((error) => {
      // N'efface que notre entrée : une plus récente a pu la remplacer.
      if (cache.get(cacheKey)?.promise === promise) cache.delete(cacheKey);
      throw error;
    });
    cache.set(cacheKey, { promise, expiresAt: Date.now() + ttl });
    return promise;
  };
}
