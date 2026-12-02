// npm run grade 02 → runs the tests, then gives you a score out of 10.
// Offline score always. With OPENAI_API_KEY in .env, also a senior-level review by OpenAI.
import fs from 'node:fs';
import path from 'node:path';
import OpenAI from 'openai';
import { color, findKata, isBrowserKata, readProgress, ROOT, runTests, starterFile, updateProgress } from './lib.js';
import { scoreLocally } from './scoring.js';
import { clock } from './timer.js';

try {
  process.loadEnvFile(path.join(ROOT, '.env'));
} catch {
  // no .env (or Node < 20.12): offline score only
}

const MODEL = process.env.OPENAI_MODEL || 'gpt-6-astra';
const kata = findKata(process.argv[2]);
const state = readProgress()[kata.id] ?? {};

// The files you write. Full builds also count your HTML.
const starter = starterFile(kata.dir);
const yourFiles = [starter, ...(isBrowserKata(kata.dir) ? ['index.html'] : [])];
const solutionFiles = yourFiles.map((file) => path.join('solution', file.replace('starter', 'solution')));
const code = readFiles(yourFiles);
const solution = readFiles(solutionFiles);

function readFiles(files) {
  return files
    .filter((file) => fs.existsSync(path.join(kata.dir, file)))
    .map((file) => (files.length > 1 ? `// ── ${file}\n` : '') + fs.readFileSync(path.join(kata.dir, file), 'utf8'))
    .join('\n\n');
}

const SYSTEM_PROMPT = `You are a senior fullstack engineer at Doctrine (Paris legal-AI company, Squad Scribe) reviewing a kata from a candidate preparing for an Experienced/Senior Fullstack Engineer live-coding interview.
The katas cover the Scribe roadmap in strict TypeScript: React hooks (effects, autosave, streaming chat), document chunking and concurrency for PDF translation, citations in chatbot answers, and a NestJS-style service/controller. Doctrine values code that is SIMPLE, READABLE and reliable.

Grade out of 10 at the senior bar:
- Correctness: the test results are given; failing tests matter most.
- Simplicity: small functions, early returns, no needless abstraction or cleverness.
- Naming: names that say what things are.
- Frontend craft: event choice, async order, safe DOM (no innerHTML with data), accessibility (ARIA, focus, keyboard) when the kata touches it.
- Robustness: edge cases, cleanup (timers, listeners, aborted requests), no stale state.
- Time taken vs target: this is practice, so going over the target is a minor deduction (at most 0.5 overall), never a reason to fail an otherwise good answer.
- React katas (15+): rules of hooks, honest dependency arrays, refs vs state, effect cleanup, memoization only where it removes real re-renders, and TypeScript quality (precise types, no "any", no needless casts).

Calibration: 9-10 exemplary, 7-8 solid senior hire, 5-6 works but below the senior bar, below 5 incorrect or hard to read.

Coaching rules (the candidate is learning and does best with short steps and instant feedback):
- Short sentences. Honest and kind, never fake praise.
- Max 3 improvements, most important first. Each one: what, why it matters, and a SMALL fix (one or two lines max).
- NEVER paste or paraphrase the reference solution as a whole. It is only there to calibrate you.
- Quote the candidate's own code when pointing at something.`;

const score10 = (description) => ({ type: 'number', minimum: 0, maximum: 10, description });
const REVIEW_SCHEMA = {
  type: 'object',
  properties: {
    score: score10('Overall score out of 10, one decimal'),
    verdict: { type: 'string', enum: ['senior level', 'solid', 'almost there', 'keep practicing'] },
    rubric: {
      type: 'object',
      properties: {
        correctness: score10('0-10'),
        simplicity: score10('0-10'),
        naming: score10('0-10'),
        frontendCraft: score10('0-10'),
        robustness: score10('0-10'),
      },
      additionalProperties: false,
      required: ['correctness', 'simplicity', 'naming', 'frontendCraft', 'robustness'],
    },
    summary: { type: 'string', description: 'Two short sentences' },
    strengths: { type: 'array', items: { type: 'string' }, maxItems: 3 },
    improvements: { type: 'array', items: { type: 'string' }, maxItems: 3, description: 'What, why, small fix' },
    interviewQuestion: { type: 'string', description: 'The follow-up an interviewer would ask about this code' },
  },
  required: ['score', 'verdict', 'rubric', 'summary', 'strengths', 'improvements', 'interviewQuestion'],
  additionalProperties: false,
};

