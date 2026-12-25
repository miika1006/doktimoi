#!/usr/bin/env node
/**
 * Asks the agents of recorded runs, in two rounds, about wrong answers that lacked a place their search
 * never showed. (why.mjs asks about text that was on screen and left out.) Round 1 asks each agent alone for the
 * cause and for ideas, and asks runs that found the same place later than the first batch how they did.
 * Round 2 gives everyone all replies and a list of proposed changes to judge.
 *
 * node benchmarks/replay/debrief.mjs --corpus NAME... --runs FOLDER... --output FOLDER [--found N] [--proposals FILE] [--go]
 *
 * Without --go it lists the cases and writes round 1's questions. Without --proposals it stops after round 1, so that the
 * list can be written from the replies. --go uses the subscription.
 */
import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { onScreen, questionSets, recordedRuns } from './replay.mjs';
import { rebuild, resume } from './sessions.mjs';

const HEAD = 'The task is over and your answer is recorded; nothing you say changes its result. This is a debrief to improve the search tool, not a judgement of you. Do not call any tool.';
// Agents readily invent a reason, so "I don't know" has to be a good answer.
const HONEST = 'Say "I don\'t know" where you cannot tell: an invented reason would mislead us. Refer to concrete calls and output of this conversation.';
const LEFTOVERS = 'Not shown to you before: ';

/**
 * What a run's wrong answers lacked, and which places it saw only after its first batch.
 * @returns {{ missed: { question: object, places: object[] }[], later: { question: object, places: object[], call: number }[] }}
 */
export function casesOf(run) {
  const outputs = run.calls.map(({ output }) => output), first = run.calls.findIndex(call => call.doktimoi?.command === 'batch' && !call.error) + 1;
  const missed = [], later = [];
  for (const question of run.corpus.positives) {
    const end = onScreen(question, outputs), start = onScreen(question, outputs.slice(0, first));
    if (run.answers.get(question.id).wrong) { if (!end.every(Boolean)) missed.push({ question, places: question.expected.filter((_, i) => !end[i]) }); continue; }
    if (first && end.every(Boolean) && !start.every(Boolean)) {
      const call = outputs.findIndex((_, i) => onScreen(question, outputs.slice(0, i + 1)).every(Boolean)) + 1;
      later.push({ question, places: question.expected.filter((_, i) => !start[i]), call });
    }
  }
  return { missed, later };
}

const places = list => list.map(({ source, phrase }) => `"${phrase}" (${source})`).join('\n');

/** Round 1's message: to a run with wrong answers about those, to another about the place it found late. */
export function firstPrompt({ missed, found, added }) {
  const about = added ? `\nFrom your second search on, outputs also held a part that begins "${LEFTOVERS.trim()}". Did you read it? Name what in it you used, and what was noise.` : '';
  return missed.length
    ? `${HEAD}\n\n${missed.map(({ question, places: lacking }) => `Your answer to ${question.id} is wrong or incomplete. The question was: ${question.ask}\nThe documents say, and it was never on your screen:\n${places(lacking)}`).join('\n\n')}\n\nFor each of these questions:\n1. When you wrote the answer, did you think that you had everything, or did you know that something could be missing? What in the output made you think so? Quote it.\n2. Did anything in the output point to the missing place, such as a read hint, a neighbouring line range or a reference? Why did you not follow it?\n3. What decided which questions you asked again about, and that you stopped when you did?${about}\n\nThen: which one or two changes in what the search shows, or in how it shows it, would have brought you this text, for any documents and any task? Say what each could make worse.\n\n${HONEST} At most 300 words.`
    : `${HEAD}\n\nThe question ${found.question.id} was: ${found.question.ask}\nYour answer is right. Your first batch did not show this, and after tool call ${found.call} it was on your screen:\n${places(found.places)}\n\nOther agents never saw it and answered wrong.\n\n1. How did you come to it: did you ask again, follow a hint, read on, or did it appear without your asking?\n2. If you went looking, what told you that something was missing?\n3. Which one or two changes in what the search shows would help the other agents to get there, for any documents and any task?${about}\n\n${HONEST} At most 200 words.`;
}

/** Round 2's message: everyone's replies, then the proposals to judge. */
export function secondPrompt(run, others, proposals) {
  const part = wrong => others.filter(other => !!other.missed.length === wrong).map((other, i) => `### Agent ${i + 1} (${other.corpus.name}, ${topic(other)})\n\n${other.reply.trim()}`).join('\n\n') || '(none)';
  return `Here is what the other agents answered. They searched other or the same documents with the same tool.\n\n## Agents whose answer lacked a place\n\n${part(true)}\n\n## Agents that found such a place\n\n${part(false)}\n\n## Proposed changes\n\n${proposals.trim()}\n\n## Questions to you\n\n1. Whose explanation fits your own case best, and which one do you believe least? Correct your first reply if you now see it differently.\n2. For each proposed change: would it have changed what you did in this conversation? Answer "yes", "no" or "don't know" with one concrete reason. Go through your own calls; do not judge whether it sounds good.\n3. Which one would you build first, and which one would you not build? What is missing from the list?\n\nEnd with one line in exactly this form, with your three best by number and the one you would not build:\nVOTE: 1st, 2nd, 3rd; NOT: n\n\n${HONEST} At most 350 words.`;
}

