/** Picks 40 random pages with pictures (or as many as the argument says) for compare-pictures.mjs, from the files of compare-text.mjs. */
import { CORPORA, workIn } from '../paths.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
workIn('pdf');
const C = CORPORA;
const rows = fs
  .readdirSync('.')
  .filter(f => /^r\d\.json$/.test(f))
  .flatMap(f => JSON.parse(fs.readFileSync(f)));
const files = ['ely-pdf', 'pdf-office', 'business-office'].flatMap(c =>
  fs
    .readdirSync(C + c + '/docs', { recursive: true })
    .filter(f => /\.pdf$/i.test(f))
    .map(f => C + c + '/docs/' + f),
);
const all = [];
for (const r of rows) {
  const f = files.find(x => path.basename(x) === r.file);
  r.pages?.forEach((p, i) => {
    const u = p.images.filter(x => x.w >= 60 && x.h >= 30 && Math.hypot(x.m[0], x.m[1]) * Math.hypot(x.m[2], x.m[3]) > 4000);
    if (u.length && u.every(x => !/JPX|CCITT|JBIG/.test(x.filter))) all.push([f, i]);
  });
}
const n = Number(process.argv[2] ?? 40);
const k = all
  .map(x => [createHash('md5').update(x.join()).digest('hex'), x])
  .sort()
  .map(x => x[1]);
fs.writeFileSync('pages.json', JSON.stringify(k.slice(0, n)));
console.log(all.length, 'candidates,', n, 'taken from', new Set(k.slice(0, n).map(x => x[0])).size, 'files');
