#!/usr/bin/env node
// Scale test (proof plan, step 7): builds synthetic Markdown corpora of growing size and measures
// index time, index disk size, peak memory, search latency (one-off process and background
// server) and a one-file update. Accuracy comes
// first: each corpus holds planted facts with unique terms, and the result says whether each
// fact's file is still among the top results. Synthetic text measures cost, not ranking quality.
// Usage: node benchmarks/scale.mjs [--sizes 1000,10000] [--dir DIR] [--output FILE] [--keep]
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { parseArgs } from 'node:util';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const projectModule = pathToFileURL(path.join(here, '../plugin/skills/doktimoi/scripts/doktimoi.mjs')).href;

// Mixed Finnish and English filler, so both languages' stemming and tokenizing run at scale.
const WORDS = ('deployment service policy request limit retry timeout cluster node volume secret config rollout '
  + 'sopimus maksu lasku asiakas toimitus varasto määräaika hinta palvelu käyttäjä tunnus raportti päätös '
  + 'approval budget invoice schedule review owner access network storage backup restore audit').split(' ');
const PLANTED = 20;

/** Seeded generator, so a size always yields the same corpus on every machine. */
function random(seed) {
  let state = seed >>> 0;
  return () => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 4294967296; };
}

/** The planted facts: a unique made-up term per fact, so exactly one file answers its query. */
export const plantedFacts = count => Array.from({ length: PLANTED }, (_, i) => {
  const doc = Math.floor((i + 0.5) * count / PLANTED);
  return { term: `zorvex${i}quill`, value: `${1000 + i * 37} units`, file: `area-${doc % 10}/doc-${doc}.md` };
});

/** Writes `count` Markdown files (about 3 KB each, a table in every fifth) under `dir`. */
export async function writeCorpus(dir, count) {
  const next = random(count);
  const word = () => WORDS[Math.floor(next() * WORDS.length)];
  const sentence = () => { const w = Array.from({ length: 8 + Math.floor(next() * 10) }, word); w[0] = w[0][0].toUpperCase() + w[0].slice(1); return `${w.join(' ')}.`; };
  const facts = new Map(plantedFacts(count).map(fact => [fact.file, fact]));
  if (facts.size !== PLANTED) throw new Error(`${count} files cannot hold ${PLANTED} planted facts`);
  for (let i = 0; i < count; i++) {
    const file = `area-${i % 10}/doc-${i}.md`;
    const parts = [`# Document ${i}: ${word()} ${word()}`];
    for (let s = 0; s < 4; s++) {
      parts.push('', `## ${word()} ${word()}`, '', Array.from({ length: 5 }, sentence).join(' '));
      if (s === 1 && i % 5 === 0) parts.push('', '| Item | Value |', '| --- | --- |', ...Array.from({ length: 4 }, () => `| ${word()} | ${Math.floor(next() * 1000)} |`));
    }
    const fact = facts.get(file);
    if (fact) parts.push('', '## Planted fact', '', `The ${fact.term} limit is ${fact.value}.`);
    await fs.mkdir(path.join(dir, path.dirname(file)), { recursive: true });
    await fs.writeFile(path.join(dir, file), parts.join('\n') + '\n');
  }
}

async function folderBytes(dir) {
  let total = 0;
  for (const entry of await fs.readdir(dir, { withFileTypes: true, recursive: true })) {
    if (entry.isFile()) total += (await fs.stat(path.join(entry.parentPath ?? entry.path, entry.name))).size;
  }
  return total;
}

const median = values => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];
const p95 = values => [...values].sort((a, b) => a - b)[Math.min(values.length - 1, Math.ceil(values.length * 0.95) - 1)];

/** Runs in a child process, so peak memory belongs to one corpus alone. */
async function child(dir, count) {
  const { openProject } = await import(projectModule);
  const project = await openProject(dir);
  try {
    let started = performance.now();
    const build = await project.sync({ verify: true });
    const buildMs = performance.now() - started;
    const latencies = [], found = [];
    for (const fact of plantedFacts(count)) {
      started = performance.now();
      const { payload } = await project.search([`${fact.term} limit`]);
      latencies.push(performance.now() - started);
      found.push(payload.results.slice(0, 3).some(item => item.source === fact.file));
    }
    // Searches without a planted term: common words across many files.
    for (const query of ['deployment retry timeout', 'sopimus maksu määräaika', 'budget approval owner']) {
      started = performance.now(); await project.search([query]); latencies.push(performance.now() - started);
    }
    // The per-folder background server opens the project with watch: it re-checks sources only
    // after a change, so its searches skip the freshness pass that a one-off process makes.
    const served = await openProject(dir, { watch: true });
    const servedLatencies = [];
    try {
      await served.search(['warm up']);
      for (const fact of plantedFacts(count)) { started = performance.now(); await served.search([`${fact.term} limit`]); servedLatencies.push(performance.now() - started); }
    } finally { await served.close(); }
    const changed = plantedFacts(count)[0].file;
    await fs.appendFile(path.join(dir, changed), '\nAn added line about rollout policy.\n');
    started = performance.now();
    await project.sync({});
    const updateMs = performance.now() - started;
    return { files: count, chunks: build.chunks ?? null, buildMs: Math.round(buildMs), updateMs: Math.round(updateMs),
      searchMedianMs: +median(latencies).toFixed(1), searchP95Ms: +p95(latencies).toFixed(1),
      servedSearchMedianMs: +median(servedLatencies).toFixed(1), servedSearchP95Ms: +p95(servedLatencies).toFixed(1),
      plantedFound: found.filter(Boolean).length, planted: found.length, peakRssMb: Math.round(process.resourceUsage().maxRSS / 1024) };
  } finally { await project.close(); }
}

async function main() {
  const { values } = parseArgs({ options: { sizes: { type: 'string', default: '1000,10000' }, dir: { type: 'string' }, output: { type: 'string' }, keep: { type: 'boolean', default: false }, child: { type: 'string' }, count: { type: 'string' } } });
  if (values.child) { console.log(JSON.stringify(await child(values.child, Number(values.count)))); return; }
  const base = values.dir ? path.resolve(values.dir) : await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-scale-'));
  const results = [];
  try {
    for (const count of values.sizes.split(',').map(Number)) {
      const dir = path.join(base, `files-${count}`);
      await fs.rm(dir, { recursive: true, force: true });
      await writeCorpus(dir, count);
      const corpusBytes = await folderBytes(dir);
      const out = execFileSync(process.execPath, [fileURLToPath(import.meta.url), '--child', dir, '--count', String(count)], { encoding: 'utf8', maxBuffer: 1 << 24 });
      const result = { ...JSON.parse(out.trim().split('\n').at(-1)), corpusMb: +(corpusBytes / 2 ** 20).toFixed(1), indexMb: +((await folderBytes(path.join(dir, '.doktimoi'))) / 2 ** 20).toFixed(1) };
      results.push(result);
      console.error(JSON.stringify(result));
    }
  } finally { if (!values.keep && !values.dir) await fs.rm(base, { recursive: true, force: true }); }
  const report = { date: new Date().toISOString().slice(0, 10), node: process.version, platform: `${process.platform}-${process.arch}`, cpus: os.cpus().length, cpuModel: os.cpus()[0]?.model, results };
  if (values.output) await fs.writeFile(values.output, JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify(report, null, 2));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(error.stack ?? error.message); process.exitCode = 1; });
}
