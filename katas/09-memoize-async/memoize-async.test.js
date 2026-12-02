import { describe, test, vi } from 'vitest';
import { must } from '../_shared/must.js';
import { memoizeAsync } from './starter.js';

// Un faux serveur : chaque appel attend qu'on le résolve ou le rejette à la main.
function fakeServer() {
  const calls = [];
  const fn = vi.fn((...args) => new Promise((resolve, reject) => calls.push({ args, resolve, reject })));
  return { fn, calls };
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('memoizeAsync', () => {
  test('mêmes arguments → un seul appel, même résultat', async () => {
    const fn = vi.fn(async (id) => `produit ${id}`);
    const get = memoizeAsync(fn);
    const first = await get('sku-42');
    const second = await get('sku-42');
    must(fn.mock.calls.length === 1, `fn a été appelée ${fn.mock.calls.length} fois pour le même id. Attendu : 1 fois.`);
    must(first === 'produit sku-42' && second === first, `Résultats : ${JSON.stringify([first, second])}. Attendu deux fois "produit sku-42".`);
    await get('sku-43');
    must(fn.mock.calls.length === 2, 'Un autre id doit faire un nouvel appel.');
  });

  test('deux appels simultanés → une seule requête', async () => {
    const { fn, calls } = fakeServer();
    const get = memoizeAsync(fn);
    const first = get('sku-42');
    const second = get('sku-42');
    must(fn.mock.calls.length === 1, `Deux appels avant la réponse ont lancé ${fn.mock.calls.length} requêtes. Mets la promesse en cache tout de suite, avant qu'elle soit résolue.`);
    calls[0].resolve('produit');
    const results = await Promise.all([first, second]);
    must(results[0] === 'produit' && results[1] === 'produit', `Les deux appelants doivent recevoir "produit", reçu ${JSON.stringify(results)}.`);
  });

  test("un échec n'est pas mis en cache", async () => {
    const { fn, calls } = fakeServer();
    const get = memoizeAsync(fn);
    const first = get('sku-42');
    calls[0].reject(new Error('503'));
    let failed = false;
    await first.catch(() => (failed = true));
    must(failed, "Le premier appel a échoué côté serveur, mais l'appelant n'a pas reçu l'erreur. Relance-la dans ton .catch.");
    await flush();
    const second = get('sku-42');
    must(fn.mock.calls.length === 2, "Après un échec, l'appel suivant doit rappeler fn. Supprime l'entrée du cache quand la promesse échoue.");
    calls[1].resolve('produit');
    must((await second) === 'produit', 'Le second essai doit renvoyer "produit".');
  });

  test('après ttl ms, l’entrée expire', async () => {
    vi.useFakeTimers();
    try {
      const fn = vi.fn(async () => 'produit');
      const get = memoizeAsync(fn, { ttl: 1000 });
      await get('sku-42');
      vi.advanceTimersByTime(999);
      await get('sku-42');
      must(fn.mock.calls.length === 1, `À 999 ms l'entrée est encore valide, mais fn a été rappelée (${fn.mock.calls.length} appels).`);
      vi.advanceTimersByTime(2);
      await get('sku-42');
      must(fn.mock.calls.length === 2, `À 1001 ms (ttl 1000) l'entrée doit avoir expiré : attendu 2 appels, reçu ${fn.mock.calls.length}. Compare expiresAt à Date.now().`);
    } finally {
      vi.useRealTimers();
    }
  });

  test('option key : clé personnalisée', async () => {
    const fn = vi.fn(async (doc) => doc.id);
    const get = memoizeAsync(fn, { key: (doc) => doc.id });
    await get({ id: 7, title: 'Casque audio' });
    await get({ id: 7, title: 'Casque audio (promo)' });
    must(fn.mock.calls.length === 1, `Même id avec options.key = (doc) => doc.id, mais ${fn.mock.calls.length} appels. Utilise options.key pour calculer la clé.`);
  });
});
