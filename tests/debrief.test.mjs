import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { assertRecordedDebrief, debriefAnswer, debriefPrompt, sessionId, transcriptCalls } from '../benchmarks/debrief.mjs';

const transcript = [
  { type: 'system', subtype: 'init', session_id: 'abc-123' },
  { type: 'assistant', message: { content: [{ type: 'tool_use', id: 't1', name: 'Bash', input: { command: 'doktimoi batch "d" --requests \'{"v":1}\'' } }] } },
  { type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: 't1', content: 'Exit code 1\ndoktimoi: Unknown question key "scope"' }] } },
  { type: 'assistant', message: { content: [{ type: 'tool_use', id: 't2', name: 'Bash', input: { command: 'doktimoi read "d" "a.csv:1-5"' } }] } },
  { type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: 't2', content: 'row 1' }] } },
  { type: 'assistant', message: { content: [{ type: 'tool_use', id: 't3', name: 'Bash', input: { command: 'doktimoi read "d" "a.csv:1-5"' } }] } },
  { type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: 't3', content: 'row 1' }] } },
].map(event => JSON.stringify(event)).join('\n');

test('a Codex debrief identifies the original thread and counts each completed command once', () => {
  const command = { type: 'command_execution', id: 'a', command: 'node help' };
  const raw = [
    { type: 'thread.started', thread_id: 'sample' },
    { type: 'item.started', item: command },
    { type: 'item.started', item: { ...command, id: 'c', command: 'node next' } },
    { type: 'item.completed', item: { ...command, exit_code: 1, aggregated_output: 'Not found' } },
    { type: 'item.completed', item: { ...command, id: 'b', exit_code: 0, aggregated_output: 'OK' } },
    { type: 'turn.completed' },
    { type: 'item.completed', item: { ...command, id: 'c', exit_code: 0, aggregated_output: 'Interview' } },
  ].map(e => JSON.stringify(e)).join('\n');
  assert.equal(sessionId(raw), 'sample');
  assert.deepEqual(transcriptCalls(raw), [
    { tool: 'Shell', input: 'node help', chars: 9, failed: true, error: 'Not found' },
    { tool: 'Shell', input: 'node next' },
    { tool: 'Shell', input: 'node help', chars: 2, failed: false },
  ]);
  const prompt = debriefPrompt({ questionFile: { questions: [] }, grade: { questions: [] }, calls: transcriptCalls(raw) });
  assert.match(prompt, /node next\n   No completion recorded/);
});

test('only the measured turn supplies Claude calls to the debrief', () => {
  const extra = { type: 'assistant', message: { content: [{ type: 'tool_use', id: 'extra', name: 'Read' }] } };
  assert.deepEqual(transcriptCalls(transcript + '\n{"type":"result"}\n' + JSON.stringify(extra)), transcriptCalls(transcript));
});

test('a provider error, an unfinished turn or a different session cannot count as a debrief', () => {
  const result = { type: 'result', session_id: 'abc-123', result: 'Reply' };
  const raw = transcript + '\n' + JSON.stringify(result);
  assert.equal(debriefAnswer(raw, 'abc-123'), 'Reply');
  assert.throws(() => debriefAnswer(raw, 'elsewhere'), /session/);
  assert.throws(() => debriefAnswer(transcript + '\n' + JSON.stringify({ ...result, is_error: true }), 'abc-123'), /failed/);
  const start = [{ type: 'thread.started', thread_id: 'abc' }, { type: 'item.completed', item: { type: 'agent_message', text: 'Reply' } }];
  const turn = type => [...start, { type }].map(row => JSON.stringify(row)).join('\n');
  assert.equal(debriefAnswer(turn('turn.completed'), 'abc'), 'Reply');
  assert.throws(() => debriefAnswer(turn('turn.failed'), 'abc'), /failed/);
  assert.throws(() => debriefAnswer(turn('item.started'), 'abc'), /failed/);
  start[1].item.phase = 'commentary';
  assert.throws(() => debriefAnswer(turn('turn.completed'), 'abc'), /failed/);
  start[1].item.phase = 'final_answer';
  assert.equal(debriefAnswer(turn('turn.completed'), 'abc'), 'Reply');
  start.push({ type: 'turn.completed' }, { type: 'turn.started' });
  assert.throws(() => debriefAnswer(turn('turn.completed'), 'abc'), /failed/);
  assert.throws(() => debriefAnswer(transcript + '\n' + JSON.stringify({ ...result, subtype: 'error_during_execution' }), 'abc-123'), /failed/);
});

test('resuming a measured task requires the matching completed interview', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'debrief-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const file = path.join(root, '1-plugin.debrief');
  const check = () => assertRecordedDebrief(file, 'abc-123');
  const result = { type: 'result', session_id: 'abc-123', result: 'Reply' };
  const write = data => fs.writeFile(file + '.jsonl', transcript + '\n' + JSON.stringify(data));
  await write(result);
  await assert.rejects(check(), /ENOENT/);
  await fs.writeFile(file + '.txt', 'Wrong reply');
  await assert.rejects(check(), /does not match/);
  await fs.writeFile(file + '.txt', 'Reply\n');
  await assert.doesNotReject(check());
  await assert.rejects(assertRecordedDebrief(file, 'other'), /session/);
  await write({ ...result, is_error: true });
  await assert.rejects(check(), /failed/);
});

test('a debrief names the key, the verdicts, failed and repeated calls, and asks for causes', () => {
  assert.equal(sessionId(transcript), 'abc-123');
  const calls = transcriptCalls(transcript);
  assert.deepEqual(calls.map(call => call.failed), [true, false, false]);
  assert.match(calls[0].error, /Unknown question key "scope"/);
  const questionFile = { questions: [
    { id: 'q1', kind: 'positive', ask: 'GDP of Norway?', answer: '500 billion', queries: ['Norway GDP 2024'], expected: [{ source: 'gdp.csv', phrase: 'Norway | 2024' }] },
    { id: 'q2', kind: 'negative', ask: 'GDP of Atlantis?' },
  ] };
  const grade = { questions: [{ id: 'q1', status: 'value_missing' }, { id: 'q2', status: 'absence_stated' }] };
  const prompt = debriefPrompt({ questionFile, grade, calls, rounds: 4 });
  assert.match(prompt, /nothing you do now changes the measured result/);
  assert.match(prompt, /q1: GDP of Norway\?\n {2}Your result: key value not found/);
  assert.match(prompt, /Evidence: gdp\.csv: Norway \| 2024/);
  assert.match(prompt, /Phrasings that find it: "Norway GDP 2024"/);
  assert.match(prompt, /q2: .*\n {2}Your result: correct/);
  assert.match(prompt, /FAILED: Exit code 1 doktimoi: Unknown question key "scope"/);
  assert.match(prompt, /3\. Bash: .*\n {3}5 characters returned \(repeats call 2\)/);
  assert.match(prompt, /4 model rounds and 3 tool calls/);
});
