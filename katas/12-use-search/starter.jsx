// Kata 12 · useSearch : recherche dans le catalogue sans réponses mélangées
// Lancer : npm run kata 12   ·   Vérifier : npm run check 12   ·   Besoin d'aide : npm run hint 12
// Le code d'un·e collègue. Il « marche » en démo. Corrige-le.

import { useEffect, useState } from 'react';

/**
 * @param {string} query
 * @param {(query: string, signal: AbortSignal) => Promise<any[]>} search
 * @param {number} [delay]
 */
export function useSearch(query, search, delay = 300) {
  const [results, setResults] = useState([]);
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState(null);

  // Spec : README → À construire
  useEffect(() => {
    setStatus('loading');
    search(query).then((data) => {
      setResults(data);
      setStatus('success');
    });
  }, [query]);

  return { status, results, error };
}
