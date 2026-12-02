import { describe, test, vi } from 'vitest';
import { act, renderHook } from '../_shared/react.js';
import { must } from '../_shared/must.js';
import { useFavorites } from './starter.jsx';

function setup(initial = ['d1']) {
  const calls = [];
  const api = {
    setFavorite: vi.fn((id, isFavorite) => new Promise((resolve, reject) => calls.push({ id, isFavorite, resolve, reject }))),
  };
  const hook = renderHook(() => useFavorites(initial, api));
  const has = (id) => [...hook.result.current.favorites].includes(id);
  // Le résultat de toggle est ignoré : l'UI n'attend pas.
  const toggle = (id) => act(() => void hook.result.current.toggle(id));
  return { calls, api, has, toggle, ...hook };
}

const settle = (fn) => act(async () => fn());
const show = (value) => JSON.stringify(value);

describe('useFavorites', () => {
  test('toggle change l’UI tout de suite et appelle le serveur', () => {
    const { has, toggle, calls } = setup(['d1']);
    toggle('d2');
    must(has('d2'), 'Juste après toggle("d2"), d2 n’est pas encore en favori : l’UI attend le serveur. Mets à jour l’état AVANT l’appel.');
    toggle('d1');
    must(!has('d1'), 'Juste après toggle("d1"), d1 est toujours en favori.');
    const sent = calls.map((call) => [call.id, call.isFavorite]);
    must(show(sent) === show([['d2', true], ['d1', false]]), `Appels au serveur : ${show(sent)}. Attendu [["d2",true],["d1",false]].`);
  });

  test('échec → cet id revient en arrière, error est remplie', async () => {
    const { has, toggle, calls, result } = setup([]);
    toggle('d2');
    must(has('d2'), 'Juste après toggle("d2"), d2 doit être ★ (optimiste), avant la réponse du serveur.');
    await settle(() => calls[0].reject(new Error('réseau')));
    must(!has('d2'), 'Le serveur a refusé : d2 doit redevenir ☆.');
    must(result.current.error?.message === 'réseau', `error doit être l'Error reçue (message "réseau"), reçu ${show(result.current.error?.message ?? result.current.error)}.`);
  });

  test('un nouveau toggle remet error à null', async () => {
    const { toggle, calls, result } = setup([]);
    toggle('d2');
    await settle(() => calls[0].reject(new Error('réseau')));
    toggle('d3');
    must(result.current.error === null, `Nouveau clic après une erreur : error = ${show(result.current.error?.message ?? result.current.error)}. Attendu null.`);
  });

  test('les autres changements sont gardés', async () => {
    const { has, toggle, calls } = setup([]);
    toggle('A');
    toggle('B');
    must(calls.length === 2, `Deux clics → 2 appels serveur, reçu ${calls.length}.`);
    must(has('A') && has('B'), 'Juste après les deux clics, A et B doivent être ★ (optimiste).');
    await settle(() => calls[1].resolve());
    await settle(() => calls[0].reject(new Error('réseau')));
    must(!has('A'), 'A a échoué : il doit redevenir ☆.');
    must(has('B'), 'B a réussi, mais le retour arrière de A l’a aussi effacé. Ne remets que A (forme fonctionnelle de setState).');
  });

  test('double clic : le 1er appel échoue, l’état du 2e clic reste', async () => {
    const { has, toggle, calls } = setup([]);
    toggle('C');
    toggle('C');
    must(!has('C') && calls.length === 2, `Deux clics sur C : C doit être ☆ et 2 appels partis (reçu ${calls.length}).`);
    await settle(() => calls[0].reject(new Error('réseau')));
    must(!has('C'), 'Le 1er appel (☆→★) a échoué pendant que le 2e (★→☆) est en route : C doit rester ☆. Remets la valeur d’avant CE clic, n’inverse pas.');
  });
});
