// After a measured Claude run: resume the agent's session once, show it the answer key, the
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
 * The tool calls of a Claude stream-json transcript with their outcome: the command (or tool
 * input), whether it failed, the size of its result and, for a failure, the error's first lines.
 */
export function transcriptCalls(raw) {
  const calls = [], byId = new Map();
  for (const line of raw.split('\n')) {
    if (!line.trim()) continue;
    let event;
    try { event = JSON.parse(line); } catch { continue; }
    const content = Array.isArray(event.message?.content) ? event.message.content : [];
    if (event.type === 'assistant') for (const part of content) {
      if (part.type !== 'tool_use') continue;
      const call = { tool: part.name, input: part.input?.command ?? JSON.stringify(part.input ?? {}), chars: 0, failed: false };
      calls.push(call);
      byId.set(part.id, call);
    }
    if (event.type === 'user') for (const part of content) {
      if (part.type !== 'tool_result' || !byId.has(part.tool_use_id)) continue;
      const text = typeof part.content === 'string' ? part.content : JSON.stringify(part.content ?? '');
      const call = byId.get(part.tool_use_id);
      call.chars = text.length;
      call.failed = part.is_error === true || /^Exit code [1-9]/.test(text);
      if (call.failed) call.error = text.split('\n').slice(0, 3).join(' ').slice(0, 400);
    }
  }
  return calls;
}

/** The session id of a Claude stream-json transcript, for --resume. */
export function sessionId(raw) {
  for (const line of raw.split('\n')) {
    try {
      const event = JSON.parse(line);
      if (event.type === 'system' && event.subtype === 'init' && event.session_id) return event.session_id;
    } catch { /* not an event line */ }
  }
  return null;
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
    const outcome = call.failed ? `FAILED: ${call.error}` : `${call.chars} characters returned`;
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
