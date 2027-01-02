/** Do the tags of today's library give the same table rows as our own reader? Argument: part/parts; prints the sums of its part. */
import fs from 'node:fs';
import path from 'node:path';
import { PRODUCT, documents, product } from '../paths.mjs';
import { Doc } from './pdf.mjs';
import { structure } from './tables.mjs';
const pdfjs = await product('node_modules/pdfjs-dist/legacy/build/pdf.mjs');
const base = PRODUCT + 'node_modules/pdfjs-dist/';
const flat = s => s.normalize('NFKC').replace(/[\s\u00ad\u2010-\u2015-]+/g, '');
const [pi, pn] = (process.argv[2] ?? '0/1').split('/').map(Number);
const out = { files: 0, ownTables: 0, ownRows: 0, ownFull: 0, sameRow: 0, sameFull: 0, libTables: 0, libRows: 0, ms: 0, list: [] };
for (const f of documents(/\.pdf$/i).filter((_, i) => i % pn === pi)) {
  const buf = fs.readFileSync(f);
  let s;
  try {
    s = structure(new Doc(buf));
  } catch {
    continue;
  }
  if (!s) continue;
  const own = [];
  const row = (q, r) => {
    if (q.s === 'TR') r.push(q.kids.filter(c => c.s === 'TD' || c.s === 'TH').map(c => flat(s.str(c))));
    else for (const k of q.kids ?? []) row(k, r);
  };
  const walk = n => {
    if (n.s === 'Table') {
      const r = [];
      row(n, r);
      const real = r.filter(q => q.length);
      if (real.length) {
        out.ownTables++;
        own.push(...real);
      }
    } else for (const k of n.kids ?? []) walk(k);
  };
  for (const n of s.tree) walk(n);
  if (!own.length) continue;
  out.files++;
  const t = performance.now(),
    lib = [];
  const doc = await pdfjs.getDocument({
    data: new Uint8Array(buf),
    isEvalSupported: false,
    verbosity: 0,
    cMapUrl: base + 'cmaps/',
    cMapPacked: true,
    standardFontDataUrl: base + 'standard_fonts/',
    useSystemFonts: false,
    wasmUrl: base + 'wasm/',
  }).promise;
  for (let n = 1; n <= doc.numPages; n++) {
    const p = await doc.getPage(n),
      tree = await p.getStructTree();
    if (!tree) continue;
    const c = await p.getTextContent({ includeMarkedContent: true }),
      text = new Map(),
      open = [];
    for (const i of c.items) {
      if (i.type === 'beginMarkedContentProps' || i.type === 'beginMarkedContent') open.push(i.id ?? null);
      else if (i.type === 'endMarkedContent') open.pop();
      else if (i.str !== undefined) {
        const id = open.findLast(x => x);
        if (id) text.set(id, (text.get(id) ?? '') + i.str + (i.hasEOL ? ' ' : ''));
      }
    }
    const str = x => (x.type === 'content' ? (text.get(x.id) ?? '') : (x.children ?? []).map(str).join(' '));
    const rows = (x, r) => {
      if (x.role === 'TR') r.push((x.children ?? []).filter(c => c.role === 'TD' || c.role === 'TH').map(c => flat(str(c))));
      else for (const k of x.children ?? []) rows(k, r);
    };
    const go = x => {
      if (x.role === 'Table') {
        const r = [];
        rows(x, r);
        const real = r.filter(q => q.length);
        if (real.length) {
          out.libTables++;
          lib.push(...real);
        }
      } else for (const k of x.children ?? []) go(k);
    };
    go(tree);
    p.cleanup();
  }
  await doc.loadingTask?.destroy?.();
  out.ms += performance.now() - t;
  const have = new Map();
  for (const r of lib) {
    const k = r.join('|');
    have.set(k, (have.get(k) ?? 0) + 1);
  }
  let miss = [];
  for (const r of own) {
    const full = r.filter(Boolean).length > 1;
    out.ownRows++;
    if (full) out.ownFull++;
    const k = r.join('|');
    if (have.get(k) > 0) {
      have.set(k, have.get(k) - 1);
      out.sameRow++;
      if (full) out.sameFull++;
    } else if (full) miss.push(k);
  }
  out.libRows += lib.length;
  if (miss.length)
    out.list.push([
      path.basename(f).slice(0, 44),
      own.length,
      lib.length,
      miss.length,
      miss[0].slice(0, 110),
      [...have].find(([k, c]) => c > 0)?.[0].slice(0, 110),
    ]);
}
console.log(JSON.stringify(out));
process.exit(0);
