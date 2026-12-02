// Kata 06 · Answer with citations, rendered safely
// Run: npm run kata 06   ·   Check: npm run check 06   ·   Stuck: npm run hint 06

export type Source = { title: string; url: string };

export function Answer({ text, sources }: { text: string; sources: Source[] }) {
  // Spec: README → What to build
  return <p>{text}</p>;
}
