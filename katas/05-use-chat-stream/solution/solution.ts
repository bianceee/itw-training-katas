import { useEffect, useRef, useState } from 'react';

export type Message = { role: 'user' | 'assistant'; text: string };
export type ChatStatus = 'idle' | 'streaming' | 'error';
export type StreamAnswer = (question: string, options: { signal: AbortSignal }) => Promise<ReadableStream<Uint8Array>>;

function appendToLast(messages: Message[], text: string): Message[] {
  const last = messages[messages.length - 1];
  return [...messages.slice(0, -1), { ...last, text: last.text + text }];
}

export function useChatStream(streamAnswer: StreamAnswer) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [status, setStatus] = useState<ChatStatus>('idle');
  const controller = useRef<AbortController | null>(null);

  useEffect(() => {
    // The component goes away mid-answer: stop the stream.
    return () => controller.current?.abort();
  }, []);

  async function send(question: string) {
    const text = question.trim();
    if (!text || controller.current) return;
    const current = new AbortController();
    controller.current = current;
    setMessages((prev) => [...prev, { role: 'user', text }, { role: 'assistant', text: '' }]);
    setStatus('streaming');

    try {
      const stream = await streamAnswer(text, { signal: current.signal });
      const reader = stream.getReader();
      current.signal.addEventListener('abort', () => reader.cancel());
      const decoder = new TextDecoder();
      while (true) {
        const { done, value } = await reader.read();
        if (done || current.signal.aborted) break;
        const piece = decoder.decode(value, { stream: true });
        setMessages((prev) => appendToLast(prev, piece));
      }
      if (!current.signal.aborted) setStatus('idle');
    } catch {
      if (!current.signal.aborted) setStatus('error');
    } finally {
      if (controller.current === current) controller.current = null;
    }
  }

  function stop() {
    controller.current?.abort();
    controller.current = null;
    setStatus('idle');
  }

  return { messages, status, send, stop };
}
