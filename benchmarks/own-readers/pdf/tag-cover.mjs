/** How much of a tagged page's text do the tags reach? */
import { CORPORA } from '../paths.mjs';
import fs from 'node:fs';
import { Doc, readPage, Stream } from './pdf.mjs';
import { structure } from './tables.mjs';
const B = CORPORA;
const files = fs
  .readdirSync(B, { recursive: true })
  .filter(f => /\.pdf$/i.test(f))
  .sort();
const H = { 100: 0, '95-99': 0, '50-94': 0, '<50': 0 };
let pagesT = 0;
const low = [];
let widgets = 0,
  filled = 0,
  ap = 0;
const forms = [];
for (const f of files) {
  let d;
  try {
    d = new Doc(fs.readFileSync(B + f));
  } catch {
    continue;
  }
  const P = d.pages();
  for (const p of P) {
    const an = d.get(p.dict.get('Annots'));
    for (const r of Array.isArray(an) ? an : []) {
      const a = d.get(r);
      const st = d.get(a?.get?.('Subtype'))?.name;
      if (st === 'Widget' || st === 'FreeText') {
        widgets++;
        const v = d.get(a.get('V')) ?? d.get(d.get(a.get('Parent'))?.get?.('V'));
        if (v instanceof Uint8Array && v.length) {
          filled++;
          forms.push(f.slice(-45));
        }
        const n = d.get(d.get(a.get('AP'))?.get?.('N'));
        if (n instanceof Stream) ap++;
      }
    }
  }
  const s = structure(d);
  if (!s) continue;
  const reach = new Map();
  const walk = n => {
    if (n.mc) {
      const k = n.mc[0];
      if (!reach.has(k)) reach.set(k, new Set());
      reach.get(k).add(n.mc[1]);
    }
    for (const k of n.kids ?? []) walk(k);
  };
  for (const n of s.tree) walk(n);
  P.forEach((p, i) => {
    let all = 0,
      got = 0;
    for (const t of readPage(d, p).items) {
      const n = t.str.replace(/\s/g, '').length;
      all += n;
      if (t.mcid !== undefined && reach.get(i)?.has(t.mcid)) got += n;
    }
    if (all < 20) return;
    pagesT++;
    const q = got / all;
    H[q === 1 ? '100' : q >= 0.95 ? '95-99' : q >= 0.5 ? '50-94' : '<50']++;
    if (q < 0.95 && low.length < 6) low.push(f.slice(-40) + ' p' + (i + 1) + ' ' + Math.round(q * 100) + '%');
  });
}
console.log('pages of tagged documents', pagesT, H, low);
console.log({ widgets, filled, ap }, [...new Set(forms)].slice(0, 5));
