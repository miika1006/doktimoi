#!/usr/bin/env node
// What the ten agents saw, and what the unread list added to the five memos.
//   node benchmarks/claude/meaning-search-2026-12-25-linux/measure.mjs
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const text = file => fs.readFileSync(fileURLToPath(new URL(file, import.meta.url)), 'utf8');
const flat = value => String(value).toLowerCase().replace(/\s+/g, ' ').trim();
const mean = list => list.reduce((sum, value) => sum + value, 0) / list.length;
const { questions } = JSON.parse(text('../../corpora/sqlalchemy/questions.json'));

/** Every tool call of a run with its output. */
function calls(run) {
  const events = text(`${run}-plugin.events.jsonl`).split('\n').filter(Boolean).map(line => JSON.parse(line));
  const parts = type => events.filter(event => event.type === type).flatMap(event => [event.message.content].flat());
  const outputs = new Map(parts('user').filter(part => part.type === 'tool_result')
    .map(part => [part.tool_use_id, [part.content].flat().map(item => item?.text ?? item).join('\n')]));
  return parts('assistant').filter(part => part.type === 'tool_use').map(part => ({ command: part.input.command ?? '', output: outputs.get(part.id) ?? '' }));
}

for (const task of ['sqlalchemy', 'kubernetes']) {
  const { runs } = JSON.parse(text(`${task}/summary.json`));
  const average = pick => mean(runs.map(pick));
  console.log(`${task}: ${runs.map(run => run.totalTokens).join(' ')}; mean ${Math.round(average(run => run.totalTokens))} tokens, $${average(run => run.usage.cost_usd).toFixed(3)}, ${average(run => run.modelRounds).toFixed(1)} rounds, ${average(run => run.elapsedMs / 1000).toFixed(0)} s`);
}

const seen = [1, 2, 3, 4, 5].map(run => {
  const outputs = calls(`sqlalchemy/${run}`).map(({ output }) => flat(output));
  return mean(questions.filter(({ expected }) => expected?.length).map(({ expected }) => mean(expected.map(({ phrase }) => +outputs.some(output => output.includes(flat(phrase)))))));
});
console.log(`\nNeeded SQLAlchemy places on screen: ${seen.map(share => `${(100 * share).toFixed(0)}%`).join(' ')}, mean ${(100 * mean(seen)).toFixed(1)}%`);

/** Conditions whose text can be found in the documents word for word. */
const CONDITIONS = { 'feature gate': /StatefulSetAutoDeletePVC/, countdown: /countdown begins before the\s+PreStop hook/i };
const CITATION = /([\w./-]+\.md)|[:\s,`(]L?(\d+)(?:[-–](\d+))?(?=[`),;\s.])/g;
let opened = 0, used = 0;
console.log('\nPassages opened after the unread list; * = the memo cites lines of it');
for (let run = 1; run <= 5; run++) {
  const all = calls(`kubernetes/${run}`), at = all.findIndex(({ command, output }) => / unread /.test(command) && !/requires approval/.test(output));
  const before = all.slice(0, at).map(({ output }) => output).join('\n'), later = all.slice(at + 1), after = later.map(({ output }) => output).join('\n');
  // A bare `:12-30` cites the file named last.
  const cites = [];
  let file = '';
  for (const match of text(`kubernetes/${run}-plugin.answer.md`).matchAll(CITATION)) {
    if (match[1]) file = match[1].split('/').pop();
    else if (/[:`]/.test(match[0][0])) cites.push([file, +match[2], +(match[3] ?? match[2])]);
  }
  const references = later.filter(({ command }) => / read /.test(command)).flatMap(({ command }) => [...command.matchAll(/"([\w./-]+\.md):(\d+)-(\d+)"/g)]);
  const passages = references.map(([, source, from, to]) => {
    const name = source.split('/').pop(), cited = cites.some(([other, first, last]) => other === name && first <= +to && last >= +from);
    opened++;
    used += cited;
    return `${name}:${from}-${to}${cited ? '*' : ''}`;
  });
  const found = Object.entries(CONDITIONS).filter(([, pattern]) => !pattern.test(before) && pattern.test(after)).map(([name]) => name);
  console.log(`${run}: ${passages.join(' ')}\n   conditions first shown there: ${found.join(', ') || 'none'}`);
}
console.log(`${opened} opened, ${used} cited`);
