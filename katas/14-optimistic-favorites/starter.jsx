// Kata 14 · Favoris optimistes, avec retour arrière ciblé
// Lancer : npm run kata 14   ·   Vérifier : npm run check 14   ·   Besoin d'aide : npm run hint 14
// Ça marche, mais c'est lent : l'étoile attend le serveur. Rends-le optimiste.

import { useState } from 'react';

/**
 * @param {string[]} initialIds
 * @param {{ setFavorite: (id: string, isFavorite: boolean) => Promise<void> }} api
 */
export function useFavorites(initialIds, api) {
  const [favorites, setFavorites] = useState(() => new Set(initialIds));
  const [error, setError] = useState(null);

  // Spec : README → À construire
  async function toggle(id) {
    const next = new Set(favorites);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    try {
      await api.setFavorite(id, next.has(id));
      setFavorites(next);
    } catch (caught) {
      setError(caught);
    }
  }

  return { favorites, toggle, error };
}
