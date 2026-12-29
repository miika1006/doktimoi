import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { assertRunAudit } from './shadowing-plugins.mjs';

/**
 * Rejects incomplete comparisons and any pair without a strict provider token saving.
 * Accuracy requires a separate check against the task. Throws on invalid evidence.
 * @example node benchmarks/check-token-pairs.mjs 3 FILES_DIR DOKTIMOI_DIR
 */
async function main() {
  const [count, files, treatment = files, ...extra] = process.argv.slice(2);
  assert.ok(/^[1-9]\d*$/.test(count) && files && !extra.length,
    'Usage: node benchmarks/check-token-pairs.mjs PAIRS RESULTS [DOKTIMOI_RESULTS]');
  const baseline = await readReport(files, files === treatment ? 'both' : 'baseline');
  // The plugin arm (Claude Code with hooks) is a treatment like the CLI arm.
  const arm = files === treatment ? 'doktimoi' : await treatmentArm(treatment);
  const candidate = files === treatment ? baseline : await readReport(treatment, arm);
  for (const key of ['platform', 'node', 'model', 'reasoningEffort', 'taskSha256', 'runnerSha256']) {
    assert.ok(baseline[key], 'Missing ' + key);
    assert.equal(candidate[key], baseline[key], 'Mismatched ' + key);
  }
  const agent = baseline.codex ? 'codex' : 'claude';
  assert.ok(baseline[agent] && baseline.corpus?.manifestSha256, 'Missing agent or corpus identity');
  assert.equal(candidate[agent], baseline[agent], 'Mismatched agent');
  assert.equal(candidate.corpus.manifestSha256, baseline.corpus.manifestSha256, 'Mismatched corpus');
  const controls = collectTotals(baseline, 'baseline', Number(count));
  const treatments = collectTotals(candidate, arm, Number(count));
  for (const [pair, total] of controls) {
    const used = treatments.get(pair);
    console.log(`Pair ${pair}: files ${total}, Doktimoi ${used}, saved ${total - used}`);
    if (used >= total) process.exitCode = 1;
  }
}

async function treatmentArm(directory) {
  const { arm } = JSON.parse(await fs.readFile(path.join(directory, 'summary.json'), 'utf8'));
  return arm === 'plugin' ? 'plugin' : 'doktimoi';
}

/** Keeps paired reports intact so unrelated controls cannot replace expensive pairs. */
async function readReport(directory, arm) {
  const report = JSON.parse(await fs.readFile(path.join(directory, 'summary.json'), 'utf8'));
  assert.equal(report.arm, arm, 'Expected arm ' + arm);
  const modes = arm === 'both' ? ['baseline', 'doktimoi'] : [arm];
  assert.ok(report.runs.every(run => modes.includes(run.mode)), 'Unexpected retrieval mode');
  return report;
}

/** Validates the planned pair numbers and counts cached input only once. */
function collectTotals(report, mode, count) {
  const totals = new Map();
  for (const run of report.runs.filter(run => run.mode === mode)) {
    const { pair, usage, totalTokens } = run;
    assert.ok(Number.isSafeInteger(pair) && pair > 0 && pair <= count && !totals.has(pair), 'Invalid pair ' + pair);
    assertRunAudit(run, report.retrieval);
    assert.ok([usage.input_tokens, usage.output_tokens].every(n => Number.isSafeInteger(n) && n > 0), 'Invalid usage');
    assert.equal(totalTokens, usage.input_tokens + usage.output_tokens, 'Inconsistent provider total');
    totals.set(pair, totalTokens);
  }
  assert.equal(totals.size, count, 'Incomplete ' + mode + ' arm');
  return totals;
}

await main();
