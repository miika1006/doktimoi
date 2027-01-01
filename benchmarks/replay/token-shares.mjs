#!/usr/bin/env node
/**
 * Where the tokens of recorded Doktimoi runs go, and how many added passages the answers cite. No agent, no model.
 *
 *   node benchmarks/replay/token-shares.mjs RUN_FOLDER...   (folders named TASK-ARM-N with summary.json and one events file)
 *
 * Every round sends the whole conversation again, so a text counts once for each later round. Its tokens are estimated as a
 * 3.6th of its bytes. `base` is what the first round held: system prompt, tools, skill and questions. `rest` is what the
 * model wrote and its thinking. `cited` counts added passages whose lines overlap a cited range. A cited passage
 * can have been on screen before, and an uncited one can have told the agent that something is missing.
 */
import fs from 'node:fs';
import path from 'node:path';

const ADDED = 'Not shown to you before: passages that may answer the questions asked so far.';
const KINDS = ['base', 'first batch', 'batch', 'added', 'read', 'other', 'rest'];
const mean = list => list.reduce((a, b) => a + b, 0) / list.length, tokens = text => Buffer.byteLength(text) / 3.6;
const textOf = content => [content ?? []].flat().map(part => part?.text ?? (typeof part === 'string' ? part : '')).join('');

/** The source and line range of every added passage. */
const rangesOf = text => [...text.matchAll(/^U\d+ (.+?\.\w+)(?::\D[^\n]*?)?:(?:[a-z]+-)?(?:lines:)?(\d+)-(\d+)/gm)].map(([, file, first, last]) => ({ file: path.posix.basename(file), first: +first, last: +last }));

/** The cited ranges of an answer: `a.md:12-30, 40; b.docx:extracted-lines:3-9`. */
function citedIn(answer) {
  const lines = [...answer.matchAll(/^Sources?:(.*)$/gm)].map(([, line]) => line);
  return (lines.length ? lines : [answer]).flatMap(line => line.split(/[;`()]/)).flatMap(part => {
    const [, file, places] = part.trim().match(/^(.+?\.(?:md|html|docx?|pdf|xlsx?|txt|csv))(.*)$/) ?? [];
    return file ? [...places.matchAll(/(\d+)(?:-(\d+))?/g)].map(([, first, last]) => ({ file: path.posix.basename(file), first: +first, last: +(last ?? first) })) : [];
  });
}

function sharesOf(folder) {
  const [run] = JSON.parse(fs.readFileSync(path.join(folder, 'summary.json'), 'utf8')).runs, stem = path.join(folder, `${run.pair}-${run.mode}`);
  const rounds = new Map(), commands = new Map(), parts = [], ranges = [];
  for (const line of fs.readFileSync(`${stem}.events.jsonl`, 'utf8').split('\n').filter(Boolean)) {
    const { type, message } = JSON.parse(line);
    if (type === 'assistant') {
      if (!rounds.has(message.id)) rounds.set(message.id, message.usage ?? {});
      for (const part of message.content) if (part.type === 'tool_use') commands.set(part.id, part.input.command ?? 'read');
    }
    if (type === 'user') for (const part of [message.content].flat()) if (part?.type === 'tool_result') {
      const text = textOf(part.content), command = commands.get(part.tool_use_id) ?? '', at = text.indexOf(ADDED), own = at < 0 ? text : text.slice(0, at);
      const batch = /\bbatch\b/.test(command), first = batch && !parts.some(({ kind }) => kind === 'first batch');
      parts.push({ kind: first ? 'first batch' : batch ? 'batch' : /doktimoi(?:\.mjs)?"? read|^read$/.test(command) ? 'read' : 'other', size: tokens(own), round: rounds.size });
      if (at >= 0) { parts.push({ kind: 'added', size: tokens(text.slice(at)), round: rounds.size }); ranges.push(...rangesOf(text.slice(at))); }
    }
  }
  const { input_tokens = 0, cache_read_input_tokens = 0, cache_creation_input_tokens = 0 } = [...rounds.values()][0] ?? {};
  const kinds = { base: (input_tokens + cache_read_input_tokens + cache_creation_input_tokens) * rounds.size };
  for (const { kind, size, round } of parts) kinds[kind] = (kinds[kind] ?? 0) + size * (rounds.size - round);
  kinds.rest = run.totalTokens - Object.values(kinds).reduce((a, b) => a + b, 0);
  const cited = citedIn(fs.readFileSync(`${stem}.answer.md`, 'utf8'));
  return { total: run.totalTokens, rounds: rounds.size, kinds, added: ranges.length, cited: ranges.filter(range => cited.some(place => place.file === range.file && place.first <= range.last && range.first <= place.last)).length };
}

const folders = process.argv.slice(2).filter(folder => fs.existsSync(path.join(folder, 'summary.json')));
if (!folders.length) throw new Error('Usage: token-shares.mjs RUN_FOLDER...');
console.log(['task', 'runs', 'tokens', 'rounds', ...KINDS, 'added passages', 'cited'].join('\t'));
for (const [task, group] of Map.groupBy(folders, folder => path.basename(path.resolve(folder)).replace(/-[a-z\d]+-\d+$/, ''))) {
  const runs = group.map(sharesOf);
  console.log([task, runs.length, Math.round(mean(runs.map(run => run.total))), mean(runs.map(run => run.rounds)).toFixed(1),
    ...KINDS.map(kind => `${Math.round(100 * mean(runs.map(run => (run.kinds[kind] ?? 0) / run.total)))}%`), mean(runs.map(run => run.added)).toFixed(0), mean(runs.map(run => run.cited)).toFixed(0)].join('\t'));
}
