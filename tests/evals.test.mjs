import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { caseFiles, selectQuestions } from '../benchmarks/make-evals.mjs';

test('the eval generator writes one case per selected question with free graders only', async () => {
  const out = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-evals-'));
  execFileSync(process.execPath, [path.resolve('benchmarks/make-evals.mjs'), '--out', out, '--per-corpus', '3'], { encoding: 'utf8' });
  const cases = await fs.readdir(out);
  assert.equal(cases.length, 6);
  for (const name of cases) {
    const graders = await fs.readdir(path.join(out, name, 'graders'));
    for (const grader of graders) assert.doesNotMatch(await fs.readFile(path.join(out, name, 'graders', grader), 'utf8'), /^type: (?:llm|baseline)$/m);
    assert.match(await fs.readFile(path.join(out, name, 'prompt.md'), 'utf8'), /^max_turns: \d+$/m);
    assert.match(await fs.readFile(path.join(out, name, 'fixture.sh'), 'utf8'), /cp -R ".+docs" \.\/docs/);
  }
});

test('a key-value grader does not match the value inside a longer number', async () => {
  const files = caseFiles('x', { id: 'x-01', kind: 'positive', ask: 'How many?', answer: '5 per minute', keyValue: '5', expected: [{ source: 'a.md', phrase: '5' }] }, '/docs');
  const pattern = files.graders['key-value.md'].match(/^pattern: '(.*)'$/m)[1].replace(/''/g, "'");
  const regex = new RegExp(pattern);
  assert.ok(regex.test('Answer: 5 requests per minute'));
  assert.ok(!regex.test('Answer: 15 requests') && !regex.test('in 2025') && !regex.test('5.5 units'));
  const questionFile = JSON.parse(await fs.readFile(path.resolve('benchmarks/corpora/open-records/questions.json'), 'utf8'));
  assert.ok(selectQuestions(questionFile, 5).some(q => q.kind === 'negative'));
});
