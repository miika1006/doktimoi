/** Cases of the YAML test suite: read right, or refused when they are wrong? */
import { product, workIn } from '../paths.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { parseAll, toJS } from './yaml.mjs';
workIn('text');
const Y = await product('node_modules/yaml/dist/index.js');
const Yaml = Y.default ?? Y;
const dirs = [];
const walk = d => {
  if (fs.existsSync(d + '/in.yaml')) dirs.push(d);
  else for (const f of fs.readdirSync(d, { withFileTypes: true })) if (f.isDirectory() && !/^(\.git|name|tags)$/.test(f.name)) walk(d + '/' + f.name);
};
walk('yaml-test-suite');
const split = t => {
  const out = [];
  let p = 0;
  const s = t;
  while (p < s.length) {
    while (/\s/.test(s[p] ?? '')) p++;
    if (p >= s.length) break;
    for (let e = p + 1; e <= s.length; e++) {
      try {
        out.push(JSON.parse(s.slice(p, e)));
        if (e < s.length && /[\d.eE+-]/.test(s[e]) && /\d/.test(s[e - 1])) {
          out.pop();
          continue;
        }
        p = e;
        break;
      } catch {
        if (e === s.length) return null;
      }
    }
  }
  return out;
};
let n = 0,
  ok = 0,
  lib = 0;
const bad = [];
for (const d of dirs) {
  const t = fs.readFileSync(d + '/in.yaml', 'utf8'),
    err = fs.existsSync(d + '/error'),
    want = fs.existsSync(d + '/in.json') ? split(fs.readFileSync(d + '/in.json', 'utf8')) : undefined;
  if (!err && want === undefined) continue;
  n++;
  const check = (bad, val) => (err ? bad : !bad && JSON.stringify(val()) === JSON.stringify(want));
  let a = false;
  try {
    const l = Yaml.parseAllDocuments(t, { uniqueKeys: false });
    const list = Array.isArray(l) ? l : [];
    a = check(
      list.some(x => x.errors.length),
      () => list.map(x => x.toJS() ?? null),
    );
  } catch {
    a = err;
  }
  if (a) lib++;
  let b = false,
    got;
  try {
    const l = parseAll(t);
    const e = l.find(x => x.errors.length);
    got = e ? JSON.stringify(e.errors[0]) : JSON.stringify(l.map(x => toJS(x.contents)));
    b = check(!!e, () => l.map(x => toJS(x.contents)));
  } catch (e) {
    got = 'crash ' + e.stack.split('\n').slice(0, 2).join(' ');
  }
  if (b) ok++;
  else
    bad.push(
      `${d.slice('yaml-test-suite/'.length)} ${a ? 'library right' : 'library wrong too'} ${err ? 'should be refused' : 'want ' + JSON.stringify(want).slice(0, 90)} | got ${String(got).slice(0, 110)} | ${JSON.stringify(t).slice(0, 120)}`,
    );
}
console.log(n, 'cases; own right', ok, '; library right', lib);
console.log(
  bad
    .filter(b => b.includes('library right'))
    .slice(0, 60)
    .join('\n'),
);
