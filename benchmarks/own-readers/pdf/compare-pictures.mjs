/** Reads the same pages twice: drawn whole as today, and only the areas that hold a picture. Argument: part/parts; writes a<part>.json for sum-pictures.mjs. */
import { PRODUCT, library, models, product, workIn } from '../paths.mjs';
import fs from 'node:fs';
import { Doc, readPage, Stream } from './pdf.mjs';
workIn('pdf');
const R = PRODUCT;
const pdfjs = await product('node_modules/pdfjs-dist/legacy/build/pdf.mjs');
const { createCanvas, loadImage, ImageData } = library('@napi-rs/canvas');
const { createReader } = await product('scripts/ocr-reader.mjs');
const { additionalOcrLines } = await product('scripts/extraction.mjs');
const { pageLines } = await product('scripts/pdftext.mjs');
const [pi, pn] = (process.argv[2] ?? '0/1').split('/').map(Number);
const list = JSON.parse(fs.readFileSync('pages.json'));
const base = R + 'node_modules/pdfjs-dist/';
const settings = models();
const reader = await createReader({ ...settings, threads: 1 });
const rows = [];
export function comps(doc, cs) {
  cs = doc.get(cs);
  const n = cs?.name ?? doc.get(cs?.[0])?.name;
  if (/Gray|^G$/.test(n)) return [1, 'gray'];
  if (/RGB|^RGB$/.test(n)) return [3, 'rgb'];
  if (/CMYK/.test(n)) return [4, 'cmyk'];
  if (n === 'ICCBased') {
    const N = doc.get(doc.get(cs[1]).dict.get('N'));
    return [N, N === 1 ? 'gray' : N === 4 ? 'cmyk' : 'rgb'];
  }
  if (n === 'Indexed' || n === 'I') return [1, 'indexed', comps(doc, cs[1]), (x => (x instanceof Stream ? doc.data(x) : x))(doc.get(cs[3]))];
  if (n === 'Separation') return [1, 'tint'];
  if (n === 'DeviceN') return [doc.get(cs[1]).length, 'tint'];
  if (n === 'Lab') return [3, 'rgb'];
  return [3, 'rgb'];
}
const put = (kind, v, i, o, j) => {
  if (kind === 'gray') o[j] = o[j + 1] = o[j + 2] = v[i];
  else if (kind === 'rgb') {
    o[j] = v[i];
    o[j + 1] = v[i + 1];
    o[j + 2] = v[i + 2];
  } else if (kind === 'cmyk') {
    const k = 255 - v[i + 3];
    o[j] = ((255 - v[i]) * k) / 255;
    o[j + 1] = ((255 - v[i + 1]) * k) / 255;
    o[j + 2] = ((255 - v[i + 2]) * k) / 255;
  } else o[j] = o[j + 1] = o[j + 2] = 255 - v[i];
};
async function picture(doc, s, mask) {
  const d = s.dict,
    w = doc.get(d.get('Width') ?? d.get('W')),
    h = doc.get(d.get('Height') ?? d.get('H'));
  const data = doc.data(s);
  if (s.image) {
    if (!/^(DCTDecode|DCT)$/.test(s.image)) return null;
    const c = createCanvas(w, h),
      x = c.getContext('2d');
    x.drawImage(await loadImage(Buffer.from(data)), 0, 0, w, h);
    return { w, h, d: x.getImageData(0, 0, w, h).data };
  }
  const isMask = doc.get(d.get('ImageMask') ?? d.get('IM')) === true,
    bpc = isMask ? 1 : (doc.get(d.get('BitsPerComponent') ?? d.get('BPC')) ?? 8);
  const [n, kind, sub, table] = isMask ? [1, 'mask'] : comps(doc, d.get('ColorSpace') ?? d.get('CS'));
  const o = new Uint8ClampedArray(w * h * 4),
    row = Math.ceil((w * n * bpc) / 8);
  const dec = doc.get(d.get('Decode'));
  const inv = Array.isArray(dec) && doc.get(dec[0]) > doc.get(dec[1]);
  const v = new Uint8Array(n),
    max = (1 << Math.min(bpc, 8)) - 1;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const j = (y * w + x) * 4;
      for (let c = 0; c < n; c++) {
        const k = x * n + c;
        let q = bpc === 8 ? data[y * row + k] : bpc === 16 ? data[y * row + k * 2] : (data[y * row + ((k * bpc) >> 3)] >> (8 - bpc - ((k * bpc) & 7))) & max;
        if (kind !== 'indexed') q = (q * 255) / max;
        if (inv) q = 255 - q;
        v[c] = q;
      }
      if (kind === 'mask') {
        o[j + 3] = v[0] ? 0 : 255;
      } else {
        if (kind === 'indexed') {
          const t = table.subarray(v[0] * sub[0], v[0] * sub[0] + sub[0]);
          put(sub[1], t, 0, o, j);
        } else put(kind, v, 0, o, j);
        o[j + 3] = 255;
      }
    }
  return { w, h, d: o };
}
async function regions(doc, p, scale) {
  const [x0, y0, x1, y1] = p.box,
    W = (x1 - x0) * scale,
    H = (y1 - y0) * scale;
  const list = [];
  let skipped = 0;
  for (const i of p.images) {
    const m = i.m,
      xs = [m[4], m[4] + m[0], m[4] + m[2], m[4] + m[0] + m[2]],
      ys = [m[5], m[5] + m[1], m[5] + m[3], m[5] + m[1] + m[3]];
    const b = [
      Math.max(0, (Math.min(...xs) - x0) * scale),
      Math.max(0, (y1 - Math.max(...ys)) * scale),
      Math.min(W, (Math.max(...xs) - x0) * scale),
      Math.min(H, (y1 - Math.min(...ys)) * scale),
    ];
    if (b[2] - b[0] < 1 || b[3] - b[1] < 1) continue;
    list.push({ i, b });
  }
  const groups = [];
  for (const e of list) {
    let g = { b: [...e.b], all: [e] };
    for (let again = true; again;) {
      again = false;
      for (let k = groups.length - 1; k >= 0; k--) {
        const q = groups[k];
        if (q.b[0] <= g.b[2] + 3 && q.b[2] >= g.b[0] - 3 && q.b[1] <= g.b[3] + 3 && q.b[3] >= g.b[1] - 3) {
          g = { b: [Math.min(q.b[0], g.b[0]), Math.min(q.b[1], g.b[1]), Math.max(q.b[2], g.b[2]), Math.max(q.b[3], g.b[3])], all: [...q.all, ...g.all] };
          groups.splice(k, 1);
          again = true;
        }
      }
    }
    groups.push(g);
  }
  const o = [];
  for (const g of groups) {
    const w = Math.ceil(g.b[2] - g.b[0]),
      h = Math.ceil(g.b[3] - g.b[1]);
    if (w < 50 || h < 20 || g.all.every(e => e.i.w < 24 || e.i.h < 10)) continue;
    const c = createCanvas(w, h),
      x = c.getContext('2d');
    x.fillStyle = '#fff';
    x.fillRect(0, 0, w, h);
    x.imageSmoothingEnabled = true;
    x.imageSmoothingQuality = 'high';
    for (const { i } of g.all.sort((a, b) => p.images.indexOf(a.i) - p.images.indexOf(b.i))) {
      let q;
      try {
        q = await picture(doc, i.stream);
      } catch {
        q = null;
      }
      if (!q) {
        skipped++;
        continue;
      }
      const sm = doc.get(i.stream.dict.get('SMask'));
      if (sm instanceof Stream) {
        const a = await picture(doc, sm).catch(() => null);
        if (a)
          for (let yy = 0; yy < q.h; yy++)
            for (let xx = 0; xx < q.w; xx++) q.d[(yy * q.w + xx) * 4 + 3] = a.d[(Math.floor((yy * a.h) / q.h) * a.w + Math.floor((xx * a.w) / q.w)) * 4];
      }
      const t = createCanvas(q.w, q.h);
      t.getContext('2d').putImageData(new ImageData(q.d, q.w, q.h), 0, 0);
      const m = i.m;
      x.setTransform(
        (m[0] * scale) / q.w,
        (-m[1] * scale) / q.w,
        (-m[2] * scale) / q.h,
        (m[3] * scale) / q.h,
        (m[4] + m[2] - x0) * scale - g.b[0],
        (y1 - m[5] - m[3]) * scale - g.b[1],
      );
      x.drawImage(t, 0, 0);
      x.setTransform(1, 0, 0, 1, 0, 0);
    }
    o.push({ c, w, h });
  }
  return { o, skipped };
}
for (const [f, n] of list.filter((_, i) => i % pn === pi)) {
  const buf = fs.readFileSync(f),
    doc = new Doc(buf),
    p = readPage(doc, doc.pages()[n]);
  const row = { f: f.split('/').at(-1), n: n + 1 };
  let t = performance.now();
  const { o, skipped } = await regions(doc, p, 2.5);
  row.skipped = skipped;
  row.makeMs = performance.now() - t;
  t = performance.now();
  const own = [];
  row.ownMP = 0;
  for (const r of o) {
    row.ownMP += (r.w * r.h) / 1e6;
    const res = await reader.read(r.c.toBuffer('image/png'));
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
