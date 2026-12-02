// Kata 08 · Full build: the Scribe chat panel
// Run: npm run kata 08   ·   Check: npm run check 08   ·   Stuck: npm run hint 08

import { useState } from 'react';

export type Source = { title: string; url: string };
export type Ask = (question: string, options: { signal: AbortSignal }) => Promise<{ sources: Source[]; stream: ReadableStream<Uint8Array> }>;

export function ScribeChat({ ask }: { ask: Ask }) {
  const [question, setQuestion] = useState('');

  // Spec: README → Spec

  return (
    <section>
      <form>
        <input value={question} onChange={(event) => setQuestion(event.target.value)} />
        <button>Send</button>
      </form>
    </section>
  );
}
