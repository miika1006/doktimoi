#!/usr/bin/env node
// Tokens of the coverage search against today's search and ordinary files: means, ratios, and whether
// every new run stays below the ordinary-file run of the same pair.
//   node benchmarks/claude/coverage-search-2026-12-23-linux/tokens.mjs
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const recorded = name => `../simple-core-2026-12-23-linux/${name}`;
const twice = task => [`../${task}-2026-12-22-linux/plugin`, `../${task}-2026-12-22-linux/plugin-repeat`];
/** Run folders per arm. */
const TASKS = {
  sqlalchemy: { files: [], today: [recorded('sqlalchemy-today'), recorded('sqlalchemy-today-rerun')], simple: [recorded('sqlalchemy-simple-rerun')], coverage: ['sqlalchemy'] },
  'node-api': { files: ['../node-api-2026-12-22-linux/files'], today: [...twice('node-api'), ...['node-api-today', 'node-api-today-more', 'node-api-today-rerun'].map(recorded)],
    simple: ['old-node-api-simple', 'old-node-api-simple-more'].map(recorded), coverage: ['node-api'] },
  kubernetes: { files: ['../kube-2026-12-22-linux/files'], today: twice('kube'), simple: ['old-kubernetes-simple', 'old-kubernetes-simple-more'].map(recorded), coverage: ['kubernetes'] },
  'pdf-office': { files: ['../pdf-office-2026-12-19-linux/files'], today: [recorded('old-pdf-office-today')], simple: [recorded('old-pdf-office-simple')], coverage: ['pdf-office'] },
};

const runsOf = folders => folders.flatMap(folder => JSON.parse(fs.readFileSync(fileURLToPath(new URL(`${folder}/summary.json`, import.meta.url)), 'utf8')).runs);
const mean = (list, pick = run => run.totalTokens) => list.reduce((sum, item) => sum + pick(item), 0) / list.length;
const number = value => Math.round(value).toLocaleString('en-US');
const rows = Object.entries(TASKS).map(([task, arms]) => [task, Object.fromEntries(Object.entries(arms).map(([arm, folders]) => [arm, runsOf(folders)]))]);

console.log('| Task | Files | Today | Simple | Coverage | Coverage / today | Against files | Rounds, today and coverage | Cost | Seconds |');
console.log('| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |');
for (const [task, { files, today, simple, coverage }] of rows) {
  const failed = coverage.filter(run => !run.audit?.passed).length;
  const dearer = coverage.filter(run => run.totalTokens >= files.find(({ pair }) => pair === run.pair)?.totalTokens).length;
  const both = (pick, show) => `${show(mean(today, pick))} / ${show(mean(coverage, pick))}`;
  console.log(`| ${[`${task}${failed ? ` (${failed} failed audits)` : ''}`, files.length ? number(mean(files)) : '–',
    ...[today, simple, coverage].map(runs => `${number(mean(runs))} (${runs.length})`), (mean(coverage) / mean(today)).toFixed(2),
    files.length ? `${Math.round(100 * (mean(coverage) / mean(files) - 1))}%${dearer ? `, ${dearer} pairs dearer` : ''}` : '–',
    both(run => run.modelRounds, value => value.toFixed(1)), both(run => run.usage.cost_usd, value => `$${value.toFixed(2)}`),
    both(run => run.elapsedMs / 1000, value => value.toFixed(0))].join(' | ')} |`);
}

/** Draws as many runs again, with repeats. */
const draw = runs => runs.map(() => runs[Math.floor(Math.random() * runs.length)]);
for (const arm of ['simple', 'coverage']) {
  const ratio = pick => mean(rows, ([, runs]) => mean(pick(runs[arm])) / mean(pick(runs.today)));
  const sampled = Array.from({ length: 5000 }, () => ratio(draw)).sort((a, b) => a - b);
  console.log(`\nMean of the four ratios, ${arm}: ${ratio(runs => runs).toFixed(3)}, 95% interval ${sampled[124].toFixed(2)} to ${sampled[4874].toFixed(2)}`);
}
