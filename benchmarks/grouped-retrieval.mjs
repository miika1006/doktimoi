/**
 * Compares first-response evidence at different v1 group sizes, using temporary lexical indexes.
 * Pass question-set paths to override the five text corpora. Invalid sets and cap violations fail.
 * @example node benchmarks/grouped-retrieval.mjs benchmarks/corpora/go-docs/questions.json
 */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openProject, tokens } from '../plugin/skills/doktimoi/scripts/doktimoi.mjs';
import { renderRetrieval, retrievalBudget } from '../plugin/skills/doktimoi/scripts/pack-retrieval.mjs';
import { parsePassages, prepareCorpus, phraseVisible, validateQuestionSet } from './offline-metric.mjs';

/** Prints one JSON report with per-corpus results and the IDs of incomplete positive answers. */
async function main(files) {
  const report = [];
  for (const file of files) {
    const set = validateQuestionSet(JSON.parse(await fs.readFile(file, 'utf8')), file);
    const root = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-grouped-'));
    let project;
    try {
      const { corpus, sources, questionErrors } = await prepareCorpus({ file, set }, root);
      if (questionErrors.length) throw new Error(questionErrors.join('\n'));
      const known = new Set(sources);
      project = await openProject(root, { watch: true });
      await project.sync();
      const runs = [];
      for (const [size, budget] of settings) runs.push(await measureGroups(project, known, set.questions, size, budget));
      report.push({ name: set.corpus, corpus, runs });
    } finally {
      try { await project?.close(); }
      finally { await fs.rm(root, { recursive: true, force: true }); }
    }
  }
  console.log(JSON.stringify(report, null, 2));
}

/**
 * Counts shared output once and scores only excerpts assigned to each question.
 * Returns coverage and token totals. Invalid sizes or response cap violations throw.
 * @example await measureGroups(project, new Set(sources), set.questions, 3, 3200)
 */
export async function measureGroups(project, known, questions, size, budget) {
  const run = { size, budget: budget ?? 'default', calls: 0, preHintTokens: 0, partial: 0, found: 0, expected: 0, missing: [] };
  for (const { group, cap } of questionGroups(questions, size, budget)) {
    const request = { v: 1, questions: group.map(({ ask, queries }) => ({ ask, queries })) };
    const result = await project.retrieve(request, { budget });
    const text = renderRetrieval(result);
    const cost = tokens(text);
    assert.equal(result.questions.length, group.length);
    assert.ok(cost <= cap && Buffer.byteLength(text) <= 20000);
    run.calls++;
    run.preHintTokens += cost;
    for (const [index, answer] of result.questions.entries()) {
      if (answer.status === 'partial') run.partial++;
      const { id, expected = [] } = group[index];
      const evidence = result.evidence.filter(item => answer.evidence.includes(item.id)).flatMap(separateCopies);
      const passages = parsePassages(renderRetrieval({ questions: [], evidence }), known);
      const found = expected.filter(({ source, phrase }) => phraseVisible(passages, source, phrase));
      run.expected += expected.length;
      run.found += found.length;
      if (found.length < expected.length) run.missing.push(id);
    }
  }
  return run;
}

/**
 * Yields batches in execution order with the cap for their actual size, including a short final batch.
 * Invalid sizes and rotation counts throw. The reported cap never overrides the caller's budget choice.
 * @example [...questionGroups(questions, 6, undefined, 2)].map(batch => batch.cap)
 */
export function* questionGroups(questions, size, budget, rotations = 1) {
  assert.ok(Number.isSafeInteger(size) && size > 0);
  assert.ok(Number.isSafeInteger(rotations) && rotations > 0 && rotations <= Math.max(1, questions.length));
  for (let offset = 0; offset < rotations; offset++) {
    const order = questions.slice(offset).concat(questions.slice(0, offset));
    for (let i = 0; i < order.length; i += size) {
      const group = order.slice(i, i + size);
      yield { group, offset, cap: retrievalBudget({ questions: group }, budget) };
    }
  }
}

/** Only the excerpt body is shared across copies, even when the primary heading is visible. */
function separateCopies({ also = [], ...item }) {
  return [item, ...also.map(ref => ({ id: item.id, ref, text: item.text }))];
}

const settings = [[1], [2], [3], [4], [20], [3, 1600], [3, 3200], [3, 4000], [3, 4800]];
const defaults = ['fi-law', 'go-docs', 'mixed-notes', 'node-api', 'open-records']
  .map(name => fileURLToPath(new URL(`./corpora/${name}/questions.json`, import.meta.url)));

if (process.argv[1] && await fs.realpath(process.argv[1]) === await fs.realpath(fileURLToPath(import.meta.url))) {
  await main(process.argv.length > 2 ? process.argv.slice(2) : defaults);
}
