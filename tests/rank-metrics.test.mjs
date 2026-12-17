import assert from 'node:assert/strict';
import test from 'node:test';
import { phraseLines, rankOf, summarize } from '../benchmarks/rank-metrics.mjs';

const expected = { source: 'a.md', phrase: 'two working days' };

test('rankOf finds the first result showing the phrase or covering its line, and 0 when none does', () => {
  const results = [
    { source: 'b.md', location: 'lines:1-9', text: 'two working days' },
    { source: 'a.md', location: 'lines:1-4', text: 'other text' },
    { source: 'a.md', location: 'lines:5-9', text: 'Two  working\ndays per month' },
  ];
  assert.equal(rankOf(results, expected), 3);
  // A passage split across chunks: the line range still credits the result whose text was cut.
  assert.equal(rankOf(results, expected, [3]), 2);
  assert.equal(rankOf(results.slice(0, 1), expected), 0);
});

test('phraseLines matches the first line of a phrase ignoring case and spacing', () => {
  assert.deepEqual(phraseLines('x\nTwo   working days\ny\ntwo working days', 'two working days\nmore'), [2, 4]);
});

test('summarize computes recall@k over expected passages, MRR per question, and skips negatives', () => {
  const s = summarize([
    { kind: 'positive', ranks: [1, 0], searchTokens: 10, wholeFileTokens: 100 },
    { kind: 'positive', ranks: [3], searchTokens: 20, wholeFileTokens: 200 },
    { kind: 'positive', ranks: [0], searchTokens: 5, wholeFileTokens: 50 },
    { kind: 'negative', ranks: [], searchTokens: 7, wholeFileTokens: 0 },
  ]);
  assert.equal(s.expected, 4);
  assert.equal(s['recall@1'], 1 / 4);
  assert.equal(s['recall@5'], 2 / 4);
  assert.equal(s.mrr, (1 + 1 / 3 + 0) / 3);
  assert.deepEqual([s.questions, s.negatives, s.searchTokens, s.wholeFileTokens], [3, 1, 35, 350]);
});
