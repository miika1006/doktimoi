/** How many rows of tagged tables does today's text hold as one whole line? Argument: part/parts. */
import { CORPORA, product } from '../paths.mjs';
import fs from 'node:fs';
import { Doc } from './pdf.mjs';
import { structure } from './tables.mjs';
+'scripts/';
const pdfjs = await product('node_modules/pdfjs-dist/legacy/build/pdf.mjs');
const { pageLines } = await product('scripts/pdftext.mjs');
const B = CORPORA;
const [pi, pn] = (process.argv[2] ?? '0/1').split('/').map(Number);
const files = fs
  .readdirSync(B, { recursive: true })
  .filter(f => /\.pdf$/i.test(f))
  .sort()
  .filter((_, i) => i % pn === pi);
const sq = s => s.normalize('NFKC').replace(/[\s\u00ad-]+/g, '');
let rows = 0,
  whole = 0,
  full = 0,
  tables = 0,
  clean = 0;
const bad = [];
for (const f of files) {
  const buf = fs.readFileSync(B + f);
  let s;
  try {
    s = structure(new Doc(buf));
  } catch {
    continue;
  }
  if (!s) continue;
  const T = [];
  const walk = n => {
    if (n.s === 'Table') {
      const r = [];
      const tr = q => {
        if (q.s === 'TR') r.push(q.kids.filter(c => c.s === 'TD' || c.s === 'TH').map(c => s.str(c).replace(/\s+/g, ' ').trim()));
        else for (const k of q.kids ?? []) tr(k);
      };
      tr(n);
      const real = r.filter(q => q.filter(Boolean).length > 1);
      if (real.length > 1) T.push(real);
    } else for (const k of n.kids ?? []) walk(k);
  };
  for (const n of s.tree) walk(n);
  if (!T.length) continue;
  const j = await pdfjs.getDocument({ data: new Uint8Array(buf), isEvalSupported: false, verbosity: 0 }).promise;
  const L = [];
  for (let p = 1; p <= j.numPages; p++)
    for (const l of pageLines(
      (await (await j.getPage(p)).getTextContent()).items,
      () => false,
      () => false,
    ))
      L.push(sq(l.text));
  for (const t of T) {
    tables++;
    let ok = 0;
    for (const r of t) {
      rows++;
      const c = r.filter(Boolean).map(sq);
      if (
        L.some(l => {
          let at = 0;
          for (const x of c) {
            const i = l.indexOf(x, at);
            if (i < 0) return false;
            at = i + x.length;
          }
          return true;
        })
      ) {
        whole++;
        ok++;
      } else if (
        L.some(l => {
          let at = 0;
          for (const x of c) {
            const i = l.indexOf(x.slice(0, 10), at);
            if (i < 0) return false;
            at = i + 1;
          }
          return true;
        })
      )
        full++;
    }
    if (ok === t.length) clean++;
    else
      bad.push([
        f.slice(-60),
        ok,
        t.length,
        t
          .find(r => !L.some(l => r.filter(Boolean).every(x => l.includes(sq(x)))))
          ?.map(x => x.slice(0, 40))
          .join(' | '),
      ]);
  }
}
console.log(JSON.stringify({ tables, rows, wholeRowOnOneLine: whole, rowStartsOnOneLine: full, tablesAllWhole: clean }));
for (const b of bad.slice(0, 2)) console.log('  ', b.join(' ; ').slice(0, 260));
process.exit(0);
