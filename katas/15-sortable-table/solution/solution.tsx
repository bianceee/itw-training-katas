// Kata 15 · Solution
import { useState } from 'react';

export type Product = { id: string; name: string; price: number; stock: number };

type SortKey = 'name' | 'price' | 'stock';
type Sort = { key: SortKey; direction: 'ascending' | 'descending' } | null;

const COLUMNS: { key: SortKey; label: string }[] = [
  { key: 'name', label: 'Nom' },
  { key: 'price', label: 'Prix' },
  { key: 'stock', label: 'Stock' },
];

function compare(a: Product, b: Product, key: SortKey): number {
  if (key === 'name') return a.name.localeCompare(b.name, 'fr');
  return a[key] - b[key];
}

export function ProductTable({ products }: { products: Product[] }) {
  const [sort, setSort] = useState<Sort>(null);

  function sortBy(key: SortKey) {
    setSort((previous) =>
      previous?.key === key && previous.direction === 'ascending'
        ? { key, direction: 'descending' }
        : { key, direction: 'ascending' },
    );
  }

  // Dérivé au rendu, sur une copie : la prop reste intacte.
  const rows = sort
    ? [...products].sort((a, b) => {
        const order = compare(a, b, sort.key);
        return sort.direction === 'ascending' ? order : -order;
      })
    : products;

  return (
    <table>
      <thead>
        <tr>
          {COLUMNS.map((column) => {
            const direction = sort?.key === column.key ? sort.direction : 'none';
            return (
              <th key={column.key} aria-sort={direction}>
                <button type="button" onClick={() => sortBy(column.key)}>
                  {column.label}
                  {direction !== 'none' && <span aria-hidden="true">{direction === 'ascending' ? ' ▲' : ' ▼'}</span>}
                </button>
              </th>
            );
          })}
        </tr>
      </thead>
      <tbody>
        {rows.map((product) => (
          <tr key={product.id}>
            <td>{product.name}</td>
            <td>{product.price} €</td>
            <td>{product.stock}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
