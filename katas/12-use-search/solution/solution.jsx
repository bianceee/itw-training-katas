// Kata 12 · Solution

import { useEffect, useRef, useState } from 'react';

const IDLE = { status: 'idle', results: [], error: null };

export function useSearch(query, search, delay = 300) {
  const [state, setState] = useState(IDLE);
  const searchRef = useRef(search);

  useEffect(() => {
    searchRef.current = search;
  });

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setState(IDLE);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => {
      setState((previous) => ({ ...previous, status: 'loading', error: null }));
      searchRef.current(trimmed, controller.signal)
        .then((results) => {
          if (!controller.signal.aborted) setState({ status: 'success', results, error: null });
        })
        .catch((error) => {
          if (!controller.signal.aborted) setState((previous) => ({ ...previous, status: 'error', error }));
        });
    }, delay);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, delay]);

  return state;
}
