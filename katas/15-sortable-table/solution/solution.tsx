// Kata 15 · Solution
import { useState } from 'react';

export type Product = { id: string; name: string; price: number; stock: number };

type SortKey = 'name' | 'price' | 'stock';
type Direction = 'ascending' | 'descending';
type Sort = { key: SortKey; direction: Direction } | null;

const COLUMNS: { key: SortKey; label: string }[] = [
  { key: 'name', label: 'Nom' },
  { key: 'price', label: 'Prix' },
  { key: 'stock', label: 'Stock' },
];

const ARROWS = { ascending: ' ▲', descending: ' ▼', none: '' };

function compare(a: Product, b: Product, key: SortKey): number {
  if (key === 'name') return a.name.localeCompare(b.name, 'fr');
  return a[key] - b[key];
}

export function ProductTable({ products }: { products: Product[] }) {
  const [sort, setSort] = useState<Sort>(null);

  function sortBy(key: SortKey) {
    setSort((previous) => {
      if (previous?.key === key && previous.direction === 'ascending') {
        return { key, direction: 'descending' };
      }
      return { key, direction: 'ascending' };
    });
  }

  function ariaSort(key: SortKey): Direction | 'none' {
    if (sort?.key === key) return sort.direction;
    return 'none';
  }

  // Derived on render, from a copy: the prop is never modified.
  let rows = products;
  if (sort) {
    rows = [...products].sort((a, b) => {
      const order = compare(a, b, sort.key);
      if (sort.direction === 'descending') return -order;
      return order;
    });
  }

  return (
    <table>
      <thead>
        <tr>
          {COLUMNS.map((column) => (
            <th key={column.key} aria-sort={ariaSort(column.key)}>
              <button type="button" onClick={() => sortBy(column.key)}>
                {column.label}
                <span aria-hidden="true">{ARROWS[ariaSort(column.key)]}</span>
              </button>
            </th>
          ))}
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
