#!/usr/bin/env node
// Tokens, rounds, and the needed SQLAlchemy places on screen after the first round and at the answer.
//   node benchmarks/claude/session-room-2026-12-25-linux/measure.mjs [run folder ...]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const flat = value => String(value).toLowerCase().replace(/\s+/g, ' ').trim();
const mean = list => list.reduce((sum, value) => sum + value, 0) / list.length;
const { questions } = JSON.parse(fs.readFileSync(path.join(here, '../../corpora/sqlalchemy/questions.json'), 'utf8'));
const asked = questions.filter(({ expected }) => expected?.length);

/** The tool calls of a run with their outputs, grouped by model round. */
function rounds(file) {
  const groups = new Map(), outputs = new Map();
  for (const line of fs.readFileSync(file, 'utf8').split('\n').filter(Boolean)) {
    const { type, message } = JSON.parse(line);
    for (const part of [message?.content ?? []].flat()) {
      if (type === 'user' && part.type === 'tool_result') outputs.set(part.tool_use_id, [part.content].flat().map(item => item?.text ?? item).join('\n'));
      if (type === 'assistant' && part.type === 'tool_use') groups.set(message.id, [...(groups.get(message.id) ?? []), part]);
    }
  }
  return [...groups.values()].map(parts => parts.map(part => ({ command: part.input.command ?? '', output: outputs.get(part.id) ?? '' })));
}

/** Mean share of a question's needed places that the outputs hold. */
function shown(calls) {
  const outputs = calls.map(({ output }) => flat(output));
  return mean(asked.map(({ expected }) => mean(expected.map(({ phrase }) => +outputs.some(output => output.includes(flat(phrase)))))));
}

const given = process.argv.slice(2);
for (const folder of given.length ? given : ['sqlalchemy', 'sqlalchemy-repeat', 'go-docs'].map(name => path.join(here, name))) {
  const { runs } = JSON.parse(fs.readFileSync(path.join(folder, 'summary.json'), 'utf8')), of = pick => mean(runs.map(pick));
  console.log(`${path.basename(folder)}: ${runs.map(run => run.totalTokens).join(' ')}; mean ${Math.round(of(run => run.totalTokens))} tokens, $${of(run => run.usage.cost_usd).toFixed(3)}, ${of(run => run.modelRounds).toFixed(1)} rounds, ${of(run => run.elapsedMs / 1000).toFixed(0)} s, audits passed ${runs.filter(run => run.audit.passed).length} of ${runs.length}`);
  const all = runs.map(run => rounds(path.join(folder, `${run.pair}-${run.mode}.events.jsonl`)));
  const batches = all.map(run => run[0].filter(({ command }) => / batch /.test(command)));
  const added = all.map(run => run.flat().filter(({ output }) => output.includes('Not shown to you before: ')).length);
  console.log(`  first round: characters shown ${batches.map(list => list.reduce((sum, { output }) => sum + output.length, 0)).join(' ')}; calls that printed leftovers ${added.join(' ')}`);
  if (!folder.includes('sqlalchemy')) continue;
  const last = all.map(run => shown(run.flat()));
  console.log(`  needed places on screen: first round ${(100 * mean(all.map(run => shown(run[0])))).toFixed(1)}%, at the answer ${last.map(value => (100 * value).toFixed(0)).join(' ')}, mean ${(100 * mean(last)).toFixed(1)}%`);
}
