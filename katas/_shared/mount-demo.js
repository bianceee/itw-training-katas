// Mounts a kata's <Demo /> into #root. Used by the React katas' index.html.
import { createElement } from 'react';
import { createRoot } from 'react-dom/client';

export function mountDemo(Demo) {
  createRoot(document.getElementById('root')).render(createElement(Demo));
}
