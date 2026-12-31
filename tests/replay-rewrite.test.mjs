import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const repo = fileURLToPath(new URL('..', import.meta.url));

test('without --go no answer is written, but every session is checked', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-rewrite-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const claude = path.join(repo, 'benchmarks', 'claude'), config = path.join(root, 'config'), output = path.join(root, 'out'), add = path.join(root, 'add.txt');
  const folder = path.join(claude, (await fs.readdir(claude)).filter(name => /^kube-\d.*-linux$/.test(name)).sort().at(-1));
  await fs.writeFile(add, 'Check the definitions.\n');
  // An empty PATH: starting claude would fail the test.
  const rewrite = recording => spawnSync(process.execPath, [path.join(repo, 'benchmarks', 'replay', 'rewrite.mjs'), '--add', add, '--output', output, '--run', path.join(folder, recording)],
    { encoding: 'utf8', env: { ...process.env, PATH: '', CLAUDE_CONFIG_DIR: config } });
  const run = rewrite('plugin/1-plugin.events.jsonl');
  assert.equal(run.status, 0, run.stderr);
  assert.match(run.stdout, /^2 answers can be written again/);
  assert.deepEqual(await fs.readdir(output), ['runs.json']);
  assert.ok(!existsSync(config));
  // A run with ordinary files read no skill text, so nothing can be added to it.
  assert.match(rewrite('files/1-baseline.events.jsonl').stderr, /no skill text/);
});
