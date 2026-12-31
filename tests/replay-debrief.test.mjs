import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { casesOf, choose, firstPrompt, secondPrompt } from '../benchmarks/replay/debrief.mjs';

const script = fileURLToPath(new URL('../benchmarks/replay/debrief.mjs', import.meta.url));
const pool = { id: 'q1', ask: 'What happens when the pool is empty?', expected: [{ source: 'pool.md', phrase: 'the call fails' }] };
const limit = { id: 'q2', ask: 'How large is the pool?', expected: [{ source: 'pool.md', phrase: 'five connections' }] };
const corpus = { name: 'pool', positives: [pool, limit] };
const batch = output => ({ doktimoi: { command: 'batch', args: [] }, output });
const make = (name, outputs, wrong = []) => ({ name, corpus, calls: outputs.map(batch), answers: new Map([pool, limit].map(({ id }) => [id, { wrong: wrong.includes(id) }])) });

test('a case is a wrong answer whose place was never on screen, or a right one whose place came late', () => {
  const failed = casesOf(make('a', ['five connections'], ['q1', 'q2']));
  assert.deepEqual(failed.missed.map(({ question }) => question.id), ['q1']);
  const { missed, later } = casesOf(make('b', ['five connections', 'nothing', 'the call fails']));
  assert.deepEqual([missed, later.map(({ question, call }) => [question.id, call])], [[], [['q1', 3]]]);
});

test('every failed run is asked, and as many as wanted that found the same place late', () => {
  const runs = [make('failed one', [''], ['q1']), make('late', ['', 'the call fails']), make('late too', ['', 'the call fails']), make('at once', ['the call fails five connections'])];
  assert.deepEqual(choose(runs, 1).map(({ label }) => label), ['failed_one', 'late']);
  assert.deepEqual(choose(runs, 2).map(({ label }) => label), ['failed_one', 'late', 'late_too']);
  // A plan has no answers to its conditions, so nothing tells what is wrong in it.
  assert.deepEqual(choose([{ ...make('plan', ['']), plan: true, answers: new Map() }, ...runs], 1).map(({ label }) => label), ['failed_one', 'late']);
});

test('round 1 names the missing text, and round 2 gives the other replies on their own side with the proposals', () => {
  const [failed, late] = choose([make('failed', [''], ['q1']), make('late', ['', 'Not shown to you before: the call fails'])], 1);
  for (const part of ['wrong or incomplete', '"the call fails" (pool.md)', 'I don\'t know']) assert.ok(firstPrompt(failed).includes(part), part);
  assert.doesNotMatch(firstPrompt(failed), /Not shown to you before/);
  assert.match(firstPrompt(late), /after tool call 2[\s\S]*Not shown to you before:/);
  const next = secondPrompt(failed, [{ ...failed, reply: 'I stopped early.' }, { ...late, reply: 'I read on.' }], '1. Print the notes.');
  const [lacked, found] = next.split('## Agents that found such a place');
  assert.ok(lacked.includes('I stopped early.') && !lacked.includes('I read on.') && found.includes('I read on.'));
  assert.match(found, /1\. Print the notes\.[\s\S]*VOTE:/);
});

test('without --go nothing is asked', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-debrief-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const claude = fileURLToPath(new URL('../benchmarks/claude', import.meta.url)), output = path.join(root, 'out'), config = path.join(root, 'config');
  const recorded = path.join(claude, (await fs.readdir(claude)).filter(name => /^rust-reference-.*-linux$/.test(name)).sort().at(-1));
  // An empty PATH: starting claude would fail the test.
  const run = spawnSync(process.execPath, [script, '--corpus', 'rust-reference', '--runs', recorded, '--output', output], { encoding: 'utf8', env: { ...process.env, PATH: '', Path: '', CLAUDE_CONFIG_DIR: config } });
  assert.equal(run.status, 0, run.stderr);
  const files = await fs.readdir(output);
  assert.ok(files.length > 0 && files.every(name => name.endsWith('.round1.prompt.txt')));
  assert.match(run.stdout, new RegExp(`questions to ${files.length} runs`));
  assert.ok(!existsSync(config));
});
