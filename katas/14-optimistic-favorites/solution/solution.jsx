// Kata 14 · Solution

import { useState } from 'react';

export function useFavorites(initialIds, api) {
  const [favorites, setFavorites] = useState(() => new Set(initialIds));
  const [error, setError] = useState(null);

  function setOne(id, isFavorite) {
    setFavorites((previous) => {
      const next = new Set(previous);
      if (isFavorite) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  function toggle(id) {
    const wasFavorite = favorites.has(id);
    setError(null);
    setOne(id, !wasFavorite);
    api.setFavorite(id, !wasFavorite).catch((caught) => {
      setOne(id, wasFavorite);
      setError(caught);
    });
  }

  return { favorites, toggle, error };
}
