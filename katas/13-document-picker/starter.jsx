// Kata 13 · Sélecteur de document accessible au clavier
// Lancer : npm run kata 13   ·   Vérifier : npm run check 13   ·   Besoin d'aide : npm run hint 13

import { useId, useState } from 'react';

/** @typedef {{ id: string, title: string }} Doc */

/**
 * @param {{ documents: Doc[], onSelect: (doc: Doc) => void }} props
 */
export function DocumentPicker({ documents, onSelect }) {
  const [text, setText] = useState('');

  // Spec : README → À construire
  return (
    <div className="picker">
      <input aria-label="Document" value={text} onChange={(event) => setText(event.target.value)} />
    </div>
  );
}
