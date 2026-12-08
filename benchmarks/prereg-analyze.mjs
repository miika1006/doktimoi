#!/usr/bin/env node
// Applies the analysis that benchmarks/preregistration.md sections 4-6 lock: correct answers per
// run (with blind hand verdicts), failed runs at zero correct and full cost, Doktimoi against each
// arm on the corpora both ran, stratified percentile bootstrap intervals with a fixed seed, the
// pass rules and the outcome. Per-corpus means and per-question sign tests are secondary.
// Usage:
//   node benchmarks/prereg-analyze.mjs --plan PLAN.json [--key KEY.json --verdicts VERDICTS.json] [--json]
// PLAN.json as for prereg-blind.mjs. Without a key and verdicts, any answer needing a hand
// verdict stops the analysis.
import fs from 'node:fs/promises';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { fileURLToPath } from 'node:url';
import { gradeAnswer, loadCorpus } from './corpora/check-answers.mjs';
import { planRuns, itemKey } from './prereg-blind.mjs';

// Locked in the pre-registration, section 6.
export const SEED = 20261208;
export const RESAMPLES = 10000;
export const ACCURACY_MARGIN = -0.04;
const SUBJECT = 'doktimoi';
const CONTROL = 'control';

/** Small seeded generator (mulberry32): the same seed gives the same intervals on every OS. */
export function random(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The value at percentile p (0-1) of a sorted list, by linear interpolation. */
export function percentile(sorted, p) {
  const index = (sorted.length - 1) * p;
  const low = Math.floor(index), high = Math.ceil(index);
  return sorted[low] + (sorted[high] - sorted[low]) * (index - low);
}

/**
 * Scores one run. A failed audit or a missing answer scores zero correct at the run's cost; a
 * graded answer counts supported positives, absences stated for negatives, and the hand verdicts
 * of "review" and "answered" sections.
 */
export function scoreRun(entry, text, corpus, verdictOf) {
  const questions = corpus.questionFile.questions;
  const cost = entry.run.usage?.cost_usd;
  if (!Number.isFinite(cost)) throw new Error(`${entry.answerFile}: no cost recorded`);
  const base = { corpus: entry.corpusName, arm: entry.arm, cost, questions: questions.length, tokens: entry.run.totalTokens ?? null };
  if (!entry.run.audit?.passed || text === null) return { ...base, failed: true, correct: 0, perQuestion: Object.fromEntries(questions.map(q => [q.id, 0])) };
  const graded = gradeAnswer(text, corpus.questionFile, corpus.sources, corpus.lines);
  const perQuestion = {};
  for (const result of graded.questions) {
    let correct = result.status === 'supported' || result.status === 'absence_stated';
    if (result.status === 'review' || result.status === 'answered') {
      const verdict = verdictOf(itemKey(entry, result.id));
      if (verdict !== 'correct' && verdict !== 'wrong') throw new Error(`${entry.answerFile} ${result.id}: no hand verdict (correct or wrong)`);
      correct = verdict === 'correct';
    }
    perQuestion[result.id] = correct ? 1 : 0;
  }
  const correct = Object.values(perQuestion).reduce((sum, value) => sum + value, 0);
  return { ...base, failed: false, correct, falseAbsences: graded.totals.falseAbsence, invalidCitations: graded.totals.invalidCitations, perQuestion };
}

const accuracy = runs => runs.reduce((sum, run) => sum + run.correct / run.questions, 0) / runs.length;
const costPerCorrect = runs => {
  const correct = runs.reduce((sum, run) => sum + run.correct, 0);
  return correct ? runs.reduce((sum, run) => sum + run.cost, 0) / correct : Infinity;
};

/** Resamples runs with replacement within each corpus, keeping each corpus's run count. */
function resample(byCorpus, next) {
  const out = [];
  for (const runs of byCorpus.values()) for (let i = 0; i < runs.length; i++) out.push(runs[Math.floor(next() * runs.length)]);
  return out;
}

const groupByCorpus = runs => {
  const map = new Map();
  for (const run of runs) map.set(run.corpus, [...(map.get(run.corpus) ?? []), run]);
  return map;
};

/** Exact two-sided binomial sign test p-value for wins against losses (ties dropped). */
export function signTest(wins, losses) {
  const n = wins + losses;
  if (!n) return 1;
  const k = Math.min(wins, losses);
  let tail = 0, term = 0.5 ** n; // C(n, 0) / 2^n
  for (let i = 0; i <= k; i++) { tail += term; term = term * (n - i) / (i + 1); }
  return Math.min(1, 2 * tail);
}

/**
 * Compares Doktimoi with one arm on the corpora both ran.
 * @returns accuracy difference and cost-per-correct ratio with 95% intervals, pass flags, per-corpus means and the sign test.
 */
export function compare(scored, arm, { seed = SEED, resamples = RESAMPLES } = {}) {
  const corpora = [...new Set(scored.filter(run => run.arm === arm).map(run => run.corpus))]
    .filter(corpus => scored.some(run => run.arm === SUBJECT && run.corpus === corpus)).sort();
  const subject = groupByCorpus(scored.filter(run => run.arm === SUBJECT && corpora.includes(run.corpus)));
  const other = groupByCorpus(scored.filter(run => run.arm === arm && corpora.includes(run.corpus)));
  const next = random(seed);
  const differences = [], ratios = [];
  for (let i = 0; i < resamples; i++) {
    const a = resample(subject, next), b = resample(other, next);
    differences.push(accuracy(a) - accuracy(b));
    ratios.push(costPerCorrect(a) / costPerCorrect(b));
  }
  differences.sort((x, y) => x - y);
  ratios.sort((x, y) => x - y);
  const all = map => [...map.values()].flat();
  const accuracyInterval = [percentile(differences, 0.025), percentile(differences, 0.975)];
  const ratioInterval = [percentile(ratios, 0.025), percentile(ratios, 0.975)];
  const requiresCost = arm !== CONTROL;
  // Per question: the share of runs answering it correctly, Doktimoi against the arm.
  let wins = 0, losses = 0;
  for (const corpus of corpora) {
    const share = (runs, id) => runs.reduce((sum, run) => sum + run.perQuestion[id], 0) / runs.length;
    for (const id of Object.keys(subject.get(corpus)[0].perQuestion)) {
      const delta = share(subject.get(corpus), id) - share(other.get(corpus), id);
      if (delta > 0) wins++; else if (delta < 0) losses++;
    }
  }
  return {
    arm, corpora,
    accuracy: { doktimoi: accuracy(all(subject)), arm: accuracy(all(other)), difference: accuracy(all(subject)) - accuracy(all(other)), interval: accuracyInterval, pass: accuracyInterval[0] > ACCURACY_MARGIN },
    costPerCorrect: { doktimoi: costPerCorrect(all(subject)), arm: costPerCorrect(all(other)), ratio: costPerCorrect(all(subject)) / costPerCorrect(all(other)), interval: ratioInterval, required: requiresCost, pass: ratioInterval[1] < 1 },
    perCorpus: corpora.map(corpus => ({ corpus, doktimoi: accuracy(subject.get(corpus)), arm: accuracy(other.get(corpus)) })),
    signTest: { wins, losses, p: signTest(wins, losses) },
    passed: accuracyInterval[0] > ACCURACY_MARGIN && (!requiresCost || ratioInterval[1] < 1),
  };
}

/** The outcome row of the pre-registration's section 6 table. */
export function outcome(comparisons) {
  // An empty list would pass every() vacuously: a claim needs arms to beat.
  if (!comparisons.length) return 'no claim: the plan has no arm to compare with';
  if (comparisons.every(c => c.passed)) return 'claim holds: every comparison passes';
  if (comparisons.some(c => !c.accuracy.pass)) return `no claim of being best: less accurate than ${comparisons.filter(c => !c.accuracy.pass).map(c => c.arm).join(', ')}`;
  return `as accurate as every arm; not the cheapest against ${comparisons.filter(c => c.costPerCorrect.required && !c.costPerCorrect.pass).map(c => c.arm).join(', ')}`;
}

export async function analyze(planFile, { key = {}, verdicts = {} } = {}) {
  const { runs } = await planRuns(planFile);
  const byKey = Object.fromEntries(Object.entries(key).map(([id, itemKeyValue]) => [itemKeyValue, verdicts[id]]));
  const corpora = new Map();
  const scored = [];
  for (const entry of runs) {
    if (!corpora.has(entry.corpus)) corpora.set(entry.corpus, await loadCorpus(entry.corpus));
    const text = await fs.readFile(entry.answerFile, 'utf8').catch(error => { if (error.code === 'ENOENT') return null; throw error; });
    scored.push(scoreRun(entry, text, corpora.get(entry.corpus), k => byKey[k]));
  }
  if (!scored.some(run => run.arm === SUBJECT)) throw new Error('the plan has no Doktimoi runs');
  const arms = [...new Set(scored.map(run => run.arm))].filter(arm => arm !== SUBJECT).sort();
  const comparisons = arms.map(arm => compare(scored, arm));
  const summary = [...new Set(scored.map(run => run.arm))].sort().map(arm => {
    const own = scored.filter(run => run.arm === arm);
    return { arm, runs: own.length, failed: own.filter(run => run.failed).length, accuracy: accuracy(own), costPerCorrect: costPerCorrect(own),
      meanTokens: own.every(run => run.tokens !== null) ? Math.round(own.reduce((sum, run) => sum + run.tokens, 0) / own.length) : null };
  });
  return { seed: SEED, resamples: RESAMPLES, accuracyMargin: ACCURACY_MARGIN, summary, comparisons, outcome: outcome(comparisons) };
}

async function main() {
  const { values } = parseArgs({ options: { plan: { type: 'string' }, key: { type: 'string' }, verdicts: { type: 'string' }, json: { type: 'boolean', default: false } } });
  if (!values.plan || Boolean(values.key) !== Boolean(values.verdicts)) throw new Error('Usage: prereg-analyze.mjs --plan PLAN.json [--key KEY.json --verdicts VERDICTS.json] [--json]');
  const read = async file => file ? JSON.parse(await fs.readFile(file, 'utf8')) : {};
  const result = await analyze(path.resolve(values.plan), { key: await read(values.key), verdicts: await read(values.verdicts) });
  if (values.json) { console.log(JSON.stringify(result, null, 2)); return; }
  const pct = value => `${(value * 100).toFixed(1)}%`;
  const usd = value => Number.isFinite(value) ? `$${value.toFixed(3)}` : 'no correct answers';
  console.table(result.summary.map(row => ({ ...row, accuracy: pct(row.accuracy), costPerCorrect: usd(row.costPerCorrect) })));
  for (const c of result.comparisons) {
    console.log(`doktimoi vs ${c.arm} (${c.corpora.join(', ')}):`,
      `accuracy ${pct(c.accuracy.difference)} [${pct(c.accuracy.interval[0])}, ${pct(c.accuracy.interval[1])}] ${c.accuracy.pass ? 'pass' : 'FAIL'};`,
      `cost per correct ratio ${c.costPerCorrect.ratio.toFixed(3)} [${c.costPerCorrect.interval.map(v => v.toFixed(3)).join(', ')}] ${c.costPerCorrect.required ? (c.costPerCorrect.pass ? 'pass' : 'FAIL') : 'reported'};`,
      `questions better ${c.signTest.wins}, worse ${c.signTest.losses}, sign test p ${c.signTest.p.toFixed(3)}`);
  }
  console.log(`Outcome: ${result.outcome}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
