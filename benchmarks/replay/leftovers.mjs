#!/usr/bin/env node
/**
 * What if every call after the first batch had also printed the best passages that the session was not
 * shown yet, for all questions asked so far? Nothing the recorded runs did is replaced. It needs the
 * coverage search, a patch on the commit it was compared with (docs/search-experiments.md):
 *
 *   git worktree add --detach ../coverage e3770d6
 *   git -C ../coverage apply "$PWD/benchmarks/replay/coverage-search.patch"
 *   npm ci --prefix ../coverage/plugin/skills/doktimoi
 *   node benchmarks/replay/leftovers.mjs --cli ../coverage/plugin/skills/doktimoi/scripts/doktimoi.mjs --runs FOLDER...
 *     [--corpus NAME]... [--room 3000] [--work FOLDER] [--save FILE]
 */
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { countTokens } from '../offline-metric.mjs';
import { cleanMarkup, positionalRow } from '../../plugin/skills/doktimoi/scripts/output.mjs';
import { onScreen, openCorpus, questionSets, recordedRuns, replayed, table } from './replay.mjs';

// Claude Code shows about 30,000 characters of a command, the call's own answer included.
const SHOWN = 29500;

/** The lines of a text as letters and digits only, so that markup never makes a line look new. */
export const lineKeys = text => cleanMarkup(text).split('\n').map(line => (positionalRow(line, true) ?? line).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '')).filter(Boolean);

/**
 * Chooses the passages with the most chance to hold an open answer for their size, and marks their
 * lines as seen. A passage is worth its chances over all questions, and nothing once it was shown.
 * @param {{ ref: string, text: string, own: string[], cost: number, chance: number }[][]} questions candidates of each question
 * @param {Set<string>} seen lines already shown, as lineKeys gives them
 * @param {{ tokens: number, characters: number }} room
 */
export function choose(questions, seen, room) {
  // A few new letters, such as a heading, do not make a passage new.
  const unread = item => item.own.filter(key => !seen.has(key)).join('').length >= 20;
  const pool = new Map();
  for (const item of questions.flat().filter(unread)) pool.set(item.ref, { ...item, worth: (pool.get(item.ref)?.worth ?? 0) + item.chance });
  let { tokens, characters } = room;
  const chosen = [];
  for (const item of [...pool.values()].sort((a, b) => b.worth / b.cost - a.worth / a.cost)) {
    if (item.cost > tokens || item.text.length + 2 > characters || !unread(item)) continue;
    tokens -= item.cost;
    characters -= item.text.length + 2;
    chosen.push(item);
    for (const key of item.own) seen.add(key);
  }
  return chosen;
}

/** The candidates of each question of a recorded batch, printed or not, with their chances. */
async function candidates(opened, args) {
  const list = [];
  globalThis.onCandidates = chances => list.push([...chances].map(([item, chance]) => {
    const text = [item.ref, ...item.labels, item.text].join('\n');
    return { ref: item.ref, text, own: lineKeys(item.text).filter(key => key.length >= 8), cost: countTokens(text) + 4, chance };
  }));
  try { await opened.batch(args, 'lexical'); }
  finally { delete globalThis.onCandidates; }
  if (!list.length) throw new Error('This version does not tell its candidates: --cli has to name the coverage search, see the top of leftovers.mjs');
  return list;
}

async function measure(runs, { cli, work, room }) {
  const rows = [];
  for (const [corpus, list] of Map.groupBy(runs, run => run.corpus)) {
    const opened = await openCorpus(corpus, { cli, work }), known = new Map();
    try {
      for (const run of list) {
        const seen = new Set(), questions = [], added = [];
        let batches = 0, tokens = 0, resent = 0;
        for (const [i, call] of run.calls.entries()) {
          for (const key of lineKeys(call.output)) seen.add(key);
          const command = call.doktimoi?.command, args = command === 'batch' && !call.error && replayed(run, opened, call);
          if (args) {
            const id = JSON.stringify(args);
            if (!known.has(id)) known.set(id, await candidates(opened, args));
            questions.push(...known.get(id));
          }
          if (call.error || !['batch', 'read'].includes(command) || (command === 'batch' && !batches++)) continue;
          const chosen = choose(questions, seen, { tokens: room, characters: SHOWN - call.output.length });
          const cost = chosen.reduce((sum, item) => sum + item.cost, 0);
          added.push(...chosen.map(item => item.text));
          tokens += cost;
          // Later calls send it again. Calls made at the same time count one by one, so this is the most it can be.
          resent += cost * Math.max(1, run.calls.length - i);
        }
        const outputs = run.calls.map(call => call.output);
        rows.push({ run: run.name, corpus: corpus.name, used: run.tokens, tokens, resent, questions: corpus.positives.map(question => ({
          id: question.id, wrong: !!run.answers.get(question.id)?.wrong, before: onScreen(question, outputs), after: onScreen(question, [...outputs, added.join('\n\n')]) })) });
      }
    } finally { await opened.close(); }
  }
  return rows;
}

async function main() {
  const { values } = parseArgs({ options: { cli: { type: 'string' }, runs: { type: 'string', multiple: true }, corpus: { type: 'string', multiple: true },
    room: { type: 'string', default: '3000' }, work: { type: 'string', default: path.join(os.tmpdir(), 'doktimoi-leftovers') }, save: { type: 'string' } } });
  if (!values.cli || !values.runs) throw new Error('Give --cli and --runs, see the top of leftovers.mjs');
  const rows = await measure(await recordedRuns(values.runs, await questionSets(values.corpus)), { cli: path.resolve(values.cli), work: path.resolve(values.work), room: Number(values.room) });
  const line = (name, list) => {
    const places = list.flatMap(row => row.questions.flatMap(q => q.after.filter((_, i) => !q.before[i])));
    const wrong = list.flatMap(row => row.questions.filter(q => q.wrong && !q.before.every(Boolean)));
    return [name, list.length, places.length, places.filter(Boolean).length, `${wrong.filter(q => q.after.every(Boolean)).length}/${wrong.length}`,
      Math.round(list.reduce((sum, row) => sum + row.tokens, 0) / list.length), `+${(100 * list.reduce((sum, row) => sum + row.resent / row.used, 0) / list.length).toFixed(1)}%`];
  };
  table(['leftovers', 'runs', 'never seen', 'now shown', 'wrong answers completed', 'tokens added', 'run at most'],
    [...[...Map.groupBy(rows, row => row.corpus)].map(([name, list]) => line(name, list)), line('all', rows)]);
  if (values.save) await fs.writeFile(values.save, `${JSON.stringify(rows)}\n`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
