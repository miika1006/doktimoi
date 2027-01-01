/** The same words in the .rtf that LibreOffice wrote as in its .docx? */
import fs from 'node:fs';
import { workIn } from '../paths.mjs';
import { rtf } from './rtf.mjs';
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
  for (const [w, n] of a) for (let i = n - (b.get(w) ?? 0); i > 0; i--) o.push(w);
  return o;
};
const textOf = f => {
  const z = zip(fs.readFileSync(f));
  let s = '';
  for (const n of z.names.filter(n => /^word\/(document|footnotes|endnotes|comments)\.xml$/.test(n))) {
    const walk = e => {
      for (const c of e.childNodes)
        if (c.nodeType === 1) {
          if (c.localName === 'Fallback') continue;
          if (c.localName === 't') s += c.textContent;
          else if (/^(tab|br|cr)$/.test(c.localName)) s += ' ';
          else if (c.localName === 'noBreakHyphen') s += '-';
          else walk(c);
          if (c.localName === 'p') s += '\n';
        }
    };
    walk(parse(z.read(n).toString('utf8')).documentElement);
  }
  return s;
};
let n = 0,
  W = 0,
  lost = 0,
  extra = 0,
  ms = 0;
const rows = [];
for (const f of fs.readdirSync('rtf')) {
  const k = f.slice(0, -4);
  const ref = textOf(`ref/doc/${k}.docx`),
    b = fs.readFileSync('rtf/' + f);
  const t = performance.now();
  let o;
  try {
    o = rtf(b);
  } catch (e) {
    console.log('fails', names[k], e.message, e.stack.split('\n')[1]);
    continue;
  }
  ms += performance.now() - t;
  n++;
  const body = o
    .filter(x => !/^(header|footer)/.test(x.dest))
    .map(x => (x.row ? x.row.join('\t') : x.text))
    .join('\n');
  const a = bag(words(ref)),
    c = bag(words(body));
  const l = minus(a, c),
    x = minus(c, a);
  W += words(ref).length;
  lost += l.length;
  extra += x.length;
  if (l.length || x.length) rows.push([l.length, x.length, names[k], words(ref).length, l.slice(0, 9).join(' '), '| extra', x.slice(0, 9).join(' ')]);
}
console.log(JSON.stringify({ files: n, same: n - rows.length, words: W, onlyReference: lost, onlyOwn: extra, ms: Math.round(ms) }));
rows.sort((a, b) => b[0] + b[1] - a[0] - a[1]);
console.log(
  rows
    .slice(0, 14)
    .map(r => r.join(' ').slice(0, 220))
    .join('\n'),
);
