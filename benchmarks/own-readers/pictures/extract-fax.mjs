/** Decodes every fax picture of the test PDFs and wraps it as TIFF for compare-fax.py. */
import { CORPORA, workIn } from '../paths.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { Doc, readPage } from '../pdf/pdf.mjs';
import { ccitt } from './fax.mjs';
workIn('pictures');
const C = CORPORA;
fs.mkdirSync('fax', { recursive: true });
const seen = new Set();
let n = 0,
  ms = 0,
  mp = 0,
  bad = 0;
const kinds = {};
const [pi, pn] = (process.argv[2] ?? '0/1').split('/').map(Number);
const num = v => (typeof v === 'number' ? v : undefined);
for (const f of ['ely-pdf', 'pdf-office', 'business-office']
  .flatMap(c => fs.readdirSync(C + c + '/docs', { recursive: true }).map(f => C + c + '/docs/' + f))
  .filter(f => /\.pdf$/i.test(f))
  .filter((_, i) => i % pn === pi)) {
  const d = new Doc(fs.readFileSync(f));
  for (const pg of d.pages())
    for (const i of readPage(d, pg).images)
      if (/CCITT/.test(i.filter)) {
        const raw = d.data(i.stream),
          h = createHash('sha1').update(raw).digest('hex').slice(0, 12);
        if (seen.has(h)) continue;
        seen.add(h);
        let q = d.get(i.stream.dict.get('DecodeParms') ?? i.stream.dict.get('DP'));
        if (Array.isArray(q)) q = d.get(q.at(-1));
        const g = k => d.get(q?.get?.(k));
        const k = g('K') ?? 0,
          columns = g('Columns') ?? 1728,
          rows = g('Rows') || d.get(i.stream.dict.get('Height') ?? i.stream.dict.get('H')) || 0,
          align = g('EncodedByteAlign') === true;
        kinds[k] = (kinds[k] ?? 0) + 1;
        const t = performance.now();
        const r = ccitt(raw, { k, columns, rows, align });
        ms += performance.now() - t;
        mp += (columns * r.rows.length) / 1e6;
        bad += r.bad;
        n++;
        const H = rows || r.rows.length;
        if (r.rows.length !== H) console.log('rows', r.rows.length, 'of', H, path.basename(f));
        const stride = (columns + 7) >> 3,
          o = Buffer.alloc(stride * H);
        r.rows.forEach((x, j) => o.set(x, j * stride));
        fs.writeFileSync(`fax/${h}.raw`, o);
        const tags = [
          [256, 4, columns],
          [257, 4, H],
          [258, 3, 1],
          [259, 3, k < 0 ? 4 : 3],
          [262, 3, 0],
          [273, 4, 0],
          [277, 3, 1],
          [278, 4, H],
          [279, 4, raw.length],
          ...(k > 0 ? [[292, 4, 1]] : []),
        ];
        const at = 8 + 2 + tags.length * 12 + 4,
          b = Buffer.alloc(at);
        b.write('II*\0', 0, 'latin1');
        b.writeUInt32LE(8, 4);
        b.writeUInt16LE(tags.length, 8);
        tags.forEach(([a, ty, v], j) => {
          b.writeUInt16LE(a, 10 + j * 12);
          b.writeUInt16LE(ty, 12 + j * 12);
          b.writeUInt32LE(1, 14 + j * 12);
          b.writeUInt32LE(a === 273 ? at : v, 18 + j * 12);
        });
        fs.writeFileSync(`fax/${h}.tif`, Buffer.concat([b, raw]));
      }
}
console.log(n, 'fax pictures', kinds, mp.toFixed(1), 'MP', Math.round(ms), 'ms, damaged rows', bad);
