// Kata 15 · Tableau de produits triable
// Lancer : npm run kata 15   ·   Vérifier : npm run check 15   ·   Besoin d'aide : npm run hint 15

import { useState } from 'react';

export type Product = { id: string; name: string; price: number; stock: number };

const COLUMNS = [
  { key: 'name', label: 'Nom' },
  { key: 'price', label: 'Prix' },
  { key: 'stock', label: 'Stock' },
] as const;

export function ProductTable({ products }: { products: Product[] }) {
  // Spec : README → À construire

  return (
    <table>
      <thead>
        <tr>
          {COLUMNS.map((column) => (
            <th key={column.key}>
              <button type="button">{column.label}</button>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {products.map((product) => (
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
