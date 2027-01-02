/**
 * Our drawing of pages in colour against pdf.js with canvas. Arguments: part/parts, and a folder for pairs of pictures (optional).
 * Writes page<part>.json: for each page the share of pixels that clearly differ after both are blurred a little.
 * With OWN_CANVAS=1 pdf.js draws both, once with its canvas and once with ours (canvas.mjs).
 */
import { CORPORA, PRODUCT, library, product, workIn } from '../paths.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { Doc } from './pdf.mjs';
import { drawPage } from './page.mjs';
import { drawWithPdfjs } from './canvas.mjs';
workIn('pdf');
const [pi, pn] = (process.argv[2] ?? '0/1').split('/').map(Number),
  out = process.argv[3],
  seconds = Number(process.env.SECONDS ?? 55);
const pdfjs = await product('node_modules/pdfjs-dist/legacy/build/pdf.mjs');
const { createCanvas, ImageData } = library('@napi-rs/canvas');
const base = PRODUCT + 'node_modules/pdfjs-dist/';
const files = fs
  .readdirSync(CORPORA, { recursive: true })
  .filter(f => /\.pdf$/i.test(f))
  .sort();
/** Average over squares of 4 pixels: hides where edges are softened differently. */
const coarse = (d, w, h, k = 4) => {
  const W = Math.floor(w / k),
    H = Math.floor(h / k),
    o = new Float32Array(W * H * 3);
  for (let y = 0; y < H * k; y++)
    for (let x = 0; x < W * k; x++) for (let c = 0; c < 3; c++) o[(Math.floor(y / k) * W + Math.floor(x / k)) * 3 + c] += d[(y * w + x) * 4 + c] / (k * k);
  return { W, H, o };
};
const rows = [],
  t0 = performance.now();
for (let round = 0; performance.now() - t0 < seconds * 1000 && round < 3; round++)
  for (const [i, f] of files.entries()) {
    if (i % pn !== pi || performance.now() - t0 > seconds * 1000) continue;
    const buffer = fs.readFileSync(path.join(CORPORA, f));
    let doc, pages;
    try {
      doc = new Doc(buffer);
      pages = doc.pages();
    } catch {
      continue;
    }
    if (pages.length <= round) continue;
    const n = (f.length * 7 + round * 11) % pages.length;
    const options = () => ({
      data: new Uint8Array(buffer),
      isEvalSupported: false,
      cMapUrl: base + 'cmaps/',
      cMapPacked: true,
      standardFontDataUrl: base + 'standard_fonts/',
      useSystemFonts: false,
      wasmUrl: base + 'wasm/',
      verbosity: 0,
    });
    const task = pdfjs.getDocument(options());
    const pdf = await task.promise,
      page = await pdf.getPage(n + 1),
      view = page.getViewport({ scale: 2 });
    let t = performance.now();
    const c = createCanvas(Math.ceil(view.width), Math.ceil(view.height));
    await page.render({ canvasContext: c.getContext('2d'), viewport: view }).promise;
    const theirs = c.getContext('2d').getImageData(0, 0, c.width, c.height).data,
      today = performance.now() - t;
    t = performance.now();
    let r;
    try {
      r = process.env.OWN_CANVAS ? await drawWithPdfjs(pdfjs, options(), n + 1, 2) : drawPage(doc, pages[n], 2);
    } catch (e) {
      rows.push({ f, n: n + 1, error: e.stack.split('\n').slice(0, 3).join(' ') });
      await task.destroy();
      continue;
    }
    const own = performance.now() - t,
      row = { f, n: n + 1, today: Math.round(today), own: Math.round(own), w: r.w, h: r.h, ...r.stats, placed: r.stats?.placed.length };
    if (Math.abs(r.w - c.width) > 1 || Math.abs(r.h - c.height) > 1) row.size = [c.width, c.height];
    else {
      const a = coarse(r.d, r.w, r.h),
        b = coarse(theirs, c.width, c.height);
      let off = 0,
        sum = 0;
      const W = Math.min(a.W, b.W),
        H = Math.min(a.H, b.H);
      for (let y = 0; y < H; y++)
        for (let x = 0; x < W; x++) {
          let m = 0;
          for (let k = 0; k < 3; k++) m = Math.max(m, Math.abs(a.o[(y * a.W + x) * 3 + k] - b.o[(y * b.W + x) * 3 + k]));
          sum += m;
          if (m > 40) off++;
        }
      row.off = +((100 * off) / (W * H)).toFixed(2);
      row.mean = +(sum / (W * H)).toFixed(2);
    }
    if (out) {
      const pair = createCanvas(r.w * 2 + 10, r.h),
        x = pair.getContext('2d');
      x.fillStyle = '#f0f';
      x.fillRect(0, 0, pair.width, pair.height);
      x.putImageData(new ImageData(r.d, r.w, r.h), 0, 0);
      x.drawImage(c, r.w + 10, 0);
      fs.mkdirSync(out, { recursive: true });
      row.pair = `${pi}-${rows.length}.png`;
      const small = createCanvas(Math.round(pair.width / 2), Math.round(pair.height / 2));
      small.getContext('2d').drawImage(pair, 0, 0, small.width, small.height);
      fs.writeFileSync(path.join(out, row.pair), small.toBuffer('image/png'));
    }
    rows.push(row);
    await task.destroy();
  }
fs.writeFileSync(`page${pi}.json`, JSON.stringify(rows));
const good = rows.filter(r => r.off !== undefined);
console.log(
  rows.length,
  'pages;',
  good.filter(r => r.off < 0.5).length,
  'with under 0.5% of squares apart;',
  'today',
  Math.round(good.reduce((s, r) => s + r.today, 0)),
  'ms, own',
  Math.round(good.reduce((s, r) => s + r.own, 0)),
  'ms',
);
for (const r of rows
  .filter(r => r.error || r.size || r.off >= 0.5 || r.unread || r.noOutline)
  .sort((a, b) => (b.off ?? 999) - (a.off ?? 999))
  .slice(0, 14))
  console.log(JSON.stringify(r));
