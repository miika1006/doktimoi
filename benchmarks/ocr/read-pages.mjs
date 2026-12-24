/**
 * Reads PDF files and pictures with Doktimoi's own code and writes the recognized text, one .txt per file, and
 * confidence.tsv with the certainty and the milliseconds of each.
 *
 *   node benchmarks/ocr/read-pages.mjs <checkout> <output> <folder or file>...
 *
 * `checkout` is the repository whose reader is measured, `.` for this one: make a worktree of another commit to compare.
 * Files that already have a text are left alone, so an interrupted run goes on.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const [checkout, output, ...given] = process.argv.slice(2);
if (!given.length) throw new Error('Usage: node read-pages.mjs <checkout> <output> <folder or file>...');
const skill = path.resolve(checkout, 'plugin', 'skills', 'doktimoi');
const load = name => import(pathToFileURL(path.join(skill, 'scripts', name)).href);
(await load('dependencies.mjs')).registerPackageResolution([skill]);
const { createExtraction } = await load('extraction.mjs');

const files = (await Promise.all(given.map(async file => (await fs.stat(file)).isDirectory()
  ? (await fs.readdir(file)).filter(name => /\.(pdf|png|jpe?g)$/i.test(name)).sort().map(name => path.join(file, name)) : [file]))).flat();
await fs.mkdir(output, { recursive: true });
const done = new Set(await fs.readdir(output));
const extraction = createExtraction();
let read = 0, total = 0;
try {
  for (const file of files) {
    const name = path.basename(file, path.extname(file));
    if (done.has(`${name}.txt`)) continue;
    const data = await fs.readFile(file), started = performance.now();
    let result;
    if (/\.pdf$/i.test(file)) {
      const { segments, warnings = [] } = await extraction.pdf(data);
      result = { text: segments.map(({ text }) => text).join('\n\n'), confidence: segments.find(({ confidence }) => confidence)?.confidence, unavailable: warnings.find(text => /unavailable/.test(text)) };
    } else result = await extraction.ocr(data);
    if (result.unavailable) throw new Error(result.unavailable);
    const ms = Math.round(performance.now() - started);
    await fs.writeFile(path.join(output, `${name}.txt`), result.text);
    await fs.appendFile(path.join(output, 'confidence.tsv'), `${name}\t${result.confidence}\t${ms}\n`);
    read++;
    total += ms;
  }
} finally { await extraction.close(); }
console.log(`${read} files, ${Math.round(total / (read || 1))} ms each`);
