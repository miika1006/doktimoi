import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { linesOf } from '../benchmarks/replay/replay.mjs';
import { firstPrompt, outcome, secondPrompt } from '../benchmarks/replay/why.mjs';

const repo = fileURLToPath(new URL('..', import.meta.url));
const question = { id: 'q', ask: 'What happens when the pool is empty?', stated: 'fails', expected: [{ source: 'pool.md', phrase: 'the call fails' }, { source: 'pool.md', phrase: 'after ten seconds' }] };

test('an outcome names the call that completed the evidence, and whether the answer states it', () => {
  const calls = [{ output: 'the call fails' }, { output: 'something else' }, { output: 'after ten\nseconds' }];
  assert.deepEqual(outcome({ calls, text: 'It fails.' }, question), { call: 3, stated: true });
  assert.deepEqual(outcome({ calls: calls.slice(0, 2), text: 'Not documented.' }, question), { call: 0, stated: false });
  const { stated, ...plain } = question;
  assert.equal(outcome({ calls, answers: new Map([['q', { wrong: true }]]) }, plain).stated, false);
});

test('round 1 tells what was missed, and round 2 gives every other reply on its own side', () => {
  const missed = firstPrompt(question, { call: 3, stated: false }, 'So callers must retry.');
  for (const part of ['after tool call 3', 'the call fails', 'after ten seconds', 'So callers must retry.', 'does not state it', 'I don\'t know']) assert.ok(missed.includes(part), part);
  assert.match(firstPrompt(question, { call: 1, stated: true }), /What made you take it/);
  const next = secondPrompt({ stated: true }, [{ stated: false, reply: 'I overlooked it.\n' }, { stated: true, reply: 'I looked for it.' }]);
  const [out, stated] = next.split('## Agents that stated it');
  assert.ok(out.includes('I overlooked it.') && !out.includes('I looked for it.') && stated.includes('I looked for it.'));
  assert.match(next, /what did you do differently/);
  assert.match(secondPrompt({ stated: false }, []), /\(none\)[\s\S]*Correct your own first reply/);
});

test('a phrase is located by its first and last line', () => {
  assert.deepEqual(linesOf('# Pool\n\nWhen it is empty the\ncall **fails** after\nten seconds.\n', 'the call fails after ten'), [3, 5]);
  assert.equal(linesOf('# Pool\n', 'the call fails'), undefined);
});

test('without --go nothing is asked: the runs are listed and the questions written', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-why-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const claude = path.join(repo, 'benchmarks', 'claude'), output = path.join(root, 'out'), config = path.join(root, 'config');
  const recorded = path.join(claude, (await fs.readdir(claude)).filter(name => /^kube-\d.*-linux$/.test(name)).sort().at(-1), 'plugin');
  // An empty PATH: starting claude would fail the test.
  const run = spawnSync(process.execPath, [path.join(repo, 'benchmarks', 'replay', 'why.mjs'), '--corpus', 'kubernetes', '--question', 'plan-etcd', '--runs', recorded, '--output', output], { encoding: 'utf8', env: { ...process.env, PATH: '', CLAUDE_CONFIG_DIR: config } });
  assert.equal(run.status, 0, run.stderr);
  const asked = +/^(\d+) of \d+ runs had it on screen/m.exec(run.stdout)[1], files = await fs.readdir(output);
  assert.ok(asked > 0);
  assert.equal(files.length, asked);
  assert.ok(files.every(name => name.endsWith('.round1.prompt.txt')));
  assert.ok(!existsSync(config));
});
