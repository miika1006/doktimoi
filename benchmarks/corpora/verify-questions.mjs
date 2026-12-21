#!/usr/bin/env node
// Checks a held-out or dev corpus that follows the shared layout:
//   <corpus>/docs/            the documents Doktimoi indexes
//   <corpus>/sources.json     [{ local, url, sha256, license }]
//   <corpus>/questions.json   questions with expected phrases and absent terms
// It works on a temp copy of docs/, so the corpus stays pristine, and checks that
//   1. every sources.json hash matches the file and every file is listed,
//   2. the CLI builds an index of the copy without unsupported or failed sources,
//   3. every expected phrase occurs in Doktimoi's converted text of its source
//      (whitespace- and case-normalized),
//   4. every absentTerm occurs in no converted text (case-insensitive),
//   5. the question records are well formed (ids, kinds, absence fields, queries).
// Usage: node benchmarks/corpora/verify-questions.mjs benchmarks/corpora/<name> [--keep]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const scripts = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../plugin/skills/doktimoi/scripts');
const [corpusArg, ...flags] = process.argv.slice(2);
if (!corpusArg) { console.error('Usage: verify-questions.mjs <corpus directory> [--keep]'); process.exit(2); }
const corpus = path.resolve(corpusArg);
const problems = [];
const fail = message => problems.push(message);
const normalize = text => text.normalize('NFC').replace(/\s+/g, ' ').trim().toLowerCase();

const sources = JSON.parse(fs.readFileSync(path.join(corpus, 'sources.json'), 'utf8'));
const questionFile = JSON.parse(fs.readFileSync(path.join(corpus, 'questions.json'), 'utf8'));
const questions = questionFile.questions;

// 1. Hashes and file list.
const listed = new Set();
for (const entry of sources) {
  listed.add(entry.local);
  for (const key of ['local', 'url', 'sha256', 'license']) if (!entry[key]) fail(`sources.json: ${entry.local ?? '?'} lacks ${key}`);
  const file = path.join(corpus, entry.local);
  if (!fs.existsSync(file)) { fail(`sources.json: missing file ${entry.local}`); continue; }
  const digest = crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
  if (digest !== entry.sha256) fail(`sources.json: hash mismatch for ${entry.local}`);
}
const onDisk = [];
(function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full); else onDisk.push(path.relative(corpus, full).split(path.sep).join('/'));
  }
})(path.join(corpus, 'docs'));
for (const file of onDisk) if (!listed.has(file)) fail(`docs file not in sources.json: ${file}`);

// 2. Copy, then build with the CLI.
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'doktimoi-corpus-'));
const copy = path.join(temp, 'docs');
fs.cpSync(path.join(corpus, 'docs'), copy, { recursive: true });
let build;
try {
  const out = execFileSync(process.execPath, [path.join(scripts, 'doktimoi.mjs'), 'build', copy], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 * 1024 * 1024 });
  build = JSON.parse(out.trim().split('\n').at(-1));
  if (build.unsupported?.length) fail(`build: unsupported sources ${build.unsupported.join(', ')}`);
  if (build.warnings?.length) console.log(`build warnings: ${build.warnings.length} (first: ${JSON.stringify(build.warnings[0]).slice(0, 200)})`);
  console.log(`build: ${build.files} files, ${build.chunks} chunks`);
  const status = execFileSync(process.execPath, [path.join(scripts, 'doktimoi.mjs'), 'files', copy], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 * 1024 * 1024 });
  for (const line of status.split('\n')) if (/\(failed\)/.test(line)) fail(`build: source failed to convert: ${line.trim()}`);
} catch (error) {
  fail(`build failed: ${error.stderr || error.message}`);
}

// 3-4. Converted text per source, from the converter the index uses.
const { convert } = await import(pathToFileURL(path.join(scripts, 'sources.mjs')).href);
const { createExtraction } = await import(pathToFileURL(path.join(scripts, 'extraction.mjs')).href);
const extraction = createExtraction();
const converted = new Map();
async function textOf(source) {
  if (!converted.has(source)) {
    const file = path.join(copy, source);
    if (!fs.existsSync(file)) { converted.set(source, null); return null; }
    const result = await convert(source, fs.readFileSync(file), extraction);
    // Joining chunks with a newline lets a phrase that straddles a chunk boundary still match.
    converted.set(source, normalize(result.chunks.map(chunk => chunk.text).join('\n')));
  }
  return converted.get(source);
}

const ids = new Set();
let phrases = 0, terms = 0;
for (const q of questions) {
  const where = q.id ?? '?';
  if (!q.id || ids.has(q.id)) fail(`${where}: missing or duplicate id`);
  ids.add(q.id);
  if (!q.ask || !q.lang) fail(`${where}: ask and lang are required`);
  if (!Array.isArray(q.queries) || q.queries.length < 1 || q.queries.length > 3) fail(`${where}: 1-3 queries expected`);
  if (!['positive', 'negative'].includes(q.kind)) fail(`${where}: kind must be positive or negative`);
  if (!q.answer) fail(`${where}: answer key missing`);
  if (q.kind === 'positive') {
    if (!q.expected?.length) fail(`${where}: positive question without expected phrases`);
    if (q.absence || q.absentTerms) fail(`${where}: positive question has absence fields`);
  } else {
    if (!['terms', 'fact'].includes(q.absence)) fail(`${where}: negative question needs absence terms|fact`);
    if (q.absence === 'terms' && !q.absentTerms?.length) fail(`${where}: absence terms needs absentTerms`);
    if (q.absence === 'fact' && q.absentTerms) fail(`${where}: absence fact must not list absentTerms`);
  }
  for (const item of q.expected ?? []) {
    phrases++;
    const text = await textOf(item.source);
    if (text === null) { fail(`${where}: source not found: ${item.source}`); continue; }
    if (!text.includes(normalize(item.phrase))) fail(`${where}: phrase not in converted ${item.source}: "${item.phrase}"`);
  }
}

const absent = questions.filter(q => q.absentTerms?.length);
if (absent.length) {
  // Absent terms must be absent from every source, so convert them all once.
  const all = [];
  for (const file of onDisk) {
    const source = file.replace(/^docs\//, '');
    try { const text = await textOf(source); if (text !== null) all.push([source, text]); } catch (error) { fail(`conversion failed for ${source}: ${error.message}`); }
  }
  for (const q of absent) for (const term of q.absentTerms) {
    terms++;
    const needle = normalize(term);
    const hit = all.find(([, text]) => text.includes(needle));
    if (hit) fail(`${q.id}: absent term "${term}" occurs in ${hit[0]}`);
  }
}
await extraction.close();
if (!flags.includes('--keep')) fs.rmSync(temp, { recursive: true, force: true });

const positive = questions.filter(q => q.kind === 'positive').length;
console.log(`${path.basename(corpus)}: ${questions.length} questions (${positive} positive, ${questions.length - positive} negative), ${phrases} expected phrases, ${terms} absent terms, ${sources.length} sources`);
if (problems.length) {
  console.error(`${problems.length} problem(s):\n- ${problems.join('\n- ')}`);
  process.exit(1);
}
console.log('OK');
