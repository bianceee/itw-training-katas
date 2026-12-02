// npm run kata 02      → opens the kata page with live reload + runs its tests in watch mode.
//                        A timer starts toward the README's "~N min" target. When every check passes,
//                        the timer stops and you get your grade (like Submit in itw-sandbox).
// npm run kata 02 25   → same, with a 25 min target instead
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createServer } from 'vite';
import { startVitest } from 'vitest/node';
import ChecklistReporter from './checklist-reporter.js';
import { color, findKata, isBrowserKata, printResults, readProgress, ROOT, runTests, starterFile, updateProgress } from './lib.js';
import { clock, createTimer, timerPlugin } from './timer.js';

const kata = findKata(process.argv[2]);
const targetMinutes = Number(process.argv.find((arg, index) => index > 2 && /^\d+$/.test(arg))) || kata.minutes;
const timer = createTimer(targetMinutes);
updateProgress(kata.id, { started: true });

const server = await createServer({
  configFile: false,
  root: kata.dir,
  logLevel: 'warn',
  esbuild: { jsx: 'automatic' },
  plugins: [timerPlugin(timer)],
  server: {
    open: '/index.html',
    fs: { deny: ['.env', '.env.*', '**/solution/**'] }, // the solution is never served
  },
});
await server.listen();

const header = [
  `\n${color.bold(kata.title)}`,
  `  Page:   ${server.resolvedUrls.local[0]}`,
  `  Edit:   ${path.relative(process.cwd(), path.join(kata.dir, starterFile(kata.dir)))}${isBrowserKata(kata.dir) ? ' (and index.html)' : ''}`,
  `  Read:   ${path.relative(process.cwd(), path.join(kata.dir, 'README.md'))}`,
  `  Timer:  ${targetMinutes} min target, on the page (top right). Pause it there.`,
  color.dim(`  Stuck?  npm run hint ${kata.id}   (in a second terminal)\n`),
].join('\n');
console.log(header);

warnAtTarget();

if (isBrowserKata(kata.dir)) {
  watchBrowserKata();
} else {
  // Tests re-run every time you save. The watcher stays open until Ctrl+C.
  await startVitest('test', [path.relative(ROOT, kata.dir)], {
    root: ROOT,
    watch: true,
    reporters: [new ChecklistReporter(header, onRunEnd)],
  });
}

// Full builds run in a real browser (Playwright): re-run them on save, 300 ms after the last change.
function watchBrowserKata() {
  let timerId;
  const rerun = () => {
    console.clear();
    console.log(header);
    console.log(color.dim('  Running the browser tests…\n'));
    const results = runTests(kata.dir);
    console.clear();
    console.log(header);
    printResults(results);
    const passed = results.filter((result) => result.passed).length;
    console.log(`\n  ${passed}/${results.length} checks pass. ${color.dim('Save a file to re-run.')}`);
    console.log(`${onRunEnd(passed === results.length && results.length > 0)}\n`);
  };
  rerun();
  fs.watch(kata.dir, (event, file) => {
    if (!file || !/\.(js|html|css)$/.test(file) || file.endsWith('.spec.js')) return;
    clearTimeout(timerId);
    timerId = setTimeout(rerun, 300);
  });
}

// After each test run: when everything passes for the first time, stop the timer and grade.
// Returns the timer line.
function onRunEnd(allPassed) {
  if (allPassed && !timer.snapshot().done) {
    timer.finish();
    const { seconds } = timer.snapshot();
    const best = readProgress()[kata.id]?.bestTime;
    updateProgress(kata.id, { done: true, lastTime: seconds, bestTime: Math.min(seconds, best ?? Infinity) });
    setTimeout(gradeNow, 100); // after the checklist is printed
  }
  const { seconds, target, running, done } = timer.snapshot();
  if (done) return color.green(`  ⏱  Done in ${clock(seconds)} (target ${clock(target)}).`);
  const line = `  ⏱  ${clock(seconds)} / ${clock(target)}${running ? '' : ' (paused)'}`;
  return seconds >= target ? color.red(line) : color.dim(line);
}

// Same as `npm run grade <n>`, printed under the checklist. Re-grade later with that command.
function gradeNow() {
  console.log(color.bold('  All checks pass: grading…'));
  spawn(process.execPath, [path.join(ROOT, 'scripts', 'grade.js'), kata.id], { cwd: ROOT, stdio: 'inherit' });
}

// One terminal nudge when the target is reached (the page bar turns red too).
function warnAtTarget() {
  const intervalId = setInterval(() => {
    const { seconds, target, done } = timer.snapshot();
    if (done) return clearInterval(intervalId);
    if (seconds < target) return;
    console.log(color.yellow(`\n  ⏱  Target time reached. Wherever you are is fine: finish the current check, then npm run check ${kata.id}.\n`));
    clearInterval(intervalId);
  }, 5000);
}
