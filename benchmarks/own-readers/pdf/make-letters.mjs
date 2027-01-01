/**
 * Packs the outlines of Liberation Sans 2.1.5 (SIL Open Font License 1.1) into one small table, `work/pdf/letters.bin`, with which
 * text is drawn when its font is not in the PDF. Argument: LiberationSans-Regular.ttf of version 2, not the older one in pdfjs-dist.
 * Each letter is its code, its width and its path in 1/512 em; numbers take one byte, or three from 127 up.
 */
import { workIn } from '../paths.mjs';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { truetype } from './pdf.mjs';
import { glyf } from './outline.mjs';
const file = process.argv[2] ?? '/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf',
  b = new Uint8Array(fs.readFileSync(file));
workIn('pdf');
const map = truetype(b).maps['3,1'],
  o = glyf(b),
  view = new DataView(b.buffer, b.byteOffset),
  tb = {};
for (let i = 0; i < view.getUint16(4); i++) tb[String.fromCharCode(...b.subarray(12 + i * 16, 16 + i * 16))] = view.getUint32(20 + i * 16);
const many = view.getUint16(tb.hhea + 34),
  width = g => view.getUint16(tb.hmtx + Math.min(g, many - 1) * 4);
const RANGES = [
  [0x21, 0x7e],
  [0xa1, 0x17f],
  [0x18f, 0x192],
  [0x1a0, 0x1b0],
  [0x1cd, 0x1dc],
  [0x1fa, 0x21b],
  [0x237, 0x259],
  [0x2c6, 0x2dd],
  [0x386, 0x3ce],
  [0x400, 0x45f],
  [0x490, 0x493],
  [0x1e80, 0x1e85],
  [0x1e9e, 0x1e9e],
  [0x1ea0, 0x1ef9],
  [0x2010, 0x2044],
  [0x2070, 0x209c],
  [0x20a0, 0x20bf],
  [0x2100, 0x215e],
  [0x2190, 0x21a8],
  [0x2200, 0x22c5],
  [0x2302, 0x2321],
  [0x2500, 0x25ff],
  [0x2600, 0x266f],
  [0xfb01, 0xfb02],
];
const out = [];
const put = v => (v > -127 && v < 128 ? out.push(v & 255) : out.push(129, v & 255, (v >> 8) & 255));
let n = 0,
  before = 0;
const scale = 512 / o.upm;
for (const [a, z] of RANGES)
  for (let u = a; u <= z; u++) {
    const g = map.get(u);
    if (!g) continue;
    const path = o.one(g);
    if (!path.length) continue;
    n++;
    put(u - before);
    before = u;
    put(Math.round(width(g) * scale));
    out.push(path.length & 255, path.length >> 8);
    let x = 0,
      y = 0;
    for (const c of path) {
      out.push('MLQZ'.indexOf(c[0]));
      for (let i = 1; i < c.length; i += 2) {
        const X = Math.round(c[i] * scale),
          Y = Math.round(c[i + 1] * scale);
        put(X - x);
        put(Y - y);
        x = X;
        y = Y;
      }
    }
  }
const packed = zlib.brotliCompressSync(Buffer.from(out), { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 11, [zlib.constants.BROTLI_PARAM_LGWIN]: 24 } });
fs.writeFileSync('letters.bin', packed);
console.log(n, 'letters,', out.length, 'bytes, packed', packed.length);
