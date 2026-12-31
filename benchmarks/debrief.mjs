// After a measured run, resume the agent's session once, show it the answer key, the
// checker's verdict on its answer and the calls that failed or repeated, and ask why it went
// that way and what in Doktimoi would have helped. The debrief turn is recorded beside the run
// (N-arm.debrief.jsonl, N-arm.debrief.txt) and never counts in the run's tokens or accuracy.
//
// Used by agent-benchmark.mjs --debrief; summarize several debriefs with
//   node benchmarks/debrief.mjs DIR...

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const STATUS = {
  supported: 'found: the key value is in your answer with a cited expected source',
  value_missing: 'key value not found in your answer (the checker compares numbers as written; say if you think it is a format mismatch)',
  uncited: 'no expected source cited',
  false_absence: 'you said it is not in the documents, but it is',
  review: 'no number to check; not graded automatically',
  absence_stated: 'correct: the documents do not answer it and you said so',
  answered: 'the documents do not answer it, but you gave an answer',
  missing: 'no section for this question in your answer',
};

/**
 * Reads a JSONL recording or parsed events up to the end of the measured turn.
 * @throws {SyntaxError} On invalid JSON unless reading a transcript with diagnostic lines.
 * @example const events = measuredEvents(raw)
 */
export function measuredEvents(raw, { skipDiagnostics = false } = {}) {
  const events = [];
  for (const entry of Array.isArray(raw) ? raw : raw.split('\n')) {
    let event = entry;
    if (typeof entry === 'string') {
      if (!entry.trim()) continue;
      try { event = JSON.parse(entry); } catch (error) {
        if (skipDiagnostics) continue;
        throw error;
      }
    }
    if (['result', 'turn.completed', 'turn.failed'].includes(event.type)) break;
    events.push(event);
  }
  return events;
}

/**
 * Keeps both hosts' calls in start order, leaving results unknown until a completion arrives.
 * @example const calls = transcriptCalls(raw)
 */
export function transcriptCalls(raw) {
  const calls = [], byId = new Map();
  /** A Codex command may have only a start event, only a completion or both. */
  function record(id, tool, input) {
    if (id && byId.has(id)) return byId.get(id);
    const call = { tool, input };
    calls.push(call);
    if (id) byId.set(id, call);
    return call;
  }
  for (const event of measuredEvents(raw, { skipDiagnostics: true })) {
    if (event.item?.type === 'command_execution' && ['item.started', 'item.completed'].includes(event.type)) {
      const { id, command, aggregated_output, exit_code } = event.item;
      const call = record(id, 'Shell', command);
      if (event.type === 'item.completed') Object.assign(call, outcome(aggregated_output ?? '', exit_code !== 0));
    }
    const content = Array.isArray(event.message?.content) ? event.message.content : [];
    if (event.type === 'assistant') for (const part of content) {
      if (part.type !== 'tool_use') continue;
      record(part.id, part.name, part.input?.command ?? JSON.stringify(part.input ?? {}));
    }
    if (event.type === 'user') for (const part of content) {
      if (part.type !== 'tool_result' || !byId.has(part.tool_use_id)) continue;
      const text = typeof part.content === 'string' ? part.content : JSON.stringify(part.content ?? '');
      const call = byId.get(part.tool_use_id);
      Object.assign(call, outcome(text, part.is_error === true || /^Exit code [1-9]/.test(text)));
    }
  }
  return calls;
}

/** Keeps the error excerpt short enough to include in a follow-up question. */
function outcome(text, failed) {
  const error = failed && text.split('\n', 3).join(' ').slice(0, 400);
  return { chars: text.length, failed, ...(failed && { error }) };
}

/**
 * Returns the session to resume, or null when the transcript has no startup event.
 * @example const id = sessionId(raw)
 */
export function sessionId(raw) {
  for (const line of raw.split('\n')) {
    try {
      const event = JSON.parse(line);
      if (event.type === 'thread.started' && event.thread_id) return event.thread_id;
      if (event.type === 'system' && event.subtype === 'init' && event.session_id) return event.session_id;
    } catch { /* not an event line */ }
  }
  return null;
}

/**
 * Accepts a completed reply from the measured session. A provider error can also contain text.
 * @throws {Error} When the transcript is empty, failed, incomplete or from another session.
 * @example const reply = debriefAnswer(events, id)
 */
