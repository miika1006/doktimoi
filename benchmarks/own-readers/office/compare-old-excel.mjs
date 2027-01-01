/** The same cells as today's library for .xls and .xlsb of Apache POI's tests? Argument: part/parts. */
import { ROOT, library, workIn } from '../paths.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { xls, xlsb } from './xls.mjs';
workIn('office');
const X = library('xlsx');
const files = ['poi/test-data/spreadsheet']
  .flatMap(d =>
    fs
      .readdirSync(d)
      .filter(f => /\.xlsb?$/i.test(f))
      .map(f => path.join(d, f)),
  )
  .concat([ROOT + 'examples/formats/legacy-pricing.xls', ROOT + 'examples/extended/image-policy.xls']);
const [pi, pn] = (process.argv[2] ?? '0/1').split('/').map(Number);
console.error = () => {};
let n = 0,
  t1 = 0,
  t2 = 0,
  wb = 0,
  both = 0;
const diff = { v: 0, w: 0, f: 0, z: 0, cell: 0 },
  seen = new Map(),
  only = [];
let F = 0;
for (const f of files.filter((_, i) => i % pn === pi)) {
  const b = fs.readFileSync(f);
  let a,
    o,
    ea,
    eo,
    t = performance.now();
  try {
    a = X.read(b, { type: 'buffer', cellFormula: true, sheetStubs: true, cellNF: true, cellDates: false });
  } catch (e) {
    ea = String(e?.message ?? e);
  }
  t1 += performance.now() - t;
  t = performance.now();
  try {
    o = /b$/i.test(f) ? xlsb(b) : xls(b);
  } catch (e) {
    eo = e.message + ' ' + (e.stack ?? '').split('\n')[1];
  }
  t2 += performance.now() - t;
  if (!a && !o) {
    both++;
    continue;
  }
  if (!a) {
    only.push('only own reads ' + path.basename(f) + ' ' + String(ea).slice(0, 50));
    continue;
  }
  if (!o) {
    only.push('ONLY TODAY READS ' + path.basename(f) + ' ' + String(eo).slice(0, 160));
    continue;
  }
  wb++;
  const note = (k, ...r) => {
    diff[k]++;
    const key = k + ' ' + path.basename(f);
    if (!seen.has(key))
      seen.set(key, [
        0,
        r
          .map(x => JSON.stringify(x))
          .join(' ')
          .slice(0, 200),
      ]);
    seen.get(key)[0]++;
  };
  for (const s of o.sheets) {
    const q = a.Sheets[s.name];
    if (!q) {
      only.push('sheet ' + JSON.stringify(s.name) + ' ' + path.basename(f));
      continue;
    }
    const keys = new Set([...Object.keys(q).filter(k => /^[A-Z]+[1-9]\d*$/.test(k) && (q[k].v !== undefined || q[k].f !== undefined)), ...s.cells.keys()]);
    for (const k of keys) {
      n++;
      const x = q[k],
        y = s.cells.get(k);
      if (!x || !y || (x.v === undefined && x.f === undefined)) {
        note('cell', s.name, k, x ?? null, y ?? null);
        continue;
      }
      if (y.f) F++;
      if (x.t !== 'e' && x.v !== y.v && !(Number.isNaN(x.v) && Number.isNaN(y.v))) note('v', k, x.v, y.v, x.f);
      const xw = x.v === undefined ? undefined : (x.w ?? String(x.v));
      if (x.t !== 'e' && (xw ?? '').trim() !== (y.w ?? '').trim()) note('w', xw, y.w, x.v, y.z);
      const nf = s => (s ?? '').replace(/\s+/g, '');
      if (nf(x.f) !== nf(y.f)) note('f', k, x.f, y.f, y.bad);
      if ((x.z ?? 'General') !== (y.z ?? 'General')) note('z', k, x.z, y.z);
    }
  }
}
console.log(JSON.stringify({ workbooks: wb, neither: both, cells: n, formulas: F, different: diff, msToday: Math.round(t1), msOwn: Math.round(t2) }));
console.log(only.slice(0, 14).join('\n'));
for (const [k, [c, e]] of [...seen].sort((a, b) => b[1][0] - a[1][0]).slice(0, 22)) console.log(c, k.slice(0, 50), e);
