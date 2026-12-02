// Kata 09 · Mettre en cache les appels à l'API des sources
// Lancer : npm run kata 09   ·   Vérifier : npm run check 09   ·   Besoin d'aide : npm run hint 09

/**
 * Renvoie une version de `fn` (qui renvoie une promesse) avec cache.
 * @template T
 * @param {(...args: any[]) => Promise<T>} fn
 * @param {{ ttl?: number, key?: (...args: any[]) => string }} [options]
 * @returns {(...args: any[]) => Promise<T>}
 */
export function memoizeAsync(fn, options = {}) {
  // Spec : README → À construire
  return (...args) => fn(...args);
}
