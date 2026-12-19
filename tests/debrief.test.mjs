import test from 'node:test';
import assert from 'node:assert/strict';
import { debriefPrompt, sessionId, transcriptCalls } from '../benchmarks/debrief.mjs';

const transcript = [
  { type: 'system', subtype: 'init', session_id: 'abc-123' },
  { type: 'assistant', message: { content: [{ type: 'tool_use', id: 't1', name: 'Bash', input: { command: 'doktimoi batch "d" --requests \'{"v":1}\'' } }] } },
  { type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: 't1', content: 'Exit code 1\ndoktimoi: Unknown question key "scope"' }] } },
  { type: 'assistant', message: { content: [{ type: 'tool_use', id: 't2', name: 'Bash', input: { command: 'doktimoi read "d" "a.csv:1-5"' } }] } },
  { type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: 't2', content: 'row 1' }] } },
  { type: 'assistant', message: { content: [{ type: 'tool_use', id: 't3', name: 'Bash', input: { command: 'doktimoi read "d" "a.csv:1-5"' } }] } },
  { type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: 't3', content: 'row 1' }] } },
].map(event => JSON.stringify(event)).join('\n');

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
