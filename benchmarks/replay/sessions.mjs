#!/usr/bin/env node
/**
 * Rebuilds a recorded Claude run as a session that Claude Code can resume, on any computer: to ask the
 * agent about its choices, or to let it write its answer again after one change. The recording holds
 * every call, its output and the agent's own signed thinking, so nothing has to be run again before that.
 *
 * node benchmarks/replay/sessions.mjs RECORDING.events.jsonl --cwd EMPTY_FOLDER [--before-answer] [--add-to-skill TEXT]
 *
 * It prints the command that resumes the session. That command uses the subscription; this one does not.
 */
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { measuredEvents } from '../debrief.mjs';
import { claudeEnvironment } from '../shadowing-plugins.mjs';

/** Only messages in the main conversation can be resumed on its thread. */
export const mainMessages = events => events.filter(event => (event.type === 'assistant' || event.type === 'user') && !event.parent_tool_use_id);

/**
 * Moves document paths in recorded messages while leaving signed blocks intact.
 * @example const messages = relocate(events, [oldRoot, newRoot])
 */
export function relocate(value, move) {
  if (typeof value === 'string') return value.replaceAll(move[0], () => move[1]);
  if (Array.isArray(value)) return value.map(part => relocate(part, move));
  if (!value || typeof value !== 'object' || /thinking/.test(value.type)) return value;
  return Object.fromEntries(Object.entries(value).map(([key, part]) => [key, relocate(part, move)]));
}

/**
 * The lines of a session file for a recorded run.
 * @param raw the recording (`N-arm.events.jsonl`)
 * @param prompt the task as given (`N-arm.prompt.txt`), which the recording does not hold
 * @param beforeAnswer ends after the last tool result, so that the agent writes its answer again
 * @param afterCall ends after the result of this tool call, counted from 1, and of those made at the same time
 * @param move [from, to]: the documents' folder then and now, replaced everywhere but in the agent's signed thinking
 * @param changeOutput gets the text of every tool output and returns what the session holds instead
 * @param addToSkill text added to the end of the skill's instructions, as if the run had read it there
 */
export function sessionLines(raw, prompt, { cwd, id = randomUUID(), beforeAnswer = false, afterCall, move, addToSkill, changeOutput } = {}) {
  const events = measuredEvents(raw);
  const version = events.find(event => event.type === 'system' && event.subtype === 'init')?.claude_code_version;
  let messages = mainMessages(events);
  if (beforeAnswer) messages = messages.slice(0, messages.findLastIndex(event => event.type === 'user') + 1);
  if (afterCall) messages = messages.slice(0, endOfCall(messages, afterCall));
  if (move) {
    prompt = relocate(prompt, move);
    messages = relocate(messages, move);
  }
  let parentUuid = null, added = false;
  const line = (type, message, { timestamp, requestId, isMeta } = {}) => {
    const uuid = randomUUID(), entry = { parentUuid, isSidechain: false, type, message, uuid, timestamp: timestamp ?? new Date().toISOString(),
      userType: 'external', entrypoint: 'sdk-cli', cwd, sessionId: id, version, ...(isMeta && { isMeta }), ...(requestId && { requestId }) };
    parentUuid = uuid;
    return entry;
  };
  const lines = [line('user', { role: 'user', content: prompt })];
  for (const event of messages) {
    let { message } = event;
    // The host gives the skill's text as a user message of its own, marked as synthetic.
    if (addToSkill && !added && event.isSynthetic && Array.isArray(message.content)) {
      message = { ...message, content: message.content.map(part => {
        if (added || part.type !== 'text' || !part.text.includes('# Doktimoi')) return part;
        added = true;
        return { ...part, text: `${part.text.trimEnd()}\n\n${addToSkill}\n` };
      }) };
    }
    if (changeOutput && Array.isArray(message.content)) {
      message = { ...message, content: message.content.map(part => {
        if (part.type !== 'tool_result') return part;
        const content = Array.isArray(part.content) ? part.content.map(item => item.type === 'text' ? { ...item, text: changeOutput(item.text) } : item) : changeOutput(part.content);
        return { ...part, content };
      }) };
    }
    lines.push(line(event.type, message, { timestamp: event.timestamp, requestId: event.request_id, isMeta: event.isSynthetic }));
  }
  if (addToSkill && !added) throw new Error('This recording holds no skill text to add to');
  return lines;
}

