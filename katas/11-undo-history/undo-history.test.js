import { afterEach, beforeEach, describe, test, vi } from 'vitest';
import { must } from '../_shared/must.js';
import { createHistory } from './starter.js';

const show = (value) => JSON.stringify(value);
const pause = (ms = 2000) => vi.advanceTimersByTime(ms);

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('createHistory', () => {
  test('push, undo, redo ; rien ne casse au bout', () => {
    const history = createHistory('');
    history.push('a');
    pause();
    history.push('ab');
    must(history.current === 'ab' && history.canUndo && !history.canRedo, `Après push("a"), push("ab") : current=${show(history.current)}, canUndo=${history.canUndo}, canRedo=${history.canRedo}. Attendu "ab", true, false.`);
    const undone = history.undo();
    must(undone === 'a' && history.current === 'a', `undo() a renvoyé ${show(undone)}, current=${show(history.current)}. Attendu "a" pour les deux.`);
    history.undo();
    history.undo();
    must(history.current === '' && !history.canUndo, `Trois undo depuis "ab" : current=${show(history.current)}, canUndo=${history.canUndo}. Attendu "" et false (pas d'erreur au bout).`);
    history.redo();
    history.redo();
    history.redo();
    must(history.current === 'ab' && !history.canRedo, `Trois redo : current=${show(history.current)}, canRedo=${history.canRedo}. Attendu "ab" et false.`);
  });

  test('push après undo efface le futur', () => {
    const history = createHistory('');
    history.push('a');
    pause();
    history.push('ab');
    history.undo();
    pause();
    history.push('ax');
    must(!history.canRedo, `Après undo puis push("ax"), canRedo=${history.canRedo}. Le futur ("ab") doit être effacé.`);
    history.redo();
    must(history.current === 'ax', `redo() ne doit rien faire ici, current=${show(history.current)}.`);
    history.undo();
    must(history.current === 'a', `undo() depuis "ax" doit revenir à "a", reçu ${show(history.current)}.`);
  });

  test('push identique ignoré', () => {
    const history = createHistory('');
    history.push('a');
    pause();
    history.push('a');
    history.undo();
    must(history.current === '', `push("a") deux fois puis undo : current=${show(history.current)}. Le 2e push était identique, il ne crée pas d'étape.`);
  });

  test('frappe rapide regroupée en une étape', () => {
    const history = createHistory('');
    history.push('L');
    pause(300);
    history.push('Le');
    pause(300);
    history.push('Le b');
    history.undo();
    must(history.current === '', `3 push à 300 ms d'écart (groupMs 1000) puis undo : current=${show(history.current)}. Attendu "" : c'était une seule étape.`);
    history.redo();
    pause(2000);
    history.push('Le bail');
    history.undo();
    must(history.current === 'Le b', `Après une pause de 2 s, push("Le bail") est une nouvelle étape. undo → ${show(history.current)}, attendu "Le b".`);
  });

  test('après un undo, jamais de regroupement', () => {
    const history = createHistory('');
    history.push('a');
    pause();
    history.push('ab');
    history.undo();
    history.push('ax');
    history.undo();
    must(history.current === 'a', `push juste après un undo a remplacé "a" au lieu de créer une étape : undo → ${show(history.current)}, attendu "a". Casse le regroupement dans undo/redo.`);
  });

  test('limit : les plus anciens états sont oubliés', () => {
    const history = createHistory('0', { limit: 3 });
    for (const value of ['1', '2', '3']) {
      pause();
      history.push(value);
    }
    history.undo();
    history.undo();
    history.undo();
    must(history.current === '1' && !history.canUndo, `limit 3 avec "0","1","2","3" : on garde "1","2","3". Après 3 undo : current=${show(history.current)}, canUndo=${history.canUndo}.`);
  });
});
