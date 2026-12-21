#!/usr/bin/env node
// Compare retrieved evidence and exact-hit line numbers against the original files, without an LLM.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { openProject, reference, tokens } from '../plugin/skills/doktimoi/scripts/doktimoi.mjs';
import { renderRetrieval, retrievalBudget } from '../plugin/skills/doktimoi/scripts/pack-retrieval.mjs';
import { copyCorpus, verifyCorpus } from './agent-benchmark.mjs';
import { questionGroups } from './grouped-retrieval.mjs';

const { values } = parseArgs({ options: { mode: { type: 'string', default: 'lexical' }, prepared: { type: 'string' }, contract: { type: 'string', default: 'legacy' }, budget: { type: 'string' }, 'group-size': { type: 'string', default: '3' }, rotations: { type: 'string', default: '1' } } });
const groupSize = Number(values['group-size']);
assert.ok(Number.isInteger(groupSize) && groupSize >= 1 && groupSize <= 20, '--group-size must be 1 to 20');
assert.ok(['lexical', 'auto', 'hybrid'].includes(values.mode), '--mode must be lexical, auto or hybrid');
assert.equal(!!values.prepared, values.mode !== 'lexical', 'Auto and hybrid validation require --prepared pointing to a user-approved semantic index');
assert.ok(['legacy', 'v1'].includes(values.contract), '--contract must be legacy or v1');
const budget = Number(values.budget ?? (values.contract === 'v1' ? 1600 : 6000));
assert.ok(Number.isInteger(budget) && budget >= 256 && budget <= 6000, 'budget must be 256–6000');
const corpus = await verifyCorpus();
const queries = JSON.parse(await fs.readFile(new URL('validation-queries.json', import.meta.url), 'utf8'));
const rotations = Number(values.rotations);
assert.ok(Number.isInteger(rotations) && rotations >= 1 && rotations <= queries.length, '--rotations must be between 1 and the number of questions');
const root = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-validation-'));
let project;
const normalize = text => text.replace(/\s+/g, ' ').toLowerCase();

/** Credits a parallel citation only for the lines shared by both sections. */
function supportingReference(item, entry) {
  if (!item.ref.startsWith(entry.source + ':') || !normalize(item.text).includes(normalize(entry.phrase))) return;
  if (!entry.requiredLine) return item.ref;
  const [, first, last] = /:(\d+)-(\d+)$/.exec(item.ref).map(Number);
  if (first <= entry.requiredLine && entry.requiredLine <= last) return item.ref;
  if (!item.parallel?.ref.startsWith(entry.source + ':')) return;
  const { from, to, ref } = item.parallel;
  const [, start, end] = /:(\d+)-(\d+)$/.exec(ref).map(Number);
  const shared = item.text.split('\n').slice(from - first, to - first + 1).join('\n');
  if (start <= entry.requiredLine && entry.requiredLine <= end && normalize(shared).includes(normalize(entry.phrase))) return ref;
}

