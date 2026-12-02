// Kata 11 · Annuler / rétablir dans l'éditeur
// Lancer : npm run kata 11   ·   Vérifier : npm run check 11   ·   Besoin d'aide : npm run hint 11

/**
 * @template T
 * @param {T} initial
 * @param {{ groupMs?: number, limit?: number }} [options]
 */
export function createHistory(initial, { groupMs = 1000, limit = 100 } = {}) {
  // Spec : README → À construire
  return {
    current: initial,
    canUndo: false,
    canRedo: false,
    /** @param {T} value */
    push(value) {},
    undo() {
      return initial;
    },
    redo() {
      return initial;
    },
  };
}
