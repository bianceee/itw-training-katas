import { chunkDocument } from './starter';

const input = document.querySelector<HTMLTextAreaElement>('#text')!;
const max = document.querySelector<HTMLInputElement>('#max')!;
const output = document.querySelector<HTMLOListElement>('#chunks')!;

function render() {
  output.replaceChildren(
    ...chunkDocument(input.value, Number(max.value)).map((chunk) => {
      const item = document.createElement('li');
      const pre = document.createElement('pre');
      pre.textContent = chunk;
      item.append(`${chunk.length} chars`, pre);
      return item;
    }),
  );
}
input.addEventListener('input', render);
max.addEventListener('input', render);
render();