export function debriefAnswer(raw, id) {
  if (!id || sessionId(raw) !== id) throw new Error('Missing or mismatched debrief session');
  const events = raw.trim().split('\n').filter(Boolean).map(line => JSON.parse(line));
  const turn = events.slice(events.findLastIndex(event => event.type === 'turn.started') + 1);
  const result = turn.findLast(event => event.type === 'result');
  const message = turn.findLast(event => event.type === 'item.completed' && event.item?.type === 'agent_message')?.item;
  const reply = result ? !result.is_error && (!result.subtype || result.subtype === 'success') && result.session_id === id && result.result
    : turn.at(-1)?.type === 'turn.completed' && (!message?.phase || message.phase === 'final_answer') && message?.text;
  if (typeof reply !== 'string' || !reply.trim()) throw new Error('Missing or failed debrief answer');
  return reply;
}

/**
 * Checks an earlier task's interview before a resumed run can skip it.
 * @throws {Error} If either file is missing, mismatched or records a failed interview.
 * @example await assertRecordedDebrief('1-plugin.debrief', id)
 */
export async function assertRecordedDebrief(file, id) {
  const events = await fs.readFile(file + '.jsonl', 'utf8');
  const reply = await fs.readFile(file + '.txt', 'utf8');
  if (debriefAnswer(events, id).trim() !== reply.trim()) throw new Error('Saved debrief does not match the session reply');
}

/**
 * The debrief message: answer key with the evidence locations and recorded search phrasings,
 * the verdict per question, the failed and repeated calls, then the questions to the agent.
 */
export function debriefPrompt({ questionFile, grade, calls, rounds }) {
  const verdicts = new Map(grade.questions.map(q => [q.id, q]));
  const key = questionFile.questions.map(question => {
    const verdict = verdicts.get(question.id);
    const lines = [`${question.id}: ${question.ask}`, `  Your result: ${STATUS[verdict?.status] ?? verdict?.status ?? 'not graded'}`];
    if (question.kind === 'negative') lines.push('  Key: the documents do not answer this.');
    else {
      lines.push(`  Key: ${question.answer}`);
      for (const evidence of question.expected ?? []) lines.push(`  Evidence: ${evidence.source}: ${evidence.phrase}`);
      if (question.queries?.length) lines.push(`  Phrasings that find it: ${question.queries.map(query => JSON.stringify(query)).join(', ')}`);
    }
    return lines.join('\n');
  }).join('\n\n');
  const seen = new Map();
  const log = calls.map((call, i) => {
    const repeat = seen.has(call.input) ? ` (repeats call ${seen.get(call.input)})` : '';
    if (!seen.has(call.input)) seen.set(call.input, i + 1);
    const outcome = call.chars === undefined ? 'No completion recorded' : call.failed ? `FAILED: ${call.error}` : `${call.chars} characters returned`;
    return `${i + 1}. ${call.tool}: ${call.input.slice(0, 600)}\n   ${outcome}${repeat}`;
  }).join('\n');
  return `The task is over and your answer is recorded; nothing you do now changes the measured result. This is a debrief to improve Doktimoi, the search tool you used. Do not run any more commands; answer from what you remember and what is below.

You used ${rounds ?? 'several'} model rounds and ${calls.length} tool calls. Fewer rounds with the same accuracy is the goal: each round re-sends the whole conversation.

## Answer key and your result per question

${key}

## Your tool calls

${log}

## Questions

1. For each failed, repeated or extra call, and each question not found: what did you expect, and what led you there (SKILL.md, a reference file, a hint or error in the output, your own habit)?
2. What would have let you answer everything in fewer rounds? Name concrete wording to change in SKILL.md, the error messages or the output, or a request shape the tool should accept.
3. Which parts of the instructions or output did you not need?
4. Is any key or checker verdict above wrong?

Answer in at most 400 words, as a numbered list.`;
}

/** Prints every debrief found under the given folders, one after another, with its run name. */
async function main() {
  const folders = process.argv.slice(2);
  if (!folders.length) throw new Error('Usage: node benchmarks/debrief.mjs DIR...');
  for (const folder of folders) {
    for (const name of (await fs.readdir(folder)).filter(file => file.endsWith('.debrief.txt')).sort()) {
      console.log(`## ${path.join(folder, name)}\n\n${(await fs.readFile(path.join(folder, name), 'utf8')).trim()}\n`);
    }
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
