import test from 'node:test';
import assert from 'node:assert/strict';
import { choose, lineKeys } from '../benchmarks/replay/leftovers.mjs';

const item = (ref, text, chance, cost = 10) => ({ ref, text, own: lineKeys(text), chance, cost });
const room = { tokens: 100, characters: 1000 };

test('leftovers: the best unread passages over all questions, never a line that was shown', () => {
  const rent = item('a.md:1-1', 'The rent of a boat rises by two percent each May.', 0.3);
  const deposit = item('b.md:4-4', 'The deposit is returned within nine days.', 0.4);
  const refs = (questions, seen = new Set(), space = room) => choose(questions, seen, space).map(({ ref }) => ref);

  assert.deepEqual(refs([[rent, deposit]]), ['b.md:4-4', 'a.md:1-1']);
  // Two questions that both may find their answer in one passage add up.
  assert.deepEqual(refs([[rent, deposit], [rent]], new Set(), { tokens: 10, characters: 1000 }), ['a.md:1-1']);
  // Markup does not make a shown line new.
  assert.deepEqual(refs([[rent, deposit]], new Set(lineKeys('- **The deposit** is returned within `nine` days.'))), ['a.md:1-1']);
  // The same text under another reference is shown once, and the next call goes on where this one stopped.
  const seen = new Set();
  assert.deepEqual(refs([[deposit, { ...deposit, ref: 'copy.md:4-4' }]], seen), ['b.md:4-4']);
  assert.deepEqual(refs([[rent, deposit]], seen), ['a.md:1-1']);
  assert.deepEqual(refs([[rent, deposit]], seen), []);
  // Both limits hold: tokens, and the characters left beside the call's own answer.
  assert.deepEqual(refs([[rent, deposit]], new Set(), { tokens: 100, characters: 45 }), ['b.md:4-4']);
  assert.deepEqual(refs([[rent]], new Set(), { tokens: 100, characters: -5 }), []);
});
