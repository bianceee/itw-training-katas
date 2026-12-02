import { translateAll } from './starter';

const CHUNKS = Array.from({ length: 12 }, (_, index) => `Chunk ${index + 1}`);
const bar = document.querySelector<HTMLProgressElement>('#bar')!;
const log = document.querySelector<HTMLOListElement>('#log')!;
const result = document.querySelector<HTMLPreElement>('#result')!;
let inFlight = 0;

function line(text: string) {
  const item = document.createElement('li');
  item.textContent = text;
  log.append(item);
}

// Fake LLM: 300-1500 ms, fails 25% of the time.
function translate(chunk: string): Promise<string> {
  inFlight++;
  line(`start ${chunk} (in flight: ${inFlight})`);
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      inFlight--;
      if (Math.random() < 0.25) {
        line(`✕ ${chunk} failed`);
        reject(new Error(`${chunk}: 429`));
      } else resolve(`${chunk} (FR)`);
    }, 300 + Math.random() * 1200);
  });
}

document.querySelector('#start')!.addEventListener('click', async () => {
  log.replaceChildren();
  result.textContent = '…';
  try {
    const french = await translateAll(CHUNKS, translate, { concurrency: 3, retries: 2, backoffMs: 200, onProgress: (done, total) => (bar.value = done / total) });
    result.textContent = french.join('\n');
  } catch (error) {
    result.textContent = `Failed: ${(error as Error).message}`;
  }
});
