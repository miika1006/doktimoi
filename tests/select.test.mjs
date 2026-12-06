import test from 'node:test';
import assert from 'node:assert/strict';
import { analyse, applyPlan, cleanText, display, plan, termMatches, units } from '../skills/doktimoi/scripts/select.mjs';

// A rough token count is enough here: the plan only compares sizes.
const tokens = text => Math.ceil(text.length / 4);

test('terms match inflected and plural forms by a shared prefix, numbers only exactly', () => {
  assert.ok(termMatches('throttled', 'throttling'));
  assert.ok(termMatches('lomanmääräytymiskuukaudelta', 'lomanmääräytymiskuukausi'));
  assert.ok(termMatches('limits', 'limit'));
  assert.ok(!termMatches('20245', '2024'));
  assert.ok(!termMatches('pod', 'pods'));
});

test('units split lists, tables and records into items with their header or lead as context', () => {
  const text = ['# Rates', '', 'Plans:', '', '- basic', '  - nested', '- pro', '', '| Item | Price |', '| --- | --- |', '| A | 1 |', '| B | 2 |', '',
    'columns: 1="Country" | 2="Year"', 'row 2: 1="Aruba" | 2="1986"', 'row 3: 1="Aruba" | 2="1987"'].join('\n');
  const list = units(text, tokens).map(unit => [unit.kind, unit.start, unit.end, unit.ctx]);
  assert.deepEqual(list, [
    ['heading', 0, 0, []], ['text', 2, 2, [0]], ['item', 4, 4, [0]], ['item', 5, 5, [0, 4]], ['item', 6, 6, [0]],
    ['header', 8, 9, [0]], ['item', 10, 10, [0, 8, 9]], ['item', 11, 11, [0, 8, 9]],
    ['lead', 13, 13, [0]], ['item', 14, 14, [0, 13]], ['item', 15, 15, [0, 13]],
  ]);
});

test('the plan shows the best row of a long table with its header, and the exception after a passage', () => {
  const rows = Array.from({ length: 80 }, (_, i) => `| Region ${i} | ${i * 7} | standard terms apply here |`);
  rows[50] = '| Lapland | 999 | ZEBRA surcharge |';
  const table = ['| Region | Fee | Note |', '| --- | --- | --- |', ...rows].join('\n');
  const prose = Array.from({ length: 30 }, (_, i) => `Filler paragraph ${i} about routine matters.`).join('\n\n');
  const text = `${table}\n\n${prose}\n\nThe QUOKKA permit lasts a year.\n\nUnless revoked by the board.\n\nClosing words.`;
  const analysed = analyse([{ text }], ['zebra surcharge'], tokens);
  const small = selected => [...selected.values()].reduce((sum, lines) => sum + lines.size, 0) <= 4;
  const name = index => String(index + 1);
  const shown = display(analysed[0], applyPlan(plan(analysed, 300), small).get(0), name);
  assert.match(shown, /^\| Region \| Fee \| Note \|\n\| --- \| --- \| --- \|\n\[… lines 3-52\]\n\| Lapland \| 999 \| ZEBRA surcharge \|\n(?:\| Region 51 [^\n]*\n)?\[… lines 5[45]-/);
  const permit = analyse([{ text }], ['quokka permit'], tokens);
  assert.match(display(permit[0], applyPlan(plan(permit, 300), small).get(0), name), /The QUOKKA permit lasts a year\.\n\nUnless revoked by the board\./);
});

test('a code block repeating an earlier one of the chunk is replaced by a pointer that keeps line numbers', () => {
  const code = ['```js', 'const value = compute(input, options);', 'console.log(value);', '```'];
  const text = ['Example QUOKKA:', '', ...code, '', ...code.map(line => line.replace('js', 'cjs')), '', 'Done.'].join('\n');
  const [entry] = analyse([{ text }], ['quokka'], tokens);
  const all = new Set(text.split('\n').keys());
  const shown = display(entry, all, index => String(index + 1)).split('\n');
  assert.equal(shown.length, text.split('\n').length);
  assert.equal(shown[7], '[Code block like line 3]');
  assert.equal(shown.at(-1), 'Done.');
});

test('display cleanup drops link targets, comments and reference definitions but keeps every line', () => {
  const text = 'See [Pods](/docs/pods/ "title") and [`server.timeout`][] <!-- hidden -->now.\n<!-- a\nb -->\n[ref]: https://example.com\n![](img.png) end';
  const clean = cleanText(text);
  assert.equal(clean, 'See Pods and `server.timeout` now.\n\n\n\n end');
  assert.equal(clean.split('\n').length, text.split('\n').length);
});
