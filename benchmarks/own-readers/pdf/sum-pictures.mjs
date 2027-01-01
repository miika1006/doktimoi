/** Adds up the files that compare-pictures.mjs wrote (a0.json, a1.json, ...). */
import { workIn } from '../paths.mjs';
import fs from 'node:fs';
workIn('pdf');
const rows = fs
  .readdirSync('.')
  .filter(f => /^a\d\.json$/.test(f))
  .flatMap(f => JSON.parse(fs.readFileSync(f)));
const words = s =>
  (
    s
      .normalize('NFKC')
      .toLowerCase()
      .match(/[\p{L}\p{N}]+/gu) ?? []
  ).filter(w => w.length > 2);
const sum = k => rows.reduce((s, r) => s + (r[k] ?? 0), 0);
console.log(
  rows.length,
  'pages; megapixels read today',
  sum('jsMP').toFixed(0),
  'own',
  sum('ownMP').toFixed(0),
  '; seconds reading today',
  (sum('jsMs') / 1000).toFixed(1),
  'own',
  (sum('ownMs') / 1000).toFixed(1),
  '; drawing today',
  (sum('drawMs') / 1000).toFixed(1),
  'own',
  (sum('makeMs') / 1000).toFixed(1),
  '; pictures skipped',
  sum('skipped'),
);
let both = 0,
  onlyT = 0,
  onlyO = 0;
const L = [];
for (const r of rows) {
  const a = new Set(words(r.js)),
    b = new Set(words(r.own)),
    nat = new Set(words(r.native));
  const nj = words(r.native).join('');
  const t = [...a].filter(w => !b.has(w)),
    tr = t.filter(w => !nat.has(w) && !nj.includes(w)),
    o = [...b].filter(w => !a.has(w));
  both += a.size - t.length;
  onlyT += tr.length;
  onlyO += o.filter(w => !nat.has(w)).length;
  L.push([
    tr.length + o.length,
    r.f.slice(0, 34) + ' p' + r.n + (r.skipped ? ' (skipped ' + r.skipped + ')' : ''),
    'only today: ' + tr.slice(0, 14).join(' '),
    'only own: ' +
      o
        .filter(w => !nat.has(w))
        .slice(0, 14)
        .join(' '),
  ]);
}
console.log('words found by both', both, 'only today', onlyT, 'only own', onlyO);
for (const l of L.sort((x, y) => y[0] - x[0]).slice(0, 16)) console.log(l.slice(1).join('\n     ').slice(0, 420));
