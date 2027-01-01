/** Every JPEG in the test documents, decoded here and today. Argument: part/parts. */
import { CORPORA, library } from '../paths.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { jpeg } from './jpeg.mjs';
import { Doc, readPage } from '../pdf/pdf.mjs';
import { zip } from '../text/zip.mjs';
const { createCanvas, loadImage } = library('@napi-rs/canvas');
const C = CORPORA;
const [pi, pn] = (process.argv[2] ?? '0/1').split('/').map(Number);
const files = ['ely-pdf', 'pdf-office', 'business-office', 'word-fi']
  .flatMap(c => fs.readdirSync(C + c + '/docs', { recursive: true }).map(f => C + c + '/docs/' + f))
  .filter(f => fs.statSync(f).isFile())
  .filter((_, i) => i % pn === pi);
const seen = new Set();
let n = 0,
  px = 0,
  t1 = 0,
  t2 = 0,
  failed = 0,
  worst = [];
const kinds = {};
async function one(b, name) {
  const h = createHash('sha1').update(b).digest('hex');
  if (seen.has(h)) return;
  seen.add(h);
  if (b[0] !== 255 || b[1] !== 0xd8) return;
  let t = performance.now(),
    a;
  try {
    a = jpeg(b);
  } catch (e) {
    a = null;
  }
  t1 += performance.now() - t;
  t = performance.now();
  let img;
  try {
    img = await loadImage(Buffer.from(b));
  } catch {
    img = null;
  }
  if (!img) {
    if (a) console.log('only own decodes', name);
    return;
  }
  const c = createCanvas(img.width, img.height),
    x = c.getContext('2d');
  x.drawImage(img, 0, 0);
  const r = x.getImageData(0, 0, img.width, img.height).data;
  t2 += performance.now() - t;
  n++;
  if (!a) {
    failed++;
    console.log('own fails', name, b.length);
    return;
  }
  px += a.w * a.h;
  kinds[a.n + (a.adobe >= 0 ? 'a' + a.adobe : '')] = (kinds[a.n + (a.adobe >= 0 ? 'a' + a.adobe : '')] ?? 0) + 1;
  if (a.w !== img.width || a.h !== img.height) {
    console.log('size', name, a.w, a.h, img.width, img.height);
    return;
  }
  let s = 0,
    big = 0;
  for (let i = 0; i < r.length; i += 4)
    for (let k = 0; k < 3; k++) {
      const d = Math.abs(r[i + k] - a.d[i + k]);
      s += d;
      if (d > 24) big++;
    }
  worst.push([s / (a.w * a.h * 3), big / (a.w * a.h * 3), a.n + '/' + a.adobe, name]);
}
for (const f of files) {
  const b = fs.readFileSync(f);
  if (/\.jpe?g$/i.test(f)) await one(b, path.basename(f));
  else if (/\.pdf$/i.test(f)) {
    const d = new Doc(b);
    for (const pg of d.pages()) for (const i of readPage(d, pg).images) if (/DCT/.test(i.filter)) await one(d.data(i.stream), path.basename(f));
  } else if (/\.(docx|xlsx|pptx)$/i.test(f)) {
    const z = zip(b);
    for (const k of z.names) if (/media\/.*\.jpe?g$/i.test(k)) await one(z.read(k), path.basename(f) + ' ' + k);
  }
}
worst.sort((a, b) => b[0] - a[0]);
console.log(
  JSON.stringify({
    pictures: n,
    megapixels: +(px / 1e6).toFixed(1),
    failed,
    kinds,
    msOwn: Math.round(t1),
    msToday: Math.round(t2),
    meanDifference: +(worst.reduce((s, x) => s + x[0], 0) / worst.length).toFixed(3),
  }),
);
for (const w of worst.slice(0, 4)) console.log(w[0].toFixed(2), (w[1] * 100).toFixed(2) + ' % over 24', w[2], w[3]);
