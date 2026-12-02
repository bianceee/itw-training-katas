// Kata 04 · Translate every chunk: max 3 at a time, with retries
// Run: npm run kata 04   ·   Check: npm run check 04   ·   Stuck: npm run hint 04

export type TranslateOptions = {
  concurrency?: number;
  retries?: number;
  backoffMs?: number;
  onProgress?: (done: number, total: number) => void;
};

/** Translates every chunk, at most `concurrency` at a time, results in input order. */
export async function translateAll(
  chunks: string[],
  translate: (chunk: string) => Promise<string>,
  {
    concurrency = 3,
    retries = 2,
    backoffMs = 200,
    onProgress,
  }: TranslateOptions = {},
): Promise<string[]> {
  // Spec: README → What to build
  if (!chunks.length) return [];

  let next = 0;
  const results: string[] = [];
  let done = 0;
  let failed = false;

  const sleep = (ms: number) =>
    new Promise((resolve) => setTimeout(resolve, ms));

  async function translateWithRetry(chunk: string) {
    for (let attempt = 0; ; attempt++) {
      try {
        return await translate(chunk);
      } catch (error) {
        if (attempt >= retries) {
          failed = true;
          throw error;
        }
        await sleep(backoffMs * 2 ** attempt);
      }
    }
  }

  async function worker() {
    while (next < chunks.length && !failed) {
      const index = next++;
      results[index] = await translateWithRetry(chunks[index]);
      done++;
      onProgress?.(done, chunks.length);
    }
  }

  const promiseArray = [];
  for (let i = 0; i < concurrency; i++) {
    promiseArray.push(worker());
  }

  await Promise.all(promiseArray);

  return results;
}
