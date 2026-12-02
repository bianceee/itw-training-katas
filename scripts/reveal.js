// npm run reveal 02 → after a confirmation, prints the solution README and code.
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline/promises';
import { color, findKata, updateProgress } from './lib.js';

const kata = findKata(process.argv[2]);
const solutionDir = path.join(kata.dir, 'solution');

const prompt = readline.createInterface({ input: process.stdin, output: process.stdout });
const answer = await prompt.question(color.yellow(`Show the solution for kata ${kata.id}? Trying one more hint often helps more. (y/N) `));
prompt.close();

if (answer.trim().toLowerCase() !== 'y') {
  console.log(color.dim(`OK, not shown. Next hint: npm run hint ${kata.id}`));
  process.exit(0);
}

updateProgress(kata.id, { revealed: true, started: true });
const readmeFirst = (a, b) => (a === 'README.md' ? -1 : b === 'README.md' ? 1 : a.localeCompare(b));
for (const file of fs.readdirSync(solutionDir).sort(readmeFirst)) {
  console.log(`\n${color.bold(`── ${file} ──`)}\n`);
  console.log(fs.readFileSync(path.join(solutionDir, file), 'utf8'));
}
console.log(color.dim(`Schemas render best in the Markdown preview: ${path.relative(process.cwd(), path.join(solutionDir, 'README.md'))}`));
console.log(color.dim(`Tip: close this, then rewrite it from memory in starter.js. That's where it sticks.\n`));
