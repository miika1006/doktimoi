/** The same words and headings as today? Arguments: part/parts, then folders to add. */
import { CORPORA, ROOT, product } from '../paths.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { blocks } from './html.mjs';
const { html } = await product('scripts/html.mjs');
const [pi, pn] = (process.argv[2] ?? '0/1').split('/').map(Number);
const roots = [CORPORA, ROOT + 'examples', ...process.argv.slice(3)];
const files = roots
  .flatMap(r =>
    fs
      .readdirSync(r, { recursive: true })
      .filter(f => /\.html?$/i.test(f))
      .map(f => path.join(r, f)),
  )
  .filter(f => fs.statSync(f).isFile())
  .filter((_, i) => i % pn === pi);
const words = s => s.normalize('NFC').match(/[\p{L}\p{N}]+/gu) ?? [];
const bag = l => {
  const m = new Map();
  for (const w of l) m.set(w, (m.get(w) ?? 0) + 1);
  return m;
};
const minus = (a, b) => {
  const o = [];
  for (const [w, n] of a) for (let i = n - (b.get(w) ?? 0); i > 0; i--) o.push(w);
  return o;
};
let n = 0,
  same = 0,
  heads = 0,
  W = 0,
  lost = 0,
  extra = 0,
  t1 = 0,
  t2 = 0;
const rows = [];
const un = s => s.replace(/\\([\\`*_{}[\]()#+\-.!|<>~=])/g, '$1');
const t00 = performance.now();
for (const f of files) {
  if (performance.now() - t00 > 45000) break;
  const b = fs.readFileSync(f);
  let a;
  let t = performance.now();
  try {
    a = html(b).text;
  } catch {
    continue;
  }
  t1 += performance.now() - t;
  t = performance.now();
  const o = blocks(b.toString('utf8'));
  t2 += performance.now() - t;
  n++;
  const ot = o.map(x => (x.row ? x.row.map(c => (c.head ? 'header=' : 'cell=') + c.text).join(' ') : (x.h ? '#'.repeat(x.h) + ' ' : '') + x.text)).join('\n');
  const clean = s =>
    un(un(s))
      .replace(/\]\((?:[^()\s]|\([^()]*\))*(?: "[^"]*")?\)/g, '] ')
      .replace(/^row:/gm, '')
      .replace(/\((?:row|col)span=[^)]*\)/g, ' ')
      .replace(/\\n/g, ' ')
      .replace(/^```\S*$/gm, '');
  const A = bag(words(clean(a))),
    O = bag(words(ot));
  const l = minus(A, O),
    x = minus(O, A);
  W += words(clean(a)).length;
  lost += l.length;
  extra += x.length;
  const H = s =>
    (s.match(/^#{1,6} .+$/gm) ?? [])
      .map(z => words(un(z).replace(/\]\([^)]*\)/g, '] ')).join(' '))
      .filter(Boolean)
      .join('\n');
  const h =
    H(a) ===
    o
      .filter(z => z.h)
      .map(z => words(z.text).join(' '))
      .filter(Boolean)
      .join('\n');
  if (h) heads++;
  if (!l.length && !x.length) same++;
  else rows.push([l.length, x.length, path.basename(f), words(a).length, l.slice(0, 8).join(' '), '| extra', x.slice(0, 8).join(' ')]);
}
console.log(
  JSON.stringify({ files: n, sameWords: same, sameHeadings: heads, words: W, onlyToday: lost, onlyOwn: extra, msToday: Math.round(t1), msOwn: Math.round(t2) }),
);
rows.sort((a, b) => b[0] + b[1] - a[0] - a[1]);
console.log(
  rows
    .slice(0, 7)
    .map(r => r.join(' ').slice(0, 220))
    .join('\n'),
);
