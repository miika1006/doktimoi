/** The same records as today's library on files and 20,000 random texts? */
import { CORPORA, ROOT, product } from '../paths.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { csv } from './csv.mjs';
const { parse } = await product('node_modules/csv-parse/lib/sync.js');
const texts = [];
for (const r of [CORPORA, ROOT + 'examples'])
  for (const f of fs.readdirSync(r, { recursive: true }))
    if (/\.(csv|tsv)$/i.test(f)) texts.push([f, fs.readFileSync(path.join(r, f), 'utf8').replace(/\r\n/g, '\n')]);
let same = 0,
  n = 0,
  t1 = 0,
  t2 = 0;
const opt = d => ({ delimiter: d, quote: d === '\t' ? false : '"', bom: true, relax_quotes: true, info: true, skip_empty_lines: true, cast: false });
const files = texts.length;
let seed = 7;
const rnd = k => (seed = (seed * 16807) % 2147483647) % k;
for (let i = 0; i < 20000; i++) {
  let s = '';
  const w = 2 + rnd(3),
    h = 1 + rnd(4);
  for (let y = 0; y < h; y++) {
    s +=
      Array.from({ length: w }, () => {
        const k = rnd(6);
        return k === 0 ? '"a ""b"" c"' : k === 1 ? '"x\ny"' : k === 2 ? 'say "hi"' : k === 3 ? '' : k === 4 ? '"q"z' : 'plain ä ' + rnd(99);
      }).join(',') + '\n';
    if (rnd(5) === 0) s += '\n';
  }
  texts.push(['random' + i, s]);
}
const bad = [];
let uneven = 0;
for (const [f, s] of texts) {
  const d = /\.tsv$/i.test(f) ? '\t' : [',', ';', '\t', '|'].sort((a, b) => s.split('\n')[0].split(b).length - s.split('\n')[0].split(a).length)[0];
  n++;
  let a,
    b,
    t = performance.now();
  try {
    a = parse(s, opt(d)).map(x => [x.record, x.info.lines]);
  } catch (e) {
    a = e.code;
  }
  t1 += performance.now() - t;
  t = performance.now();
  try {
    b = csv(s, { delimiter: d, quote: d === '\t' ? null : '"' }).map(x => [x.record, x.line]);
  } catch (e) {
    b = e.message;
  }
  t2 += performance.now() - t;
  if (typeof a === 'string' && /INCONSISTENT/.test(a)) {
    uneven++;
    if (!f.startsWith('random')) console.log('today refuses uneven rows:', f);
    continue;
  }
  const x = JSON.stringify(a),
    y = JSON.stringify(b);
  if (x === y) same++;
  else bad.push(`${f} ${JSON.stringify(s).slice(0, 120)}\n  today ${x.slice(0, 160)}\n  own   ${y.slice(0, 160)}`);
}
console.log(
  files,
  'files and',
  n - files,
  'random texts:',
  same,
  'the same,',
  uneven,
  'refused today for uneven rows; ms today',
  Math.round(t1),
  'own',
  Math.round(t2),
);
console.log(bad.slice(0, 5).join('\n'));
