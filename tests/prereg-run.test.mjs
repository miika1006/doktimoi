import test from 'node:test';
import assert from 'node:assert/strict';
import { roundOrder, runnerArgs, ALL_ARMS } from '../benchmarks/prereg-run.mjs';

test('rounds rotate the arm order and keep text-only arms off mixed-format corpora', () => {
  assert.deepEqual(roundOrder(ALL_ARMS, 'pdf-office', 0, 1), ['control', 'doktimoi', 'rga', 'rgx', 'recoll']);
  assert.deepEqual(roundOrder(ALL_ARMS, 'pdf-office', 0, 2), ['doktimoi', 'rga', 'rgx', 'recoll', 'control']);
  const firsts = [1, 2, 3, 4, 5, 6, 7, 8].map(round => roundOrder(ALL_ARMS, 'fi-law', 0, round)[0]);
  assert.equal(new Set(firsts).size, 8);
  assert.equal(roundOrder(ALL_ARMS, 'node-api', 3, 1).length, 8);
});

test('runner arguments name the arm, corpus task and the round as the pair count', () => {
  const args = runnerArgs({ arm: 'rga', corpus: 'mixed-notes', folder: 'out/mixed-notes-rga', round: 3, resume: true, competitors: 'cfg' });
  assert.deepEqual(args.slice(1, 6), ['--agent', 'claude', '--arm', 'competitor', '--competitor']);
  assert.ok(args.includes('--resume') && args[args.indexOf('--pairs') + 1] === '3');
  assert.ok(runnerArgs({ arm: 'control', corpus: 'fi-law', folder: 'o', round: 1, resume: false, competitors: 'c' }).join(' ').includes('--arm baseline'));
});

test('a run recorded with a failed audit lets the round go on; a missing record stops it', async () => {
  const { recordedFailure } = await import('../benchmarks/prereg-run.mjs');
  const fs = await import('node:fs/promises'), os = await import('node:os'), path = await import('node:path');
  const folder = await fs.mkdtemp(path.join(os.tmpdir(), 'prereg-'));
  assert.equal(await recordedFailure(folder, 1), false);
  await fs.writeFile(path.join(folder, 'summary.json'), JSON.stringify({ runs: [{ pair: 1, audit: { passed: true } }, { pair: 2, audit: { passed: false } }] }));
  assert.equal(await recordedFailure(folder, 1), false);
  assert.equal(await recordedFailure(folder, 2), true);
  assert.equal(await recordedFailure(folder, 3), false);
  await fs.rm(folder, { recursive: true });
});

test('the recoll wrapper maps Windows paths to WSL mounts and back', async () => {
  const { wslPath, windowsPaths } = await import('../benchmarks/competitors/recoll-wsl.mjs');
  assert.equal(wslPath('C:\\Users\\a b\\docs'), '/mnt/c/Users/a b/docs');
  assert.throws(() => wslPath('docs'), /absolute Windows path/);
  assert.equal(windowsPaths('text/markdown\t[file:///mnt/c/run/docs/a.md]\n/mnt/d/x'), 'text/markdown\t[C:/run/docs/a.md]\nD:/x');
});
