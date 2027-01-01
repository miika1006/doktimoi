/** The same tree as today's library for every XML part of the test documents? Argument: part 0 to 3. */
import { ROOT, product } from '../paths.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { zip } from './zip.mjs';
import { parse } from './xml.mjs';
const { DOMParser } = (await product('node_modules/@xmldom/xmldom/lib/index.js')).default;
const C = ROOT;
const files = ['benchmarks/corpora/word-fi/docs', 'benchmarks/corpora/business-office/docs', 'benchmarks/corpora/pdf-office/docs', 'examples/formats'].flatMap(
  d =>
    fs
      .readdirSync(C + d, { recursive: true })
      .filter(f => /\.(docx|xlsx|xlsm|pptx|odt|ods|epub)$/i.test(f))
      .map(f => path.join(C + d, f)),
);
const dump = (n, o = []) => {
  if (n.nodeType === 3 || n.nodeType === 4) o.push('T', n.data);
  else if (n.nodeType === 1) {
    o.push(
      'E',
      n.localName,
      n.namespaceURI ?? '',
      ...Array.from(n.attributes)
        .map(a => a.name + '=' + a.value)
        .sort(),
    );
    for (const c of Array.from(n.childNodes)) dump(c, o);
    o.push('/');
  }
  return o;
};
let parts = 0,
  same = 0,
  t1 = 0,
  t2 = 0,
  mb = 0;
const part = Number(process.argv[2] ?? 0);
for (const f of files.filter((_, i) => i % 4 === part)) {
  const z = zip(fs.readFileSync(f));
  for (const n of z.names.filter(n => /\.(xml|rels)$/.test(n))) {
    const s = z.read(n).toString('utf8');
    if (s.length > 3e6) continue;
    mb += s.length;
    let a,
      b,
      t = performance.now();
    try {
      a = new DOMParser({
        onError: l => {
          if (l !== 'warning') throw new Error('x');
        },
      }).parseFromString(s, 'text/xml');
    } catch {
      a = null;
    }
    t1 += performance.now() - t;
    t = performance.now();
    try {
      b = parse(s);
    } catch (e) {
      b = null;
    }
    t2 += performance.now() - t;
    parts++;
    if (!a && !b) {
      same++;
      continue;
    }
    if (!a || !b) {
      console.log('only one reads', f, n);
      continue;
    }
    const x = dump(a.documentElement)
        .join('\0')
        .replace(/\0T\0([^\0]*)\0T\0/g, '\0T\0$1'),
      y = dump(b.documentElement).join('\0');
    if (x === y) same++;
    else {
      let i = 0;
      while (x[i] === y[i]) i++;
      console.log('differs', path.basename(f), n, JSON.stringify(x.slice(i - 40, i + 40)), JSON.stringify(y.slice(i - 40, i + 40)));
    }
  }
}
console.log(
  files.length,
  'archives; part',
  part,
  parts,
  'XML parts,',
  (mb / 1e6).toFixed(1),
  'MB,',
  same,
  'the same; ms today',
  Math.round(t1),
  'own',
  Math.round(t2),
);
