import { highlight } from './starter.js';

const TEXT = `Le Bailleur a adressé un avis préalable au preneur. Le bail commercial prévoit un préavis de six mois (clause (c), art. L145-9 du Code de commerce). Faute de preavis régulier, le bail se poursuit.`;

const input = document.querySelector('#query');
const output = document.querySelector('#output');

function render() {
  output.replaceChildren(
    ...highlight(TEXT, input.value).map((segment) => {
      if (!segment.match) return document.createTextNode(segment.text);
      const mark = document.createElement('mark');
      mark.textContent = segment.text;
      return mark;
    }),
  );
}

input.addEventListener('input', render);
render();
