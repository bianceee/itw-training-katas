// Kata 10 · Surligner les termes recherchés
// Lancer : npm run kata 10   ·   Vérifier : npm run check 10   ·   Besoin d'aide : npm run hint 10

/** @typedef {{ text: string, match: boolean }} Segment */

/**
 * Découpe `text` en segments surlignés ou non, selon les termes de `query`.
 * @param {string} text
 * @param {string} query
 * @returns {Segment[]}
 */
export function highlight(text, query) {
  // Spec : README → À construire
  return [{ text, match: false }];
}
