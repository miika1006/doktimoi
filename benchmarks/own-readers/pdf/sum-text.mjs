/**
 * Adds up the files that compare-text.mjs wrote (r0.json, r1.json, ...). A word counts as joined or split in another way
 * when the other text of the page holds it once spaces and hyphens are left out. Argument: how many files to list.
 */
import fs from 'node:fs';
import { workIn } from '../paths.mjs';
workIn('pdf');
const rows = fs
  .readdirSync('.')
  .filter(file => /^r\d\.json$/.test(file))
  .flatMap(file => JSON.parse(fs.readFileSync(file)));
const words = text => text.normalize('NFKC').match(/[\p{L}\p{N}]+/gu) ?? [];
const squeezed = text => text.normalize('NFKC').replace(/[\s\u00ad\u2010-\u2015-]+/gu, '');
const bag = list => {
  const counts = new Map();
  for (const word of list) counts.set(word, (counts.get(word) ?? 0) + 1);
  return counts;
};
/** Words of one text that the other holds fewer times: those it holds only joined or split in another way, and the rest. */
const missing = (from, other) => {
  const there = bag(words(other)),
    whole = squeezed(other),
    otherwise = [],
    gone = [];
  for (const [word, n] of bag(words(from))) for (let left = n - (there.get(word) ?? 0); left > 0; left--) (whole.includes(word) ? otherwise : gone).push(word);
  return { otherwise, gone };
};
const sum = { files: rows.length, pages: 0, identicalPages: 0, words: 0, onlyToday: 0, onlyOwn: 0, joinedOrSplitOtherwise: 0, secondsToday: 0, secondsOwn: 0 };
const list = [];
for (const row of rows) {
  if (!row.own || !row.js) {
    console.log('FAILED', row.dir, row.file, row.error ?? '', row.jsError ?? '');
    continue;
  }
  sum.secondsToday += row.jsMs / 1000;
  sum.secondsOwn += row.ownMs / 1000;
  const gone = [],
    added = [];
  for (const [i, today] of row.js.entries()) {
    const own = row.own[i] ?? '';
    sum.pages++;
    sum.words += words(today).length;
    if (own === today) sum.identicalPages++;
    const a = missing(today, own),
      b = missing(own, today);
    sum.joinedOrSplitOtherwise += a.otherwise.length;
    gone.push(...a.gone);
    added.push(...b.gone);
  }
  sum.onlyToday += gone.length;
  sum.onlyOwn += added.length;
  if (gone.length + added.length) list.push([gone.length, added.length, row.dir, row.file, gone.slice(0, 8).join(' '), '| own', added.slice(0, 8).join(' ')]);
}
console.log(JSON.stringify(sum, (key, value) => (typeof value === 'number' ? Math.round(value * 10) / 10 : value)));
for (const entry of list.sort((a, b) => b[0] + b[1] - a[0] - a[1]).slice(0, Number(process.argv[2] ?? 25))) console.log(entry.join(' ').slice(0, 300));
