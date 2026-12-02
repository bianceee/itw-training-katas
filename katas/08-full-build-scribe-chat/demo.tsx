import { ScribeChat, type Ask } from './starter';

const SOURCES = [
  { title: 'Code de commerce, art. L145-9', url: 'https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000032040975' },
  { title: 'Code de commerce, art. L145-4', url: 'https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000028742404' },
];
const ANSWER = 'Le congé doit être donné au moins six mois à l\'avance [1]. Le preneur peut aussi donner congé à la fin de chaque période triennale [2].';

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
  return <ScribeChat ask={ask} />;
}
