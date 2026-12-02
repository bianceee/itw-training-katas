import { useState } from 'react';
import { DocumentPicker } from './starter.jsx';

const DOCUMENTS = [
  { id: 'd1', title: 'Bail commercial — Dupont' },
  { id: 'd2', title: 'Contrat de travail — Martin' },
  { id: 'd3', title: 'Avenant au bail' },
  { id: 'd4', title: 'Mise en demeure' },
  { id: 'd5', title: 'Statuts de la SAS Lexia' },
  { id: 'd6', title: 'Bail d’habitation — Leroy' },
];

export function Demo() {
  const [chosen, setChosen] = useState(null);
  return (
    <>
      <DocumentPicker documents={DOCUMENTS} onSelect={setChosen} />
      <p className="stats">Document à traduire : <strong>{chosen ? `${chosen.title} (${chosen.id})` : 'aucun'}</strong></p>
    </>
  );
}
