/**
 * Do our readers give the same on every system? Runs them on documents that are in the repository and compares a hash of each
 * result with systems.json, which `--write` makes. Then it holds the lock with many processes and, when the recognition models are
 * there, reads pages with our engine and with today's.
 */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MODELS, ROOT, library, product } from './paths.mjs';
import { read as xlsx } from './office/xlsx.mjs';
import { word } from './office/docx.mjs';
import { drawPage } from './pdf/page.mjs';
import { Doc, readPage } from './pdf/pdf.mjs';
import { structure } from './pdf/tables.mjs';
import { png } from './pdf/draw-page.mjs';
import { csv } from './text/csv.mjs';
import { blocks as html } from './text/html.mjs';
import { blocks as markdown } from './text/markdown.mjs';
import { count } from './text/tokens.mjs';
import { core, parseAll, toJS } from './text/yaml.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url)),
  KNOWN = path.join(HERE, 'systems.json');
const tracked = spawnSync('git', ['-C', ROOT, 'ls-files', '-z', 'benchmarks/corpora', 'examples/kubernetes/docs'], { encoding: 'utf8', maxBuffer: 1 << 26 })
  // The documents stay as they are; descriptions and questions beside them change.
  .stdout.split('\0')
  .filter(f => /\/docs\/|sources\.json$/.test(f));
const some = (ending, most) => {
  const all = tracked.filter(f => ending.test(f)).sort();
  return all.filter((_, i) => i % Math.ceil(all.length / most) === 0);
};
const plain = (_, v) =>
  v instanceof Map
    ? [...v]
    : typeof v === 'bigint'
      ? String(v)
      : ArrayBuffer.isView(v)
        ? Buffer.from(v.buffer, v.byteOffset, v.byteLength).toString('base64')
        : v;
const hash = v =>
  createHash('sha256')
    .update(typeof v === 'string' || ArrayBuffer.isView(v) ? v : JSON.stringify(v, plain))
    .digest('hex')
    .slice(0, 10);
const text = b => b.toString('utf8');
const drawn = [];
const READERS = {
  markdown: [/\.md$/, 250, b => markdown(text(b))],
  html: [/\.html$/, 40, b => html(text(b))],
  json: [/corpora\/[^/]+\/[^/]+\.json$/, 30, b => parseAll(text(b)).map(d => toJS(d.contents ?? d))],
  csv: [/\.csv$/, 10, b => csv(text(b), { delimiter: ',' })],
  docx: [/\.docx$/, 10, b => word(b)],
  xlsx: [/\.xlsx$/, 10, b => xlsx(b)],
  tokens: [/\.(md|csv|html)$/, 60, b => count(text(b))],
  'pdf text': [
    /\.pdf$/,
    20,
    b => {
      const d = new Doc(b);
      return d.pages().map(p => readPage(d, p).items.map(i => [i.str, i.transform?.map(x => x.toFixed(3))]));
    },
  ],
  'pdf tables': [/\.pdf$/, 20, b => structure(new Doc(b))],
  'pdf pages in colour': [
    /\.pdf$/,
    20,
    (b, f) => {
      const d = new Doc(b),
        pages = d.pages();
      // Two pages of each file; the last ones are often scans.
      return [0, pages.length - 1].map(n => {
        const q = drawPage(d, pages[n], 1.5);
        if (n === 0) drawn.push([path.basename(f), q]);
        return hash(q.d);
      });
    },
  ],
};
const now = {},
  ms = {};
for (const [name, [ending, most, read]] of Object.entries(READERS)) {
  now[name] = {};
  for (const f of some(ending, most)) {
    const b = fs.readFileSync(path.join(ROOT, f)),
      t = performance.now();
    let r;
    try {
      r = hash(read(b, f) ?? null);
    } catch (e) {
      r = `failed: ${e.message}`.slice(0, 120);
    }
    ms[name] = (ms[name] ?? 0) + performance.now() - t;
    now[name][f.replace('benchmarks/corpora/', '')] = r;
  }
}
let failed = false;
console.log(os.platform(), os.arch(), process.version, os.cpus()[0]?.model ?? '', os.availableParallelism(), 'processors');
if (process.argv.includes('--write')) fs.writeFileSync(KNOWN, JSON.stringify(now, null, 1) + '\n');
const known = JSON.parse(fs.readFileSync(KNOWN, 'utf8'));
for (const name in known) {
  const files = Object.keys(known[name]),
    other = files.filter(f => now[name]?.[f] !== known[name][f]);
  console.log(`${name}: ${files.length - other.length} of ${files.length} the same, ${Math.round(ms[name])} ms`);
  for (const f of other.slice(0, 5)) console.log(`   ${f}: ${now[name]?.[f]} instead of ${known[name][f]}`);
  failed ||= other.length > 0;
}
// Today's counter on the same system, for a few whole files.
const { get_encoding } = library('tiktoken');
const counter = get_encoding('o200k_base');
const off = some(/\.(md|csv|html)$/, 60).filter(f => {
  const t = fs.readFileSync(path.join(ROOT, f), 'utf8');
  return count(t) !== counter.encode(t, [], []).length;
});
console.log('token counts unlike those of tiktoken:', off.length);
failed ||= off.length > 0;
const run = (...args) => {
  const r = spawnSync(process.execPath, ['--no-warnings', ...args], { cwd: HERE, encoding: 'utf8', timeout: 300000 });
  console.log(`${r.stdout}${r.stderr}`.trim());
  failed ||= r.status !== 0;
  return r.stdout ?? '';
};
// Three times, because it is a matter of chance which processes meet.
for (let n = 0; n < 3; n++) {
  const lock = run('text/compare-lock.mjs');
  failed ||= !/steps: 480 /.test(lock) || !/older version: ELOCKED/.test(lock) || !/sees this lock: ELOCKED/.test(lock);
}
if (process.argv.includes('--recognition')) {
  // The product fetches its models when it first reads.
  const { startRecognition } = await product('scripts/ocr.mjs');
  await (await startRecognition('eng+fin')).close();
  const dir = path.join(HERE, 'work/systems');
  fs.mkdirSync(dir, { recursive: true });
  for (const [name, q] of drawn.slice(0, 4)) fs.writeFileSync(path.join(dir, `${name}.png`), png(q));
  const samples = path.join(ROOT, 'benchmarks/ocr/2026-12-24');
  for (const f of fs.readdirSync(samples).filter(f => f.endsWith('.png'))) fs.copyFileSync(path.join(samples, f), path.join(dir, f));
  console.log('models in', fs.readdirSync(MODELS).length, 'files');
  for (const kind of ['today', 'own']) run('recognition/compare.mjs', kind, '2', `systems-${kind}.json`, '0/1', dir);
  run('recognition/diff.mjs', 'work/recognition/systems-today.json', 'work/recognition/systems-own.json');
}
process.exit(failed ? 1 : 0);
