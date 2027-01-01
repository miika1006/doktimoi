/** The same values and places as today's library? Arguments: folders (default: the test documents). */
import { CORPORA, ROOT, product } from '../paths.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { parseAll, toJS } from './yaml.mjs';
const Y = await product('node_modules/yaml/dist/index.js');
const Yaml = Y.default ?? Y;
const roots = process.argv.length > 2 ? process.argv.slice(2) : [CORPORA, ROOT + 'examples'];
const texts = [];
for (const r of roots)
  for (const f of fs.readdirSync(r, { recursive: true })) {
    const q = path.join(r, f);
    if (/\.(ya?ml|json)$/i.test(f)) texts.push([f, fs.readFileSync(q, 'utf8').replace(/\r\n?/g, '\n')]);
    else if (/\.md$/i.test(f)) {
      const t = fs.readFileSync(q, 'utf8').replace(/\r\n?/g, '\n');
      let k = 0;
      for (const m of t.matchAll(/^( *)```(?:ya?ml|json)[^\n]*\n([\s\S]*?)^\1```/gm))
        texts.push([`${f}#${++k}`, m[1] ? m[2].replace(new RegExp(`^ {1,${m[1].length}}`, 'gm'), '') : m[2]]);
      const fm = /^---\n([\s\S]*?\n)---\n/.exec(t);
      if (fm) texts.push([f + '#front', fm[1]]);
    }
  }
let same = 0,
  both = 0,
  t1 = 0,
  t2 = 0,
  n = 0,
  chars = 0;
const bad = [];
const js = d => {
  try {
    return JSON.stringify(d.toJS({ maxAliasCount: -1 }));
  } catch (e) {
    return 'error ' + e.message;
  }
};
const starts = (d, out = []) => {
  Yaml.visit(d, {
    Scalar: (k, x) => {
      if (x.range) out.push(x.range[0] + '-' + x.range[1]);
    },
  });
  return out.sort().join();
};
const own = (x, out = []) => {
  if (!x) return out;
  if (x.kind === 'scalar') out.push(x.start + '-' + x.end);
  else if (x.items)
    for (const i of x.items) {
      if (i.key) {
        own(i.key, out);
        own(i.value, out);
      } else own(i, out);
    }
  return out;
};
let places = 0;
for (const [f, t] of texts) {
  n++;
  chars += t.length;
  let q = performance.now();
  const a = Yaml.parseAllDocuments(t, { uniqueKeys: false });
  t1 += performance.now() - q;
  q = performance.now();
  let b;
  try {
    b = parseAll(t);
  } catch (e) {
    bad.push([f, 'crash', e.stack.slice(0, 200)]);
    continue;
  }
  t2 += performance.now() - q;
  const list = Array.isArray(a) ? a : [];
  const ea = list.some(d => d.errors.length),
    eb = b.some(d => d.errors.length);
  if (ea && eb) {
    both++;
    same++;
    places++;
    continue;
  }
  if (ea !== eb) {
    bad.push([
      f,
      ea
        ? 'only today refuses: ' + list.find(d => d.errors.length).errors[0].message.split('\n')[0]
        : 'only own refuses: ' + JSON.stringify(b.find(d => d.errors.length).errors[0]),
      JSON.stringify(t.slice(Math.max(0, (b.find(d => d.errors.length)?.errors[0].at ?? 0) - 50), (b.find(d => d.errors.length)?.errors[0].at ?? 0) + 50)),
    ]);
    continue;
  }
  const x = list.map(js).join('\n'),
    y = b.map(d => JSON.stringify(toJS(d.contents))).join('\n');
  if (x === y) {
    same++;
    if (list.map(d => starts(d)).join('|') === b.map(d => own(d.contents).sort().join()).join('|')) places++;
  } else {
    let i = 0;
    while (x[i] === y[i]) i++;
    bad.push([f, 'values', x.slice(Math.max(0, i - 40), i + 60), y.slice(Math.max(0, i - 40), i + 60)]);
  }
}
console.log(
  n,
  'texts,',
  chars,
  'characters;',
  same,
  'same result (',
  both,
  'refused by both ),',
  places,
  'also the same places; ms today',
  Math.round(t1),
  'own',
  Math.round(t2),
);
for (const b of bad.slice(0, 25)) console.log(b.join(' | ').replace(/\n/g, '⏎').slice(0, 330));
