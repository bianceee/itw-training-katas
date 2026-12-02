import { useFavorites } from './starter.jsx';

const PRODUCTS = [
  { id: 'p1', title: 'Vélo de ville' },
  { id: 'p2', title: 'Casque de vélo' },
  { id: 'p3', title: 'Antivol en U' },
  { id: 'p4', title: 'Écouteurs sans fil' },
];

// Faux serveur : 600 ms, refuse toujours p4.
const api = {
  setFavorite: (id) =>
    new Promise((resolve, reject) => {
      setTimeout(() => (id === 'p4' ? reject(new Error('Le serveur a refusé « Écouteurs sans fil ».')) : resolve()), 600);
    }),
};

export function Demo() {
  const { favorites, toggle, error } = useFavorites(['p1'], api);
  return (
    <>
      {error && <p role="alert" style={{ color: '#b91c1c' }}>{error.message}</p>}
      <ul style={{ listStyle: 'none', padding: 0 }}>
        {PRODUCTS.map((product) => (
          <li key={product.id}>
            <button aria-pressed={favorites.has(product.id)} aria-label={`Favori : ${product.title}`} onClick={() => toggle(product.id)}>
              {favorites.has(product.id) ? '★' : '☆'}
            </button>
            {product.title}
          </li>
        ))}
      </ul>
    </>
  );
}
