export type TranslateOptions = {
  concurrency?: number;
  retries?: number;
  backoffMs?: number;
  onProgress?: (done: number, total: number) => void;
};

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function translateAll(
  chunks: string[],
  translate: (chunk: string) => Promise<string>,
  { concurrency = 3, retries = 2, backoffMs = 200, onProgress }: TranslateOptions = {},
): Promise<string[]> {
  const results: string[] = new Array(chunks.length);
  let next = 0;
  let done = 0;
  let failed = false;

  async function translateWithRetry(chunk: string): Promise<string> {
    for (let attempt = 0; ; attempt++) {
      try {
        return await translate(chunk);
      } catch (error) {
        if (attempt >= retries) throw error;
        await sleep(backoffMs * 2 ** attempt);
      }
    }
  }

  async function worker() {
    while (next < chunks.length && !failed) {
      const index = next++;
      try {
        results[index] = await translateWithRetry(chunks[index]);
      } catch (error) {
        failed = true;
        throw error;
      }
      done++;
      onProgress?.(done, chunks.length);
    }
  }

  await Promise.all(Array.from({ length: Math.min(concurrency, chunks.length) }, worker));
  return results;
}
