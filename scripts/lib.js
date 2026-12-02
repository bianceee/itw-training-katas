// Small helpers shared by every npm script.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const KATAS_DIR = path.join(ROOT, 'katas');
const PROGRESS_FILE = path.join(ROOT, '.kata-progress.json');

export const color = {
  green: (text) => `\x1b[32m${text}\x1b[0m`,
  red: (text) => `\x1b[31m${text}\x1b[0m`,
  yellow: (text) => `\x1b[33m${text}\x1b[0m`,
  dim: (text) => `\x1b[2m${text}\x1b[0m`,
  bold: (text) => `\x1b[1m${text}\x1b[0m`,
};

export function listKatas() {
  return fs
    .readdirSync(KATAS_DIR)
    .filter((name) => /^\d\d-/.test(name))
    .sort()
    .map((name) => ({ id: name.slice(0, 2), name, dir: path.join(KATAS_DIR, name), ...readMeta(name) }));
}

// Reads "# Kata 02 · Debounce" and "**Level 2/5** · ~15 min" from the README.
function readMeta(name) {
  const readme = fs.readFileSync(path.join(KATAS_DIR, name, 'README.md'), 'utf8');
  const title = readme.match(/^# (.+)$/m)?.[1] ?? name;
  const level = Number(readme.match(/(?:Level|Niveau) (\d)\/5/)?.[1] ?? 0);
  const minutes = Number(readme.match(/~(\d+)/)?.[1] ?? 20);
  return { title, level, minutes };
}

// Accepts "02", "2" or "02-debounce". Exits with a friendly message otherwise.
export function findKata(arg) {
  const katas = listKatas();
  if (!arg) {
    console.log(color.yellow('Which kata? Example: npm run kata 02'));
    process.exit(1);
  }
  const id = arg.padStart(2, '0').slice(0, 2);
  const kata = katas.find((item) => item.id === id);
  if (!kata) {
    console.log(color.yellow(`No kata "${arg}". Available: ${katas.map((item) => item.id).join(', ')}`));
    process.exit(1);
  }
  return kata;
}

export function readProgress() {
  try {
    return JSON.parse(fs.readFileSync(PROGRESS_FILE, 'utf8'));
  } catch {
    return {};
  }
}

export function updateProgress(kataId, changes) {
  const progress = readProgress();
  progress[kataId] = { ...progress[kataId], ...changes };
  fs.writeFileSync(PROGRESS_FILE, JSON.stringify(progress, null, 2));
}

// React katas use starter.tsx (kata 21: starter.ts), the others starter.js.
export function starterFile(folder) {
  return ['starter.tsx', 'starter.ts', 'starter.jsx', 'starter.js'].find((name) => fs.existsSync(path.join(folder, name)));
}

export function isTypeScriptKata(folder) {
  return /\.tsx?$/.test(starterFile(folder));
}

// Plain-English tip for the type errors learners hit most.
const TS_TIPS = {
  TS2355: ' → A function with a return type returns nothing yet: finish the function (README → What to build).',
  TS18047: ' → It can be null: check it first (if, or ?.).',
  TS18048: ' → It can be undefined (e.g. .find() found nothing): check it first (if, or ?.).',
  TS7006: ' → Add a type to this parameter.',
  TS7031: ' → Add a type to these props: ({ a }: { a: string }).',
};

// Type-checks one file (and what it imports) with the root tsconfig. Returns one checklist result.
export function typeCheck(folder, { target = 'starter' } = {}) {
  const file = target === 'solution'
    ? path.join(folder, 'solution', starterFile(folder).replace('starter', 'solution'))
    : path.join(folder, starterFile(folder));
  const config = path.join(ROOT, '.cache', `tsconfig-${process.pid}.json`);
  fs.mkdirSync(path.dirname(config), { recursive: true });
  fs.writeFileSync(config, JSON.stringify({ extends: '../tsconfig.json', include: [], files: [file] }));
  const run = spawnSync(process.execPath, [path.join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc'), '-p', config, '--pretty', 'false'], { cwd: ROOT, encoding: 'utf8' });
  fs.rmSync(config, { force: true });

  const errors = `${run.stdout}${run.stderr}`.split('\n').filter((line) => /error TS\d+/.test(line));
  const title = 'TypeScript: no type errors';
  if (run.status === 0) return { title, passed: true, message: '' };
  if (errors.length === 0) return { title, passed: false, message: firstLine(`${run.stdout}${run.stderr}`) || 'tsc failed to run.' };
  const first = errors[0].replace(/^.*?([^/\\]+\(\d+,\d+\))/, '$1');
  return { title, passed: false, message: `${errors.length} error(s). First: ${first}${TS_TIPS[first.match(/TS\d+/)?.[0]] ?? ''}` };
}

// Full builds (a *.spec.js file) run in a real browser with Playwright, the others in Vitest + jsdom.
export function isBrowserKata(folder) {
  return fs.readdirSync(folder).some((file) => file.endsWith('.spec.js'));
}

// Runs a kata's tests once and returns [{ title, passed, message }].
export function runTests(folder, { target = 'starter' } = {}) {
  const outputFile = path.join(ROOT, '.cache', `result-${process.pid}.json`);
  fs.mkdirSync(path.dirname(outputFile), { recursive: true });
  fs.rmSync(outputFile, { force: true });

  const browser = isBrowserKata(folder);
  const args = browser
    ? [path.join(ROOT, 'node_modules', '@playwright', 'test', 'cli.js'), 'test', path.relative(ROOT, folder), '--reporter=json']
    : [path.join(ROOT, 'node_modules', 'vitest', 'vitest.mjs'), 'run', path.relative(ROOT, folder), '--reporter=json', `--outputFile=${outputFile}`];

  spawnSync(process.execPath, args, {
    cwd: ROOT,
    env: { ...process.env, KATA_TARGET: target, PLAYWRIGHT_JSON_OUTPUT_NAME: outputFile },
    stdio: 'ignore',
  });

  if (!fs.existsSync(outputFile)) return [{ title: 'Tests could not start', passed: false, message: `Run the tests in watch mode to see the error: npm run kata ${path.basename(folder).slice(0, 2)}` }];
  const report = JSON.parse(fs.readFileSync(outputFile, 'utf8'));
  fs.rmSync(outputFile);
  const results = browser ? playwrightResults(report) : vitestResults(report);
  return isTypeScriptKata(folder) ? [...results, typeCheck(folder, { target })] : results;
}

function vitestResults(report) {
  return report.testResults.flatMap((file) => {
    if (file.assertionResults.length === 0) {
      return [{ title: path.basename(file.name), passed: false, message: firstLine(file.message) }];
    }
    return file.assertionResults.map((test) => ({
      title: test.title,
      passed: test.status === 'passed',
      message: firstLine(test.failureMessages?.[0]),
    }));
  });
}

function playwrightResults(report) {
  const specs = [];
  const collect = (suite) => {
    specs.push(...(suite.specs ?? []));
    (suite.suites ?? []).forEach(collect);
  };
  (report.suites ?? []).forEach(collect);

  if (specs.length === 0) {
    const error = report.errors?.[0]?.message;
    return [{ title: 'Tests could not start', passed: false, message: firstLine(stripAnsi(error ?? 'Is Chromium installed? Run: npx playwright install chromium')) }];
  }
  return specs.map((spec) => {
    const result = spec.tests[0]?.results.at(-1);
    return { title: spec.title, passed: spec.ok, message: spec.ok ? '' : firstLine(stripAnsi(result?.error?.message ?? '')) };
  });
}

function stripAnsi(text) {
  return text.replace(/\x1b\[[0-9;]*m/g, '');
}

// Same ✓/✕ checklist for `npm run check` and the browser katas' watch mode.
export function printResults(results) {
  for (const result of results) {
    if (result.passed) {
      console.log(`  ${color.green('✓')} ${result.title}`);
    } else {
      console.log(`  ${color.red('✕')} ${result.title}`);
      if (result.message) console.log(`    ${color.yellow('→ ' + result.message)}`);
    }
  }
}

function firstLine(text = '') {
  const line = text.split('\n').find((item) => item.trim())?.replace(/^Error: /, '').trim() ?? '';
  return friendlier(line);
}

// Raw JS errors get one extra sentence that points at the usual cause.
function friendlier(message) {
  const missingImport = message.match(/Failed to resolve import "([^"]+)"/)?.[1];
  if (missingImport && !missingImport.startsWith('.')) {
    return `Your file imports "${missingImport}", but it isn't installed. Your editor probably added it automatically: delete that line.`;
  }
  if (/TypeError: .+ is not a function/.test(message)) {
    return `${message}. Something expected a function but got a value. Did you call it with () instead of passing it?`;
  }
  if (/is not iterable/.test(message)) {
    return `${message}. Something was destructured like an array ([a, b] = ...) but is undefined: does your function return an array yet?`;
  }
  if (/Cannot read properties of (undefined|null)/.test(message)) {
    return `${message}. Something is ${message.includes('null') ? 'null' : 'undefined'}: check what your function returns.`;
  }
  return message;
}
