// Vitest reporter for watch mode: the same short ✓/✕ checklist as `npm run check`, redrawn on every save.
import { color } from './lib.js';

export default class ChecklistReporter {
  // header: lines printed at the top after each clear (page URL, files to edit...)
  // onRunEnd(allPassed): returns an extra line to print at the end (the timer)
  constructor(header = '', onRunEnd = () => '') {
    this.header = header;
    this.onRunEnd = onRunEnd;
  }

  onTestRunEnd(testModules, unhandledErrors) {
    console.clear();
    console.log(this.header);
    const tests = testModules.flatMap((module) => [...module.children.allTests()]);

    for (const module of testModules) {
      const moduleError = module.errors()[0];
      if (moduleError) console.log(color.red(`  ✕ ${moduleError.message.split('\n')[0]}`));
    }

    for (const test of tests) {
      const { state, errors } = test.result();
      if (state === 'passed') {
        console.log(`  ${color.green('✓')} ${test.name}`);
      } else {
        console.log(`  ${color.red('✕')} ${test.name}`);
        const message = errors?.[0]?.message?.split('\n')[0];
        if (message) console.log(`    ${color.yellow('→ ' + message)}`);
      }
    }

    for (const error of unhandledErrors) console.log(color.red(`  ✕ ${String(error.message ?? error).split('\n')[0]}`));

    const passed = tests.filter((test) => test.result().state === 'passed').length;
    console.log('');
    console.log(passed === tests.length && tests.length > 0
      ? color.green(`  All ${tests.length} checks pass. 🎉  Lock it in: npm run check <number>`)
      : `  ${passed}/${tests.length} checks pass. ${color.dim('Save your file to re-run.')}`);
    console.log(this.onRunEnd(passed === tests.length && tests.length > 0));
    console.log('');
  }
}
