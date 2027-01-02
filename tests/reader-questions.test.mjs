import assert from 'node:assert/strict';
import test from 'node:test';
import { holds, shows } from '../benchmarks/own-readers/ask-questions.mjs';

test('a question about a document counts only if the value stands with its row and under its heading', () => {
  const question = { value: ['-772', '−772'], line: ['Uusimaa'], column: 'Change', passage: ['2019'] };
  const table = row => `Figures 2019\n\n| Region | Change | Total |\n| --- | --- | --- |\n${row}`;
  assert.ok(shows(table('| Uusimaa | \\-772 | 5 |'), question));
  assert.ok(!shows(table('| Uusimaa | 772 | 5 |'), question), 'the minus sign is lost');
  assert.ok(!shows(table('| Uusimaa | 5 | -772 |'), question), 'the value stands under another heading');
  assert.ok(!shows(table('| Uusimaa | 5 | 6 |\n| Häme | -772 | 7 |'), question), 'the value stands in another row');
  assert.ok(!shows(table('| Uusimaa | -772 | 5 |').replace('2019', '2020'), question));
  assert.ok(shows('2019\nChange\nUusimaa -772', question), 'plain lines cannot tell the column');
  assert.ok(shows('[x] Yes [ ] No', { value: ['☒ Yes'] }) && !shows('Yes No', { value: ['☒ Yes'] }));
  assert.deepEqual(['7', '17', '1,7', '17,5', '-17'].map(number => holds('about 17, or 17', number)), [false, true, false, false, false]);
});
