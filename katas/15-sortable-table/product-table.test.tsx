import { describe, test } from 'vitest';
import { fireEvent, render } from '../_shared/react.js';
import { must } from '../_shared/must.js';
import { ProductTable, type Product } from './starter.js';

const PRODUCTS: Product[] = [
  { id: 'p1', name: 'Vélo de ville', price: 129, stock: 3 },
  { id: 'p2', name: 'casque', price: 45, stock: 12 },
  { id: 'p3', name: 'Écouteurs sans fil', price: 9, stock: 40 },
  { id: 'p4', name: 'Antivol en U', price: 10, stock: 0 },
];

const show = (value: unknown) => JSON.stringify(value);

function setup(products: Product[] = PRODUCTS) {
  const { container, rerender } = render(<ProductTable products={products} />);
  const names = () => [...container.querySelectorAll('tbody tr')].map((row) => row.querySelector('td')?.textContent);
  const header = (label: string) => {
    const th = [...container.querySelectorAll('th')].find((cell) => cell.textContent?.trim().startsWith(label));
    must(th, `Pas d'en-tête <th> "${label}".`);
    return th as HTMLTableCellElement;
  };
  const click = (label: string) => {
    const button = header(label).querySelector('button');
    must(button, `Pas de <button> dans l'en-tête "${label}". Le clic doit être sur un bouton (clavier !).`);
    fireEvent.click(button as HTMLButtonElement);
  };
  const ariaSort = (label: string) => header(label).getAttribute('aria-sort');
  return { names, click, ariaSort, rerender };
}

describe('ProductTable', () => {
  test('au départ : ordre reçu, aria-sort="none"', () => {
    const { names, ariaSort } = setup();
    must(show(names()) === show(PRODUCTS.map((p) => p.name)), `Au départ : ${show(names())}. Attendu l'ordre reçu en prop.`);
    for (const label of ['Nom', 'Prix', 'Stock']) {
      must(ariaSort(label) === 'none', `Au départ, <th> "${label}" a aria-sort=${show(ariaSort(label))}. Attendu "none".`);
    }
  });

  test('clic sur Prix : tri croissant, comme des nombres', () => {
    const { names, click, ariaSort } = setup();
    click('Prix');
    const expected = ['Écouteurs sans fil', 'Antivol en U', 'casque', 'Vélo de ville'];
    must(show(names()) === show(expected), `Après un clic sur Prix : ${show(names())}. Attendu 9 €, 10 €, 45 €, 129 €. Un .sort() sans comparateur compare du texte ("10" < "9").`);
    must(ariaSort('Prix') === 'ascending', `Après un clic sur Prix : aria-sort=${show(ariaSort('Prix'))}. Attendu "ascending".`);
  });

  test('2e clic sur la même colonne : décroissant', () => {
    const { names, click, ariaSort } = setup();
    click('Stock');
    click('Stock');
    const expected = ['Écouteurs sans fil', 'casque', 'Vélo de ville', 'Antivol en U'];
    must(show(names()) === show(expected), `Après 2 clics sur Stock : ${show(names())}. Attendu 40, 12, 3, 0.`);
    must(ariaSort('Stock') === 'descending', `Après 2 clics sur Stock : aria-sort=${show(ariaSort('Stock'))}. Attendu "descending".`);
  });

  test('autre colonne : repart en croissant, l\'ancienne revient à "none"', () => {
    const { names, click, ariaSort } = setup();
    click('Prix');
    click('Prix');
    click('Stock');
    const expected = ['Antivol en U', 'Vélo de ville', 'casque', 'Écouteurs sans fil'];
    must(show(names()) === show(expected), `Prix, Prix, puis Stock : ${show(names())}. Attendu Stock croissant (0, 3, 12, 40).`);
    must(ariaSort('Stock') === 'ascending', `Clic sur une nouvelle colonne : aria-sort=${show(ariaSort('Stock'))}. Attendu "ascending".`);
    must(ariaSort('Prix') === 'none', `Après être passé à Stock, Prix a aria-sort=${show(ariaSort('Prix'))}. Attendu "none".`);
  });

  test('noms triés à la française', () => {
    const { names, click } = setup();
    click('Nom');
    const expected = ['Antivol en U', 'casque', 'Écouteurs sans fil', 'Vélo de ville'];
    must(show(names()) === show(expected), `Tri par nom : ${show(names())}. Attendu ${show(expected)}. Avec < ou >, les majuscules passent avant et "É" après "V" : utilise localeCompare(…, 'fr').`);
  });

  test('ne modifie pas la prop products', () => {
    const products = [...PRODUCTS];
    const { click } = setup(products);
    click('Prix');
    must(show(products.map((p) => p.id)) === show(['p1', 'p2', 'p3', 'p4']), 'Ta prop products a changé d\'ordre : .sort() trie sur place. Trie une copie : [...products].sort(…).');
  });

  test('un produit ajouté en prop apparaît à sa place', () => {
    const { names, click, rerender } = setup();
    click('Prix');
    rerender(<ProductTable products={[...PRODUCTS, { id: 'p5', name: 'Gourde', price: 15, stock: 7 }]} />);
    const expected = ['Écouteurs sans fil', 'Antivol en U', 'Gourde', 'casque', 'Vélo de ville'];
    must(show(names()) === show(expected), `Après l'ajout de "Gourde" (15 €) : ${show(names())}. Attendu ${show(expected)}. Liste copiée dans un useState ? Calcule-la au rendu.`);
  });
});
