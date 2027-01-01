/** Compares two outputs of compare.mjs. */
import fs from 'node:fs';
const read = l => Object.assign({}, ...l.split(',').map(f => JSON.parse(fs.readFileSync(f))));
const [a, b] = process.argv.slice(2, 4).map(read);
let same = 0,
  chars = 0,
  lines = 0,
  other = 0;
for (const k in b) {
  chars += a[k].text.length;
  const x = a[k].text.split('\n'),
    y = b[k].text.split('\n');
  lines += x.length;
  if (a[k].text === b[k].text) {
    same++;
    continue;
  }
  const p = x.filter(l => !y.includes(l)),
    q = y.filter(l => !x.includes(l));
  other += p.length;
  console.log(k.slice(0, 6), JSON.stringify(p.slice(0, 3)).slice(0, 200), JSON.stringify(q.slice(0, 3)).slice(0, 200));
}
console.log(
  'same text',
  same,
  'of',
  Object.keys(b).length,
  'pages;',
  other,
  'of',
  lines,
  'lines differ;',
  chars,
  'characters; ms',
  Object.keys(b).reduce((s, k) => s + a[k].ms, 0),
  Object.keys(b).reduce((s, k) => s + b[k].ms, 0),
);
