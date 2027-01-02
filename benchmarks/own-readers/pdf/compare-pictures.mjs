/**
 * Reads the same pages twice, both drawn by today's pdf.js and canvas: whole as today, and only the places that hold a picture or shapes
 * like letters. Argument: part/parts; writes a<part>.json for sum-pictures.mjs.
 */
import { PRODUCT, library, models, product, workIn } from '../paths.mjs';
import fs from 'node:fs';
import { areas, nonsense, places, rowsOfShapes, textBoxes } from './places.mjs';
workIn('pdf');
const R = PRODUCT;
const pdfjs = await product('node_modules/pdfjs-dist/legacy/build/pdf.mjs');
const { createCanvas } = library('@napi-rs/canvas');
const { createReader } = await product('scripts/ocr-reader.mjs');
const { additionalOcrLines } = await product('scripts/extraction.mjs');
const { pageLines } = await product('scripts/pdftext.mjs');
const [pi, pn] = (process.argv[2] ?? '0/1').split('/').map(Number);
const list = JSON.parse(fs.readFileSync('pages.json'));
const base = R + 'node_modules/pdfjs-dist/';
const settings = models();
const reader = await createReader({ ...settings, threads: 1 });
const rows = [];
for (const [f, n] of list.filter((_, i) => i % pn === pi)) {
  const buf = fs.readFileSync(f),
    row = { f: f.split('/').at(-1), n: n + 1 };
  let t = performance.now();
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
  const { items: all } = await pg.getTextContent(),
    bad = nonsense(all),
    items = all.filter(item => !bad.has(item.fontName));
  const native = pageLines(
    items,
    () => false,
    () => false,
  )
    .map(l => l.text)
    .join('\n');
  const { pictures, shapes } = places(await pg.getOperatorList(), pdfjs.OPS, vp);
  await pg.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
  row.drawMs = performance.now() - t;
  // A page without text of its own is read whole, like a scan.
  const list = native.trim()
    ? areas(
        [
          ...pictures,
          ...rowsOfShapes(shapes),
          ...textBoxes(
            all.filter(item => bad.has(item.fontName)),
            vp,
          ),
        ],
        textBoxes(items, vp),
        c.width,
        c.height,
        2.5,
      )
    : [[0, 0, c.width, c.height]];
  t = performance.now();
  const own = [];
  row.ownMP = 0;
  for (const [x0, y0, x1, y1] of list) {
    const cut = createCanvas(x1 - x0, y1 - y0);
    cut.getContext('2d').drawImage(c, -x0, -y0);
    row.ownMP += ((x1 - x0) * (y1 - y0)) / 1e6;
    const res = await reader.read(cut.toBuffer('image/png'));
    own.push(res.lines.map(l => l.text).join('\n'));
  }
  row.ownMs = performance.now() - t;
  row.own = native.trim() ? additionalOcrLines(own.join('\n'), native) : own[0];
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
