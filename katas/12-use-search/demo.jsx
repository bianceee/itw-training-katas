import { useState } from 'react';
import { useSearch } from './starter.jsx';

const PRODUCTS = [
  'Vélo de ville, 7 vitesses',
  'Vélo électrique pliant',
  'Casque de vélo, taille M',
  'Vélo électrique tout-terrain',
  'Antivol en U',
];

const log = [];
const fold = (text) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

// Faux serveur : plus la requête est courte, plus il est lent (pour provoquer des courses).
function searchProducts(query, signal) {
  log.unshift(`réseau → "${query}"`);
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      if (query.includes('erreur')) reject(new Error('500'));
      else resolve(PRODUCTS.filter((title) => fold(title).includes(fold(query))));
    }, Math.max(200, 1500 - query.length * 100));
    signal?.addEventListener('abort', () => {
      clearTimeout(timer);
      log.unshift(`annulé → "${query}"`);
    });
  });
}

export function Demo() {
  const [query, setQuery] = useState('');
  const { status, results, error } = useSearch(query, (q, signal) => searchProducts(q, signal), 300);
  return (
    <>
      <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Rechercher un produit" style={{ width: '100%' }} />
      <p className="stats">
        status : <strong>{status}</strong> {error && `· ${error.message}`}
      </p>
      <ul>
        {results.map((title) => (
          <li key={title}>{title}</li>
        ))}
      </ul>
      <h2>Journal</h2>
      <pre>{log.slice(0, 8).join('\n')}</pre>
    </>
  );
}
