#!/usr/bin/env node
/**
 * What would the leftovers of a session (plugin/skills/doktimoi/scripts/leftovers.mjs) have shown the
 * recorded runs, printed after every batch and read that follows the first batch? Replay the same
 * commands and their original main answers, replacing any previous additions.
 *
 *   node benchmarks/replay/leftovers.mjs --runs FOLDER... [--corpus NAME]... [--cli PATH] [--work FOLDER] [--save FILE]
 */
import { randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { countTokens } from '../offline-metric.mjs';
import { askedOf, onScreen, openCorpus, questionSets, recordedRuns, table } from './replay.mjs';

const CLI = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'plugin', 'skills', 'doktimoi', 'scripts', 'doktimoi.mjs');
const LINE_NUMBER = /^[^\S\n]*(?:[\w./\\: -]*?[:-])?\s*\d+(?:→|\t|:|-|: )/gm;

/**
 * Removes the previous run's added evidence before estimating room and tracking what the session saw.
 * @returns {string} The original response, or an empty string for a failed or unavailable call.
 * @example const printed = primaryOutput(call)
 */
export function primaryOutput(call) {
  if (call.error || call.incomplete) return '';
  if (!['batch', 'read'].includes(call.doktimoi?.command)) return call.output;
  return call.output.split(/\r?\n\r?\nNot shown to you before: passages that may answer the questions asked so far\.\r?\nU1 [^\r\n]+:/, 1)[0];
}

/** Recalculates added evidence using only the main results of successful calls. */
async function measure(runs, { cli, work }) {
  const { remember } = await import(pathToFileURL(path.join(path.dirname(cli), 'unread.mjs')).href);
  const rows = [];
  for (const [corpus, list] of Map.groupBy(runs, run => run.corpus)) {
    const opened = await openCorpus(corpus, { cli, work });
    try {
      for (const run of list) {
        const session = `replay ${run.name} ${randomUUID()}`, added = [];
        const outputs = run.calls.map(primaryOutput);
        let tokens = 0, resent = 0, ms = 0, calls = 0;
        for (const [i, call] of run.calls.entries()) {
          if (call.error || call.incomplete) continue;
          const printed = outputs[i], asked = askedOf(call, run.docs, opened.root);
          let text = '';
          if (asked) {
            const { questions, options } = asked, started = performance.now();
            text = await opened.project.leftovers(questions, { ...options, session, printed });
            ms += performance.now() - started;
            calls++;
          }
          await remember(opened.root, session, `${call.doktimoi ? printed : printed.replace(LINE_NUMBER, '')}\n${text}`, {});
          if (!text) continue;
          const cost = countTokens(text);
          added.push(text);
          tokens += cost;
          // Later calls send it again. Calls made at the same time count one by one, so this is the most it can be.
          resent += cost * Math.max(1, run.calls.length - i);
        }
        rows.push({ run: run.name, corpus: corpus.name, used: run.tokens, tokens, resent, ms: ms / Math.max(1, calls), questions: corpus.positives.map(question => ({
          id: question.id, wrong: !!run.answers.get(question.id)?.wrong, before: onScreen(question, outputs), after: onScreen(question, [...outputs, added.join('\n\n')]) })) });
      }
    } finally { await opened.close(); }
  }
  return rows;
}

async function main() {
  const { values } = parseArgs({ options: { cli: { type: 'string', default: CLI }, runs: { type: 'string', multiple: true }, corpus: { type: 'string', multiple: true },
    work: { type: 'string', default: path.join(os.tmpdir(), 'doktimoi-leftovers') }, save: { type: 'string' } } });
  if (!values.runs) throw new Error('Give --runs, see the top of leftovers.mjs');
  const rows = await measure(await recordedRuns(values.runs, await questionSets(values.corpus)), { cli: path.resolve(values.cli), work: path.resolve(values.work) });
  const line = (name, list) => {
    const places = list.flatMap(row => row.questions.flatMap(q => q.after.filter((_, i) => !q.before[i])));
    const wrong = list.flatMap(row => row.questions.filter(q => q.wrong && !q.before.every(Boolean)));
    return [name, list.length, places.length, places.filter(Boolean).length, `${wrong.filter(q => q.after.every(Boolean)).length}/${wrong.length}`,
      Math.round(list.reduce((sum, row) => sum + row.tokens, 0) / list.length), `+${(100 * list.reduce((sum, row) => sum + row.resent / row.used, 0) / list.length).toFixed(1)}%`,
      Math.round(list.reduce((sum, row) => sum + row.ms, 0) / list.length)];
  };
  table(['leftovers', 'runs', 'never seen', 'now shown', 'wrong answers completed', 'tokens added', 'run at most', 'ms a call'],
    [...[...Map.groupBy(rows, row => row.corpus)].map(([name, list]) => line(name, list)), line('all', rows)]);
  if (values.save) await fs.writeFile(values.save, `${JSON.stringify(rows)}\n`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
