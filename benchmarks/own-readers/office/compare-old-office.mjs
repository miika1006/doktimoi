/** The same words as LibreOffice reads? Argument: doc or ppt. */
import fs from 'node:fs';
import { workIn } from '../paths.mjs';
import { doc } from './doc.mjs';
import { ppt } from './ppt.mjs';
import { zip } from '../text/zip.mjs';
import { parse } from '../text/xml.mjs';
workIn('office');
const names = JSON.parse(fs.readFileSync('names.json'));
const words = s => s.normalize('NFC').match(/[\p{L}\p{N}]{2,}/gu) ?? [];
const bag = l => {
  const m = new Map();
  for (const w of l) m.set(w, (m.get(w) ?? 0) + 1);
  return m;
};
const minus = (a, b) => {
  const o = [];
  for (const [w, n] of a) {
    const k = n - (b.get(w) ?? 0);
    for (let i = 0; i < k; i++) o.push(w);
  }
  return o;
};
const textOf = (f, re, para, t) => {
  const z = zip(fs.readFileSync(f));
  let s = '';
  for (const n of z.names.filter(n => re.test(n))) {
    const walk = e => {
      for (const c of e.childNodes)
        if (c.nodeType === 1) {
          if (c.localName === 'Fallback') continue;
          if (c.localName === t) s += c.textContent;
          else if (/^(tab|br|cr)$/.test(c.localName)) s += ' ';
          else if (c.localName === 'noBreakHyphen') s += '-';
          else walk(c);
          if (c.localName === para) s += '\n';
        }
    };
    walk(parse(z.read(n).toString('utf8')).documentElement);
  }
  return s;
};
const kind = process.argv[2];
let n = 0,
  W = 0,
  lost = 0,
  extra = 0,
  ms = 0;
const rows = [],
  fail = [];
for (const k of Object.keys(names).filter(k => k.startsWith(kind))) {
  let own = null,
    err;
  const b = fs.readFileSync(`in/${kind}/${k}.${kind}`);
  const t = performance.now();
  try {
    if (kind === 'doc') {
      const r = doc(b);
      own = Object.values(r.parts)
        .flat()
        .map(x => (x.row ? x.row.join('\t') : x.text))
        .join('\n');
    } else
      own = ppt(b)
        .map(s => [...s.texts, ...s.notes].map(x => x.text).join('\n'))
        .join('\n');
  } catch (e) {
    err = e.message + ' ' + (e.stack ?? '').split('\n')[1]?.trim().slice(0, 90);
  }
  ms += performance.now() - t;
  const rf = `ref/${kind}/${k}.${kind}x`;
  const ref = fs.existsSync(rf)
    ? kind === 'doc'
      ? textOf(rf, /^word\/(document|footnotes|endnotes|comments|header\d*|footer\d*)\.xml$/, 'p', 't')
      : textOf(rf, /^ppt\/(slides|notesSlides)\/[^/]+\.xml$/, 'p', 't')
    : null;
  if (own === null || ref === null) {
    fail.push(
      `${names[k]}: own ${own === null ? 'fails: ' + err : 'reads ' + words(own).length + ' words'}; LibreOffice ${ref === null ? 'fails' : 'reads ' + words(ref).length + ' words'}`,
    );
    continue;
  }
  n++;
  const a = bag(words(ref)),
    o = bag(words(own));
  const l = minus(a, o),
    x = minus(o, a);
  W += words(ref).length;
  lost += l.length;
  extra += x.length;
  if (l.length || x.length) rows.push([l.length, x.length, names[k], words(ref).length, l.slice(0, 9).join(' '), '| extra', x.slice(0, 9).join(' ')]);
}
console.log(JSON.stringify({ kind, files: n, same: n - rows.length, words: W, onlyReference: lost, onlyOwn: extra, ms: Math.round(ms) }));
console.log(fail.slice(0, 16).join('\n'));
rows.sort((a, b) => b[0] - a[0]);
console.log(
  rows
    .slice(0, 22)
    .map(r => r.join(' ').slice(0, 250))
    .join('\n'),
);
