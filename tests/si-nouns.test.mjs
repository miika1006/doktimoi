import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { problems, review } from '../data/kotus/si-nouns.mjs';

const list = new URL('../data/kotus/nykysuomensanalista2024.txt', import.meta.url);

test('SI_NOUN_STEMS matches the reviewed Kotus type 27 decisions', { skip: !existsSync(list) && 'Kotus word list not present' }, () => {
  const rows = review(readFileSync(list, 'utf8'));
  assert.ok(rows.some(row => row.word === 'vuosi' && row.needed));
  assert.deepEqual(problems(rows), []);
});

test('the review flags a type 27 word with no decision', () => {
  const rows = review('Hakusana\tHomonymia\tSanaluokka\tTaivutustiedot\nvuosi\t\tsubstantiivi\t27\nkoesi\t\tsubstantiivi\t27\n');
  assert.ok(problems(rows).includes('koesi: no decision'));
});
