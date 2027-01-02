/**
 * Does the recognizer read as much from our drawing of a page as from today's? Argument: part/parts; writes do<part>.json for sum-drawing.py.
 * With OWN_CANVAS=1 pdf.js draws our page too, on the canvas of canvas.mjs.
 */
import { CORPORA, PRODUCT, library, models, product, workIn } from '../paths.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { Doc, readPage } from './pdf.mjs';
import { drawPage } from './page.mjs';
import { drawWithPdfjs } from './canvas.mjs';
import { png } from './draw-page.mjs';
workIn('pdf');
const R = PRODUCT;
const pdfjs = await product('node_modules/pdfjs-dist/legacy/build/pdf.mjs');
const { createCanvas } = library('@napi-rs/canvas');
const { createReader } = await product('scripts/ocr-reader.mjs');
const base = R + 'node_modules/pdfjs-dist/';
const reader = await createReader({ ...models(), threads: 1 });
const [pi, pn] = (process.argv[2] ?? '0/1').split('/').map(Number);
const B = CORPORA;
const files = fs
  .readdirSync(B, { recursive: true })
  .filter(f => /\.pdf$/i.test(f))
  .sort();
const words = s =>
  s
    .normalize('NFKC')
    .toLowerCase()
    .match(/[\p{L}\p{N}]{3,}/gu) ?? [];
const hit = (ref, got) => {
  const m = new Map();
  for (const w of got) m.set(w, (m.get(w) ?? 0) + 1);
  let n = 0;
  for (const w of ref)
    if (m.get(w) > 0) {
      m.set(w, m.get(w) - 1);
      n++;
    }
  return n;
};
const rows = [];
const t0 = performance.now();
const kinds = {};
for (const f of files.filter((_, i) => i % pn === pi)) {
  if (performance.now() - t0 > 50000) break;
  const buf = fs.readFileSync(path.join(B, f));
  let doc, pages;
  try {
    doc = new Doc(buf);
    pages = doc.pages();
  } catch {
    continue;
  }
  const n = (f.length * 7 + pi) % pages.length;
  const p = readPage(doc, pages[n]);
  const ref = words(
    p.items
      .filter(i => !i.hidden)
      .map(i => i.str)
      .join(' '),
  );
  if (ref.length < 60 || ref.length > 700) continue;
  let t = performance.now();
  const options = () => ({
    data: new Uint8Array(buf),
    isEvalSupported: false,
    verbosity: 0,
    cMapUrl: base + 'cmaps/',
    cMapPacked: true,
    standardFontDataUrl: base + 'standard_fonts/',
    useSystemFonts: false,
    wasmUrl: base + 'wasm/',
  });
  const d = process.env.OWN_CANVAS ? await drawWithPdfjs(pdfjs, options(), n + 1, 2.5) : drawPage(doc, pages[n], 2.5);
  const own = performance.now() - t;
  if (d.stats && d.stats.glyphs + d.stats.replaced < 200) {
    rows.push({ skip: 1 });
    continue;
  }
  for (const x of p.fonts)
    kinds[x.sub + (x.desc ? [...x.desc.keys()].filter(k => /File/.test(k)).join() : '')] =
      (kinds[x.sub + (x.desc ? [...x.desc.keys()].filter(k => /File/.test(k)).join() : '')] ?? 0) + 1;
  const a = await reader.read(png(d));
  t = performance.now();
  const j = await pdfjs.getDocument(options()).promise;
  const pg = await j.getPage(n + 1),
    vp = pg.getViewport({ scale: 2.5 }),
    c = createCanvas(Math.ceil(vp.width), Math.ceil(vp.height));
  await pg.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
  const js = performance.now() - t;
  const b = await reader.read(c.toBuffer('image/png'));
  const A = words(a.lines.map(l => l.text).join(' ')),
    Bw = words(b.lines.map(l => l.text).join(' '));
  rows.push({
    f: path.basename(f),
    p: n + 1,
    ref: ref.length,
    own: hit(ref, A),
    js: hit(ref, Bw),
    images: p.images.length,
    ownMs: Math.round(own),
    jsMs: Math.round(js),
  });
}
fs.writeFileSync(`do${pi}.json`, JSON.stringify({ rows, kinds }));
process.exit(0);
