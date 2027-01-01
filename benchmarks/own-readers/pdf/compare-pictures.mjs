/** Reads the same pages twice: drawn whole as today, and only the areas that hold a picture. Argument: part/parts; writes a<part>.json for sum-pictures.mjs. */
import { PRODUCT, library, models, product, workIn } from '../paths.mjs';
import fs from 'node:fs';
import { Doc, readPage } from './pdf.mjs';
import { drawPage } from './page.mjs';
workIn('pdf');
const R = PRODUCT;
const pdfjs = await product('node_modules/pdfjs-dist/legacy/build/pdf.mjs');
const { createCanvas, ImageData } = library('@napi-rs/canvas');
const { createReader } = await product('scripts/ocr-reader.mjs');
const { additionalOcrLines } = await product('scripts/extraction.mjs');
const { pageLines } = await product('scripts/pdftext.mjs');
const [pi, pn] = (process.argv[2] ?? '0/1').split('/').map(Number);
const list = JSON.parse(fs.readFileSync('pages.json'));
const base = R + 'node_modules/pdfjs-dist/';
const settings = models();
const reader = await createReader({ ...settings, threads: 1 });
const rows = [];
/** Rows of at least five shapes of about one height, side by side like letters. */
export function rowsOfShapes(shapes, least = 5) {
  const rows = [];
  for (const b of shapes.sort((x, y) => x[0] - y[0])) {
    const h = b[3] - b[1];
    const row = rows.find(
      r => Math.min(r.b[3], b[3]) - Math.max(r.b[1], b[1]) > 0.3 * Math.min(h, r.h) && b[0] - r.b[2] < 1.2 * Math.max(h, r.h) && h < 3 * r.h && r.h < 3 * h,
    );
    if (row) {
      row.b = [Math.min(row.b[0], b[0]), Math.min(row.b[1], b[1]), Math.max(row.b[2], b[2]), Math.max(row.b[3], b[3])];
      row.h = Math.max(row.h, h);
      row.n++;
    } else rows.push({ b: [...b], h, n: 1 });
  }
  return rows.filter(r => r.n >= least).map(r => [r.b[0] - r.h / 2, r.b[1] - r.h / 2, r.b[2] + r.h / 2, r.b[3] + r.h / 2]);
}
/** The joined areas of a page that hold pictures, in pixels of the drawn page. */
function areas(placed, W, H, scale) {
  const groups = [];
  for (const b of placed) {
    const c = [Math.max(0, b[0]), Math.max(0, b[1]), Math.min(W, b[2]), Math.min(H, b[3])];
    if (c[2] - c[0] < 1 || c[3] - c[1] < 1) continue;
    let g = c;
    for (let again = true; again;) {
      again = false;
      for (let k = groups.length - 1; k >= 0; k--) {
        const q = groups[k];
        if (q[0] <= g[2] + 3 && q[2] >= g[0] - 3 && q[1] <= g[3] + 3 && q[3] >= g[1] - 3) {
          g = [Math.min(q[0], g[0]), Math.min(q[1], g[1]), Math.max(q[2], g[2]), Math.max(q[3], g[3])];
          groups.splice(k, 1);
          again = true;
        }
      }
    }
    groups.push(g);
  }
  return groups
    .map(g => [Math.floor(g[0]), Math.floor(g[1]), Math.ceil(g[2]), Math.ceil(g[3])])
    .filter(g => g[2] - g[0] >= 20 * scale && g[3] - g[1] >= 8 * scale);
}
for (const [f, n] of list.filter((_, i) => i % pn === pi)) {
  const buf = fs.readFileSync(f),
    doc = new Doc(buf),
    p = readPage(doc, doc.pages()[n]);
  const row = { f: f.split('/').at(-1), n: n + 1 };
  let t = performance.now();
  const q = drawPage(doc, doc.pages()[n], 2.5),
    whole = createCanvas(q.w, q.h);
  whole.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(q.d), q.w, q.h), 0, 0);
  row.skipped = q.stats.unread;
  row.makeMs = performance.now() - t;
  // A page without text of its own is read whole, like a scan.
  const list = p.items.some(i => i.str.trim()) ? areas([...q.stats.placed, ...rowsOfShapes(q.stats.shapes)], q.w, q.h, 2.5) : [[0, 0, q.w, q.h]];
  t = performance.now();
  const own = [];
  row.ownMP = 0;
  for (const [x0, y0, x1, y1] of list) {
    const c = createCanvas(x1 - x0, y1 - y0);
    c.getContext('2d').drawImage(whole, -x0, -y0);
    row.ownMP += ((x1 - x0) * (y1 - y0)) / 1e6;
    const res = await reader.read(c.toBuffer('image/png'));
    own.push(res.lines.map(l => l.text).join('\n'));
  }
  row.ownMs = performance.now() - t;
  row.own = own.filter(Boolean).join('\n');
  t = performance.now();
  const j = await pdfjs.getDocument({
    data: new Uint8Array(buf),
    isEvalSupported: false,
    verbosity: 0,
    cMapUrl: base + 'cmaps/',
    cMapPacked: true,
    standardFontDataUrl: base + 'standard_fonts/',
    useSystemFonts: false,
    wasmUrl: base + 'wasm/',
  }).promise;
  const pg = await j.getPage(n + 1),
    vp = pg.getViewport({ scale: 2.5 }),
    c = createCanvas(Math.ceil(vp.width), Math.ceil(vp.height));
  const native = pageLines(
    (await pg.getTextContent()).items,
    () => false,
    () => false,
  )
    .map(l => l.text)
    .join('\n');
  await pg.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
  row.drawMs = performance.now() - t;
  t = performance.now();
  const res = await reader.read(c.toBuffer('image/png'));
  row.jsMs = performance.now() - t;
  row.jsMP = (vp.width * vp.height) / 1e6;
  row.js = additionalOcrLines(res.lines.map(l => l.text).join('\n'), native);
  row.native = native;
  rows.push(row);
  fs.writeFileSync(`a${pi}.json`, JSON.stringify(rows));
}
process.exit(0);
