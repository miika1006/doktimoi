import test from 'node:test';
import assert from 'node:assert/strict';
import { askedOf, keptEvents, lastKept } from '../benchmarks/replay/continue.mjs';
import { endOfCall, sessionLines } from '../benchmarks/replay/sessions.mjs';
import { runCalls } from '../benchmarks/offline-metric.mjs';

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
  assert.deepEqual(runCalls(keptEvents(raw, 2)).map(c => c.id), ['t1', 't2', 't3']);
});

test('a checkpoint selects only main-session calls and refuses an empty or unfinished prefix', () => {
  const batch = { command: 'doktimoi batch /docs --ask rent' };
  const child = [use('c', batch), result('c', 'child')].map(e => ({ ...e, parent_tool_use_id: 'p' }));
  const joined = [...child, use('a', batch), use('b'), result('b', 'ok'), result('a', 'ok'), ...events];
  const recording = joined.map(e => JSON.stringify(e)).join('\n');
  assert.deepEqual(keptEvents(recording, 'first-batch'), joined.slice(0, 6));
  assert.throws(() => keptEvents(JSON.stringify(events[0]), 'last'), /no tool calls/);
  assert.throws(() => keptEvents(raw + JSON.stringify(use('open')), 'last'), /only 3 tool calls/);
});

test('a later interview cannot supply a missing result or leak an answer into a checkpoint', () => {
  const extra = [{ type: 'result' }, { type: 'user', message: { role: 'user', content: 'Interview answer key' } },
    use('more'), result('more', 'After the measurement')];
  const joined = raw + extra.map(event => JSON.stringify(event)).join('\n');
  const lines = sessionLines(joined, 'Original task', { cwd: '/w', beforeAnswer: true });
  assert.doesNotMatch(JSON.stringify(lines), /Interview answer key|The answer\.|After the measurement/);
  assert.throws(() => keptEvents(joined, 4), /only 3 tool calls/);
});

test('the documents move in calls and results, never in signed thinking, whose signature would break', () => {
  const moved = String.raw`C:\Temp\new docs`;
  const lines = sessionLines(raw, 'In /old/docs', { cwd: '/w', afterCall: 2, move: ['/old/docs', moved] });
  assert.equal(lines.length, 9);
  assert.equal(lines[0].message.content, `In ${moved}`);
  assert.equal(lines[4].message.content[0].thinking, 'in /old/docs');
  assert.equal(lines[5].message.content[0].input.command, `doktimoi read "${moved}" a.md`);
  assert.equal(lines[7].message.content[0].content, `from ${moved}`);
  const kept = keptEvents(raw, 2, ['/old/docs', moved]);
  assert.equal(kept.length, 9);
  assert.equal(kept[4].message.content[0].thinking, 'in /old/docs');
  assert.equal(kept[5].message.content[0].input.command, `doktimoi read "${moved}" a.md`);
});

test('the recorded part ends with the first batch that answered, with the last call, or with the given one', () => {
  const calls = [{}, { doktimoi: { command: 'batch' }, error: true }, { doktimoi: { command: 'batch' } }, { doktimoi: { command: 'read' } }];
  assert.deepEqual(['first-batch', 'last', '2'].map(after => lastKept(calls, after)), [3, 4, 2]);
  assert.equal(lastKept([{ doktimoi: { command: 'batch' }, incomplete: true }, ...calls], 'first-batch'), 4);
  assert.throws(() => lastKept([{}], 'first-batch'), /no batch/);
  for (const after of ['0', 'first', '1.5']) assert.throws(() => lastKept(calls, after), /number of a tool call/);
});

test('a recorded question keeps the part of the folder it searched', () => {
  const call = (command, ...args) => ({ doktimoi: { command, args: [command, ...args], rootIndex: 1 } });
  const options = { scope: undefined, paths: undefined, exclude: undefined };
  assert.deepEqual(askedOf(call('batch', '/old/docs', '--ask', 'rent', '--path', 'a.md', '--ask=fee', '--budget', '900'), '/old/docs', '/new'),
    { questions: [{ text: 'rent' }, { text: 'fee' }], options: { ...options, paths: ['a.md'] } });
  assert.equal(askedOf(call('batch', '/old/docs/guide', '--ask', 'rent'), '/old/docs', '/new').options.scope, 'guide');
  assert.deepEqual(askedOf(call('read', '/old/docs', 'a.md'), '/old/docs', '/new'), { questions: [], options });
  assert.equal(askedOf(call('read', '/old/docs/guide', 'guide/a.md'), '/old/docs', '/new').options.scope, 'guide');
  assert.deepEqual(askedOf(call('batch', '/old/docs', '--ask', 'rent', '--where', 'state=current'), '/old/docs', '/new').options,
    { ...options, where: ['state=current'] });
  assert.equal(askedOf(call('read', '/elsewhere', 'a.md'), '/old/docs', '/new'), undefined);
  assert.equal(askedOf({ ...call('read', '/old/docs', 'a.md'), incomplete: true }, '/old/docs', '/new'), undefined);
  const filter = { paths: ['guide'], exclude: ['guide/old.md'], where: ['state=current'] };
  const input = JSON.stringify({ v: 1, questions: [{ ask: 'fare', queries: ['rent', 'fee'], ...filter }] });
  assert.deepEqual(askedOf(call('batch', '/old/docs', '--requests', input), '/old/docs', '/new'),
    { questions: [{ text: 'rent fee', ...filter }], options });
  const dated = { ask: 'rate', asOf: '2021-01-01', editions: [{ in: { paths: ['rates'] }, start: 'Start' }] };
  const withRefs = { ask: 'fare', refs: ['guide.md'], queries: ['rent'], ...filter };
  const replay = questions => askedOf(call('batch', '/old/docs', '--requests', JSON.stringify({ v: 1, questions })), '/old/docs', '/new');
  assert.equal(replay([dated]), undefined);
  assert.deepEqual(replay([dated, withRefs]), { questions: [{ text: 'rent', ...filter }], options });
  for (const other of [call('search', '/old/docs', 'rent'), call('batch', '/elsewhere', '--ask', 'rent'), { ...call('read', '/old/docs', 'a.md'), error: true }, {}]) assert.equal(askedOf(other, '/old/docs', '/new'), undefined);
});
