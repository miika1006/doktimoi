import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { sessionLines } from '../benchmarks/replay/sessions.mjs';

const script = fileURLToPath(new URL('../benchmarks/replay/sessions.mjs', import.meta.url));
const recording = [
  { type: 'system', subtype: 'init', claude_code_version: '2.0.0', session_id: 'old' },
  { type: 'assistant', request_id: 'r1', message: { role: 'assistant', content: [{ type: 'thinking', thinking: '', signature: 'signed' }] } },
  { type: 'assistant', request_id: 'r1', message: { role: 'assistant', content: [{ type: 'tool_use', id: 't1', name: 'Skill', input: {} }] } },
  { type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 't1', content: 'loaded' }] } },
  { type: 'user', isSynthetic: true, message: { role: 'user', content: [{ type: 'text', text: '# Doktimoi\n\nStop when covered.\n' }] } },
  { type: 'rate_limit_event' },
  { type: 'assistant', parent_tool_use_id: 't9', message: { role: 'assistant', content: [{ type: 'text', text: 'a sub-agent' }] } },
  { type: 'assistant', request_id: 'r2', message: { role: 'assistant', content: [{ type: 'text', text: 'The answer.' }] } },
  { type: 'result' },
].map(event => JSON.stringify(event)).join('\n') + '\n';

test('a recorded run becomes one chain of messages with its signed thinking', () => {
  const lines = sessionLines(recording, 'The task', { cwd: '/w', id: 'new' });
  assert.deepEqual(lines.map(line => line.type), ['user', 'assistant', 'assistant', 'user', 'user', 'assistant']);
  assert.equal(lines[0].message.content, 'The task');
  assert.equal(lines[1].message.content[0].signature, 'signed');
  assert.ok(lines[4].isMeta);
  lines.forEach((line, i) => assert.equal(line.parentUuid, i ? lines[i - 1].uuid : null));
  assert.ok(lines.every(line => line.sessionId === 'new' && line.cwd === '/w' && line.version === '2.0.0'));
});

test('a session can end before the answer and hold one more instruction', () => {
  const lines = sessionLines(recording, 'The task', { cwd: '/w', beforeAnswer: true, addToSkill: 'Check the definitions.' });
  assert.equal(lines.length, 5);
  assert.equal(lines.at(-1).message.content[0].text, '# Doktimoi\n\nStop when covered.\n\nCheck the definitions.\n');
  assert.throws(() => sessionLines(recording.replace('# Doktimoi', '# Other'), 'The task', { cwd: '/w', addToSkill: 'x' }), /no skill text/);
});

test('the command writes the session where Claude Code looks for it', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-sessions-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const file = path.join(root, '1-plugin.events.jsonl'), config = path.join(root, 'config');
  await fs.writeFile(file, recording);
  await fs.writeFile(path.join(root, '1-plugin.prompt.txt'), 'The task');
  const run = spawnSync(process.execPath, [script, file, '--cwd', path.join(root, 'empty folder')], { encoding: 'utf8', env: { ...process.env, CLAUDE_CONFIG_DIR: config } });
  assert.equal(run.status, 0, run.stderr);
  const id = /--resume (\S+)/.exec(run.stdout)[1], [folder] = await fs.readdir(path.join(config, 'projects'));
  assert.match(folder, /^[A-Za-z0-9-]+$/);
  const lines = (await fs.readFile(path.join(config, 'projects', folder, `${id}.jsonl`), 'utf8')).trim().split('\n').map(line => JSON.parse(line));
  assert.equal(lines[0].cwd, await fs.realpath(path.join(root, 'empty folder')));
  assert.equal(lines.length, 6);
});
