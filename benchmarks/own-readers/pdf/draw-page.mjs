/** Draws one page to a PNG file. Arguments: PDF, page, output file. */
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';
import { Doc } from './pdf.mjs';
import { drawPage } from './page.mjs';
export const png = ({ w, h, d: px }) => {
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0, i = 0, j = 0; y < h; y++) {
    j++;
    for (let x = 0; x < w; x++, i += 4) {
      raw[j++] = px[i];
      raw[j++] = px[i + 1];
      raw[j++] = px[i + 2];
    }
  }
  const ch = (t, d) => {
    const b = Buffer.alloc(12 + d.length);
    b.writeUInt32BE(d.length);
    b.write(t, 4);
    d.copy(b, 8);
    b.writeUInt32BE(zlib.crc32(b.subarray(4, 8 + d.length)), 8 + d.length);
    return b;
  };
  const H = Buffer.alloc(13);
  H.writeUInt32BE(w);
  H.writeUInt32BE(h, 4);
  H[8] = 8;
  H[9] = 2;
  return Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), ch('IHDR', H), ch('IDAT', zlib.deflateSync(raw, { level: 1 })), ch('IEND', Buffer.alloc(0))]);
};
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const d = new Doc(fs.readFileSync(process.argv[2]));
  const t = performance.now();
  const r = drawPage(d, d.pages()[Number(process.argv[3]) - 1], 2);
  console.log(r.w, r.h, { ...r.stats, placed: r.stats.placed.length, shapes: r.stats.shapes.length }, Math.round(performance.now() - t), 'ms');
  fs.writeFileSync(process.argv[4], png(r));
}
