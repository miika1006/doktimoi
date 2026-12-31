#!/usr/bin/env node
// The answers check-answers.mjs accepted or rejected by itself, for the same blind reading as review/sheet.md: shuffled, without the version.
//   node review/rest-sheet.mjs SHEET.md VERDICTS.json KEY.json      (in the folder of runs.json)
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { gradeAnswer, loadCorpus, sections } from '../../../corpora/check-answers.mjs';
import { scrub } from '../../../prereg-blind.mjs';

const [sheet, verdicts, keyFile] = process.argv.slice(2), groups = new Map(), tally = {};
for (const [folder, arms] of Object.entries(JSON.parse(fs.readFileSync('runs.json', 'utf8')))) {
  const { questionFile, sources, lines } = await loadCorpus(path.resolve(folder));
  for (const dir of Object.values(arms).flat()) for (const run of JSON.parse(fs.readFileSync(path.join(dir, 'summary.json'), 'utf8')).runs) {
    const text = fs.readFileSync(path.join(dir, `${run.pair}-${run.mode}.answer.md`), 'utf8'), parts = sections(text, questionFile.questions.map(({ id }) => id));
    for (const { id, status } of gradeAnswer(text, questionFile, sources, lines).questions) {
      (tally[id] ??= {})[status] = (tally[id][status] ?? 0) + 1;
      if (['supported', 'absence_stated', 'missing'].includes(status)) groups.set(id, [...(groups.get(id) ?? []), { name: `${path.basename(folder)}|${dir}/${run.pair}|${id}`, status, section: parts.get(id) ?? '', question: questionFile.questions.find(q => q.id === id) }]);
    }
  }
}
for (const [id, statuses] of Object.entries(tally)) console.log(id, JSON.stringify(statuses));
if (sheet) {
  const key = {}, out = ['# Blind review of the rest', ''];
  for (const file of [sheet, verdicts, keyFile]) if (fs.existsSync(file)) throw new Error(`${file} exists`);
  for (const [id, items] of [...groups].sort()) {
    out.push(`## ${id}`, '', `**Question:** ${items[0].question.ask}`, '', `**Reference answer:** ${items[0].question.answer}`, '');
    for (const item of items.map(item => [crypto.randomBytes(3).toString('hex'), item]).sort(([a], [b]) => a.localeCompare(b))) {
      key[`C-${item[0]}`] = item[1].name;
      out.push(`### C-${item[0]}`, '', ...scrub(item[1].section).split('\n').map(line => `> ${line}`), '');
    }
  }
  fs.writeFileSync(sheet, `${out.join('\n')}\n`);
  fs.writeFileSync(verdicts, `${JSON.stringify(Object.fromEntries(Object.keys(key).map(id => [id, null])), null, 1)}\n`);
  fs.writeFileSync(keyFile, `${JSON.stringify(key, null, 1)}\n`);
}
