import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import path from 'node:path';

test('the scale benchmark builds a small corpus and finds every planted fact', () => {
  const out = execFileSync(process.execPath, [path.resolve('benchmarks/scale.mjs'), '--sizes', '60'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  const [result] = JSON.parse(out).results;
  assert.equal(result.files, 60);
  assert.equal(result.plantedFound, result.planted);
  assert.ok(result.indexMb > 0 && result.buildMs > 0 && result.searchMedianMs > 0);
});
