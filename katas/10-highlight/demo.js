import { highlight } from './starter.js';

const TEXT = `Pour modifier votre moyen de paiement, ouvrez les Réglages du compte, puis l'onglet Préférences. Le paiement est mis à jour sous 24 h (option (b), version v2.1-beta). Si les reglages ne s'affichent pas, videz le cache du navigateur et reconnectez-vous à votre compte.`;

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
