/** The same blocks as today's library? Arguments: folders (default: the test documents). */
import { CORPORA, ROOT, product } from '../paths.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { blocks } from './markdown.mjs';
const { fromMarkdown } = await product('node_modules/mdast-util-from-markdown/index.js');
const roots = process.argv.length > 2 ? process.argv.slice(2) : [CORPORA, ROOT + 'examples'];
const files = roots.flatMap(r =>
  fs
    .readdirSync(r, { recursive: true })
    .filter(f => /\.(md|mdx|markdown)$/i.test(f))
    .map(f => path.join(r, f)),
);
const sig = n => `${n.type}${n.depth ?? ''}@${n.position.start.line}:${n.position.start.offset}-${n.position.end.line}:${n.position.end.offset}`;
let same = 0,
  t1 = 0,
  t2 = 0,
  total = 0,
  wrong = 0;
const bad = [];
for (const f of files) {
  const text = fs.readFileSync(f, 'utf8').replace(/\r(?!\n)/g, '\n');
  let t = performance.now();
  const a = fromMarkdown(text).children;
  t1 += performance.now() - t;
  t = performance.now();
  let b;
  try {
    b = blocks(text);
  } catch (e) {
    b = [];
    console.log(f, e.message);
  }
  t2 += performance.now() - t;
  const flat = l => l.flatMap(n => (n.type === 'list' ? [sig(n), ...n.children.map(sig)] : [sig(n)]));
  const x = flat(a),
    y = flat(b);
  total += x.length;
  const X = new Set(x),
    Y = new Set(y),
    d = x.filter(s => !Y.has(s)),
    e = y.filter(s => !X.has(s));
  if (!d.length && !e.length) same++;
  else {
    wrong += d.length;
    bad.push([d.length + e.length, path.relative(roots[0], f), d.slice(0, 2).join('  '), '| own', e.slice(0, 2).join('  ')]);
  }
}
console.log(files.length, 'files,', same, 'the same;', total, 'blocks,', wrong, 'differ; ms today', Math.round(t1), 'own', Math.round(t2));
for (const b of bad.sort((p, q) => q[0] - p[0]).slice(0, 14)) console.log(b.join(' ').slice(0, 330));
