// Kata 10 · Solution

// Un caractère à la fois : la chaîne pliée garde la même longueur que l'originale.
const fold = (text) => text.split('').map((char) => char.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()).join('');

export function highlight(text, query) {
  if (!text) return [];
  const terms = fold(query).split(/\s+/).filter(Boolean);
  const folded = fold(text);

  const mask = new Array(text.length).fill(false);
  for (const term of terms) {
    let index = folded.indexOf(term);
    while (index !== -1) {
      mask.fill(true, index, index + term.length);
      index = folded.indexOf(term, index + 1);
    }
  }

  const segments = [];
  for (let i = 0; i < text.length; i++) {
    const last = segments.at(-1);
    if (last && last.match === mask[i]) last.text += text[i];
    else segments.push({ text: text[i], match: mask[i] });
  }
  return segments;
}
