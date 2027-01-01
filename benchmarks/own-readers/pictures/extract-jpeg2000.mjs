/** Takes every JPEG 2000 picture out of the test PDFs. Argument: part/parts. */
import { CORPORA, workIn } from '../paths.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { Doc, readPage } from '../pdf/pdf.mjs';
workIn('pictures');
fs.mkdirSync('jp2', { recursive: true });
const C = CORPORA;
const seen = new Set();
let n = 0;
const [pi, pn] = (process.argv[2] ?? '0/1').split('/').map(Number);
for (const f of ['ely-pdf', 'pdf-office', 'business-office']
  .flatMap(c => fs.readdirSync(C + c + '/docs', { recursive: true }).map(f => C + c + '/docs/' + f))
  .filter(f => /\.pdf$/i.test(f))
  .filter((_, i) => i % pn === pi)) {
  const d = new Doc(fs.readFileSync(f));
  for (const pg of d.pages())
    for (const i of readPage(d, pg).images)
      if (/JPX/.test(i.filter)) {
        const b = d.data(i.stream),
          h = createHash('sha1').update(b).digest('hex').slice(0, 10);
        if (seen.has(h)) continue;
        seen.add(h);
        fs.writeFileSync(`jp2/${h}.jp2`, b);
        n++;
      }
}
console.log(n, 'JPEG 2000 pictures');
