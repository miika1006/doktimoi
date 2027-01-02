/** PNG, GIF, BMP, TIFF and WebP: generated files (make-pictures.py) and those in the test documents. */
import { ROOT, library, workIn } from '../paths.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { png, gif, bmp, tiff } from './pictures.mjs';
import { jpeg } from './jpeg.mjs';
import { webp } from './webp.mjs';
import { zip } from '../text/zip.mjs';
const { createCanvas, loadImage } = library('@napi-rs/canvas');
workIn('pictures');
const s = JSON.parse(fs.readFileSync('s.json'));
let ok = 0;
for (const [f, k] of Object.entries(s)) {
  let a;
  try {
    const b = fs.readFileSync(f);
    a = f.endsWith('png') ? png(b) : f.endsWith('gif') ? gif(b) : f.endsWith('bmp') ? bmp(b) : f.endsWith('webp') ? webp(b) : tiff(b, jpeg)[0];
  } catch (e) {
    console.log(f, k, e.stack.split('\n').slice(0, 2).join(' '));
    continue;
  }
  const r = fs.readFileSync(f + '.raw');
  let m = 0,
    n = 0;
  for (let i = 0; i < r.length; i += 4) {
    const av = a.d[i + 3],
      rv = r[i + 3];
    if (av !== rv) {
      m = Math.max(m, Math.abs(av - rv));
      n++;
    }
    if (!rv) continue;
    for (let c = 0; c < 3; c++) {
      const e = Math.abs(a.d[i + c] - r[i + c]);
      if (e > m) m = e;
      if (e) n++;
    }
  }
  if (m <= 2 && a.d.length === r.length) ok++;
  else console.log(f, k, 'largest difference', m, 'values', n, a.w, a.h);
}
console.log(ok, 'of', Object.keys(s).length, 'generated files the same');
const C = ROOT;
let n = 0,
  same = 0,
  t1 = 0,
  t2 = 0,
  mp = 0;
const bad = [];
const one = async (b, name) => {
  if (b[0] !== 0x89 && b.toString('latin1', 0, 3) !== 'GIF') return;
  n++;
  let t = performance.now();
  let a;
  try {
    a = b[0] === 0x89 ? png(b) : gif(b);
  } catch (e) {
    bad.push(name + ' ' + e.message);
    return;
  }
  t1 += performance.now() - t;
  t = performance.now();
  let img;
  try {
    img = await loadImage(b);
  } catch (e) {
    bad.push(name + ' only own reads');
    return;
  }
  const c = createCanvas(img.width, img.height),
    x = c.getContext('2d');
  x.fillStyle = '#fff';
  x.fillRect(0, 0, img.width, img.height);
  x.drawImage(img, 0, 0);
  const r = x.getImageData(0, 0, img.width, img.height).data;
  t2 += performance.now() - t;
  mp += (a.w * a.h) / 1e6;
  let m = 0;
  for (let i = 0; i < r.length; i += 4) {
    const q = a.d[i + 3] / 255;
    for (let k = 0; k < 3; k++) {
      const e = Math.abs(a.d[i + k] * q + 255 * (1 - q) - r[i + k]);
      if (e > m) m = e;
    }
  }
  if (m <= 3) same++;
  else bad.push(`${name} ${a.w}×${a.h} largest difference ${m.toFixed(0)}`);
};
for (const d of ['benchmarks/corpora/word-fi/docs', 'benchmarks/corpora/business-office/docs', 'benchmarks/corpora/pdf-office/docs', 'examples'])
  for (const f of fs.readdirSync(C + d, { recursive: true })) {
    const q = path.join(C + d, f);
    if (/\.(png|gif)$/i.test(f)) await one(fs.readFileSync(q), f);
    else if (/\.(docx|xlsx|pptx)$/i.test(f)) {
      const z = zip(fs.readFileSync(q));
      for (const k of z.names) if (/media\/.*\.(png|gif)$/i.test(k)) await one(z.read(k), f + ' ' + k);
    }
  }
console.log(n, 'real PNG and GIF pictures,', mp.toFixed(1), 'MP,', same, 'the same; ms own', Math.round(t1), 'today', Math.round(t2));
console.log(bad.slice(0, 8).join('\n'));
