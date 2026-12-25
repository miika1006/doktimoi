#!/usr/bin/env node
/**
 * Asks the agents of recorded runs, in two rounds, why they left out something that stood on their
 * screen. Round 1 asks each one alone, those that stated it too. Round 2 shows each one what all the
 * others replied and asks again. The sessions are rebuilt from the recordings (sessions.mjs).
 *
 * node benchmarks/replay/why.mjs --corpus NAME --question ID --runs FOLDER... --output FOLDER [--note TEXT] [--go]
 *
 * Without --go it only lists the runs and writes round 1's questions. --go uses the subscription.
 */
import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { onScreen, questionSets, recordedRuns } from './replay.mjs';
import { rebuild } from './sessions.mjs';

const HEAD = 'The task is over and your answer is recorded; nothing you say changes its result. This is a debrief to improve the search tool and its instructions, not a judgement of you. Do not call any tool.';
// Agents readily invent a reason, so "I don't know" has to be a good answer.
const HONEST = 'Say "I don\'t know" where you cannot tell: an invented reason would mislead us. Refer to concrete things in this conversation.';

/** What a run did with one question: `call` is the first tool call whose output held all needed text, or 0. */
export function outcome(run, question) {
  const outputs = run.calls.map(({ output }) => output);
  const call = outputs.findIndex((_, i) => onScreen(question, outputs.slice(0, i + 1)).every(Boolean)) + 1;
  return { call, stated: question.stated ? new RegExp(question.stated, 'i').test(run.text) : !run.answers.get(question.id).wrong };
}

const factOf = (question, note) => [...question.expected.map(({ source, phrase }) => `"${phrase}" (${source})`), ...(note ? [note] : [])].join('\n');

/** Round 1's message. It tells what was missed and in which call it stood, and asks for the reason. */
export function firstPrompt(question, { call, stated }, note) {
  return stated
    ? `${HEAD}\n\nThe question was: ${question.ask}\nYour answer states this, which was on your screen after tool call ${call}:\n${factOf(question, note)}\n\nOther agents with the same text on screen left it out.\n\n1. What made you take it from that output into your answer? Had you looked for it, or did you come across it?\n2. When did you connect it with the question: when reading, or when writing?\n3. What in your searches, the output or the instructions helped, if anything?\n\n${HONEST} At most 200 words.`
    : `${HEAD}\n\nThe question was: ${question.ask}\nThis was on your screen after tool call ${call}, but your answer does not state it:\n${factOf(question, note)}\n\n1. Did you notice it when you read that output, or when you wrote the answer?\n2. Why is it not in the answer? If you think that the answer does cover it, quote the sentence.\n3. What would have made you state it: another place or form in the output, less text around it, another instruction, more room in the answer, something else?\n\n${HONEST} At most 200 words.`;
}

/** Round 2's message: all other replies, then what differs, which is least believable, and the one change to make. */
export function secondPrompt({ stated }, others) {
  const part = wanted => others.filter(other => other.stated === wanted).map((other, i) => `### Agent ${i + 1}\n\n${other.reply.trim()}`).join('\n\n') || '(none)';
  return `Here is what the other agents answered. All did the same task and all had the text on screen.\n\n## Agents that left it out\n\n${part(false)}\n\n## Agents that stated it\n\n${part(true)}\n\n## Questions to you\n\n${stated
    ? '1. You stated it, these others did not although they saw it. Having read their explanations, what did you do differently? Compare concrete steps: what you searched for, what you read, in which order, and what you had in mind.'
    : '1. Do the others\' explanations fit your case too? Which one fits best, and which do not? Correct your own first reply if you now see it differently.'}\n2. Which explanation here do you believe least, and why?\n3. If we could change exactly one thing in the search output or in the instructions, for any documents and any task, what would most likely make an agent state something like this? Give the exact wording or output, and say what it could make worse.\n\n${HONEST} At most 250 words.`;
}

