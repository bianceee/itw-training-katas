// npm run progress → which katas are done, with a progress bar.
import { color, listKatas, readProgress } from './lib.js';
import { clock } from './timer.js';

const katas = listKatas();
const progress = readProgress();
const doneCount = katas.filter((kata) => progress[kata.id]?.done).length;
const titleWidth = Math.max(...katas.map((kata) => kata.title.length));

const width = 20;
const filled = Math.round((doneCount / katas.length) * width);
console.log(`\n  ${color.green('█'.repeat(filled))}${color.dim('░'.repeat(width - filled))}  ${doneCount}/${katas.length} katas done\n`);

for (const kata of katas) {
  const state = progress[kata.id] ?? {};
  let icon = color.dim('·');
  if (state.done) icon = color.green('✓');
  else if (state.started) icon = color.yellow('◐');

  const notes = [
    state.lastCheck && !state.done ? `checks ${state.lastCheck}` : '',
    state.hintsSeen ? `${state.hintsSeen} hint(s)` : '',
    state.revealed ? 'solution seen' : '',
    state.bestGrade !== undefined ? `best ${state.bestGrade}/10` : '',
    state.bestTime !== undefined ? `⏱ ${clock(state.bestTime)} / ${clock(kata.minutes * 60)}` : '',
  ].filter(Boolean).join(' · ');

  console.log(`  ${icon} ${kata.title.padEnd(titleWidth)} ${color.dim(`L${kata.level}`)}  ${color.dim(notes)}`);
}

const next = katas.find((kata) => !progress[kata.id]?.done);
console.log(next ? color.dim(`\n  Next: npm run kata ${next.id}\n`) : color.green('\n  Everything done. You are interview-ready on this one.\n'));
