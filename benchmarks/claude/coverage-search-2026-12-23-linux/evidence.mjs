#!/usr/bin/env node
// What the agents saw. First table: was the passage a question needs in the answer to the first `batch`, and in
// any output of the run? Second: for each wrong answer, did a `read` hint name the missed lines, and did the
// output show text near them? Last line: how likely this difference is if the version made none.
//   node benchmarks/claude/coverage-search-2026-12-23-linux/evidence.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const text = file => fs.readFileSync(path.resolve(here, file), 'utf8'), json = file => JSON.parse(text(file));
const flat = value => String(value).toLowerCase().replace(/\s+/g, ' ').trim();
const mean = list => list.reduce((sum, value) => sum + value, 0) / list.length;
/** Lines of the same source this close to a missed passage count as shown next to it. */
const NEAR = 50;

const verdicts = json('review/verdicts.json');
const wrong = new Map(Object.entries(json('review/key.json')).filter(([id]) => verdicts[id] === 'wrong').map(([id, key]) => [key, id]));
/** Wrong answers with the right conclusion, marked as borderline in the notes. */
const close = new Set([...text('review/notes.md').matchAll(/^- (B-[\da-f]{6}) \([\w-]+\): borderline/gm)].map(match => match[1]));

/** Every tool output of a run with the command that gave it. */
function outputs(run) {
  const commands = new Map(), list = [];
  for (const line of text(`${run}-plugin.events.jsonl`).split('\n').filter(Boolean)) {
    for (const part of JSON.parse(line).message?.content ?? []) {
      if (part.type === 'tool_use') commands.set(part.id, part.input?.command ?? '');
      if (part.type === 'tool_result') list.push({ command: commands.get(part.tool_use_id) ?? '', output: [part.content].flat().map(item => item?.text ?? item).join('\n') });
    }
  }
  return list;
}

/** The line where a passage starts; undefined in PDF and Office files, which have no lines of their own. */
function lineOf(corpus, { source, phrase }) {
  if (!/\.(md|rst|txt)$/.test(source)) return undefined;
  const lines = text(`${corpus}/docs/${source}`).split('\n');
  const startsBy = index => flat(lines.slice(index, index + 6).join(' ')).includes(flat(phrase));
  return lines.findIndex((_, index) => startsBy(index) && !startsBy(index + 1)) + 1;
}

const ranges = (output, pattern) => [...output.matchAll(pattern)].flatMap(([, list]) => [...list.matchAll(/([^\s:,]+):(\d+)-(\d+)/g)].map(([, source, from, to]) => ({ source, from: +from, to: +to })));
const misses = {}, tasks = [];

console.log('| Task | Version | Runs | Passages in the first answer | In the whole run | Wrong answers per run |\n| --- | --- | ---: | ---: | ---: | --- |');
for (const [corpus, arms] of Object.entries(json('runs.json'))) {
  const task = path.basename(corpus), questions = json(`${corpus}/questions.json`).questions, runsOfTask = [];
  for (const [arm, folders] of Object.entries(arms)) {
    const first = [], ever = [], counts = [], miss = misses[arm] ??= { wrong: 0, close: 0, unseen: 0, hinted: 0, near: 0 };
    for (const folder of folders) for (const { pair } of json(`${folder}/summary.json`).runs) {
      const seen = outputs(`${folder}/${pair}`), texts = seen.map(({ output }) => flat(output));
      const batch = texts[seen.findIndex(({ command }) => / batch /.test(command))] ?? '', all = seen.map(({ output }) => output).join('\n');
      const run = { arm, wrong: 0, clear: 0 };
      for (const question of questions) {
        const expected = question.expected ?? [], missing = expected.filter(({ phrase }) => !texts.some(output => output.includes(flat(phrase))));
        if (expected.length) {
          first.push(mean(expected.map(({ phrase }) => +batch.includes(flat(phrase)))));
          ever.push(1 - missing.length / expected.length);
        }
        const id = wrong.get(`${task}|${folder}/${pair}|${question.id}`);
        if (!id) continue;
        run.wrong++;
        if (close.has(id)) miss.close++; else run.clear++;
        miss.wrong++;
        if (missing.length) miss.unseen++;
        const at = missing.map(item => ({ source: item.source, line: lineOf(corpus, item) })).filter(({ line }) => line);
        if (ranges(all, /^Q\d+ .*?read (.+)$/gm).some(hint => at.some(({ source, line }) => hint.source === source && hint.from <= line && line <= hint.to))) miss.hinted++;
        if (ranges(all, /^E\d+ (\S+)/gm).some(part => at.some(({ source, line }) => part.source === source && part.from - NEAR <= line && line <= part.to + NEAR))) miss.near++;
      }
      counts.push(run.wrong);
      runsOfTask.push(run);
    }
    console.log(`| ${[task, arm, counts.length, `${(100 * mean(first)).toFixed(0)}%`, `${(100 * mean(ever)).toFixed(0)}%`, counts.join(' ')].join(' | ')} |`);
  }
  tasks.push(runsOfTask);
}

console.log('\n| Version | Wrong answers | Borderline | With a passage never seen | A hint named its lines | Text near it was shown |\n| --- | ---: | ---: | ---: | ---: | ---: |');
for (const [arm, miss] of Object.entries(misses)) console.log(`| ${[arm, miss.wrong, miss.close, miss.unseen, miss.hinted, miss.near].join(' | ')} |`);

/** Wrong answers per five runs, coverage minus today, summed over the tasks. */
const difference = (runs, field) => runs.reduce((sum, task) => sum + 5 * (mean(task.filter(({ arm }) => arm === 'coverage').map(run => run[field])) - mean(task.filter(({ arm }) => arm === 'today').map(run => run[field]))), 0);
/** The same runs with the versions dealt out again at random within each task. */
function dealt(runs) {
  return runs.map(task => {
    const arms = task.map(({ arm }) => arm);
    for (let i = arms.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [arms[i], arms[j]] = [arms[j], arms[i]]; }
    return task.map((run, i) => ({ ...run, arm: arms[i] }));
  });
}
console.log('');
for (const [field, name] of [['wrong', 'all wrong answers'], ['clear', 'without the borderline ones']]) {
  const real = difference(tasks, field), DEALS = 20000;
  let atLeast = 0;
  for (let i = 0; i < DEALS; i++) if (difference(dealt(tasks), field) >= real - 1e-9) atLeast++;
  console.log(`More wrong answers per five runs, ${name}: ${real.toFixed(1)}; chance of that if the version made no difference: ${(atLeast / DEALS).toFixed(3)}`);
}
