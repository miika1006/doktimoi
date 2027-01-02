// Does better text from the documents reach the answer? Asks the questions of benchmarks/corpora/reader-formats one at a time, as an agent does with
// `batch --ask`, without an agent.
//   node benchmarks/own-readers/ask-questions.mjs [checkout] [words in the ids or groups ...]
// A question counts only if one passage shows the value together with what it belongs to:
//   on one line    the value and the strings of `line`, such as the name of its row;
//   in the passage the heading of its column and the strings of `passage`, such as its chapter;
//   in a table     the value stands in the column of its heading.
// It counts as readable if any stored passage of its document does so: then the reader did its work, and only the search did not bring it.
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parsePassages } from '../offline-metric.mjs';
import { openCorpus } from '../replay/replay.mjs';
import { CORPORA } from './paths.mjs';

const same = text =>
  String(text)
    .toLowerCase()
    .replace(/[☒☑]/g, '[x]')
    .replace(/☐/g, '[ ]')
    .replace(/[−–—‐‑\u00ad]/g, '-')
    .replace(/\\(?=[^\p{L}\p{N}\s])|[*_`"]/gu, '')
    .replace(/\s+/gu, ' ')
    .trim();
/** Whether the text holds these words, and not only as a part of a longer word or number: `7` is not in `17`, and `772` not in `-772`. */
export function holds(text, words) {
  const wanted = same(words);
  for (let at = text.indexOf(wanted); at >= 0; at = text.indexOf(wanted, at + 1)) {
    const before = text.slice(Math.max(0, at - 2), at);
    const after = text.slice(at + wanted.length, at + wanted.length + 2);
    const begins = !/^[\p{L}\p{N}]/u.test(wanted) || !(/[\p{L}\p{N}]$/u.test(before) || (/^\d/.test(wanted) && /(^|[\s|=(])-$|\d[.,]$/.test(before)));
    const ends = !/[\p{L}\p{N}]$/u.test(wanted) || !(/^[\p{L}\p{N}]/u.test(after) || (/\d$/.test(wanted) && /^[.,]\d/.test(after)));
    if (begins && ends) return true;
  }
  return false;
}
const cells = line => line.replace(/^\||\|$/g, '').split(/(?<!\\)\|/);

/** Whether a passage shows the value of a question together with what it belongs to. */
export function shows(text, { value, line = [], column, passage = [] }) {
  const whole = same(text);
  if (![...passage, ...(column ? [column] : [])].every(words => holds(whole, words))) return false;
  const lines = text.split('\n').map(same);
  return lines.some((row, at) => {
    if (!line.every(words => holds(row, words)) || !value.some(words => holds(row, words))) return false;
    if (!column || !row.startsWith('|')) return true;
    let first = at;
    while (lines[first - 1]?.startsWith('|')) first--;
    const under = lines.slice(first, at).flatMap(other => cells(other).flatMap((cell, n) => (holds(cell, column) ? [n] : [])));
    // A heading that stands outside the table, such as in the line above a passage that begins in its middle, cannot tell the column.
    return !under.length || cells(row).some((cell, n) => under.includes(n) && value.some(words => holds(cell, words)));
  });
}

async function main([checkout = '.', ...names]) {
  const folder = path.join(CORPORA, 'reader-formats');
  const { questions } = JSON.parse(await fs.readFile(path.join(folder, 'reading.json'), 'utf8'));
  const sources = JSON.parse(await fs.readFile(path.join(folder, 'sources.json'), 'utf8')).map(({ local }) => local.replace(/^docs\//, ''));
  const cli = path.resolve(checkout, 'plugin/skills/doktimoi/scripts/doktimoi.mjs');
  const work =
    process.env.DOKTIMOI_QUESTIONS_WORK ?? path.join(os.tmpdir(), 'doktimoi-questions', Buffer.from(path.resolve(checkout)).toString('hex').slice(-16));
  const corpus = {
    name: 'reader-formats',
    manifest: 'documents',
    documents: folder,
    file: path.join(folder, 'reading.json'),
    positives: [],
    set: { questions: [] },
  };
  const opened = await openCorpus(corpus, { cli, work });
  const { openIndex } = await import(pathToFileURL(path.join(path.dirname(cli), 'store.mjs')).href);
  const index = openIndex(path.join(opened.root, '.doktimoi', 'index.sqlite'), { readOnly: true });
  const { files } = JSON.parse(index.manifest());
  const groups = new Map();
  for (const question of questions) {
    if (names.length && !names.some(name => `${question.id} ${question.group}`.includes(name))) continue;
    const output = await opened.batch(['--ask', question.ask], 'lexical');
    const found = parsePassages(output, sources).filter(({ source }) => source === question.source);
    const answered = found.some(({ text }) => shows(text, question));
    const group = groups.get(question.group) ?? groups.set(question.group, []).get(question.group);
    const readable = (files[question.source]?.chunks ?? []).some(({ id }) => shows(index.body(id) ?? '', question));
    group.push(`${answered ? '+' : readable ? 'r' : '-'}${question.id}`);
    if (process.env.DOKTIMOI_QUESTIONS_SHOW)
      console.log(`\n######## ${question.id} ${answered} ${question.ask}\n${found.map(({ text }) => text).join('\n----\n')}`);
  }
  await opened.close();
  const count = list => `answered ${list.filter(id => id[0] === '+').length}, readable ${list.filter(id => id[0] !== '-').length} of ${list.length}`;
  for (const [group, list] of groups) console.log(`${group}: ${count(list)}  ${list.join(' ')}`);
  console.log(`together ${count([...groups.values()].flat())} (+ answered, r only readable, - neither)`);
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main(process.argv.slice(2));