try {
  await copyCorpus(root);
  if (values.prepared) await fs.cp(path.join(values.prepared, '.doktimoi'), path.join(root, '.doktimoi'), { recursive: true });
  project = await openProject(root, { watch: true });
  const build = await project.sync();
  const results = [];
  /** Checks each question against its own cited evidence under one shared output cap. */
  async function checkV1(entries, cap) {
    const request = { v: 1, questions: entries.map(e => ({ ask: e.query, queries: [e.query] })) };
    const found = await project.retrieve(request, { mode: values.mode, budget: cap });
    const output = renderRetrieval(found);
    assert.equal(found.questions.length, entries.length);
    assert.ok(tokens(output) <= retrievalBudget(request, cap) && Buffer.byteLength(output) <= 20000);
    for (const item of found.evidence) {
      const read = await project.read(item.ref, 1, 99999, 6000);
      assert.ok(read.text.includes(item.text), `${item.ref} must read back its exact excerpt`);
      assert.ok(output.includes(item.text) && output.includes(item.ref));
      if (item.parallel) {
        const { from, to, ref } = item.parallel;
        const original = await project.read(item.ref.replace(/:\d+-\d+$/, ':' + from + '-' + to), 1, 99999, 6000);
        const other = await project.read(ref, 1, 99999, 6000);
        assert.ok(output.includes(ref) && item.text.includes(original.text) && original.text === other.text, ref);
      }
    }
    return found.questions.map((q, index) => {
      const entry = entries[index];
      const ref = found.evidence.filter(item => q.evidence.includes(item.id)).map(item => supportingReference(item, entry)).find(Boolean);
      return { id: entry.id, found: !!ref, reference: ref, status: q.status, resultTokens: tokens(output) };
    });
  }
  for (const entry of queries) {
    const source = await fs.readFile(path.join(root, entry.source), 'utf8');
    assert.ok(normalize(source).includes(normalize(entry.phrase)), `${entry.id}: expected evidence must exist in original`);
    if (entry.requiredLine) assert.ok(normalize(source.split('\n')[entry.requiredLine - 1]).includes(normalize(entry.phrase)));
    const started = performance.now();
    if (values.contract === 'v1') {
      results.push(...await checkV1([entry], budget));
      continue;
    }
    const found = await project.search([entry.query], { mode: values.mode, budget, limit: 10 });
    const hit = found.payload.results.find(item => item.source === entry.source && normalize(item.text).includes(normalize(entry.phrase)));
    const refined = !hit && entry.refinedQuery ? await project.search([entry.refinedQuery], { mode: values.mode, budget, limit: 10 }) : null;
    const refinedHit = refined?.payload.results.find(item => item.source === entry.source && normalize(item.text).includes(normalize(entry.phrase)));
    const exactPhrase = entry.phrase.split('\n')[0];
    const expectedLines = source.split('\n').flatMap((line, index) => line.toLowerCase().includes(exactPhrase.toLowerCase()) ? [index + 1] : []);
    assert.ok(expectedLines.length, `${entry.id}: exact phrase must occur on a source line`);
    const exact = await project.search([exactPhrase], { mode: 'exact', paths: [entry.source], budget: 6000 });
    const actualLines = exact.payload.results.flatMap(item => item.lines.map(line => line.at));
    assert.equal(exact.payload.more, 0, `${entry.id}: exact output must not be truncated`);
    assert.deepEqual(actualLines, expectedLines, `${entry.id}: exact results must equal direct source scan`);
    for (const item of [...found.payload.results, ...(refined?.payload.results ?? [])]) {
      const read = await project.read(reference(item), 1, 99999, 6000);
      const [, first, last] = /^lines:(\d+)-(\d+)$/.exec(read.location);
      const original = (await fs.readFile(path.join(root, item.source), 'utf8')).split('\n').slice(Number(first) - 1, Number(last)).join('\n');
      assert.ok(original.startsWith(read.text), `${entry.id}: read must preserve original source text and line numbers`);
    }
    results.push({ id: entry.id, found: !!hit, reference: hit && reference(hit),
      ...(refined && { refinement: { query: entry.refinedQuery, found: !!refinedHit, reference: refinedHit && reference(refinedHit), resultTokens: refined.metrics.resultTokens } }),
      exactLines: actualLines, resultTokens: found.metrics.resultTokens, ms: Math.round(performance.now() - started) });
  }
  const grouped = [];
  const groupedCaps = [];
  let groupedTokens = 0;
  const groupedBudget = values.contract === 'v1' && values.budget !== undefined ? budget : undefined;
  for (const { group, offset, cap } of questionGroups(queries, groupSize, groupedBudget, rotations)) {
    const batch = await checkV1(group, groupedBudget);
    groupedCaps.push(cap);
    groupedTokens += batch[0].resultTokens;
    grouped.push(...(rotations === 1 ? batch : batch.map(entry => ({ ...entry, offset }))));
  }
  const missing = grouped.filter(entry => !entry.found).map(entry => rotations === 1 ? entry.id : entry.id + '@' + entry.offset);
  console.log(JSON.stringify({ contract: values.contract, budget, groupSize, rotations, groupedBudget: groupedBudget ?? 'default', groupedCaps,
    groupedTotal: grouped.length, groupedTokens, groupedPassed: grouped.length - missing.length, grouped, mode: values.mode, corpus, build, passed: results.filter(r => r.found).length,
    afterRefinement: results.filter(r => r.found || r.refinement?.found).length, total: results.length, results }, null, 2));
  assert.ok(results.every(r => r.found || r.refinement?.found), 'Evidence remains missing after the recorded query refinement; see results');
  assert.equal(missing.length, 0, 'Missing grouped v1 evidence: ' + missing.join(', '));
} finally {
  await project?.close();
  await fs.rm(root, { recursive: true, force: true });
}
