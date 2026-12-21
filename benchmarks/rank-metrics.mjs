#!/usr/bin/env node
/**
 * Secondary, comparable retrieval metrics: recall@1/5/10 and MRR of the ranked search results,
 * and a whole-file baseline (the tokens of every file that holds an expected passage, which is
 * what an agent would read if it opened those files whole). They place Doktimoi next to tools
 * that publish only these numbers and catch ranking regressions fast. They are not an agent
 * measurement: the paired agent runs stay the primary result, and a whole-file saving is always
 * larger than the agent saving, so it is never the headline.
 *
 * Uses the question sets of offline-metric.mjs (benchmarks/offline/questions and every
 * benchmarks/corpora/<name>/questions.json). Each question runs as one `search` with its queries
 * and limit 10 at the 6000-token cap.
 *
 * node benchmarks/rank-metrics.mjs [--corpus NAME]... [--questions FILE]... [--json] [--output FILE]
 */
import { existsSync } from 'node:fs';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { openProject } from '../plugin/skills/doktimoi/scripts/doktimoi.mjs';
import { openIndex } from '../plugin/skills/doktimoi/scripts/store.mjs';
import { countTokens, discoverQuestionSets, phraseVisible, prepareCorpus, validateQuestionSet } from './offline-metric.mjs';

export const KS = [1, 5, 10];
const LIMIT = 10;
const BUDGET = 6000;
const RAW_TEXT = /\.(?:md|markdown|txt|text|rst|adoc|asciidoc|csv|tsv)$/i;

/** The 1-based line numbers of `source` text where `phrase`'s first line occurs, ignoring case and spacing. */
export function phraseLines(text, phrase) {
  const squash = value => value.replace(/\s+/g, ' ').trim().toLowerCase();
  const first = squash(phrase.split('\n')[0]);
  return String(text).split('\n').flatMap((line, at) => squash(line).includes(first) ? [at + 1] : []);
}

/**
 * The 1-based rank of the first result that shows `expected` (its phrase visible in the result's
 * text, or its line inside the result's line range), or 0 when none of `results` does.
 * `results` are `{ source, location, text }` in ranked order; `lines` are the phrase's source lines.
 */
export function rankOf(results, expected, lines = []) {
  const index = results.findIndex(item => {
    if (item.source !== expected.source) return false;
    if (phraseVisible([item], expected.source, expected.phrase)) return true;
    const range = /^lines:(\d+)-(\d+)$/.exec(item.location ?? '');
    return !!range && lines.some(line => Number(range[1]) <= line && line <= Number(range[2]));
  });
  return index + 1;
}

/**
 * Sums per-question rows into recall@k (share of expected passages ranked within k), MRR (mean of
 * 1/rank of each question's best-ranked expected passage, 0 when none is found) and the tokens.
 */
export function summarize(rows) {
  const positives = rows.filter(row => row.kind === 'positive');
  const expected = positives.flatMap(row => row.ranks);
  const recall = Object.fromEntries(KS.map(k => [`recall@${k}`, expected.length ? expected.filter(rank => rank && rank <= k).length / expected.length : null]));
  const best = positives.map(row => Math.min(...row.ranks.map(rank => rank || Infinity)));
  const mrr = positives.length ? best.reduce((sum, rank) => sum + (Number.isFinite(rank) ? 1 / rank : 0), 0) / positives.length : null;
  const sum = key => positives.reduce((total, row) => total + row[key], 0);
  return { questions: positives.length, expected: expected.length, ...recall, mrr,
    searchTokens: sum('searchTokens'), wholeFileTokens: sum('wholeFileTokens'), negatives: rows.length - positives.length };
}

/** Tokens of a source as an agent would read it whole: the raw file for text, else its indexed text. */
async function wholeFileTokens(root, source, index) {
  if (RAW_TEXT.test(source)) return countTokens(await fs.readFile(path.join(root, ...source.split('/')), 'utf8'));
  const stored = index.manifest();
  const manifest = typeof stored === 'string' ? JSON.parse(stored) : stored;
  const chunks = manifest?.files?.[source]?.chunks ?? [];
  const bodies = index.bodies(chunks.map(chunk => chunk.id));
  return countTokens([...bodies.values()].join('\n'));
}

