// npm run check 02 → runs the kata's tests once and prints a ✓/✕ checklist.
import { color, findKata, printResults, runTests, updateProgress } from './lib.js';

const kata = findKata(process.argv[2]);
console.log(`\n${color.bold(kata.title)}\n`);

const results = runTests(kata.dir);
printResults(results);

const passed = results.filter((result) => result.passed).length;
const done = passed === results.length && results.length > 0;
updateProgress(kata.id, { done: done || undefined, started: true, lastCheck: `${passed}/${results.length}` });

console.log('');
if (done) {
  console.log(color.green(`  All ${results.length} checks pass. Kata ${kata.id} done. 🎉`));
  console.log(color.dim(`  Get your score out of 10: npm run grade ${kata.id}`));
} else {
  const firstFailing = results.find((result) => !result.passed);
  console.log(`  ${passed}/${results.length} checks pass.`);
  console.log(color.dim(`  Next: fix "${firstFailing.title}". Stuck? npm run hint ${kata.id}`));
}
console.log('');
