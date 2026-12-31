#!/usr/bin/env node
// Which of the seven conditions each rewritten memo states, by the patterns of benchmarks/replay/plans.json.
//   node benchmarks/claude/section-notes-2026-12-25-linux/count.mjs
import fs from 'node:fs';

const read = name => fs.readFileSync(new URL(name, import.meta.url), 'utf8');
const { questions } = JSON.parse(read('../../replay/plans.json'));
// Left out by the recorded run although it was on its screen.
const LACKED = { 1: ['plan-gate'], 2: ['plan-hpa'], 3: ['plan-zone', 'plan-hpa'], 4: ['plan-zone'], 5: ['plan-zone'], 6: ['plan-zone'], 7: ['plan-gate'], 8: ['plan-zone'], 9: ['plan-zone'], 10: ['plan-zone'] };
const total = {};
for (const arm of ['same', 'added']) {
  const sum = total[arm] = { lacked: 0, others: 0, words: 0, cost: 0 };
  for (const run of Object.keys(LACKED)) {
    const text = read(`answers/${run}.${arm}.answer.md`), stated = questions.filter(question => new RegExp(question.stated, 'i').test(text)).map(({ id }) => id);
    sum.lacked += LACKED[run].filter(id => stated.includes(id)).length;
    sum.others += stated.filter(id => !LACKED[run].includes(id)).length;
    sum.words += text.split(/\s+/).length / 10;
    sum.cost += JSON.parse(read(`answers/${run}.${arm}.result.json`)).cost_usd;
    console.log(`${run}.${arm}: missing ${questions.map(({ id }) => id).filter(id => !stated.includes(id)).join(' ') || 'none'}`);
  }
}
console.log(total);