/**
 * How many messages end with the result of tool call number `call`. Calls made at the same time end together, because
 * a session cannot go on with a call that has no result.
 */
export function endOfCall(messages, call) {
  const open = new Set();
  let done = 0;
  for (const [i, { message }] of messages.entries()) {
    for (const part of [message.content].flat()) {
      if (part?.type === 'tool_use') open.add(part.id);
      if (part?.type === 'tool_result' && open.delete(part.tool_use_id)) done++;
    }
    // The skill's text follows its call as a message of its own, and must not be cut off.
    if (done >= call && !open.size && !messages[i + 1]?.isSynthetic) return i + 1;
  }
  throw new Error(`The recording has only ${done} tool calls with a result`);
}

/** Where Claude Code looks for the sessions of a working folder. */
export const sessionFolder = (cwd, config = process.env.CLAUDE_CONFIG_DIR ?? path.join(os.homedir(), '.claude')) =>
  path.join(config, 'projects', cwd.replace(/[^A-Za-z0-9]/g, '-'));

/** Writes a recorded run as a session of the working folder `cwd`, which is made when missing; returns its id and folder. */
export async function rebuild(recording, folder, options = {}) {
  await fs.mkdir(folder, { recursive: true });
  // macOS and Windows give folders a second spelling; Claude Code uses the real one.
  const cwd = await fs.realpath(folder), id = randomUUID(), target = sessionFolder(cwd);
  const prompt = await fs.readFile(recording.replace(/\.events\.jsonl$/, '.prompt.txt'), 'utf8');
  const lines = sessionLines(await fs.readFile(recording, 'utf8'), prompt, { ...options, cwd, id });
  await fs.mkdir(target, { recursive: true });
  await fs.writeFile(path.join(target, `${id}.jsonl`), lines.map(line => JSON.stringify(line)).join('\n') + '\n', { flag: 'wx' });
  return { id, cwd };
}

/** Resumes a rebuilt session with one message and without tools; resolves to the reply and Claude Code's result. */
export function resume(session, prompt, { model, effort }) {
  return new Promise((resolve, reject) => {
    const args = ['-p', '--output-format', 'json', ...(model ? ['--model', model] : []), ...(effort ? ['--effort', effort] : []), '--setting-sources', 'project', '--strict-mcp-config', '--max-turns', '1',
      '--disallowedTools', 'Bash', 'PowerShell', 'Edit', 'Write', 'Agent', 'WebSearch', 'WebFetch', 'Workflow', '--resume', session.id];
    const child = spawn('claude', args, { cwd: session.cwd, env: claudeEnvironment(), stdio: ['pipe', 'pipe', 'inherit'] });
    let out = '';
    child.stdout.on('data', data => { out += data; });
    child.on('error', reject);
    child.on('close', code => {
      try {
        const parsed = JSON.parse(out), result = Array.isArray(parsed) ? parsed.findLast(event => event.type === 'result') : parsed;
        if (code || result.is_error || !result.result) throw new Error(result.result);
        if (result.session_id !== session.id) throw new Error('Unexpected continuation session');
        resolve({ reply: result.result, result });
      } catch (error) { reject(new Error(`claude ended with ${code}: ${error.message}\n${out.slice(0, 500)}`)); }
    });
    child.stdin.end(prompt);
  });
}

async function main() {
  const { values, positionals: [recording] } = parseArgs({ allowPositionals: true, options: {
    cwd: { type: 'string' }, 'before-answer': { type: 'boolean' }, 'add-to-skill': { type: 'string' } } });
  if (!recording?.endsWith('.events.jsonl') || !values.cwd) throw new Error('Usage: node benchmarks/replay/sessions.mjs RECORDING.events.jsonl --cwd EMPTY_FOLDER [--before-answer] [--add-to-skill TEXT]');
  const { id, cwd } = await rebuild(recording, values.cwd, { beforeAnswer: values['before-answer'], addToSkill: values['add-to-skill'] });
  console.log(`In ${cwd}: claude -p --resume ${id} --max-turns 1`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