async function measureSet(entry, work) {
  const root = path.join(work, entry.set.corpus, 'docs');
  const { questionErrors } = await prepareCorpus(entry, root);
  const project = await openProject(root);
  const rows = [];
  try {
    await project.sync();
    const index = openIndex(path.join(root, '.doktimoi', 'index.sqlite'), { create: false, readOnly: true });
    try {
      const sizes = new Map();
      for (const question of entry.set.questions) {
        const found = await project.search(question.queries, { limit: LIMIT, budget: BUDGET });
        const results = found.payload.results ?? [];
        const ranks = [];
        let wholeFile = 0;
        for (const item of question.expected ?? []) {
          const file = path.join(root, ...item.source.split('/'));
          const lines = RAW_TEXT.test(item.source) && existsSync(file) ? phraseLines(await fs.readFile(file, 'utf8'), item.phrase) : [];
          ranks.push(rankOf(results, item, lines));
          if (!sizes.has(item.source)) sizes.set(item.source, await wholeFileTokens(root, item.source, index));
        }
        for (const source of new Set((question.expected ?? []).map(item => item.source))) wholeFile += sizes.get(source);
        rows.push({ id: question.id, kind: question.kind, tags: question.tags ?? [], ranks,
          searchTokens: found.metrics.resultTokens, wholeFileTokens: wholeFile });
      }
    } finally { index?.close(); }
  } finally { await project.close(); }
  return { corpus: entry.set.corpus, role: entry.set.role, questionErrors, rows, summary: summarize(rows) };
}

const percent = value => value === null ? '-' : `${(value * 100).toFixed(0)}%`;

/** A Markdown table, one row per corpus. */
export function table(corpora) {
  const lines = ['| corpus | questions | recall@1 | recall@5 | recall@10 | MRR | search tokens | whole answer files (not an agent measurement) |',
    '| --- | --- | --- | --- | --- | --- | --- | --- |'];
  for (const { corpus, summary: s } of corpora) {
    lines.push(`| ${corpus} | ${s.questions} | ${percent(s['recall@1'])} | ${percent(s['recall@5'])} | ${percent(s['recall@10'])} | ${s.mrr === null ? '-' : s.mrr.toFixed(2)} | ${s.searchTokens} | ${s.wholeFileTokens} |`);
  }
  return lines.join('\n');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { values } = parseArgs({ options: { corpus: { type: 'string', multiple: true }, questions: { type: 'string', multiple: true },
    json: { type: 'boolean' }, output: { type: 'string' } } });
  const files = values.questions?.length ? values.questions.map(file => path.resolve(file)) : await discoverQuestionSets();
  const work = await fs.mkdtemp(path.join(await fs.realpath(os.tmpdir()), 'doktimoi-rank-'));
  const corpora = [];
  try {
    for (const file of files) {
      const data = JSON.parse(await fs.readFile(file, 'utf8'));
      if (data.role === 'security' && !values.corpus?.includes(data.corpus)) continue;
      if (values.corpus?.length && !values.corpus.includes(data.corpus)) continue;
      corpora.push(await measureSet({ file, set: validateQuestionSet(data, file) }, work));
    }
  } finally { await fs.rm(work, { recursive: true, force: true }); }
  const report = { metric: 'doktimoi rank metrics (secondary; not an agent measurement)', tokenizer: 'o200k_base', limit: LIMIT, budget: BUDGET, corpora };
  if (values.output) await fs.writeFile(values.output, `${JSON.stringify(report, null, 1)}\n`);
  console.log(values.json ? JSON.stringify(report, null, 1) : table(corpora));
  for (const { corpus, questionErrors } of corpora) for (const error of questionErrors) console.error(`${corpus}: ${error}`);
}
