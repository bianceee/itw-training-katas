import { beforeEach, describe, test, vi } from 'vitest';
import { act, renderHook } from '../_shared/react.js';
import { must } from '../_shared/must.js';
import { useSearch } from './starter.jsx';

function setup(initial = '') {
  const calls = [];
  const search = vi.fn((query, signal) => new Promise((resolve, reject) => calls.push({ query, signal, resolve, reject })));
  const hook = renderHook((props) => useSearch(props.query, search, 300), { initialProps: { query: initial } });
  return { calls, search, ...hook };
}

const wait = (ms) => act(() => vi.advanceTimersByTime(ms));
const settle = (fn) => act(async () => fn());
const show = (value) => JSON.stringify(value);

beforeEach(() => vi.useFakeTimers());

describe('useSearch', () => {
  test('requête vide → pas d’appel, idle', () => {
    const { result, rerender, search } = setup('');
    rerender({ query: '   ' });
    wait(1000);
    must(search.mock.calls.length === 0, `Requête vide ou "   " : search a été appelée ${search.mock.calls.length} fois. Attendu 0.`);
    must(result.current.status === 'idle', `Requête vide : status ${show(result.current.status)}. Attendu "idle".`);
    must(Array.isArray(result.current.results) && result.current.results.length === 0, `Requête vide : results ${show(result.current.results)}. Attendu [].`);
  });

  test('frappe rapide → un seul appel, requête nettoyée', () => {
    const { rerender, search } = setup('');
    for (const query of ['b', 'ba', 'bai', ' bail ']) {
      rerender({ query });
      wait(100);
    }
    must(search.mock.calls.length === 0, `L'utilisatrice tape encore, mais search a déjà été appelée ${search.mock.calls.length} fois. Attends ${300} ms de calme (debounce).`);
    wait(300);
    const queries = search.mock.calls.map((call) => call[0]);
    must(queries.length === 1 && queries[0] === 'bail', `Après 300 ms de calme : appels ${show(queries)}. Attendu un seul appel avec "bail" (trim).`);
  });

  test('loading, puis success avec les résultats', async () => {
    const { result, rerender, calls } = setup('');
    rerender({ query: 'bail' });
    wait(300);
    must(calls.length === 1, `Après 300 ms, search doit avoir été appelée 1 fois, reçu ${calls.length} appels.`);
    must(result.current.status === 'loading', `Pendant l'appel : status ${show(result.current.status)}. Attendu "loading".`);
    await settle(() => calls[0].resolve(['Cass. 3e civ., 2019']));
    must(result.current.status === 'success', `Après la réponse : status ${show(result.current.status)}. Attendu "success".`);
    must(show(result.current.results) === show(['Cass. 3e civ., 2019']), `results = ${show(result.current.results)}. Attendu la réponse du serveur.`);
  });

  test('échec → error', async () => {
    const { result, rerender, calls } = setup('');
    rerender({ query: 'bail' });
    wait(300);
    must(calls.length === 1, `Après 300 ms, search doit avoir été appelée 1 fois, reçu ${calls.length} appels.`);
    await settle(() => calls[0].reject(new Error('500')));
    must(result.current.status === 'error', `Après un échec : status ${show(result.current.status)}. Attendu "error". Ajoute un .catch.`);
    must(result.current.error?.message === '500', `error doit être l'Error reçue (message "500"), reçu ${show(result.current.error?.message ?? result.current.error)}.`);
  });

  test('nouvelle requête → l’ancienne est annulée et ignorée', async () => {
    const { result, rerender, calls } = setup('');
    rerender({ query: 'bail' });
    wait(300);
    rerender({ query: 'bail commercial' });
    must(calls[0]?.signal?.aborted === true, 'La requête "bail" doit être annulée dès que la requête change : passe un AbortSignal à search et appelle abort() dans le cleanup.');
    wait(300);
    must(calls.length === 2, `Attendu 2 appels, reçu ${calls.length}.`);
    await settle(() => calls[1].resolve(['B']));
    await settle(() => calls[0].resolve(['A (périmé)']));
    must(show(result.current.results) === show(['B']), `La réponse de "bail" est arrivée en retard et a écrasé la bonne : results = ${show(result.current.results)}. Ignore une réponse si son signal est aborted.`);
  });

  test('démontage → appel en cours annulé', () => {
    const { rerender, unmount, calls } = setup('');
    rerender({ query: 'bail' });
    wait(300);
    unmount();
    must(calls[0]?.signal?.aborted === true, 'La page de recherche est fermée pendant l’appel : son signal doit être aborted.');
  });
});
