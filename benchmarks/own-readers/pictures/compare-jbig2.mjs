/**
 * Our JBIG2 against the public test files of SerenityOS, nearly all of which hold the same picture:
 * git clone --depth 1 --filter=blob:none --sparse https://github.com/SerenityOS/serenity work/pictures/serenity
 * git -C work/pictures/serenity sparse-checkout set --no-cone /Tests/LibGfx/test-inputs/jbig2
 */
import { workIn } from '../paths.mjs';
import fs from 'node:fs';
import { jbig2 } from './jbig2.mjs';
workIn('pictures');
const at = 'serenity/Tests/LibGfx/test-inputs/jbig2/';
/** One byte per pixel from a picture with one bit per pixel, 1 for black. */
const bmp = b => {
  const from = b.readUInt32LE(10),
    w = b.readInt32LE(18),
    h = b.readInt32LE(22),
    stride = ((w + 31) >> 5) * 4,
    d = new Uint8Array(w * Math.abs(h)),
    black = b.readUInt32LE(54) % 2 ** 24 === 0 ? 0 : 1;
  for (let y = 0; y < Math.abs(h); y++)
    for (let x = 0; x < w; x++) d[y * w + x] = ((b[from + (h > 0 ? h - 1 - y : y) * stride + (x >> 3)] >> (7 - (x & 7))) & 1) === black ? 1 : 0;
  return { w, h: Math.abs(h), d };
};
const wanted = bmp(fs.readFileSync(at + 'json/bitmap.bmp'));
let same = 0,
  ms = 0;
const other = [];
for (const f of fs
  .readdirSync(at)
  .filter(f => f.endsWith('.jbig2'))
  .sort()) {
  const t = performance.now();
  try {
    const q = jbig2(fs.readFileSync(at + f));
    ms += performance.now() - t;
    let off = 0;
    if (q.w === wanted.w && q.h === wanted.h) for (let i = 0; i < q.d.length; i++) off += q.d[i] !== wanted.d[i];
    if (q.w === wanted.w && q.h === wanted.h && !off) same++;
    else other.push(`${f}: ${q.w}x${q.h}, ${off} pixels of ${q.d.length} differ`);
  } catch (e) {
    other.push(`${f}: ${e.message} ${e.stack.split('\n')[1].trim()}`);
  }
}
console.log(same, 'of', same + other.length, 'give the expected picture', wanted.w, 'x', wanted.h, Math.round(ms), 'ms');
for (const o of other) console.log(' ', o);
