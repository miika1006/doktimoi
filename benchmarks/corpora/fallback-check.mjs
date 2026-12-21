#!/usr/bin/env node
import fs from 'node:fs';
import { openProject } from '../../plugin/skills/doktimoi/scripts/doktimoi.mjs';

/**
 * Compares lexical and auto search on every question of a held-out corpus: whether the
 * semantic fallback fires and whether it ranks an expected source in the top ten.
 * Usage: node benchmarks/corpora/fallback-check.mjs <embedded folder> <questions.json> <output.json>
 */
async function main() {
  const [folder, questionFile, output] = process.argv.slice(2);
  const { questions } = JSON.parse(fs.readFileSync(questionFile, 'utf8'));
  const project = await openProject(folder);
  const rows = [];
  for (const question of questions) {
    for (const [variant, queries] of [['queries', question.queries], ['ask', [question.ask]]]) {
      rows.push({ id: question.id, lang: question.lang, kind: question.kind, tags: question.tags, variant,
        lexical: await probe(project, queries, 'lexical', question), auto: await probe(project, queries, 'auto', question) });
    }
  }
  await project.close?.();
  fs.writeFileSync(output, JSON.stringify({ folder, questionFile, rows }, null, 2) + '\n');
  printSummary(rows);
}

/** Runs one search and reports the fallback state and the rank of the first expected source. */
async function probe(project, queries, mode, question) {
  const { payload } = await project.search(queries, { mode });
  const sources = payload.results.map(result => result.source);
  const expected = (question.expected ?? []).map(entry => entry.source);
  const rank = sources.findIndex(source => expected.includes(source));
  return { vector: !!payload.vector, note: payload.note ?? null, results: sources.length, rank: rank < 0 ? null : rank + 1, top: sources.slice(0, 3) };
}

/** Prints, per query variant, how often the fallback fired and how often each mode found the source. */
function printSummary(rows) {
  for (const variant of ['queries', 'ask']) {
    const positive = rows.filter(row => row.variant === variant && row.kind === 'positive');
    const fired = positive.filter(row => row.auto.vector);
    const found = mode => positive.filter(row => row[mode].rank !== null).length;
    console.log(`${variant}: positives ${positive.length}, fallback fired ${fired.length}, found lexical ${found('lexical')}, found auto ${found('auto')}`);
    for (const row of fired) console.log(`  ${row.id} (${row.lang}${row.tags?.length ? ', ' + row.tags.join('/') : ''}): lexical rank ${row.lexical.rank}, auto rank ${row.auto.rank}`);
    for (const row of rows.filter(row => row.variant === variant && row.kind !== 'positive')) {
      console.log(`  negative ${row.id}: lexical ${row.lexical.results} results${row.lexical.note ? ' (partial)' : ''}, auto ${row.auto.results}${row.auto.vector ? ' with fallback' : ''}`);
    }
  }
}

main();
