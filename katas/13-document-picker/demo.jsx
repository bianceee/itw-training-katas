import { useState } from 'react';
import { DocumentPicker } from './starter.jsx';

const DOCUMENTS = [
  { id: 'd1', title: 'Plan de lancement — Q3' },
  { id: 'd2', title: 'Budget marketing 2026' },
  { id: 'd3', title: 'Révision du plan' },
  { id: 'd4', title: 'Notes de réunion — lundi' },
  { id: 'd5', title: 'Maquettes de la page d’accueil' },
  { id: 'd6', title: 'Plan de recrutement' },
];

export function Demo() {
  const [chosen, setChosen] = useState(null);
  return (
    <>
      <DocumentPicker documents={DOCUMENTS} onSelect={setChosen} />
      <p className="stats">Fichier à partager : <strong>{chosen ? `${chosen.title} (${chosen.id})` : 'aucun'}</strong></p>
    </>
  );
}
