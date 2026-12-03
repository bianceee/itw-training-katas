// Kata 10 · Solution

// Enlève l'accent et la majuscule d'UN caractère : "É" → "e".
function foldChar(char) {
  const withoutAccent = char.normalize('NFD').replace(/\p{M}/gu, '');
  return withoutAccent.toLowerCase();
}

// Caractère par caractère : le texte plié garde la même longueur que l'original,
// donc un index dans l'un est le même index dans l'autre.
function fold(text) {
  return text.split('').map(foldChar).join('');
}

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
    if (last && last.match === mask[i]) {
      last.text += text[i]; // même état que le caractère d'avant : on allonge le segment
    } else {
      segments.push({ text: text[i], match: mask[i] });
    }
  }
  return segments;
}
