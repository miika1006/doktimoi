#!/usr/bin/env node
/**
 * Lets recorded runs go on from a chosen point with live tools, to compare versions of the plugin on the very
 * situation in which runs failed. Everything up to that point is the recording: the questions, the first answer, what the
 * session was shown. From there on the agent searches, reads and answers anew.
 *
 * node benchmarks/replay/continue.mjs --corpus FOLDER --version NAME=CHECKOUT... --output FOLDER --run RECORDING.events.jsonl...
 *   [--after first-batch|last|N] [--repeat N] [--add NAME=FILE]... [--go]
 *
 * CHECKOUT is a folder of this repository at any commit (git worktree), with its packages installed. The output has one folder
 * per version in the form of agent-benchmark.mjs, so replay.mjs and check-answers.mjs read it. Without --go it only
 * prepares one run per recording and version. --go uses the subscription.
 *
 * `--after last` cuts right before the answer, which the agent may still precede with more calls. `--add` adds the text of a file
 * to the skill's instructions of one version, as if the run had read it there.
 *
 * Runs that failed do better the second time by chance alone, so give the version they had as well, and runs that succeeded.
 */
import fs from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { runCalls } from '../offline-metric.mjs';
import { askedIn, replayed } from './replay.mjs';
import { endOfCall, rebuild } from './sessions.mjs';

// A session can only go on with a message. It must not say that anything was missing.
const GO_ON = 'Your session was interrupted here. Go on with the task where you left off, with the same tools and instructions.';

/** The number of the tool call that ends the recorded part: that of the first batch that gave an answer, or the given one. */
export function lastKept(calls, after) {
  if (after === 'last') return calls.length;
  if (after !== 'first-batch') {
    if (!/^[1-9]\d*$/.test(after)) throw new Error('--after takes first-batch, last or the number of a tool call');
    return Number(after);
  }
  const at = calls.findIndex(call => call.doktimoi?.command === 'batch' && !call.error);
  if (at < 0) throw new Error('This recording has no batch');
  return at + 1;
}

/** The recording up to the kept call, so that what follows can be added to it. `move`: the documents' folder then and now. */
export function keptEvents(raw, call, move) {
  // In JSON the backslashes of a Windows path are doubled.
  if (move) raw = raw.replaceAll(...move.map((folder, i) => { const text = JSON.stringify(folder).slice(1, -1); return i ? () => text : text; }));
  const events = raw.split('\n').filter(line => line.trim()).map(line => JSON.parse(line));
  const own = events.filter(event => (event.type === 'assistant' || event.type === 'user') && !event.parent_tool_use_id);
  return events.slice(0, events.indexOf(own[endOfCall(own, call) - 1]) + 1);
}

/** What a recorded batch or read asked, for the documents' folder `to`; undefined for another call or another folder. */
export function askedOf(call, from, to) {
  if (call.error || !['batch', 'read'].includes(call.doktimoi?.command)) return undefined;
  const args = replayed({ docs: from }, { root: to }, call);
  return args ? askedIn(call.doktimoi.command === 'batch' ? args : []) : undefined;
}

const run = (command, args, options, input) => new Promise((resolve, reject) => {
  const child = spawn(command, args, { ...options, stdio: ['pipe', 'pipe', 'pipe'] });
  let out = '', err = '';
  child.stdout.on('data', data => { out += data; });
  child.stderr.on('data', data => { err += data; });
  child.on('error', reject);
  child.on('close', code => resolve({ code, out, err }));
  child.stdin.end(input);
});

