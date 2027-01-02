// What changes in the text of the documents between two versions of the product?
//   node benchmarks/own-readers/compare-versions.mjs <today's checkout> <changed checkout> [words in the file names ...]
// Converts every test document with both, four at a time and with recognition on. Lists for each file the words, numbers, marks, addresses,
// headings, places, record values and warnings that are gone or new, and how much longer it took. Ends with an error if something is gone that
// expected-differences.json does not explain. Both texts of each changed file go to work/versions/.
// Besides the test documents it reads, when they are there,
//   work/versions/office/     the Office files as LibreOffice saves them; made by:  compare-versions.mjs --office
//   work/versions/unit-tests/ what the unit tests convert; made by:  compare-versions.mjs --unit-tests
import { execFile, execFileSync, fork } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { ROOT, documents, workIn } from './paths.mjs';

const here = fileURLToPath(import.meta.url);
const skill = checkout => path.join(path.resolve(checkout), 'plugin', 'skills', 'doktimoi');
const FORMATS =
  /\.(pdf|tiff?|docx|docm|dotx|dotm|doc|rtf|odt|ods|odp|xlsx|xlsm|xltx|xltm|xlsb|xls|pptx|pptm|ppsx|potx|ppt|csv|tsv|html?|xhtml|mhtml?|eml|mbox|epub|drawio|dio|svg|ya?ml|json|ipynb|xml|md|markdown|txt|png|jpe?g|gif|bmp|webp)$/i;

// ---- one version in its own process: converts the files it is sent ----
if (process.argv[2] === '--worker') {
  const [, , , checkout, pictures] = process.argv;
  const load = file => import(pathToFileURL(path.join(skill(checkout), 'scripts', file)).href);
  const [{ convert }, { createExtraction }] = await Promise.all([load('sources.mjs'), load('extraction.mjs')]);
  // What recognition read is kept by the picture, so a picture that did not change costs its time once.
  const cacheFile = key => path.join(pictures, `${key.replace(/[^\w+-]/g, '_')}.json`);
  const cache = {
    get: key => (fs.existsSync(cacheFile(key)) ? fs.readFileSync(cacheFile(key), 'utf8') : undefined),
    put: (key, text) => fs.writeFileSync(cacheFile(key), text),
  };
  const visuals = path.join(pictures, `drawn-${process.pid}`);
  const extraction = createExtraction(visuals, cache);
  process.on('message', async file => {
    if (!file) return extraction.close().then(() => process.exit());
    const start = performance.now();
    const result = await convert(path.basename(file), fs.readFileSync(file), extraction).catch(error => ({
      chunks: [],
      warnings: [`NOT READ: ${error.message}`],
    }));
    fs.rmSync(visuals, { recursive: true, force: true });
    process.send({ ms: performance.now() - start, chunks: result.chunks, records: result.records ?? [], warnings: result.warnings });
  });
  process.send('ready');
  await new Promise(() => {});
}

