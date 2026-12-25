#!/usr/bin/env node
// Writes the blind sheet of this comparison and counts its verdicts. Every answer that
// check-answers.mjs cannot accept by itself goes in: all positives but the "supported" ones and
// every answered negative. Answers to one question stand together, shuffled and without their arm,
// so the judge reads each question once; the key goes to a file the judge does not get.
//   node blind-sheet.mjs write RUNS.json SHEET.md VERDICTS.json KEY.json
//   node blind-sheet.mjs count RUNS.json VERDICTS.json KEY.json
// RUNS.json: {"<corpus folder>": {"<arm>": ["<run folder>", ...]}}, paths relative to that file.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { gradeAnswer, loadCorpus, sections } from '../../corpora/check-answers.mjs';
import { scrub } from '../../prereg-blind.mjs';

/** Every graded question of every run whose audit passed: { corpus, arm, run, question, status, section }. */
async function answers(runsFile) {
  const base = path.dirname(path.resolve(runsFile)), list = [];
  for (const [folder, arms] of Object.entries(JSON.parse(fs.readFileSync(runsFile, 'utf8')))) {
    const { questionFile, sources, lines } = await loadCorpus(path.resolve(base, folder));
    for (const [arm, dirs] of Object.entries(arms)) for (const dir of dirs) {
      const { runs } = JSON.parse(fs.readFileSync(path.resolve(base, dir, 'summary.json'), 'utf8'));
      for (const run of runs.filter(({ audit }) => audit?.passed)) {
        const text = fs.readFileSync(path.resolve(base, dir, `${run.pair}-${run.mode}.answer.md`), 'utf8');
        const parts = sections(text, questionFile.questions.map(({ id }) => id));
        for (const { id, status } of gradeAnswer(text, questionFile, sources, lines).questions) {
          list.push({ corpus: path.basename(folder), arm, run: `${dir}/${run.pair}`, question: questionFile.questions.find(q => q.id === id), status, section: parts.get(id) });
        }
      }
    }
  }
  return list;
}

const needsReading = ({ status }) => !['supported', 'absence_stated', 'missing'].includes(status);
const itemKey = ({ corpus, run, question }) => `${corpus}|${run}|${question.id}`;

async function write(runsFile, sheet, verdicts, keyFile) {
  for (const file of [sheet, verdicts, keyFile]) if (fs.existsSync(file)) throw new Error(`${file} exists; refusing to overwrite a review`);
  const groups = Map.groupBy((await answers(runsFile)).filter(needsReading), ({ corpus, question }) => `${corpus} ${question.id}`);
  const key = {}, lines = ['# Blind review', ''];
  for (const [name, items] of groups) {
    const { question } = items[0];
    lines.push(`## ${name}`, '', `**Question:** ${question.ask}`, '');
    if (question.kind === 'negative') lines.push('**Reference:** not in the documents.', '');
    else lines.push(`**Reference answer:** ${question.answer}`, '', `**Expected sources:** ${[...new Set(question.expected.map(e => e.source))].join(', ')}`, '');
    for (let i = items.length - 1; i > 0; i--) {
      const j = crypto.randomInt(i + 1);
      [items[i], items[j]] = [items[j], items[i]];
    }
    for (const item of items) {
      const id = `B-${crypto.randomBytes(3).toString('hex')}`;
      key[id] = itemKey(item);
      lines.push(`### ${id}`, '', ...scrub(item.section ?? '').split('\n').map(line => `> ${line}`), '');
    }
  }
  fs.writeFileSync(sheet, `${lines.join('\n')}\n`);
  fs.writeFileSync(verdicts, `${JSON.stringify(Object.fromEntries(Object.keys(key).map(id => [id, null])), null, 1)}\n`);
  fs.writeFileSync(keyFile, `${JSON.stringify(key, null, 1)}\n`);
  console.log(`${Object.keys(key).length} answers to ${groups.size} questions in ${sheet}`);
}

async function count(runsFile, verdictFile, keyFile) {
  const verdicts = JSON.parse(fs.readFileSync(verdictFile, 'utf8'));
  const byKey = new Map(Object.entries(JSON.parse(fs.readFileSync(keyFile, 'utf8'))).map(([id, key]) => [key, verdicts[id]]));
  const table = new Map(), wrong = new Map();
  for (const answer of await answers(runsFile)) {
    const verdict = needsReading(answer) ? byKey.get(itemKey(answer)) : answer.status === 'missing' ? 'wrong' : 'correct';
    if (!['correct', 'wrong'].includes(verdict)) throw new Error(`No verdict for ${itemKey(answer)}`);
    const cell = (table.get(answer.corpus) ?? table.set(answer.corpus, {}).get(answer.corpus))[answer.arm] ??= { correct: 0, all: 0 };
    cell.all++;
    if (verdict === 'correct') cell.correct++;
    else {
      const name = `${answer.corpus} ${answer.question.id}`;
      (wrong.get(name) ?? wrong.set(name, {}).get(name))[answer.arm] = (wrong.get(name)[answer.arm] ?? 0) + 1;
    }
  }
  const arms = [...new Set([...table.values()].flatMap(Object.keys))], show = cell => cell ? `${cell.correct}/${cell.all}` : '-';
  console.log(['task', ...arms].join('\t'));
  for (const [corpus, row] of table) console.log([corpus, ...arms.map(arm => show(row[arm]))].join('\t'));
  console.log(['total', ...arms.map(arm => show([...table.values()].map(row => row[arm]).filter(Boolean).reduce((sum, cell) => ({ correct: sum.correct + cell.correct, all: sum.all + cell.all }))))].join('\t'));
  console.log('\nwrong or missing, by question');
  for (const [name, row] of wrong) console.log([name, ...arms.map(arm => `${arm} ${row[arm] ?? 0}`)].join('\t'));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [command, ...files] = process.argv.slice(2);
  if (command === 'write' && files.length === 4) await write(...files);
  else if (command === 'count' && files.length === 3) await count(...files);
  else throw new Error('Usage: blind-sheet.mjs write RUNS.json SHEET.md VERDICTS.json KEY.json | count RUNS.json VERDICTS.json KEY.json');
}
