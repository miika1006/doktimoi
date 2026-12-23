#!/usr/bin/env node
// Tokens of the simple version against the development branch, over SQLAlchemy and the nine old tasks:
// means, ratios, and whether every simple run stays below the ordinary-file run of the same pair.
//   node benchmarks/claude/simple-core-2026-12-23-linux/tokens.mjs
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

/** Tasks where a fact missed more often than with ordinary files got five more runs. */
const REPEATED = ['kube', 'node-api', 'mixed-notes', 'fi-law'];
const old = (task, date) => ({ files: [`../${task}-${date}-linux/files`], simple: [`old-${task === 'kube' ? 'kubernetes' : task}-simple`, ...(REPEATED.includes(task) ? [`old-${task === 'kube' ? 'kubernetes' : task}-simple-more`] : [])] });
const recorded = task => [`../${task}-2026-12-22-linux/plugin`, `../${task}-2026-12-22-linux/plugin-repeat`];
/** Run folders per arm. Today's runs of 22 December come from the owner's computer, the rest from here. */
const TASKS = {
  sqlalchemy: { today: ['sqlalchemy-today', 'sqlalchemy-today-rerun'], simple: ['sqlalchemy-simple-rerun'] },
  'node-api': { ...old('node-api', '2026-12-22'), today: [...recorded('node-api'), 'node-api-today', 'node-api-today-more', 'node-api-today-rerun'] },
  kubernetes: { ...old('kube', '2026-12-22'), today: recorded('kube') },
  'go-docs': { ...old('go-docs', '2026-12-22'), today: recorded('go-docs') },
  'mixed-notes': { ...old('mixed-notes', '2026-12-22'), today: recorded('mixed-notes') },
  'fi-law': { ...old('fi-law', '2026-12-19'), today: ['old-fi-law-today'] },
  'pdf-office': { ...old('pdf-office', '2026-12-19'), today: ['old-pdf-office-today'] },
  'open-records': { ...old('open-records', '2026-12-21'), today: ['old-open-records-today'] },
  receipts: { ...old('receipts', '2026-12-17'), today: ['old-receipts-today'] },
  poisoned: { ...old('poisoned', '2026-12-17'), today: ['old-poisoned-today'] },
};

const runsOf = folders => (folders ?? []).flatMap(folder => JSON.parse(fs.readFileSync(fileURLToPath(new URL(`${folder}/summary.json`, import.meta.url)), 'utf8')).runs);
const cache = new Map();
runsOf.cached = folders => cache.get(folders) ?? cache.set(folders, runsOf(folders)).get(folders);
const mean = (runs, pick = run => run.totalTokens) => runs.reduce((sum, run) => sum + pick(run), 0) / runs.length;
const number = value => Math.round(value).toLocaleString('en-US');

const ratios = [];
console.log('| Task | Files | Today | Simple | Simple / today | Rounds, today and simple | Cost, today and simple | Simple against files |');
console.log('| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |');
for (const [task, arms] of Object.entries(TASKS)) {
  const [files, today, simple] = [arms.files, arms.today, arms.simple].map(runsOf);
  const failed = [...today, ...simple].filter(run => !run.audit?.passed).length, ratio = mean(simple) / mean(today);
  ratios.push(ratio);
  const dearer = files.length ? simple.filter(run => run.totalTokens >= files.find(({ pair }) => pair === run.pair).totalTokens).length : 0;
  console.log(`| ${[`${task}${failed ? ` (${failed} failed audits)` : ''}`, files.length ? number(mean(files)) : '–', `${number(mean(today))} (${today.length})`, `${number(mean(simple))} (${simple.length})`, ratio.toFixed(2),
    [today, simple].map(runs => mean(runs, run => run.modelRounds).toFixed(1)).join(' / '), [today, simple].map(runs => `$${mean(runs, run => run.usage.cost_usd).toFixed(2)}`).join(' / '),
    files.length ? `${Math.round(100 * (mean(simple) / mean(files) - 1))}%${dearer ? `, ${dearer} pairs dearer` : ''}` : '–'].join(' | ')} |`);
}
console.log(`\nMean of the ${ratios.length} ratios: ${mean(ratios, ratio => ratio).toFixed(3)}`);

/** 95% interval of the mean ratio: runs are drawn again within each task and arm. */
const draw = runs => runs.map(() => runs[Math.floor(Math.random() * runs.length)]);
const sampled = Array.from({ length: 5000 }, () => mean(Object.values(TASKS).map(arms => mean(draw(runsOf.cached(arms.simple))) / mean(draw(runsOf.cached(arms.today)))), ratio => ratio)).sort((a, b) => a - b);
console.log(`95% interval: ${sampled[124].toFixed(2)} to ${sampled[4874].toFixed(2)}`);
