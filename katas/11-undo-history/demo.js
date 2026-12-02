import { createHistory } from './starter.js';

const editor = document.querySelector('#editor');
const undoButton = document.querySelector('#undo');
const redoButton = document.querySelector('#redo');
const history = createHistory(editor.value, { groupMs: 1000, limit: 50 });

function refresh() {
  editor.value = history.current;
  undoButton.disabled = !history.canUndo;
  redoButton.disabled = !history.canRedo;
}

editor.addEventListener('input', () => {
  history.push(editor.value);
  undoButton.disabled = !history.canUndo;
  redoButton.disabled = !history.canRedo;
});
undoButton.addEventListener('click', () => {
  history.undo();
  refresh();
});
redoButton.addEventListener('click', () => {
  history.redo();
  refresh();
});
refresh();