async function askOpenAI() {
  const readme = fs.readFileSync(path.join(kata.dir, 'README.md'), 'utf8').replace(/## (?:Hints|Indices)[\s\S]*?(?=## (?:Common mistakes|Erreurs fréquentes))/, '');
  const testSummary = results.map((result) => `${result.passed ? 'PASS' : 'FAIL'} ${result.title}${result.message ? ` → ${result.message}` : ''}`).join('\n');

  const prompt = `Kata brief:
${readme}

Hints seen: ${state.hintsSeen ?? 0}. Solution revealed before this attempt: ${state.revealed ? 'yes' : 'no'}.
Time taken: ${state.lastTime === undefined ? 'not timed' : clock(state.lastTime)} for a ${kata.minutes} min target.

Candidate code:
\`\`\`
${code}
\`\`\`

Test results:
${testSummary}

Reference solution (for calibration only, never show it):
\`\`\`
${solution}
\`\`\``;

  const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  const response = await client.responses.create({
    model: MODEL,
    instructions: SYSTEM_PROMPT,
    input: prompt,
    text: { format: { type: 'json_schema', name: 'review', strict: true, schema: REVIEW_SCHEMA } },
  });
  if (!response.output_text) throw new Error(`no answer (status: ${response.status}${response.incomplete_details ? ', ' + response.incomplete_details.reason : ''})`);
  return JSON.parse(response.output_text);
}

function printReview(review) {
  console.log(`\n  ${color.bold('Senior review')}  ${scoreColor(review.score)(`${review.score}/10`)}  ${color.dim(review.verdict)}`);
  const rubric = Object.entries(review.rubric).map(([name, value]) => `${name} ${value}`).join(' · ');
  console.log(color.dim(`  ${rubric}`));
  console.log(`\n  ${review.summary}`);
  if (review.strengths.length) {
    console.log(`\n  ${color.green('What works')}`);
    for (const item of review.strengths) console.log(`  ✓ ${item}`);
  }
  if (review.improvements.length) {
    console.log(`\n  ${color.yellow('Improve next')}`);
    review.improvements.forEach((item, index) => console.log(`  ${index + 1}. ${item}`));
  }
  console.log(`\n  ${color.bold('Interviewer follow-up:')} ${review.interviewQuestion}`);
}

function scoreColor(score) {
  if (score >= 8) return color.green;
  if (score >= 6) return color.yellow;
  return color.red;
}

// OpenAI SDK errors already carry a readable message ("401 Incorrect API key provided...").
function readableError(error) {
  return error.message;
}

// ── Main ──

console.log(`\n${color.bold(kata.title)}\n`);
console.log(color.dim('  Running the tests…'));
const results = runTests(kata.dir);
const local = scoreLocally({ code: readFiles([starter]), solution: readFiles([solutionFiles[0]]), results, hintsSeen: state.hintsSeen, revealed: state.revealed });

console.log(`\n  ${color.bold('Offline score')}  ${scoreColor(local.score)(`${local.score}/10`)}`);
console.log(color.dim(`  tests ${local.passed}/${local.total} → ${local.breakdown.correctness}/5 · code quality ${local.breakdown.quality}/3 · on your own ${local.breakdown.onYourOwn}/2`));
for (const note of local.notes) console.log(`  · ${note}`);
if (state.lastTime !== undefined) {
  const overTarget = state.lastTime > kata.minutes * 60;
  console.log(`  · ${overTarget ? color.yellow('⏱') : color.green('⏱')} ${clock(state.lastTime)} for a ${kata.minutes} min target${overTarget ? ': normal while learning, aim for it next time.' : '.'}`);
}

let aiScore;
if (!process.env.OPENAI_API_KEY) {
  console.log(color.dim('\n  Want a senior-level review too? Put OPENAI_API_KEY in .env (see .env.example).'));
} else {
  console.log(color.dim(`\n  Asking OpenAI (${MODEL}) for a senior-level review…`));
  try {
    const review = await askOpenAI();
    aiScore = review.score;
    printReview(review);
  } catch (error) {
    console.log(color.yellow(`  OpenAI review failed: ${readableError(error)}`));
  }
}

const score = aiScore ?? local.score;
updateProgress(kata.id, { started: true, lastGrade: score, bestGrade: Math.max(score, state.bestGrade ?? 0) });
console.log(color.dim(`\n  Best so far on kata ${kata.id}: ${Math.max(score, state.bestGrade ?? 0)}/10. Progress: npm run progress\n`));
