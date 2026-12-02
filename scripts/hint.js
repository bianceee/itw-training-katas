// npm run hint 02 → shows the next unseen hint from the kata README, one at a time.
import fs from 'node:fs';
import path from 'node:path';
import { color, findKata, readProgress, updateProgress } from './lib.js';

const kata = findKata(process.argv[2]);
const readme = fs.readFileSync(path.join(kata.dir, 'README.md'), 'utf8');
const hints = [...readme.matchAll(/<details>\s*<summary>((?:Hint|Indice)[^<]*)<\/summary>([\s\S]*?)<\/details>/g)].map((match) => ({
  title: match[1].trim(),
  body: match[2].trim(),
}));

const seen = readProgress()[kata.id]?.hintsSeen ?? 0;

if (seen >= hints.length) {
  console.log(color.yellow(`\nYou've seen all ${hints.length} hints for kata ${kata.id}.`));
  console.log(`Re-read them in ${path.relative(process.cwd(), path.join(kata.dir, 'README.md'))}.`);
  console.log(color.dim(`Still stuck? npm run reveal ${kata.id}\n`));
} else {
  const hint = hints[seen];
  updateProgress(kata.id, { hintsSeen: seen + 1, started: true });
  console.log(`\n${color.bold(`💡 ${hint.title}`)}  ${color.dim(`(${seen + 1}/${hints.length})`)}\n`);
  console.log(hint.body.replace(/^/gm, '  '));
  console.log(color.dim(`\nTry it for 5 minutes, then: npm run check ${kata.id}\n`));
}
