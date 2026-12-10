#!/usr/bin/env node
// Runs the pre-registered comparison (benchmarks/preregistration.md, section 4) through the agent
// runner: one output folder per corpus and arm, filled one pair per round, with the arm order
// rotated from round to round and corpus to corpus. A round that stops (a usage limit, a crash)
// is continued by running the same command again: the runner skips recorded pairs (--resume).
// Writes OUTPUT/plan.json for prereg-blind.mjs and prereg-analyze.mjs.
// Usage:
//   node benchmarks/prereg-run.mjs --output benchmarks/claude/prereg-DATE-OS --rounds 5
//     [--corpora a,b] [--arms control,doktimoi,rga,...] [--competitors benchmarks/competitors/configs]
//     [--model ID] [--dry-run]
import fs from 'node:fs/promises';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { parseArgs } from 'node:util';
import { fileURLToPath } from 'node:url';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// Section 2 of the pre-registration.
export const ALL_CORPORA = ['fi-law', 'go-docs', 'mixed-notes', 'node-api', 'open-records', 'pdf-office'];
export const TEXT_CORPORA = new Set(['fi-law', 'go-docs', 'mixed-notes', 'node-api']);
export const ALL_ARMS = ['control', 'doktimoi', 'rga', 'rgx', 'recoll', 'qmd', 'bm25-search', 'bm25s'];
export const TEXT_ONLY_ARMS = new Set(['qmd', 'bm25-search', 'bm25s']);

/** The arms that run on a corpus, rotated for a round: no arm is always first. */
export function roundOrder(arms, corpus, corpusIndex, round) {
  const runs = arms.filter(arm => !TEXT_ONLY_ARMS.has(arm) || TEXT_CORPORA.has(corpus));
  const shift = (round - 1 + corpusIndex) % runs.length;
  return [...runs.slice(shift), ...runs.slice(0, shift)];
}

/** The runner arguments for one arm, corpus and round. */
export function runnerArgs({ arm, corpus, folder, round, resume, competitors, model }) {
  const corpusDir = path.join('benchmarks', 'corpora', corpus);
  const armArgs = arm === 'control' ? ['--arm', 'baseline'] : arm === 'doktimoi' ? ['--arm', 'doktimoi']
    : ['--arm', 'competitor', '--competitor', path.join(competitors, `${arm}.json`)];
  return [path.join('benchmarks', 'agent-benchmark.mjs'), '--agent', 'claude', ...armArgs, '--corpus', corpusDir,
    '--task', path.join(corpusDir, 'task.md'), '--pairs', String(round), '--output', folder,
    ...(resume ? ['--resume'] : []), ...(model ? ['--model', model] : [])];
}

/** Tells whether the folder's summary records this round's run with a failed audit. */
export async function recordedFailure(folder, round) {
  const summary = await fs.readFile(path.join(folder, 'summary.json'), 'utf8').then(JSON.parse, () => null);
  return !!summary?.runs?.some(run => run.pair === round && run.audit && !run.audit.passed);
}

async function main() {
  const { values } = parseArgs({ options: {
    output: { type: 'string' }, rounds: { type: 'string', default: '5' }, corpora: { type: 'string', default: ALL_CORPORA.join(',') },
    arms: { type: 'string', default: ALL_ARMS.join(',') }, competitors: { type: 'string', default: path.join('benchmarks', 'competitors', 'configs') },
    model: { type: 'string' }, 'dry-run': { type: 'boolean', default: false },
  } });
  if (!values.output) throw new Error('--output OUTPUT_DIR is required');
  const corpora = values.corpora.split(','), arms = values.arms.split(','), rounds = Number(values.rounds);
  for (const corpus of corpora) if (!ALL_CORPORA.includes(corpus) && corpus !== 'poisoned') throw new Error(`Unknown corpus ${corpus}`);
  for (const arm of arms) if (!ALL_ARMS.includes(arm)) throw new Error(`Unknown arm ${arm}`);
  if (!Number.isInteger(rounds) || rounds < 1 || rounds > 10) throw new Error('--rounds must be 1..10');
  const output = path.resolve(values.output);
  const folderOf = (corpus, arm) => path.join(output, `${corpus}-${arm}`);
  const plan = { corpora: Object.fromEntries(corpora.map((corpus, i) => [
    path.relative(output, path.join(repo, 'benchmarks', 'corpora', corpus)).split(path.sep).join('/'),
    roundOrder(arms, corpus, i, 1).sort().map(arm => path.relative(output, folderOf(corpus, arm)).split(path.sep).join('/')),
  ])) };
  if (!values['dry-run']) {
    await fs.mkdir(output, { recursive: true });
    await fs.writeFile(path.join(output, 'plan.json'), JSON.stringify(plan, null, 2) + '\n');
  }
  for (let round = 1; round <= rounds; round++) {
    for (const [i, corpus] of corpora.entries()) {
      for (const arm of roundOrder(arms, corpus, i, round)) {
        const folder = folderOf(corpus, arm);
        const resume = await fs.stat(path.join(folder, 'summary.json')).then(() => true, () => false);
        const args = runnerArgs({ arm, corpus, folder, round, resume: resume || (values['dry-run'] && round > 1), competitors: values.competitors, model: values.model });
        console.log(`round ${round} ${corpus} ${arm}: node ${args.join(' ')}`);
        if (values['dry-run']) continue;
        const run = spawnSync(process.execPath, args, { cwd: repo, stdio: 'inherit' });
        // A failed audit is recorded and scores zero (section 4), so the round goes on; anything else stops.
        if (run.status !== 0 && await recordedFailure(folder, round)) console.log(`round ${round} ${corpus} ${arm}: audit failed, recorded as a failed run`);
        else if (run.status !== 0) throw new Error(`stopped at round ${round}, ${corpus}, ${arm}; run the same command again to continue`);
      }
    }
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
