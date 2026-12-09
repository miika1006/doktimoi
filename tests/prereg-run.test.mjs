import test from 'node:test';
import assert from 'node:assert/strict';
import { roundOrder, runnerArgs, ALL_ARMS } from '../benchmarks/prereg-run.mjs';

test('rounds rotate the arm order and keep text-only arms off mixed-format corpora', () => {
  assert.deepEqual(roundOrder(ALL_ARMS, 'pdf-office', 0, 1), ['control', 'doktimoi', 'rga', 'rgx']);
  assert.deepEqual(roundOrder(ALL_ARMS, 'pdf-office', 0, 2), ['doktimoi', 'rga', 'rgx', 'control']);
  const firsts = [1, 2, 3, 4, 5, 6, 7].map(round => roundOrder(ALL_ARMS, 'fi-law', 0, round)[0]);
  assert.equal(new Set(firsts).size, 7);
  assert.equal(roundOrder(ALL_ARMS, 'node-api', 3, 1).length, 7);
});

test('runner arguments name the arm, corpus task and the round as the pair count', () => {
  const args = runnerArgs({ arm: 'rga', corpus: 'mixed-notes', folder: 'out/mixed-notes-rga', round: 3, resume: true, competitors: 'cfg' });
  assert.deepEqual(args.slice(1, 6), ['--agent', 'claude', '--arm', 'competitor', '--competitor']);
  assert.ok(args.includes('--resume') && args[args.indexOf('--pairs') + 1] === '3');
  assert.ok(runnerArgs({ arm: 'control', corpus: 'fi-law', folder: 'o', round: 1, resume: false, competitors: 'c' }).join(' ').includes('--arm baseline'));
});
