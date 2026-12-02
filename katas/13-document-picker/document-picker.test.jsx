import { describe, test, vi } from 'vitest';
import { fireEvent, render } from '../_shared/react.js';
import { must } from '../_shared/must.js';
import { DocumentPicker } from './starter.jsx';

const DOCUMENTS = [
  { id: 'd1', title: 'Bail commercial — Dupont' },
  { id: 'd2', title: 'Contrat de travail' },
  { id: 'd3', title: 'Avenant au bail' },
  { id: 'd4', title: 'Mise en demeure' },
];

function setup() {
  const onSelect = vi.fn();
  const { container } = render(<DocumentPicker documents={DOCUMENTS} onSelect={onSelect} />);
  const input = container.querySelector('[role="combobox"]');
  must(input, 'Pas de champ avec role="combobox". Ajoute-le sur ton <input>.');
  const options = () => [...container.querySelectorAll('[role="option"]')];
  const titles = () => options().map((option) => option.textContent);
  const active = () => {
    const id = input.getAttribute('aria-activedescendant');
    return id ? container.ownerDocument.getElementById(id) : null;
  };
  const type = (value) => fireEvent.change(input, { target: { value } });
  const press = (key, count = 1) => {
    for (let i = 0; i < count; i++) fireEvent.keyDown(input, { key });
  };
  return { container, input, onSelect, options, titles, active, type, press };
}

const show = (value) => JSON.stringify(value);

describe('DocumentPicker', () => {
  test('taper filtre et ouvre la liste', () => {
    const { input, container, titles, type } = setup();
    must(input.getAttribute('aria-expanded') === 'false', `Avant de taper : aria-expanded=${show(input.getAttribute('aria-expanded'))}. Attendu "false".`);
    type('BAIL');
    must(show(titles()) === show(['Bail commercial — Dupont', 'Avenant au bail']), `Après "BAIL" : options ${show(titles())}. Attendu les 2 titres qui contiennent "bail" (sans tenir compte de la casse), en role="option".`);
    const listbox = container.querySelector('[role="listbox"]');
    must(listbox && input.getAttribute('aria-controls') === listbox.id, 'Il faut un role="listbox" avec un id, et aria-controls sur le champ qui pointe vers cet id.');
    must(input.getAttribute('aria-expanded') === 'true', `Liste ouverte : aria-expanded=${show(input.getAttribute('aria-expanded'))}. Attendu "true".`);
  });

  test('↓ ↑ déplacent l’option active, en boucle', () => {
    const { active, press } = setup();
    press('ArrowDown');
    must(active()?.textContent === 'Bail commercial — Dupont', `↓ sur le champ vide doit ouvrir la liste complète et activer la 1re option. Active : ${show(active()?.textContent ?? null)} (lue via aria-activedescendant).`);
    must(active().getAttribute('aria-selected') === 'true', 'L’option active doit avoir aria-selected="true".');
    press('ArrowDown', 2);
    must(active()?.textContent === 'Avenant au bail', `Après ↓ ↓ ↓ : active ${show(active()?.textContent ?? null)}. Attendu la 3e option.`);
    press('ArrowDown', 2);
    must(active()?.textContent === 'Bail commercial — Dupont', `↓ sur la dernière option doit revenir à la première. Active : ${show(active()?.textContent ?? null)}.`);
    press('ArrowUp');
    must(active()?.textContent === 'Mise en demeure', `↑ sur la première option doit aller à la dernière. Active : ${show(active()?.textContent ?? null)}.`);
  });

  test('taper remet l’option active à « aucune »', () => {
    const { input, press, type } = setup();
    press('ArrowDown', 2);
    type('bail');
    must(!input.getAttribute('aria-activedescendant'), `Après un nouveau filtre, aria-activedescendant=${show(input.getAttribute('aria-activedescendant'))}. Attendu aucun : l'ancien index pointe sur un autre document.`);
  });

  test('Entrée choisit l’option active', () => {
    const { input, onSelect, options, press, type } = setup();
    type('bail');
    press('ArrowDown', 2);
    press('Enter');
    must(onSelect.mock.calls.length === 1 && onSelect.mock.calls[0][0]?.id === 'd3', `"bail", ↓ ↓, Entrée : onSelect appelé avec ${show(onSelect.mock.calls.map((call) => call[0]))}. Attendu une fois avec le document d3.`);
    must(input.value === 'Avenant au bail', `Après le choix, le champ contient ${show(input.value)}. Attendu le titre choisi.`);
    must(options().length === 0 && input.getAttribute('aria-expanded') === 'false', 'Après le choix, la liste doit être fermée (plus d’options, aria-expanded="false").');
  });

  test('Échap ferme sans toucher au texte', () => {
    const { input, onSelect, options, press, type } = setup();
    type('bail');
    press('ArrowDown');
    press('Escape');
    must(options().length === 0 && input.getAttribute('aria-expanded') === 'false', 'Échap doit fermer la liste.');
    must(input.value === 'bail' && onSelect.mock.calls.length === 0, `Échap ne choisit rien et garde le texte. Champ : ${show(input.value)}, onSelect appelé ${onSelect.mock.calls.length} fois.`);
  });

  test('clic sur une option la choisit', () => {
    const { input, onSelect, options, type } = setup();
    type('contrat');
    const option = options()[0];
    must(option, 'Après "contrat", aucune option role="option" affichée.');
    fireEvent.click(option);
    must(onSelect.mock.calls[0]?.[0]?.id === 'd2', `Clic sur "Contrat de travail" : onSelect appelé avec ${show(onSelect.mock.calls.map((call) => call[0]))}.`);
    must(input.value === 'Contrat de travail' && options().length === 0, 'Après le clic : le champ prend le titre et la liste se ferme.');
  });
});
