import { useFavorites } from './starter.jsx';

const DECISIONS = [
  { id: 'd1', title: 'Cass. 3e civ., 2019 : bail commercial' },
  { id: 'd2', title: 'CA Paris, 2021 : dépôt de garantie' },
  { id: 'd3', title: 'Cass. com., 2018 : non-concurrence' },
  { id: 'd4', title: 'CE, 2020 : marché public' },
];

// Faux serveur : 600 ms, refuse toujours d4.
const api = {
  setFavorite: (id) =>
    new Promise((resolve, reject) => {
      setTimeout(() => (id === 'd4' ? reject(new Error('Le serveur a refusé « CE, 2020 ».')) : resolve()), 600);
    }),
};

export function Demo() {
  const { favorites, toggle, error } = useFavorites(['d1'], api);
  return (
    <>
      {error && <p role="alert" style={{ color: '#b91c1c' }}>{error.message}</p>}
      <ul style={{ listStyle: 'none', padding: 0 }}>
        {DECISIONS.map((decision) => (
          <li key={decision.id}>
            <button aria-pressed={favorites.has(decision.id)} aria-label={`Favori : ${decision.title}`} onClick={() => toggle(decision.id)}>
              {favorites.has(decision.id) ? '★' : '☆'}
            </button>
            {decision.title}
          </li>
        ))}
      </ul>
    </>
  );
}
