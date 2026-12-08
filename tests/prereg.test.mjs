import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { scrub, reviewItems, planRuns, renderSheet } from '../benchmarks/prereg-blind.mjs';
import { analyze, compare, outcome, signTest, percentile, random } from '../benchmarks/prereg-analyze.mjs';

const corpus = path.resolve('benchmarks/corpora/open-records');
const questionFile = JSON.parse(await fs.readFile(path.join(corpus, 'questions.json'), 'utf8'));
const negatives = questionFile.questions.filter(q => q.kind === 'negative');

// An answer that states every negative as absent and leaves every positive unanswered.
const absentOnly = negatives.map(q => `## ${q.id}\nAnswer: NOT DOCUMENTED\nSources: none\n`).join('\n');
// The same, but one negative is answered with an invented value: it needs a hand verdict.
const invented = absentOnly.replace(`## ${negatives[0].id}\nAnswer: NOT DOCUMENTED`, `## ${negatives[0].id}\nAnswer: doktimoi found 42 in data.csv`);

async function runDir(root, name, mode, answers, { costs = [], passed = [] } = {}) {
  const dir = path.join(root, name);
  await fs.mkdir(dir, { recursive: true });
  const runs = answers.map((answer, i) => ({ pair: i + 1, mode, totalTokens: 1000, usage: { cost_usd: costs[i] ?? 1 }, audit: { passed: passed[i] ?? true } }));
  await fs.writeFile(path.join(dir, 'summary.json'), JSON.stringify({ runs, ...(mode === 'competitor' && { competitor: { name: 'rga' } }) }));
  for (const [i, answer] of answers.entries()) await fs.writeFile(path.join(dir, `${i + 1}-${mode}.answer.md`), answer);
  return dir;
}

test('scrub hides arm names and Doktimoi citation markers', () => {
  const out = scrub('Ran doktimoi search and rga; see a.html:extracted-lines:5-9\n[Extraction: HTML: static]');
  assert.doesNotMatch(out, /doktimoi|rga|extracted-lines|Extraction/i);
  assert.match(out, /a\.html:5-9/);
});

test('sign test and percentile match hand values', () => {
  assert.equal(signTest(0, 0), 1);
  assert.equal(signTest(5, 0), 0.0625);
  assert.ok(Math.abs(signTest(8, 2) - 0.109375) < 1e-12);
  assert.equal(percentile([1, 2, 3, 4, 5], 0.5), 3);
  assert.match(outcome([]), /^no claim/);
  const a = random(1), b = random(1);
  assert.deepEqual([a(), a(), a()], [b(), b(), b()]);
});

test('blind review lists only hand-graded sections, without the arm', async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'prereg-'));
  await runDir(root, 'dok', 'doktimoi', [invented, absentOnly]);
  await fs.writeFile(path.join(root, 'plan.json'), JSON.stringify({ corpora: { [corpus]: ['dok'] } }));
  const { runs } = await planRuns(path.join(root, 'plan.json'));
  const items = await reviewItems(runs);
  assert.equal(items.length, 1);
  assert.match(items[0].key, new RegExp(`\\|1-doktimoi\\|${negatives[0].id}$`));
  const sheet = renderSheet(items.map(item => ({ ...item, id: 'B-1' })));
  assert.doesNotMatch(sheet, /doktimoi/i);
  assert.match(sheet, /not in the documents/);
});

test('analysis scores failed runs at zero, needs verdicts and applies the pass rules', async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'prereg-'));
  await runDir(root, 'dok', 'doktimoi', [absentOnly, absentOnly, invented], { costs: [1, 1, 1] });
  await runDir(root, 'ctl', 'baseline', [absentOnly, absentOnly, absentOnly], { costs: [2, 2, 2], passed: [true, true, false] });
  await runDir(root, 'rga', 'competitor', [absentOnly, absentOnly, absentOnly], { costs: [3, 3, 3] });
  const plan = path.join(root, 'plan.json');
  await fs.writeFile(plan, JSON.stringify({ corpora: { [corpus]: ['dok', 'ctl', 'rga'] } }));
  await assert.rejects(analyze(plan), /no hand verdict/);

  const { runs } = await planRuns(plan);
  const [item] = await reviewItems(runs);
  const result = await analyze(plan, { key: { 'B-1': item.key }, verdicts: { 'B-1': 'wrong' } });
  const row = arm => result.summary.find(r => r.arm === arm);
  const n = questionFile.questions.length;
  assert.equal(row('control').failed, 1);
  assert.ok(Math.abs(row('control').accuracy - (2 * negatives.length / n) / 3) < 1e-12);
  assert.ok(Math.abs(row('doktimoi').accuracy - (3 * negatives.length - 1) / n / 3) < 1e-12);
  const rga = result.comparisons.find(c => c.arm === 'rga');
  assert.equal(rga.costPerCorrect.required, true);
  assert.equal(rga.costPerCorrect.pass, true);
  assert.equal(result.comparisons.find(c => c.arm === 'control').costPerCorrect.required, false);
  // Same seed, same intervals.
  const again = await analyze(plan, { key: { 'B-1': item.key }, verdicts: { 'B-1': 'wrong' } });
  assert.deepEqual(again.comparisons.map(c => c.accuracy.interval), result.comparisons.map(c => c.accuracy.interval));
  assert.equal(typeof compare, 'function');
});
