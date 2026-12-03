import { useEffect, useRef, useState, type FormEvent } from 'react';

export type Source = { title: string; url: string };
export type Ask = (question: string, options: { signal: AbortSignal }) => Promise<{ sources: Source[]; stream: ReadableStream<Uint8Array> }>;
type Turn = { question: string; answer: string; sources: Source[] };
type Status = 'idle' | 'streaming' | 'error';

const isSafeUrl = (url: string) => /^https?:\/\//i.test(url);

/** "[2]" → 2. Anything else → null. */
function citationNumber(part: string): number | null {
  const match = part.match(/^\[(\d+)\]$/);
  if (!match) return null;
  return Number(match[1]);
}

function AnswerText({ text, sources }: { text: string; sources: Source[] }) {
  return (
    <>
      {text.split(/(\[\d+\])/).map((part, index) => {
        const number = citationNumber(part);
        if (number === null) return part;
        const source = sources[number - 1];
        if (!source || !isSafeUrl(source.url)) return part;
        return <a key={index} href={source.url} title={source.title}>{part}</a>;
      })}
    </>
  );
}

export function ChatPanel({ ask }: { ask: Ask }) {
  const [question, setQuestion] = useState('');
  const [turns, setTurns] = useState<Turn[]>([]);
  const [status, setStatus] = useState<Status>('idle');
  const controller = useRef<AbortController | null>(null);

  useEffect(() => {
    // The component goes away mid-answer: stop the stream.
    return () => controller.current?.abort();
  }, []);

  function updateLast(change: (turn: Turn) => Partial<Turn>) {
    setTurns((prev) => {
      const last = prev[prev.length - 1];
      return [...prev.slice(0, -1), { ...last, ...change(last) }];
    });
  }

  async function send(text: string) {
    if (!text.trim() || controller.current) return;
    const current = new AbortController();
    controller.current = current;
    setTurns((prev) => [...prev, { question: text, answer: '', sources: [] }]);
    setStatus('streaming');

    try {
      const { sources, stream } = await ask(text, { signal: current.signal });
      updateLast(() => ({ sources }));
      const reader = stream.getReader();
      current.signal.addEventListener('abort', () => reader.cancel());
      const decoder = new TextDecoder();
      while (true) {
        const { done, value } = await reader.read();
        if (done || current.signal.aborted) break;
        const piece = decoder.decode(value, { stream: true });
        updateLast((turn) => ({ answer: turn.answer + piece }));
      }
      if (!current.signal.aborted) setStatus('idle');
    } catch {
      if (!current.signal.aborted) setStatus('error');
    } finally {
      if (controller.current === current) controller.current = null;
    }
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!question.trim()) return;
    void send(question.trim());
    setQuestion('');
  }

  function stop() {
    controller.current?.abort();
    controller.current = null;
    setStatus('idle');
  }

  function retry() {
    const failed = turns[turns.length - 1];
    setTurns((prev) => prev.slice(0, -1));
    void send(failed.question);
  }

  return (
    <section>
      <div role="log" aria-live="polite">
        {turns.length === 0 && <p>Ask a question about your documents.</p>}
        {turns.map((turn, index) => (
          <div key={index}>
            <p><strong>You:</strong> {turn.question}</p>
            <p><strong>Assistant:</strong> <AnswerText text={turn.answer} sources={turn.sources} /></p>
          </div>
        ))}
      </div>
      {status === 'error' && (
        <p role="alert">
          Something went wrong. <button onClick={retry}>Retry</button>
        </p>
      )}
      <form onSubmit={onSubmit}>
        <label htmlFor="chat-question">Question</label>{' '}
        <input id="chat-question" value={question} onChange={(event) => setQuestion(event.target.value)} />{' '}
        <button type="submit" disabled={status === 'streaming'}>Send</button>
        {status === 'streaming' && <button type="button" onClick={stop}>Stop</button>}
      </form>
    </section>
  );
}
