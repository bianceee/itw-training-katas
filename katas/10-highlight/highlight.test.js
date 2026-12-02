import { describe, test } from 'vitest';
import { must } from '../_shared/must.js';
import { highlight } from './starter.js';

const show = (segments) => JSON.stringify(segments);
const marked = (segments) => segments.filter((segment) => segment.match).map((segment) => segment.text);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

describe('highlight', () => {
  test('requête vide → un seul segment non surligné', () => {
    const segments = highlight('Le bail est signé.', '   ');
    must(same(segments, [{ text: 'Le bail est signé.', match: false }]), `Requête "   " : reçu ${show(segments)}. Attendu un seul segment, match: false.`);
    must(same(highlight('', 'bail'), []), `Texte vide : reçu ${show(highlight('', 'bail'))}. Attendu [].`);
  });

  test('insensible à la casse', () => {
    const segments = highlight('Le Bail est signé', 'bail');
    const expected = [
      { text: 'Le ', match: false },
      { text: 'Bail', match: true },
      { text: ' est signé', match: false },
    ];
    must(same(segments, expected), `highlight("Le Bail est signé", "bail") → ${show(segments)}. Attendu ${show(expected)}.`);
  });

  test('insensible aux accents, dans les deux sens', () => {
    const first = marked(highlight('Un avis préalable est requis', 'prealable'));
    must(same(first, ['préalable']), `"prealable" doit trouver "préalable" (texte d'origine gardé). Surligné : ${show(first)}.`);
    const second = marked(highlight('Délai de preavis de six mois', 'préavis'));
    must(same(second, ['preavis']), `"préavis" doit trouver "preavis". Surligné : ${show(second)}.`);
    const third = marked(highlight('Un préavis préalable', 'prealable'));
    must(same(third, ['préalable']), `Avec un accent AVANT le mot, les index se décalent si tu normalises tout le texte d'un coup. Surligné : ${show(third)}.`);
  });

  test('plusieurs termes, dans n’importe quel ordre', () => {
    const segments = marked(highlight('Le bail commercial est conclu', 'commercial   bail'));
    must(same(segments, ['bail', 'commercial']), `"commercial   bail" doit surligner les deux mots. Surligné : ${show(segments)}.`);
  });

  test('chevauchements et zones collées → un seul segment', () => {
    const overlap = highlight('Le bailleur', 'bail bailleur');
    const expected = [
      { text: 'Le ', match: false },
      { text: 'bailleur', match: true },
    ];
    must(same(overlap, expected), `"bail" est dans "bailleur" : reçu ${show(overlap)}. Attendu ${show(expected)}.`);
    const touching = marked(highlight('abc', 'a b'));
    must(same(touching, ['ab']), `"a" et "b" se touchent dans "abc" : attendu un segment "ab", surligné : ${show(touching)}.`);
  });

  test('caractères spéciaux, pas de segment vide, texte intact', () => {
    const text = 'Clause (c) : voir art. L145-9. Clause (c) bis.';
    const segments = highlight(text, '(c) l145-9.');
    must(same(marked(segments), ['(c)', 'L145-9.', '(c)']), `Les caractères spéciaux sont du texte, pas une regex. Surligné : ${show(marked(segments))}.`);
    must(segments.every((segment) => segment.text.length > 0), `Un segment est vide : ${show(segments)}.`);
    must(segments.map((segment) => segment.text).join('') === text, 'Recollés, les segments ne redonnent pas le texte d’origine.');
  });
});
