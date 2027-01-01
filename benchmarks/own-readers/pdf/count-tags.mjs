/** How many of the test PDFs carry tags, tables, headings, bookmarks and form fields? */
import { CORPORA } from '../paths.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { Doc, Stream } from './pdf.mjs';
const B = CORPORA;
const files = fs
  .readdirSync(B, { recursive: true })
  .filter(f => /\.pdf$/i.test(f))
  .sort();
const T = {},
  per = {};
for (const f of files) {
  let d;
  try {
    d = new Doc(fs.readFileSync(path.join(B, f)));
  } catch (e) {
    continue;
  }
  const c = f.split(path.sep)[0],
    k = (per[c] ??= { files: 0, tagged: 0, headings: 0, tables: 0, rows: 0, cells: 0, th: 0, outlines: 0, fields: 0, withTables: 0, alt: 0 });
  k.files++;
  const root = d.get(d.trailer?.get('Root') ?? d.root);
  const cat = root instanceof Map ? root : d.catalog;
  if (!cat) {
    k.noroot = (k.noroot ?? 0) + 1;
    continue;
  }
  if (d.get(d.get(cat.get('Outlines'))?.get?.('First'))) k.outlines++;
  const form = d.get(cat.get('AcroForm'));
  if (Array.isArray(d.get(form?.get?.('Fields'))) && d.get(form.get('Fields')).length) k.fields++;
  const st = d.get(cat.get('StructTreeRoot'));
  if (!st) continue;
  const roles = d.get(st.get('RoleMap'));
  let n = 0,
    h = 0,
    t = 0,
    r = 0,
    td = 0,
    th = 0,
    alt = 0;
  const seen = new Set();
  const stack = [st.get('K')];
  while (stack.length && n < 300000) {
    let x = stack.pop();
    if (x && typeof x === 'object' && 'num' in x) {
      if (seen.has(x.num)) continue;
      seen.add(x.num);
    }
    x = d.get(x);
    if (Array.isArray(x)) {
      for (const y of x) stack.push(y);
      continue;
    }
    if (!(x instanceof Map)) continue;
    n++;
    let s = d.get(x.get('S'))?.name;
    for (let i = 0; i < 4 && roles?.get?.(s); i++) {
      const q = d.get(roles.get(s))?.name;
      if (!q || q === s) break;
      s = q;
    }
    if (s) T[s] = (T[s] ?? 0) + 1;
    if (/^H\d?$/.test(s)) h++;
    if (s === 'Table') t++;
    if (s === 'TR') r++;
    if (s === 'TD') td++;
    if (s === 'TH') th++;
    if (x.get('Alt')) alt++;
    if (x.has('K')) stack.push(x.get('K'));
  }
  if (n > 3) k.tagged++;
  if (h) k.headings++;
  if (t) k.withTables++;
  k.tables += t;
  k.rows += r;
  k.cells += td + th;
  k.th += th;
  k.alt += alt;
}
console.log(per);
console.log(
  Object.entries(T)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 26)
    .map(x => x.join(' '))
    .join(', '),
);