/** Keeps every file that `convert` gets while the unit tests run. Node loads this file before each of their programs. */
if (process.env.DOKTIMOI_KEEP_DOCUMENTS) {
  const { registerHooks } = await import('node:module');
  const keep = `{ const fs = await import('node:fs'), { createHash } = await import('node:crypto');
    const to = ${JSON.stringify(process.env.DOKTIMOI_KEEP_DOCUMENTS)} + '/' + createHash('sha256').update(buffer).digest('hex').slice(0, 12);
    fs.mkdirSync(to, { recursive: true }); fs.writeFileSync(to + '/' + source.split(/[\\\\/]/).pop(), buffer); }`;
  registerHooks({
    load(url, context, next) {
      const loaded = next(url, context);
      if (!/scripts\/sources\.mjs$/.test(url)) return loaded;
      return { ...loaded, source: String(loaded.source).replace(/(async function convertFile\(source, buffer, extraction\) \{)/, `$1 ${keep}`) };
    },
  });
} else if (process.argv[1] && path.resolve(process.argv[1]) === here) await main(process.argv.slice(2));

async function main(args) {
  const [today, changed] = args.slice(0, 2).map(folder => path.resolve(folder));
  const names = args.slice(2);
  workIn('versions');
  if (args[0] === '--unit-tests') {
    const to = path.resolve('unit-tests');
    const env = { ...process.env, DOKTIMOI_KEEP_DOCUMENTS: to, NODE_OPTIONS: `--import ${pathToFileURL(here).href}` };
    await promisify(execFile)(process.execPath, ['--test'], { cwd: ROOT, env, maxBuffer: 1 << 28 }).catch(error =>
      console.log(error.stdout.match(/^# (pass|fail).*$/gm)?.join(' ')),
    );
    return console.log(`${fs.readdirSync(to).length} documents of the unit tests`);
  }
  if (args[0] === '--office') return saveAsOffice();
  if (!changed) throw new Error('Usage: compare-versions.mjs <checkout> <changed checkout> [words in the file names ...]');
  const inside = folder =>
    fs.existsSync(folder)
      ? fs
          .readdirSync(folder, { recursive: true })
          .map(file => path.resolve(folder, file))
          .filter(file => FORMATS.test(file) && fs.statSync(file).isFile())
      : [];
  const files = [...documents(FORMATS), ...inside('office'), ...inside('unit-tests')].filter(
    file => !names.length || names.some(name => file.toLowerCase().includes(name.toLowerCase())),
  );
  fs.mkdirSync('pictures', { recursive: true });
  const results = await convertAll([today, changed], files);
  report(files, results);
}

/** Converts each file with both versions, one after the other in the same turn, so that both meet the same load. */
async function convertAll(checkouts, files) {
  const results = files.map(() => []);
  const waiting = files.map((_, i) => i);
  await Promise.all(
    Array.from({ length: Math.min(4, os.availableParallelism()) }, async () => {
      const workers = checkouts.map(checkout =>
        fork(here, ['--worker', checkout, path.resolve('pictures')], { execArgv: ['--no-warnings'], serialization: 'advanced' }),
      );
      const answer = worker =>
        new Promise((resolve, reject) => {
          worker.once('message', resolve);
          worker.once('exit', code => reject(new Error(`the converter ended (${code})`)));
        });
      await Promise.all(workers.map(answer));
      for (let i; (i = waiting.shift()) !== undefined;)
        for (const [v, worker] of workers.entries()) {
          const answered = answer(worker);
          worker.send(files[i]);
          results[i][v] = await answered.catch(error => {
            throw new Error(`${files[i]}: ${error.message}`);
          });
          worker.removeAllListeners('exit');
        }
      for (const worker of workers) worker.send(null);
    }),
  );
  return results;
}

/** How often each thing occurs. Lines that only repeat a heading in front of a later passage are not counted. */
function counted({ chunks, records, warnings }) {
  const isRecognized = chunk => /\bocr-/.test(chunk.location);
  const textOf = list => list.map(chunk => chunk.text.replace(/^context: .*$/gm, '')).join('\n');
  const wordsOf = list => (textOf(list).match(/[\p{L}\p{N}]+/gu) ?? []).map(word => word.toLowerCase());
  const text = textOf(chunks);
  const found = pattern => text.match(pattern) ?? [];
  return {
    words: wordsOf(chunks.filter(chunk => !isRecognized(chunk))),
    // Recognition repeats text that the page also has as text, so only words that stand nowhere else count, and each once.
    recognized: [...new Set(wordsOf(chunks.filter(isRecognized)))],
    signed: found(/(?<![\p{L}\p{N}])[-−–]\d[\d.,]*/gu),
    marks: found(/[☐☒☑]|\[[ xX]\](?!\()|~~|<\/?(?:sup|sub|del|u)>|```|\[\^?\d+\]/g),
    addresses: found(/\b(?:https?|mailto):[^\s)>\]"|]+/g),
    headings: [...new Set(chunks.map(chunk => chunk.heading).filter(Boolean))],
    // A passage whose text did not change keeps its reference, apart from line numbers below a changed place.
    places: chunks.map(chunk => `${chunk.location.replace(/\d+-\d+$/, '')} ${chunk.text.slice(0, 200)}`),
    records: records.flatMap(record => record.fields.map(field => `${field.label}=${field.value}`)),
    warnings,
  };
}
function tally(list) {
  return list.reduce((map, item) => map.set(item, (map.get(item) ?? 0) + 1), new Map());
}
/** What `a` has more often than `b`. */
function less(a, b) {
  const there = tally(b);
  return [...tally(a)]
    .map(([item, n]) => [item, n - (there.get(item) ?? 0)])
    .filter(([, n]) => n > 0)
    .map(([item, n]) => (n > 1 ? `${item} ×${n}` : item));
}

function report(files, results) {
  const expected = JSON.parse(fs.readFileSync(path.join(path.dirname(here), 'expected-differences.json'), 'utf8'));
  fs.rmSync('changed', { recursive: true, force: true });
  const ms = [0, 0],
    unexplained = [],
    changed = [];
  for (const [i, file] of files.entries()) {
    const [a, b] = results[i],
      name = path.relative(ROOT, file).replaceAll(path.sep, '/');
    ms[0] += a.ms;
    ms[1] += b.ms;
    if (JSON.stringify([a.chunks, a.records, a.warnings]) === JSON.stringify([b.chunks, b.records, b.warnings])) continue;
    const before = counted(a),
      after = counted(b),
      lost = {},
      added = {};
    for (const kind of Object.keys(before)) {
      const gone = less(before[kind], after[kind]).filter(
          item =>
            (kind !== 'recognized' || !after.words.includes(item)) && (kind !== 'places' || b.chunks.some(chunk => item.endsWith(chunk.text.slice(0, 200)))),
        ),
        extra = less(after[kind], before[kind]);
      const open = gone.filter(
        item => !expected.some(entry => entry.kind === kind && new RegExp(entry.files, 'i').test(name) && new RegExp(entry.what, 'iu').test(item)),
      );
      if (gone.length) lost[kind] = gone;
      if (extra.length) added[kind] = extra;
      if (open.length) unexplained.push({ name, kind, count: open.length, open });
    }
    const to = path.join('changed', createHash('sha256').update(name).digest('hex').slice(0, 8));
    fs.mkdirSync(to, { recursive: true });
    for (const [which, { chunks }] of [
      ['before', a],
      ['after', b],
    ])
      fs.writeFileSync(path.join(to, `${which}.md`), chunks.map(chunk => `<<${chunk.location}>> # ${chunk.heading}\n${chunk.text}\n`).join('\n'));
    fs.writeFileSync(path.join(to, 'differences.json'), JSON.stringify({ name, lost, added }, null, 1));
    changed.push({
      name,
      folder: to,
      lost: Object.fromEntries(Object.entries(lost).map(([kind, list]) => [kind, list.length])),
      added: Object.fromEntries(Object.entries(added).map(([kind, list]) => [kind, list.length])),
    });
  }
  for (const { name, folder, lost, added } of changed) console.log(`${name}  ${folder}\n  gone ${JSON.stringify(lost)}  new ${JSON.stringify(added)}`);
  for (const { name, kind, count, open } of unexplained) console.log(`NOT EXPLAINED ${name}: ${kind} ${count}: ${open.slice(0, 12).join(' | ').slice(0, 400)}`);
  console.log(
    `${files.length} files, ${changed.length} changed, ${unexplained.length} unexplained; converting took ${(ms[0] / 1000).toFixed(0)} s, now ${(ms[1] / 1000).toFixed(0)} s`,
  );
  if (unexplained.length) process.exitCode = 1;
}

/** Saves the Word, Excel and PowerPoint test files in the formats of LibreOffice and of old Office. */
function saveAsOffice() {
  const kinds = [
    [/\.docx$/i, ['odt', 'doc', 'rtf']],
    [/\.xlsx$/i, ['ods', 'xls']],
    [/\.pptx$/i, ['odp', 'ppt']],
  ];
  for (const [ending, formats] of kinds)
    for (const format of formats) {
      fs.mkdirSync(path.join('office', format), { recursive: true });
      const files = documents(ending);
      for (let i = 0; i < files.length; i += 40)
        execFileSync(
          'soffice',
          [
            '--headless',
            `-env:UserInstallation=${pathToFileURL(path.resolve('profile')).href}`,
            '--convert-to',
            format,
            '--outdir',
            path.join('office', format),
            ...files.slice(i, i + 40),
          ],
          { stdio: 'ignore' },
        );
      console.log(`${format}: ${fs.readdirSync(path.join('office', format)).length} of ${files.length}`);
    }
}
