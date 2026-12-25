#!/usr/bin/env node
/**
 * Lets the agents of recorded runs write their answer again from the evidence they had, once with the
 * skill text as it was and once with an instruction added to it, or with notes under the passages they had read (notes.mjs). Only the answer is new: every session
 * is rebuilt up to its last tool result (sessions.mjs), and no tool may be called.
 *
 * node benchmarks/replay/rewrite.mjs (--add FILE | --notes NOTES.json --docs FOLDER) --output FOLDER --run RECORDING.events.jsonl... [--go]
 *
 * It writes N.same.answer.md and N.added.answer.md for the Nth run. Without --go it only checks that the
 * sessions can be rebuilt. --go uses the subscription.
 */
import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { sectionsOf, withNotes } from './notes.mjs';
import { rebuild, resume, sessionLines } from './sessions.mjs';

// The same words for both arms: a session can only go on with a message.
const GO_ON = 'Continue: no more tool calls are available, so give your final answer now from what you have read.';

async function main() {
  const { values } = parseArgs({ options: { add: { type: 'string' }, notes: { type: 'string' }, docs: { type: 'string' }, output: { type: 'string' }, run: { type: 'string', multiple: true }, go: { type: 'boolean' } } });
  if (!values.add === !(values.notes && values.docs) || !values.output || !values.run) throw new Error('Usage: node benchmarks/replay/rewrite.mjs (--add FILE | --notes NOTES.json --docs FOLDER) --output FOLDER --run RECORDING.events.jsonl... [--go]');
  const output = path.resolve(values.output), addToSkill = values.add && (await fs.readFile(values.add, 'utf8')).trim();
  const notes = values.notes ? JSON.parse(await fs.readFile(values.notes, 'utf8')) : [], sections = new Map();
  for (const page of new Set(notes.map(note => note.page))) sections.set(page, sectionsOf(await fs.readFile(path.join(values.docs, page), 'utf8')));
  // Which notes a session has printed is remembered per session.
  const change = () => (values.notes ? { changeOutput: withNotes(notes, sections) } : { addToSkill });
  await fs.mkdir(output, { recursive: true });
  const jobs = [];
  for (const [i, recording] of values.run.entries()) {
    sessionLines(await fs.readFile(recording, 'utf8'), '', { cwd: '/', beforeAnswer: true, ...change() });
    const summary = JSON.parse(await fs.readFile(path.join(path.dirname(recording), 'summary.json'), 'utf8'));
    for (const arm of ['same', 'added']) {
      jobs.push({ name: `${i + 1}.${arm}`, recording, model: summary.model, effort: summary.reasoningEffort, options: { beforeAnswer: true, ...(arm === 'added' && change()) } });
    }
  }
  const runs = values.run.map(run => path.relative(process.cwd(), run).split(path.sep).join('/'));
  await fs.writeFile(path.join(output, 'runs.json'), `${JSON.stringify({ added: addToSkill ?? path.basename(values.notes), runs }, null, 2)}\n`);
  if (!values.go) return console.log(`${jobs.length} answers can be written again. Add --go to do it; that uses the subscription.`);
  // An answer that is already there is kept, so a stopped series goes on.
  const queue = jobs.filter(({ name }) => !existsSync(path.join(output, `${name}.answer.md`)));
  let cost = 0;
  await Promise.all([0, 1, 2, 3].map(async () => {
    for (let job; (job = queue.shift());) {
      const session = await rebuild(job.recording, path.join(output, 'folders', job.name), job.options);
      const { reply, result } = await resume(session, GO_ON, job), price = result.total_cost_usd ?? 0;
      await fs.writeFile(path.join(output, `${job.name}.answer.md`), `${reply.trim()}\n`);
      await fs.writeFile(path.join(output, `${job.name}.result.json`), `${JSON.stringify({ usage: result.usage, cost_usd: price, duration_ms: result.duration_ms })}\n`);
      cost += price;
      console.log(`${job.name}: ${reply.split(/\s+/).length} words, $${price.toFixed(3)}`);
    }
  }));
  console.log(`List price: $${cost.toFixed(2)}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
