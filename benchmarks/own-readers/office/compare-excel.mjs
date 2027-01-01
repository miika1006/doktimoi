/** The same cells as today's library for every .xlsx and .xlsm? Argument: part/parts. */
import { ROOT, library } from '../paths.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { read } from './xlsx.mjs';
const X = library('xlsx');
const C = ROOT;
const files = ['benchmarks/corpora', 'examples'].flatMap(d =>
  fs
    .readdirSync(C + d, { recursive: true })
    .filter(f => /\.xls[xm]$/i.test(f))
    .map(f => path.join(C + d, f)),
);
const [pi, pn] = (process.argv[2] ?? '0/1').split('/').map(Number);
let n = 0,
  t1 = 0,
  t2 = 0;
const diff = { v: 0, w: 0, f: 0, z: 0, cell: 0 },
  seen = new Map(),
  fm = new Map();
let d14 = 0,
  lang = 0,
  wb = 0;
for (const f of files.filter((_, i) => i % pn === pi)) {
  const b = fs.readFileSync(f);
  let a,
    o,
    t = performance.now();
  try {
    a = X.read(b, { type: 'buffer', cellFormula: true, sheetStubs: true, cellNF: true, cellDates: false });
  } catch (e) {
    console.log('today fails', path.basename(f), e.message);
    continue;
  }
  t1 += performance.now() - t;
  t = performance.now();
  try {
    o = read(b);
  } catch (e) {
    console.log('own fails', path.basename(f), e.stack.split('\n').slice(0, 2).join(' '));
    continue;
  }
  t2 += performance.now() - t;
  wb++;
  const note = (k, ...r) => {
    diff[k]++;
    const key = k + ' ' + (k === 'w' ? r[3] : path.basename(f));
    if (!seen.has(key))
      seen.set(key, [
        0,
        r
          .map(x => JSON.stringify(x))
          .join(' ')
          .slice(0, 220) +
          ' ' +
          path.basename(f).slice(0, 30),
      ]);
    seen.get(key)[0]++;
  };
  for (const s of o.sheets) {
    const q = a.Sheets[s.name];
    if (!q) {
      console.log('sheet', s.name);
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
      if (y.z === 'm/d/yy') d14++;
      if (/\[\$-(?!409)/.test(y.z) && /m{3,}|d{3,}/.test(y.z)) lang++;
      if (x.t !== 'e' && x.v !== y.v) note('v', k, x.v, y.v);
      const xw = x.v === undefined ? undefined : (x.w ?? String(x.v)),
        yw = y.w;
      if (x.t !== 'e' && (xw ?? '').trim() !== (yw ?? '').trim()) note('w', xw, yw, x.v, y.z);
      if ((x.f ?? '') !== (y.f ?? '')) note('f', k, x.f, y.f);
      if ((x.z ?? 'General') !== (y.z ?? 'General')) note('z', k, x.z, y.z);
    }
  }
}
console.log(JSON.stringify({ workbooks: wb, cells: n, different: diff, msToday: Math.round(t1), msOwn: Math.round(t2), shortDates: d14, localMonths: lang }));
for (const [k, [c, e]] of [...seen].sort((a, b) => b[1][0] - a[1][0]).slice(0, 12)) console.log(c, k.slice(0, 60), e);
