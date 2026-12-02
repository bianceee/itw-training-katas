import { memoizeAsync } from './starter.js';

const log = document.querySelector('#log');
const outageButton = document.querySelector('#outage');
let outage = false;

function write(text) {
  const item = document.createElement('li');
  item.textContent = `${new Date().toLocaleTimeString()} · ${text}`;
  log.prepend(item);
}

// Faux serveur : 800 ms, échoue pendant une « panne ».
function fetchArticle(id) {
  write(`réseau → fetchArticle("${id}")`);
  return new Promise((resolve, reject) => {
    setTimeout(() => (outage ? reject(new Error('503')) : resolve(`Texte de l'article ${id}`)), 800);
  });
}

const getArticle = memoizeAsync(fetchArticle, { ttl: 5000 });

document.querySelectorAll('[data-id]').forEach((button) => {
  button.addEventListener('click', () => {
    getArticle(button.dataset.id).then(
      (text) => write(`reçu : ${text}`),
      (error) => write(`échec : ${error.message}`),
    );
  });
});

outageButton.addEventListener('click', () => {
  outage = !outage;
  outageButton.textContent = `Panne : ${outage ? 'oui' : 'non'}`;
});
