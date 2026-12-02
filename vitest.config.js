import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vitest/config';

// Tests always import './starter.js' or './starter' (.tsx/.ts in the React katas): your code.
// `npm run verify` sets KATA_TARGET=solution to run the same tests against solution/solution.* instead.
const runAgainstSolution = {
  name: 'kata-target',
  enforce: 'pre',
  resolveId(source, importer) {
    if (process.env.KATA_TARGET !== 'solution' || !importer) return null;
    if (!/^\.\/starter(\.[jt]sx?)?$/.test(source)) return null;
    const solutionDir = path.join(path.dirname(importer), 'solution');
    const file = fs.readdirSync(solutionDir).find((name) => /^solution\.[jt]sx?$/.test(name));
    return path.join(solutionDir, file);
  },
};

export default defineConfig({
  plugins: [runAgainstSolution],
  esbuild: { jsx: 'automatic' }, // React katas (15+): TSX without importing React
  test: {
    environment: 'jsdom',
    include: ['katas/**/*.test.{js,jsx,ts,tsx}'],
    restoreMocks: true,
  },
});
