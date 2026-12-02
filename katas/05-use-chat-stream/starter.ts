// Kata 05 · useChatStream: a streaming chatbot answer
// Run: npm run kata 05   ·   Check: npm run check 05   ·   Stuck: npm run hint 05

import { useEffect, useRef, useState } from 'react';

export type Message = { role: 'user' | 'assistant'; text: string };
export type ChatStatus = 'idle' | 'streaming' | 'error';
export type StreamAnswer = (question: string, options: { signal: AbortSignal }) => Promise<ReadableStream<Uint8Array>>;

export function useChatStream(streamAnswer: StreamAnswer) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [status, setStatus] = useState<ChatStatus>('idle');
  const controller = useRef<AbortController | null>(null);

  // Spec: README → What to build
  useEffect(() => {}, []);

  async function send(question: string) {
    // Spec: README → What to build
  }

  function stop() {
    // Spec: README → What to build
  }

  return { messages, status, send, stop };
}
