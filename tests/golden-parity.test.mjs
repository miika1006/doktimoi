import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { INTENTIONAL, differences, runSmall, smallCorpus } from '../benchmarks/golden-parity.mjs';

// The full check replays recorded agent calls on the pinned corpora: node benchmarks/golden-parity.mjs.
test('searches, batches and reads of a small corpus print what the golden fixture recorded', async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-golden-'));
  try {
    await smallCorpus(root);
    const results = new Map((await runSmall(root)).map(result => [result.id, result]));
    const expected = JSON.parse(await fs.readFile(new URL('../benchmarks/golden-parity/small.json', import.meta.url), 'utf8'));
    const problems = expected.cases.flatMap(want => {
      const got = results.get(want.id);
      const found = got ? differences(want, got) : ['case missing from this run'];
      return found.length && !INTENTIONAL[want.id] ? [`${want.id}: ${found.join('\n  ')}`] : [];
    });
    assert.deepEqual(problems, []);
    assert.equal(results.size, expected.cases.length);
  } finally { await fs.rm(root, { recursive: true, force: true, maxRetries: 5 }); }
});