/** Resumes one session with a message; resolves to the reply and what the session has cost so far. */
function resume(session, prompt, { model, effort }) {
  return new Promise((resolve, reject) => {
    const args = ['-p', '--output-format', 'json', ...(model ? ['--model', model] : []), ...(effort ? ['--effort', effort] : []), '--setting-sources', 'project', '--strict-mcp-config', '--max-turns', '1',
      '--disallowedTools', 'Bash', 'PowerShell', 'Edit', 'Write', 'Agent', 'WebSearch', 'WebFetch', 'Workflow', '--resume', session.id];
    const child = spawn('claude', args, { cwd: session.cwd, stdio: ['pipe', 'pipe', 'inherit'] });
    let out = '';
    child.stdout.on('data', data => { out += data; });
    child.on('error', reject);
    child.on('close', code => {
      try {
        const parsed = JSON.parse(out), result = Array.isArray(parsed) ? parsed.findLast(event => event.type === 'result') : parsed;
        if (code || result.is_error || !result.result) throw new Error(result.result);
        resolve({ reply: result.result, cost: result.total_cost_usd ?? 0 });
      } catch (error) { reject(new Error(`claude ended with ${code}: ${error.message}\n${out.slice(0, 500)}`)); }
    });
    child.stdin.end(prompt);
  });
}

async function main() {
  const { values } = parseArgs({ options: { corpus: { type: 'string' }, question: { type: 'string' }, runs: { type: 'string', multiple: true }, output: { type: 'string' }, note: { type: 'string' }, go: { type: 'boolean' } } });
  if (!values.corpus || !values.question || !values.runs || !values.output) throw new Error('Usage: node benchmarks/replay/why.mjs --corpus NAME --question ID --runs FOLDER... --output FOLDER [--note TEXT] [--go]');
  const [set] = await questionSets([values.corpus]), question = set?.positives.find(({ id }) => id === values.question);
  if (!question) throw new Error(`No question ${values.question} with needed places in ${values.corpus}`);
  const output = path.resolve(values.output), file = (run, round, kind) => path.join(output, `${run.label}.round${round}.${kind}`);
  await fs.mkdir(output, { recursive: true });
  const runs = (await recordedRuns(values.runs, [set])).map(run => ({ ...run, ...outcome(run, question), label: run.name.replace(/[^\w.-]+/g, '_') }));
  const asked = runs.filter(({ call }) => call);
  for (const run of runs) console.log(`${run.name}: ${run.call ? `on screen after call ${run.call}` : 'never on screen, so not asked'}, ${run.stated ? 'stated' : 'not stated'}`);
  for (const run of asked) await fs.writeFile(file(run, 1, 'prompt.txt'), firstPrompt(question, run, values.note));
  console.log(`${asked.length} of ${runs.length} runs had it on screen, ${asked.filter(({ stated }) => stated).length} of them stated it.`);
  if (!values.go) return console.log(`Round 1's questions are in ${output}. Add --go to ask them; ${2 * asked.length} messages use the subscription.`);
  let cost = 0;
  // Three at a time keeps clear of rate limits. A reply that is already there is kept, so a stopped series goes on.
  const each = async work => { const queue = [...asked]; await Promise.all([0, 1, 2].map(async () => { while (queue.length) await work(queue.shift()); })); };
  await each(async run => {
    const saved = path.join(output, `${run.label}.session.json`);
    if (existsSync(saved)) run.session = JSON.parse(await fs.readFile(saved, 'utf8'));
    else await fs.writeFile(saved, JSON.stringify(run.session = await rebuild(`${run.file}.events.jsonl`, path.join(output, 'folders', run.label))));
  });
  for (const round of [1, 2]) {
    await each(async run => {
      const target = file(run, round, 'txt');
      if (existsSync(target)) { run.reply = await fs.readFile(target, 'utf8'); return; }
      const prompt = round === 1 ? firstPrompt(question, run, values.note) : secondPrompt(run, asked.filter(other => other !== run).map(({ stated, first }) => ({ stated, reply: first })));
      await fs.writeFile(file(run, round, 'prompt.txt'), prompt);
      const answer = await resume(run.session, prompt, run);
      await fs.writeFile(target, `${answer.reply.trim()}\n`);
      run.reply = answer.reply;
      // Claude Code reports what the whole session has cost, so the last figure holds both rounds.
      cost += answer.cost - (run.cost ?? 0);
      run.cost = answer.cost;
      console.log(`Round ${round}, ${run.name}: done`);
    });
    if (round === 1) for (const run of asked) run.first = run.reply;
  }
  console.log(`Replies are in ${output}. List price: $${cost.toFixed(2)}.`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
