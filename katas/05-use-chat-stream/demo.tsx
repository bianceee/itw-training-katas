import { useState } from 'react';
import { useChatStream } from './starter';

const ANSWER = "Le délai de préavis du locataire d'un bail commercial est de six mois, notifié par lettre recommandée ou par acte de commissaire de justice.";

// Fake LLM: a token every 60-200 ms. Ignores the abort, like many servers. A question with "x" fails mid-way.
async function streamAnswer(question: string): Promise<ReadableStream<Uint8Array>> {
  const encoder = new TextEncoder();
  const tokens = ANSWER.split(/(?<= )/);
  return new ReadableStream({
    async start(controller) {
      for (const [index, token] of tokens.entries()) {
        await new Promise((resolve) => setTimeout(resolve, 60 + Math.random() * 140));
        if (question.includes('x') && index === 8) return controller.error(new Error('connection lost'));
        try { controller.enqueue(encoder.encode(token)); } catch { return; }
      }
      controller.close();
    },
  });
}

export function Demo() {
  const [question, setQuestion] = useState('Quel est le délai de préavis ?');
  const { messages, status, send, stop } = useChatStream(streamAnswer);
  return (
    <>
      <ul>
        {messages.map((message, index) => (
          <li key={index}><strong>{message.role === 'user' ? 'You' : 'Assistant'}:</strong> {message.text}</li>
        ))}
      </ul>
      <p className="stats">status: <strong>{status}</strong></p>
      <input value={question} onChange={(event) => setQuestion(event.target.value)} />{' '}
      <button onClick={() => send(question)} disabled={status === 'streaming'}>Send</button>
      <button onClick={stop} disabled={status !== 'streaming'}>Stop</button>
    </>
  );
}