/** A workspace with the documents, the index of the measured version, the session, and what that session was shown and asked. */
async function prepare({ key, recording, corpus, checkout, after, addToSkill }) {
  const load = file => import(pathToFileURL(path.join(checkout, file)).href);
  const [{ copyCorpus, claudeArgs }, { openProject }] = await Promise.all(['benchmarks/agent-benchmark.mjs', 'plugin/skills/doktimoi/scripts/doktimoi.mjs'].map(load));
  // Versions before the unread list keep no record of a session.
  const memory = 'plugin/skills/doktimoi/scripts/unread.mjs', { remember } = existsSync(path.join(checkout, memory)) ? await load(memory) : {};
  // The same folder for every repeat: the model's cache then holds the recorded part, which makes a repeat much cheaper.
  const workspace = path.join(await fs.realpath(os.tmpdir()), `doktimoi-bench-continued-${key}`), docs = path.join(workspace, 'docs');
  // A series that was stopped, or a recording that cannot go on, leaves its folder behind.
  await fs.rm(workspace, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
  await fs.mkdir(workspace);
  await copyCorpus(docs, corpus);
  const raw = await fs.readFile(recording, 'utf8'), prompt = await fs.readFile(recording.replace(/\.events\.jsonl$/, '.prompt.txt'), 'utf8');
  const before = /^The documentation corpus is in (.+?)\.?$/m.exec(prompt)?.[1];
  if (!before) throw new Error(`${recording}: the prompt does not name the documents' folder`);
  const calls = runCalls(raw), call = lastKept(calls, after);
  const session = await rebuild(recording, workspace, { afterCall: call, move: [before, docs], addToSkill });
  const project = await openProject(docs);
  try {
    await project.sync({ verify: true, explicit: true });
    for (const recorded of calls.slice(0, call)) {
      const { doktimoi, output, error } = recorded, asked = askedOf(recorded, before, docs);
      if (!doktimoi || error) continue;
      // As the command does it: first the questions, then what was printed.
      if (asked) await project.leftovers?.(asked.questions, { ...asked.options, session: session.id, printed: output });
      await remember?.(docs, session.id, output, {});
    }
  } finally { await project.close(); }
  return { workspace, docs, session, prompt: prompt.replaceAll(before, () => docs), kept: keptEvents(raw, call, [before, docs]), call, claudeArgs };
}

async function main() {
  const { values } = parseArgs({ options: { corpus: { type: 'string' }, version: { type: 'string', multiple: true }, output: { type: 'string' }, run: { type: 'string', multiple: true },
    after: { type: 'string', default: 'first-batch' }, repeat: { type: 'string', default: '1' }, add: { type: 'string', multiple: true, default: [] }, go: { type: 'boolean' } } });
  if (!values.corpus || !values.version || !values.output || !values.run) throw new Error('Usage: node benchmarks/replay/continue.mjs --corpus FOLDER --version NAME=CHECKOUT... --output FOLDER --run RECORDING.events.jsonl... [--after first-batch|last|N] [--repeat N] [--add NAME=FILE]... [--go]');
  const output = path.resolve(values.output), documents = path.resolve(values.corpus);
  const pairs = list => list.map(entry => { const at = entry.indexOf('='); return [entry.slice(0, at), path.resolve(entry.slice(at + 1))]; });
  const added = new Map(await Promise.all(pairs(values.add).map(async ([name, file]) => [name, (await fs.readFile(file, 'utf8')).trim()])));
  const versions = pairs(values.version).map(([name, checkout]) => ({ name, checkout, addToSkill: added.get(name) }));
  const jobs = [];
  for (let repeat = 0; repeat < (values.go ? Number(values.repeat) : 1); repeat++) for (const [i, recording] of values.run.entries()) for (const version of versions) {
    jobs.push({ recording, version, pair: repeat * values.run.length + i + 1 });
  }
  const sources = values.run.map(file => path.relative(process.cwd(), file).split(path.sep).join('/'));
  let cost = 0;
  const queue = [...Map.groupBy(jobs, ({ recording, version }) => `${version.name} ${recording}`).values()];
  // Three at a time keeps clear of rate limits. A run that is already there is kept, so a stopped series goes on.
  await Promise.all([0, 1, 2].map(async () => {
    for (let list; (list = queue.shift());) for (const job of list) {
      const folder = path.join(output, job.version.name), base = path.join(folder, `${job.pair}-plugin`);
      if (existsSync(`${base}.run.json`)) continue;
      await fs.mkdir(folder, { recursive: true });
      const original = JSON.parse(await fs.readFile(path.join(path.dirname(job.recording), 'summary.json'), 'utf8'));
      const ready = await prepare({ ...job, key: createHash('sha256').update(`${path.resolve(job.recording)} ${job.version.name} ${output}`).digest('hex').slice(0, 8), corpus: documents, checkout: job.version.checkout, addToSkill: job.version.addToSkill, after: values.after });
      try {
        if (!values.go) { console.log(`${job.version.name}/${job.pair}: ready to go on after tool call ${ready.call} of ${job.recording}`); continue; }
        const args = [...ready.claudeArgs({ model: original.model, effort: original.reasoningEffort, debrief: true }, 'plugin', ready.docs), '--resume', ready.session.id];
        const { code, out, err } = await run('claude', args, { cwd: ready.workspace, env: { ...process.env, PATH: `${path.dirname(process.execPath)}${path.delimiter}${process.env.PATH}` } }, GO_ON);
        const events = out.split('\n').filter(Boolean).map(line => JSON.parse(line)), result = events.findLast(event => event.type === 'result');
        if (code || !result || result.is_error) throw new Error(`${job.version.name}/${job.pair}: claude ended with ${code}: ${String(result?.result ?? err).slice(0, 300)}`);
        const used = result.usage, price = result.total_cost_usd ?? 0;
        // Only the new part: the recorded part cost the same for every version.
        const entry = { pair: job.pair, mode: 'plugin', recording: path.relative(process.cwd(), job.recording).split(path.sep).join('/'), afterCall: ready.call,
          totalTokens: used.input_tokens + (used.cache_creation_input_tokens ?? 0) + (used.cache_read_input_tokens ?? 0) + used.output_tokens, costUsd: price, seconds: Math.round(result.duration_ms / 1000) };
        await fs.writeFile(`${base}.prompt.txt`, ready.prompt);
        await fs.writeFile(`${base}.events.jsonl`, [...ready.kept, ...events].map(event => JSON.stringify(event)).join('\n') + '\n');
        await fs.writeFile(`${base}.answer.md`, `${result.result.trim()}\n`);
        await fs.writeFile(`${base}.run.json`, `${JSON.stringify(entry)}\n`);
        cost += price;
        console.log(`${job.version.name}/${job.pair}: ${entry.totalTokens} tokens after the kept part, $${price.toFixed(3)}`);
      } finally { await fs.rm(ready.workspace, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }); }
    }
  }));
  if (!values.go) return console.log(`${values.run.length * versions.length * Number(values.repeat)} runs can go on. Add --go; that uses the subscription.`);
  for (const { name, addToSkill } of versions) {
    const folder = path.join(output, name), files = (await fs.readdir(folder)).filter(file => file.endsWith('.run.json'));
    const runs = (await Promise.all(files.map(async file => JSON.parse(await fs.readFile(path.join(folder, file), 'utf8'))))).sort((a, b) => a.pair - b.pair);
    const { model, reasoningEffort, claude, corpus } = JSON.parse(await fs.readFile(path.join(path.dirname(values.run[0]), 'summary.json'), 'utf8'));
    await fs.writeFile(path.join(folder, 'summary.json'), `${JSON.stringify({ about: 'Recorded runs that went on with live tools (benchmarks/replay/continue.mjs). Tokens and cost are those of the new part only.', model, reasoningEffort, claude, corpus, sources, addToSkill, runs }, null, 2)}\n`);
  }
  console.log(`List price: $${cost.toFixed(2)}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
