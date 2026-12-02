import { ChatPanel, type Ask } from './starter';

const SOURCES = [
  { title: 'Help center: Reset your password', url: 'https://help.example.com/reset-password' },
  { title: 'Help center: Security settings', url: 'https://help.example.com/security' },
];
const ANSWER = 'Open Settings and click Reset password [1]. You can also turn on two-factor login in Security [2].';

// Fake backend: 400 ms to retrieve sources, then a token every 50-180 ms. Questions with "x" fail.
const ask: Ask = async (question) => {
  await new Promise((resolve) => setTimeout(resolve, 400));
  if (question.includes('x')) throw new Error('503');
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      for (const token of ANSWER.split(/(?<= )/)) {
        await new Promise((resolve) => setTimeout(resolve, 50 + Math.random() * 130));
        try { controller.enqueue(encoder.encode(token)); } catch { return; }
      }
      controller.close();
    },
  });
  return { sources: SOURCES, stream };
};

export function Demo() {
  return <ChatPanel ask={ask} />;
}
