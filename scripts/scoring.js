// Offline score out of 10 (always shown, also without a OpenAI key).
//   Correctness   5 pts  share of the tests that pass
//   Code quality  3 pts  simple static checks (length, nesting, naming, leftovers, innerHTML)
//   On your own   2 pts  −0.5 per hint seen, 0 if you revealed the solution
//   Code quality and "on your own" scale with the pass rate: code that doesn't work yet isn't worth much yet.

const SHORT_NAMES_ALLOWED = new Set(['i', 'id', 'el', 'li', 'ul', 'fn', 'ms', 'x', 'y', '_']);

export function scoreLocally({ code, solution, results, hintsSeen = 0, revealed = false }) {
  const passed = results.filter((result) => result.passed).length;
  const passRate = results.length === 0 ? 0 : passed / results.length;
  const notes = [];

  const correctness = passRate * 5;
  const quality = checkQuality(code, solution, notes) * passRate;
  const onYourOwn = (revealed ? 0 : Math.max(0, 2 - hintsSeen * 0.5)) * passRate;
  if (revealed) notes.push('Solution revealed: rewrite it from memory tomorrow to earn these 2 points back.');
  else if (hintsSeen > 0) notes.push(`${hintsSeen} hint(s) used (−${hintsSeen * 0.5}). Normal while learning.`);

  return {
    score: round(correctness + quality + onYourOwn),
    breakdown: { correctness: round(correctness), quality: round(quality), onYourOwn: round(onYourOwn) },
    passed,
    total: results.length,
    notes,
  };
}

function checkQuality(code, solution, notes) {
  let quality = 3;
  const codeLines = meaningfulLines(code);
  const solutionLines = meaningfulLines(solution);

  if (codeLines.length > solutionLines.length * 2) {
    quality -= 1;
    notes.push(`${codeLines.length} lines vs ~${solutionLines.length} for the reference: look for a simpler shape.`);
  } else if (codeLines.length > solutionLines.length * 1.5) {
    quality -= 0.5;
    notes.push(`A bit long (${codeLines.length} lines vs ~${solutionLines.length}).`);
  }

  const depth = maxNesting(code);
  if (depth > 4) {
    quality -= 1;
    notes.push(`Nesting depth ${depth}: extract a helper or use an early return.`);
  } else if (depth > 3) {
    quality -= 0.5;
    notes.push(`Nesting depth ${depth}: an early return would flatten it.`);
  }

  const shortNames = findShortNames(code);
  if (shortNames.length > 0) {
    quality -= 0.5;
    notes.push(`Cryptic names: ${shortNames.join(', ')}. Interviewers read names first.`);
  }

  if (/\.innerHTML\s*=(?!=)\s*(?!['"`]{2})/.test(code)) {
    quality -= 1;
    notes.push('innerHTML with data: an XSS risk. Use createElement + textContent.');
  }
  if (/\bvar\s/.test(code)) {
    quality -= 0.25;
    notes.push('Uses var: prefer const/let.');
  }
  if (/console\.log/.test(code)) {
    quality -= 0.25;
    notes.push('Leftover console.log.');
  }
  return Math.max(0, quality);
}

// Code lines without blank lines and comments, so hint comments never count against you.
function meaningfulLines(code) {
  return code
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split('\n')
    .filter((line) => line.trim() && !line.trim().startsWith('//'));
}

// Deepest { } nesting inside a function body (the function itself doesn't count).
function maxNesting(code) {
  let depth = 0;
  let max = 0;
  for (const char of code.replace(/\/\/.*$/gm, '').replace(/(['"`])(?:\\.|(?!\1).)*\1/g, '""')) {
    if (char === '{') max = Math.max(max, ++depth);
    if (char === '}') depth--;
  }
  return Math.max(0, max - 1);
}

function findShortNames(code) {
  const declared = [...code.matchAll(/\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)/g)].map((match) => match[1]);
  return [...new Set(declared)].filter((name) => name.length <= 2 && !SHORT_NAMES_ALLOWED.has(name));
}

function round(value) {
  return Math.round(value * 10) / 10;
}
