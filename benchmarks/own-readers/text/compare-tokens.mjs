/** The same token counts as today's library? */
import { CORPORA, library } from '../paths.mjs';
import fs from 'node:fs';
import path from 'node:path';
let t = performance.now();
const { count } = await import('./tokens.mjs');
count('x');
const load = performance.now() - t;
t = performance.now();
const e = library('tiktoken').get_encoding('o200k_base');
e.encode('x');
const theirs = performance.now() - t;
const C = CORPORA;
const texts = ['go-docs', 'fi-law', 'mixed-notes', 'course-fi', 'sqlalchemy', 'node-api', 'rust-reference'].flatMap(c =>
  fs
    .readdirSync(C + c + '/docs', { recursive: true })
    .filter(f => /\.(md|html|csv|json|ya?ml)$/.test(f))
    .slice(0, 60)
    .map(f => fs.readFileSync(path.join(C, c, 'docs', f), 'utf8').slice(0, 20000)),
);
let seed = 5;
const rnd = k => (seed = (seed * 16807) % 2147483647) % k;
for (let i = 0; i < 300; i++)
  texts.push(
    Array.from({ length: 200 }, () =>
      String.fromCodePoint([32 + rnd(95), 0xa0 + rnd(500), 0x400 + rnd(200), 0x4e00 + rnd(5000), 0x1f300 + rnd(600), 10, 32][rnd(7)]),
    ).join(''),
  );
t = performance.now();
const A = texts.map(x => e.encode(x, [], []).length);
const a = performance.now() - t;
t = performance.now();
const B = texts.map(count);
const b = performance.now() - t;
console.log(
  texts.length,
  'texts',
  texts.reduce((s, x) => s + x.length, 0),
  'characters; the same',
  A.filter((x, i) => x === B[i]).length,
  '; load ms today',
  theirs.toFixed(0),
  'own',
  load.toFixed(1),
  '; count ms today',
  a.toFixed(0),
  'own',
  b.toFixed(0),
);
