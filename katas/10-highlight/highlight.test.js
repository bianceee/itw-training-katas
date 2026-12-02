import { describe, test } from 'vitest';
import { must } from '../_shared/must.js';
import { highlight } from './starter.js';

const show = (segments) => JSON.stringify(segments);
const marked = (segments) => segments.filter((segment) => segment.match).map((segment) => segment.text);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

describe('highlight', () => {
  test('requête vide → un seul segment non surligné', () => {
    const segments = highlight('Le compte est créé.', '   ');
    must(same(segments, [{ text: 'Le compte est créé.', match: false }]), `Requête "   " : reçu ${show(segments)}. Attendu un seul segment, match: false.`);
    must(same(highlight('', 'compte'), []), `Texte vide : reçu ${show(highlight('', 'compte'))}. Attendu [].`);
  });

  test('insensible à la casse', () => {
    const segments = highlight('Le Compte est créé', 'compte');
    const expected = [
      { text: 'Le ', match: false },
      { text: 'Compte', match: true },
      { text: ' est créé', match: false },
    ];
    must(same(segments, expected), `highlight("Le Compte est créé", "compte") → ${show(segments)}. Attendu ${show(expected)}.`);
  });

  test('insensible aux accents, dans les deux sens', () => {
    const first = marked(highlight('Ouvre les préférences du compte', 'preferences'));
    must(same(first, ['préférences']), `"preferences" doit trouver "préférences" (texte d'origine gardé). Surligné : ${show(first)}.`);
    const second = marked(highlight('Modifier les reglages avances', 'réglages'));
    must(same(second, ['reglages']), `"réglages" doit trouver "reglages". Surligné : ${show(second)}.`);
    const third = marked(highlight('Un écran de préférences', 'preferences'));
    must(same(third, ['préférences']), `Avec un accent AVANT le mot, les index se décalent si tu normalises tout le texte d'un coup. Surligné : ${show(third)}.`);
  });

  test('plusieurs termes, dans n’importe quel ordre', () => {
    const segments = marked(highlight('Le compte premium est actif', 'premium   compte'));
    must(same(segments, ['compte', 'premium']), `"premium   compte" doit surligner les deux mots. Surligné : ${show(segments)}.`);
  });

  test('chevauchements et zones collées → un seul segment', () => {
    const overlap = highlight('Le paiement', 'paie paiement');
    const expected = [
      { text: 'Le ', match: false },
      { text: 'paiement', match: true },
    ];
    must(same(overlap, expected), `"paie" est dans "paiement" : reçu ${show(overlap)}. Attendu ${show(expected)}.`);
    const touching = marked(highlight('abc', 'a b'));
    must(same(touching, ['ab']), `"a" et "b" se touchent dans "abc" : attendu un segment "ab", surligné : ${show(touching)}.`);
  });

  test('caractères spéciaux, pas de segment vide, texte intact', () => {
    const text = 'Option (b) : voir v2.1-beta. Option (b) bis.';
    const segments = highlight(text, '(b) V2.1-BETA.');
    must(same(marked(segments), ['(b)', 'v2.1-beta.', '(b)']), `Les caractères spéciaux sont du texte, pas une regex. Surligné : ${show(marked(segments))}.`);
    must(segments.every((segment) => segment.text.length > 0), `Un segment est vide : ${show(segments)}.`);
    must(segments.map((segment) => segment.text).join('') === text, 'Recollés, les segments ne redonnent pas le texte d’origine.');
  });
});