const topic = ({ missed, found }) => missed.length ? `missed ${missed.map(({ question }) => question.id).join(', ')}` : `found ${found.question.id}`;

/**
 * The runs to ask: all with a wrong answer that lacked a place, and for each such question up to `found` runs that found its place late.
 * Not those of the planning task, whose recordings do not tell what is wrong.
 */
export function choose(runs, found) {
  const all = runs.filter(({ plan }) => !plan).map(run => ({ ...run, ...casesOf(run), added: run.calls.some(({ output }) => output.includes(LEFTOVERS)), label: run.name.replace(/[^\w.-]+/g, '_') }));
  const failed = all.filter(({ missed }) => missed.length), chosen = new Set(failed);
  for (const id of new Set(failed.flatMap(({ missed }) => missed.map(({ question }) => question.id)))) {
    let left = found;
    for (const run of all) {
      const hit = run.later.find(({ question }) => question.id === id);
      if (left && hit && !chosen.has(run)) { run.found = hit; chosen.add(run); left--; }
    }
  }
  return [...chosen];
}

async function main() {
  const { values } = parseArgs({ options: { corpus: { type: 'string', multiple: true }, runs: { type: 'string', multiple: true }, output: { type: 'string' }, found: { type: 'string', default: '1' }, proposals: { type: 'string' }, go: { type: 'boolean' } } });
  if (!values.corpus || !values.runs || !values.output) throw new Error('Usage: node benchmarks/replay/debrief.mjs --corpus NAME... --runs FOLDER... --output FOLDER [--found N] [--proposals FILE] [--go]');
  const output = path.resolve(values.output), file = (run, round, kind) => path.join(output, `${run.label}.round${round}.${kind}`);
  await fs.mkdir(output, { recursive: true });
  const asked = choose(await recordedRuns(values.runs, await questionSets(values.corpus)), Number(values.found));
  for (const run of asked) {
    console.log(`${run.name}: ${topic(run)}`);
    await fs.writeFile(file(run, 1, 'prompt.txt'), firstPrompt(run));
  }
  if (!values.go) return console.log(`Round 1's questions to ${asked.length} runs are in ${output}. Add --go to ask them; that uses the subscription.`);
  let cost = 0;
  // Three at a time keeps clear of rate limits. A reply that is already there is kept, so a stopped series goes on.
  const each = async work => { const queue = [...asked]; await Promise.all([0, 1, 2].map(async () => { while (queue.length) await work(queue.shift()); })); };
  await each(async run => {
    const saved = path.join(output, `${run.label}.session.json`);
    if (existsSync(saved)) run.session = JSON.parse(await fs.readFile(saved, 'utf8'));
    else await fs.writeFile(saved, JSON.stringify(run.session = await rebuild(`${run.file}.events.jsonl`, path.join(output, 'folders', run.label))));
  });
  const proposals = values.proposals && await fs.readFile(values.proposals, 'utf8');
  for (const round of proposals ? [1, 2] : [1]) {
    await each(async run => {
      const target = file(run, round, 'txt');
      if (existsSync(target)) { run.last = await fs.readFile(target, 'utf8'); return; }
      const prompt = round === 1 ? firstPrompt(run) : secondPrompt(run, asked.filter(other => other !== run), proposals);
      await fs.writeFile(file(run, round, 'prompt.txt'), prompt);
      const { reply, result } = await resume(run.session, prompt, run);
      await fs.writeFile(target, `${reply.trim()}\n`);
      run.last = reply;
      // Claude Code reports what the whole session has cost, so the last figure holds both rounds.
      const price = result.total_cost_usd ?? 0;
      cost += price - (run.cost ?? 0);
      run.cost = price;
      console.log(`round ${round} ${run.label}: $${price.toFixed(3)}`);
    });
    for (const run of asked) run.reply ??= run.last;
  }
  console.log(`List price: $${cost.toFixed(2)}`);
  if (!proposals) return console.log('Read the replies, write the proposals as a numbered list, and start again with --proposals FILE for round 2.');
  const votes = new Map();
  for (const run of asked) {
    const [, best, not] = /VOTE:\s*([\d, a-z]+);\s*NOT:\s*(\d+)/i.exec(run.last) ?? [];
    [...best?.matchAll(/\d+(?!\s*(?:st|nd|rd))/g) ?? []].slice(0, 3).forEach(([n], i) => votes.set(n, { points: (votes.get(n)?.points ?? 0) + 3 - i, not: votes.get(n)?.not ?? 0 }));
    if (not) votes.set(not, { points: votes.get(not)?.points ?? 0, not: (votes.get(not)?.not ?? 0) + 1 });
  }
  for (const [n, { points, not }] of [...votes].sort((a, b) => b[1].points - a[1].points)) console.log(`proposal ${n}: ${points} points (3, 2, 1), would not build: ${not}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
