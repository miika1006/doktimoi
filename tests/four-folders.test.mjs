import test from 'node:test';
import assert from 'node:assert/strict';
import { FOLDERS, jobs } from '../benchmarks/claude/four-folders-2026-12-31-linux/run.mjs';
import { signFlip, upperLimit } from '../benchmarks/claude/four-folders-2026-12-31-linux/judge.mjs';

test('the comparison makes three runs of each version and one with ordinary files in every folder, side by side', () => {
  const list = jobs();
  assert.equal(new Set(list.map(({ name }) => name)).size, 28);
  for (const folder of FOLDERS) {
    const own = list.filter(job => job.folder === folder), count = version => own.filter(job => job.version === version).length;
    assert.deepEqual([count('algorithm'), count('development'), count('files')], [3, 3, 1]);
    for (const round of [1, 2, 3]) {
      const at = version => list.findIndex(job => job.folder === folder && job.round === round && job.version === version);
      assert.equal(Math.abs(at('algorithm') - at('development')), 1);
    }
  }
  const first = [1, 2, 3].flatMap(round => FOLDERS.map(folder => list.find(job => job.folder === folder && job.round === round).version));
  assert.equal(first.filter(version => version === 'algorithm').length, 6);
});

test('the limits of the comparison tell no difference, a gain and a loss apart', () => {
  const questions = value => FOLDERS.flatMap(folder => Array.from({ length: 25 }, (_, i) => ({ folder, value: value(i) })));
  assert.equal(upperLimit(questions(() => 0)), 0);
  assert.ok(upperLimit(questions(i => i < 2 ? -1 : 0)) < 0);
  assert.ok(upperLimit(questions(i => i < 1 ? 1 / 3 : 0)) > 0.015);
  assert.ok(signFlip(Array.from({ length: 100 }, (_, i) => i < 10 ? -1 : 0)) < 0.01);
  assert.ok(signFlip(Array.from({ length: 100 }, (_, i) => i < 10 ? (i % 2 ? 1 : -1) : 0)) > 0.3);
});
