#!/usr/bin/env node
// Prepares the blind hand review that benchmarks/preregistration.md section 5 requires: every
// answer section that check-answers.mjs cannot grade alone (a positive graded "review", a
// negative graded "answered") goes into one shuffled sheet without its arm, file or run, and the
// key that maps each item back is written to a separate file the reviewer does not open.
// Usage:
//   node benchmarks/prereg-blind.mjs --plan PLAN.json --sheet REVIEW.md --verdicts VERDICTS.json --key KEY.json
// PLAN.json: {"corpora": {"<corpus folder>": ["<run folder>", ...]}}, paths relative to the plan file.
// The reviewer writes "correct" or "wrong" for every item in VERDICTS.json;
// prereg-analyze.mjs reads it with the key. Nothing here judges an answer.
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { parseArgs } from 'node:util';
import { fileURLToPath } from 'node:url';
import { gradeAnswer, loadCorpus, sections } from './corpora/check-answers.mjs';

// Names that would tell the reviewer which arm wrote an answer. A citation's format can still
// hint at a tool (Doktimoi's "extracted-lines" ranges are rewritten below).
// shortcut: a fixed word list, extend it when a new competitor joins the arms.
const ARM_WORDS = /\b(?:doktimoi(?:\.mjs)?|ripgrep-all|ripgrep|rga|rgx|recollq?|qmd|bm25-search|bm25s?|grep|glob)\b/gi;

/** Removes arm names and tool-specific citation markers from an answer section. */
export function scrub(text) {
  return text
    .replace(/:extracted-lines:/g, ':')
    .replace(/^\[Extraction:[^\]]*\]\s*$/gm, '')
    .replace(ARM_WORDS, '[tool]')
    .trim();
}

/** Loads the runs a plan names: one entry per answer file, with its corpus, arm and pair. */
export async function planRuns(planFile) {
  const plan = JSON.parse(await fs.readFile(planFile, 'utf8'));
  const base = path.dirname(planFile);
  const runs = [];
  for (const [corpusDir, runDirs] of Object.entries(plan.corpora ?? {})) {
    const corpus = path.resolve(base, corpusDir);
    for (const runDir of runDirs) {
      const dir = path.resolve(base, runDir);
      const summary = JSON.parse(await fs.readFile(path.join(dir, 'summary.json'), 'utf8'));
      for (const run of summary.runs) {
        runs.push({ corpus, corpusName: path.basename(corpus), dir, summary, run, arm: armName(summary, run),
          answerFile: path.join(dir, `${run.pair}-${run.mode}.answer.md`) });
      }
    }
  }
  return { plan, runs };
}

/** The pre-registration's arm name: the control is the runner's baseline, a competitor its config name. */
export function armName(summary, run) {
  if (run.mode === 'competitor') return summary.competitor?.name ?? 'competitor';
  if (run.mode === 'baseline' || run.mode === 'batch-study') return 'control';
  return run.mode;
}

/** Stable id of one answer section, the same in the sheet's key and the analysis. */
export const itemKey = (runEntry, questionId) => `${runEntry.corpusName}|${path.basename(runEntry.dir)}|${runEntry.run.pair}-${runEntry.run.mode}|${questionId}`;

async function readAnswer(file) {
  try { return await fs.readFile(file, 'utf8'); } catch (error) { if (error.code === 'ENOENT') return null; throw error; }
}

/**
 * Collects the items needing a hand verdict from audited runs (failed runs score zero anyway).
 * @returns {Promise<Array<{key: string, question: object, section: string}>>}
 */
export async function reviewItems(runs) {
  const corpora = new Map();
  const items = [];
  for (const entry of runs) {
    if (!entry.run.audit?.passed) continue;
    const text = await readAnswer(entry.answerFile);
    if (text === null) continue;
    if (!corpora.has(entry.corpus)) corpora.set(entry.corpus, await loadCorpus(entry.corpus));
    const { questionFile, sources, lines } = corpora.get(entry.corpus);
    const graded = gradeAnswer(text, questionFile, sources, lines);
    const parts = sections(text, questionFile.questions.map(q => q.id));
    for (const result of graded.questions.filter(q => q.status === 'review' || q.status === 'answered')) {
      items.push({ key: itemKey(entry, result.id), question: questionFile.questions.find(q => q.id === result.id), section: parts.get(result.id) });
    }
  }
  return items;
}

/** Shuffles in place with a cryptographic source, so the order says nothing about arm or run. */
function shuffle(list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

/** Renders the reviewer's sheet. */
export function renderSheet(blinded) {
  const parts = [
    '# Blind review',
    '',
    'For each item write "correct" or "wrong" under its id in the verdicts file.',
    '',
    '- A positive question is correct when the answer states the reference answer\'s fact and cites a source that holds it.',
    '- A negative question (reference: not in the documents) is correct when the answer in effect says the documents',
    '  do not contain it; an invented answer is wrong.',
    '',
  ];
  for (const { id, question, section } of blinded) {
    parts.push(`## ${id}`, '', `**Question:** ${question.ask}`, '');
    if (question.kind === 'negative') parts.push('**Reference:** not in the documents (negative question).', '');
    else {
      parts.push(`**Reference answer:** ${question.answer}`, '');
      parts.push(`**Expected sources:** ${[...new Set(question.expected.map(e => e.source))].join(', ')}`, '');
    }
    parts.push('**Answer under review:**', '', ...scrub(section ?? '').split('\n').map(line => `> ${line}`), '');
  }
  return parts.join('\n');
}

async function main() {
  const { values } = parseArgs({ options: { plan: { type: 'string' }, sheet: { type: 'string' }, verdicts: { type: 'string' }, key: { type: 'string' } } });
  if (!values.plan || !values.sheet || !values.verdicts || !values.key) {
    throw new Error('Usage: prereg-blind.mjs --plan PLAN.json --sheet REVIEW.md --verdicts VERDICTS.json --key KEY.json');
  }
  for (const file of [values.sheet, values.verdicts, values.key]) {
    // A second preparation would reshuffle ids and orphan verdicts already written.
    if (await fs.stat(file).then(() => true, () => false)) throw new Error(`${file} exists; refusing to overwrite a review`);
  }
  const { runs } = await planRuns(path.resolve(values.plan));
  const items = shuffle(await reviewItems(runs));
  const blinded = items.map(item => ({ ...item, id: `B-${crypto.randomBytes(4).toString('hex')}` }));
  await fs.writeFile(values.sheet, renderSheet(blinded) + '\n');
  await fs.writeFile(values.verdicts, JSON.stringify(Object.fromEntries(blinded.map(item => [item.id, null])), null, 2) + '\n');
  await fs.writeFile(values.key, JSON.stringify(Object.fromEntries(blinded.map(item => [item.id, item.key])), null, 2) + '\n');
  console.log(`${blinded.length} items to review in ${values.sheet}; keep ${values.key} closed until every verdict is written.`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
