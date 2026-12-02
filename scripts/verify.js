// npm run verify → maintainer check: every solution passes, every starter fails with a message.
// Prints test titles and messages only, never solution code.
import { color, listKatas, runTests } from './lib.js';

const only = process.argv[2];
let problems = 0;

for (const kata of listKatas().filter((item) => !only || item.id === only.padStart(2, '0'))) {
  const solution = runTests(kata.dir, { target: 'solution' });
  const starter = runTests(kata.dir, { target: 'starter' });

  const solutionOk = solution.length > 0 && solution.every((result) => result.passed);
  const starterFailing = starter.filter((result) => !result.passed);
  // A starter that passes everything is someone's finished work, not a broken kata.
  const alreadySolved = starter.length > 0 && starterFailing.length === 0;
  const starterOk = alreadySolved || starterFailing.every((result) => result.message);

  if (!solutionOk || !starterOk) problems++;
  console.log(`${solutionOk && starterOk ? color.green('✓') : color.red('✕')} ${kata.title}`);
  console.log(`    solution: ${solution.filter((result) => result.passed).length}/${solution.length} pass`);
  for (const result of solution.filter((item) => !item.passed)) console.log(color.red(`      ✕ ${result.title}: ${result.message}`));
  console.log(alreadySolved
    ? color.yellow(`    starter:  already solved (all ${starter.length} pass): that's your own work`)
    : `    starter:  ${starterFailing.length}/${starter.length} fail with a message`);
  if (process.argv.includes('--messages')) {
    for (const result of starterFailing) console.log(color.dim(`      ✕ ${result.title} → ${result.message}`));
  }
}

console.log(problems === 0 ? color.green('\nAll katas verified.') : color.red(`\n${problems} kata(s) need attention.`));
process.exit(problems === 0 ? 0 : 1);
