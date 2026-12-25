import test from 'node:test';
import assert from 'node:assert/strict';
import { keptEvents, lastKept } from '../benchmarks/replay/continue.mjs';
import { endOfCall, sessionLines } from '../benchmarks/replay/sessions.mjs';

const use = (id, input = {}) => ({ type: 'assistant', message: { role: 'assistant', content: [{ type: 'tool_use', id, name: 'Bash', input }] } });
const result = (id, content) => ({ type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: id, content }] } });
const events = [
  { type: 'system', subtype: 'init', session_id: 'old' },
  use('t1'), result('t1', 'loaded'),
  { type: 'user', isSynthetic: true, message: { role: 'user', content: [{ type: 'text', text: '# Doktimoi\n' }] } },
  { type: 'assistant', message: { role: 'assistant', content: [{ type: 'thinking', thinking: 'in /old/docs', signature: 's' }] } },
  use('t2', { command: 'doktimoi read "/old/docs" a.md' }), use('t3'), result('t2', 'from /old/docs'), result('t3', 'x'),
  { type: 'assistant', message: { role: 'assistant', content: [{ type: 'text', text: 'The answer.' }] } },
];
const raw = events.map(event => JSON.stringify(event)).join('\n') + '\n', messages = events.slice(1);

test('a cut keeps the skill text after its call, and calls made at the same time together', () => {
  assert.equal(endOfCall(messages, 1), 3);
  assert.equal(endOfCall(messages, 2), 8);
  assert.equal(endOfCall(messages, 3), 8);
  assert.throws(() => endOfCall(messages, 4), /only 3 tool calls/);
  assert.deepEqual(keptEvents(raw, 1), events.slice(0, 4));
  assert.deepEqual(keptEvents(raw, 2), events.slice(0, 9));
});

test('the documents move in calls and results, never in signed thinking, whose signature would break', () => {
  const moved = String.raw`C:\Temp\new docs`;
  const lines = sessionLines(raw, 'In /old/docs', { cwd: '/w', afterCall: 2, move: ['/old/docs', moved] });
  assert.equal(lines.length, 9);
  assert.equal(lines[0].message.content, `In ${moved}`);
  assert.equal(lines[4].message.content[0].thinking, 'in /old/docs');
  assert.equal(lines[5].message.content[0].input.command, `doktimoi read "${moved}" a.md`);
  assert.equal(lines[7].message.content[0].content, `from ${moved}`);
});

test('the recorded part ends with the first batch that answered, with the last call, or with the given one', () => {
  const calls = [{}, { doktimoi: { command: 'batch' }, error: true }, { doktimoi: { command: 'batch' } }, { doktimoi: { command: 'read' } }];
  assert.deepEqual(['first-batch', 'last', '2'].map(after => lastKept(calls, after)), [3, 4, 2]);
  assert.throws(() => lastKept([{}], 'first-batch'), /no batch/);
});
