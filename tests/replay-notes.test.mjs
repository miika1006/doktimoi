import assert from 'node:assert/strict';
import test from 'node:test';
import { sectionsOf, withNotes } from '../benchmarks/replay/notes.mjs';
import { sessionLines } from '../benchmarks/replay/sessions.mjs';

const PAGE = '# Ferry\n\nThe ferry leaves at seven.\n\n## Winter\n\n```sh\n# not a heading\nferry --ice\n```\n\n## Fares\n\nA fare is 4 euros.\n';
const NOTES = [
  { page: 'ferry.md', first: 9, last: 9, note: 'In winter the ferry needs the ice option.' },
  { page: 'ferry.md', first: 14, last: 14, note: 'A fare costs 4 euros by default.' },
];

test('a page is cut at its headings, not at comments in code', () => {
  assert.deepEqual(sectionsOf(PAGE), [{ first: 1, last: 4 }, { first: 5, last: 11 }, { first: 12, last: 15 }]);
});

test('notes stand under the first passage of their section and only once in a session', () => {
  const change = withNotes(NOTES, new Map([['ferry.md', sectionsOf(PAGE)]]));
  const lead = '[Notes on this section, written beforehand by a model; the document decides]';
  assert.equal(change('Q1 evidence E1 E2\n\nE1 ferry.md:7-10\nferry --ice\n\nE2 bikes.md:1-2\nBikes.'),
    `Q1 evidence E1 E2\n\nE1 ferry.md:7-10\nferry --ice\n${lead}\n- In winter the ferry needs the ice option. (lines 9-9)\n\nE2 bikes.md:1-2\nBikes.`);
  // `read` prints the reference alone. The winter notes were given above.
  assert.equal(change('ferry.md:5-14\n## Winter\n\nNot shown to you before: passages'), `ferry.md:5-14\n## Winter\n${lead}\n- A fare costs 4 euros by default. (lines 14-14)\n\nNot shown to you before: passages`);
  assert.equal(change('ferry.md:12-14\nA fare is 4 euros.'), 'ferry.md:12-14\nA fare is 4 euros.');
});

test('a rebuilt session holds the changed outputs and nothing else changed', () => {
  const raw = [{ type: 'assistant', message: { content: [{ type: 'text', text: 'one' }] } },
    { type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: 'a', content: 'one' }, { type: 'tool_result', tool_use_id: 'b', content: [{ type: 'text', text: 'two' }] }] } }].map(event => JSON.stringify(event)).join('\n');
  const [, said, results] = sessionLines(raw, 'task', { cwd: '/x', changeOutput: text => text.toUpperCase() });
  assert.equal(said.message.content[0].text, 'one');
  assert.deepEqual(results.message.content.map(({ content }) => content), ['ONE', [{ type: 'text', text: 'TWO' }]]);
});
