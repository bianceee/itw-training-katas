import { useState } from 'react';
import { ProductTable, type Product } from './starter.js';

const INITIAL: Product[] = [
  { id: 'p1', name: 'Vélo de ville', price: 129, stock: 3 },
  { id: 'p2', name: 'casque', price: 45, stock: 12 },
  { id: 'p3', name: 'Écouteurs sans fil', price: 9, stock: 40 },
  { id: 'p4', name: 'Antivol en U', price: 10, stock: 0 },
  { id: 'p5', name: 'Éclairage avant', price: 24, stock: 8 },
  { id: 'p6', name: 'béquille', price: 18, stock: 15 },
];

export function Demo() {
  const [products, setProducts] = useState(INITIAL);
  const add = () =>
    setProducts((previous) => [
      ...previous,
      { id: `p${previous.length + 1}`, name: `Gourde ${previous.length + 1}`, price: 15, stock: 7 },
    ]);
  return (
    <>
      <ProductTable products={products} />
      <p>
        <button type="button" onClick={add}>Ajouter une gourde (15 €)</button>
      </p>
    </>
  );
}
