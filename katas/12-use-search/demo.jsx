import { useState } from 'react';
import { useSearch } from './starter.jsx';

const DECISIONS = [
  'Cass. 3e civ., 2019 : bail commercial, congé tardif',
  'CA Paris, 2021 : bail d’habitation, dépôt de garantie',
  'Cass. com., 2018 : clause de non-concurrence',
  'Cass. 3e civ., 2022 : bail commercial, révision du loyer',
  'CE, 2020 : marché public, résiliation',
];

const log = [];

// Faux serveur : plus la requête est courte, plus il est lent (pour provoquer des courses).
function searchDecisions(query, signal) {
  log.unshift(`réseau → "${query}"`);
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      if (query.includes('erreur')) reject(new Error('500'));
      else resolve(DECISIONS.filter((title) => title.toLowerCase().includes(query.toLowerCase())));
    }, Math.max(200, 1500 - query.length * 100));
    signal?.addEventListener('abort', () => {
      clearTimeout(timer);
      log.unshift(`annulé → "${query}"`);
    });
  });
}

export function Demo() {
  const [query, setQuery] = useState('');
  const { status, results, error } = useSearch(query, (q, signal) => searchDecisions(q, signal), 300);
  return (
    <>
      <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Rechercher une décision" style={{ width: '100%' }} />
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
