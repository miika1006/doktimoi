#!/usr/bin/env node
// The blind sheet of the one-question sessions: every answer of the three arms, grouped by question,
// shuffled and without its arm. The verdicts are counted per arm.
//   node blind-one.mjs write SHEET.md VERDICTS.json KEY.json
//   node blind-one.mjs count VERDICTS.json KEY.json
import fs from 'node:fs';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { scrub } from '../../prereg-blind.mjs';

const at = file => fileURLToPath(new URL(file, import.meta.url));
const ARMS = ['files', 'today', 'simple'];
const [command, ...files] = process.argv.slice(2);

if (command === 'write' && files.length === 3) {
  for (const file of files) if (fs.existsSync(file)) throw new Error(`${file} exists; refusing to overwrite a review`);
  const { questions } = JSON.parse(fs.readFileSync(at('../../corpora/sqlalchemy/questions.json'), 'utf8'));
  const key = {}, lines = ['# Blind review, one question per session', ''];
  for (const id of fs.readdirSync(at('one-files')).sort()) {
    const question = questions.find(q => q.id === id);
    lines.push(`## sqlalchemy ${id}`, '', `**Question:** ${question.ask}`, '',
      question.kind === 'negative' ? '**Reference:** not in the documents.' : `**Reference answer:** ${question.answer}`, '');
    const items = ARMS.map(arm => ({ arm, order: crypto.randomInt(2 ** 40) })).sort((a, b) => a.order - b.order);
    for (const { arm } of items) {
      const folder = at(`one-${arm}/${id}`), name = fs.readdirSync(folder).find(file => file.endsWith('.answer.md'));
      const label = `C-${crypto.randomBytes(3).toString('hex')}`;
      key[label] = `${arm}|${id}`;
      lines.push(`### ${label}`, '', ...scrub(fs.readFileSync(`${folder}/${name}`, 'utf8')).split('\n').map(line => `> ${line}`), '');
    }
  }
  const [sheet, verdicts, keyFile] = files;
  fs.writeFileSync(sheet, `${lines.join('\n')}\n`);
  fs.writeFileSync(verdicts, `${JSON.stringify(Object.fromEntries(Object.keys(key).map(label => [label, null])), null, 1)}\n`);
  fs.writeFileSync(keyFile, `${JSON.stringify(key, null, 1)}\n`);
  console.log(`${Object.keys(key).length} answers in ${sheet}`);
} else if (command === 'count' && files.length === 2) {
  const [verdicts, key] = files.map(file => JSON.parse(fs.readFileSync(file, 'utf8')));
  for (const arm of ARMS) {
    const items = Object.entries(key).filter(([, value]) => value.startsWith(`${arm}|`));
    for (const [label] of items) if (!['correct', 'wrong'].includes(verdicts[label])) throw new Error(`No verdict for ${label}`);
    const wrong = items.filter(([label]) => verdicts[label] === 'wrong').map(([, value]) => value.split('|')[1]);
    console.log(`${arm}\t${items.length - wrong.length}/${items.length}${wrong.length ? `\twrong: ${wrong.join(', ')}` : ''}`);
  }
} else throw new Error('Usage: blind-one.mjs write SHEET.md VERDICTS.json KEY.json | count VERDICTS.json KEY.json');
