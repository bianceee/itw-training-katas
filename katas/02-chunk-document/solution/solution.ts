/** Joins pieces with `separator` into as few chunks as possible, each ≤ max. */
function pack(pieces: string[], separator: string, max: number): string[] {
  const chunks: string[] = [];
  let current = '';
  for (const piece of pieces) {
    const joined = current ? current + separator + piece : piece;
    if (joined.length <= max) {
      current = joined;
      continue;
    }
    if (current) chunks.push(current);
    current = piece;
  }
  if (current) chunks.push(current);
  return chunks;
}

function hardCut(sentence: string, max: number): string[] {
  const parts: string[] = [];
  for (let i = 0; i < sentence.length; i += max) parts.push(sentence.slice(i, i + max));
  return parts;
}

function splitParagraph(paragraph: string, max: number): string[] {
  if (paragraph.length <= max) return [paragraph];
  const sentences = paragraph
    .split(/(?<=[.!?])\s+/)
    .filter(Boolean)
    .flatMap((sentence) => (sentence.length <= max ? [sentence] : hardCut(sentence, max)));
  return pack(sentences, ' ', max);
}

export function chunkDocument(text: string, maxChars: number): string[] {
  const paragraphs = text
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
  return pack(paragraphs.flatMap((paragraph) => splitParagraph(paragraph, maxChars)), '\n\n', maxChars);
}
