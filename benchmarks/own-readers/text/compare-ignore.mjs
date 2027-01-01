/** The same decisions as Git and as today's library on random rules and paths? */
import { product, workIn } from '../paths.mjs';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { rules } from './ignore.mjs';
const ignore = (await product('node_modules/ignore/index.js')).default;
workIn('text');
let seed = 11;
const rnd = k => (seed = (seed * 16807) % 2147483647) % k;
const pick = a => a[rnd(a.length)];
const names = ['a', 'b', 'foo', 'bar.md', 'x.log', 'build', '.env', 'a b', 'doc1.txt', 'doc2.txt', 'foo.md'];
const pats = [
  '*',
  '*.md',
  '*.log',
  'foo',
  'foo/',
  '/foo',
  '/a/b',
  'a/**/b',
  '**/foo',
  'foo/**',
  'doc?.txt',
  'doc[12].txt',
  'doc[!1].txt',
  '!foo.md',
  '!*.md',
  'a/*',
  '!a/b',
  'build/',
  '/build/',
  '\\!x',
  '\\#x',
  '.env',
  'a\\ b',
  'a b ',
  'b/foo',
  '**/a/**',
  'a/**',
  '*/foo.md',
  '[a-b]',
  '[]a]',
  '**',
  'a*',
  '*b*',
  '!/a/',
  '# note',
  '',
];
const base = 'gitx';
fs.rmSync(base, { recursive: true, force: true });
fs.mkdirSync(base);
execFileSync('git', ['init', '-q', base]);
let n = 0,
  git = 0,
  lib = 0,
  libGit = 0;
const bad = [];
for (let i = 0; i < 400; i++) {
  const file = Array.from({ length: 1 + rnd(5) }, () => pick(pats)).join('\n');
  const paths = [...new Set(Array.from({ length: 30 }, () => Array.from({ length: 1 + rnd(4) }, () => pick(names)).join('/')))];
  fs.writeFileSync(base + '/.gitignore', file + '\n');
  let out = '';
  try {
    out = execFileSync('git', ['-c', 'core.ignorecase=true', 'check-ignore', '--no-index', '-z', '--stdin'], {
      cwd: base,
      input: paths.join('\0') + '\0',
      stdio: ['pipe', 'pipe', 'ignore'],
    }).toString();
  } catch (e) {
    out = e.stdout?.toString() ?? '';
  }
  const g = new Set(out.split('\0').filter(Boolean));
  const own = rules(file),
    L = ignore().add(file);
  for (const p of paths) {
    n++;
    const a = own(p) === 1,
      b = g.has(p),
      c = L.ignores(p);
    if (a === b) git++;
    else bad.push([JSON.stringify(file), p, 'git', b, 'own', a, 'lib', c].join(' '));
    if (a === c) lib++;
    if (b === c) libGit++;
  }
}
console.log(n, 'decisions; own = git', git, ', own = today’s library', lib, ', library = git', libGit);
console.log(bad.slice(0, 8).join('\n'));
