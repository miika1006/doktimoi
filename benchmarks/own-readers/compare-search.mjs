// Does changed text from the documents cost the search any of the places that answers need?
// Repeats the first calls of recorded runs with two versions of the product, without an agent.
//   DOKTIMOI_OCR=off node benchmarks/own-readers/compare-search.mjs <today's checkout> <changed checkout> [documents, such as word-fi ...]
//   node benchmarks/own-readers/compare-search.mjs --calls word-fi ...   writes first-calls.json anew from the recordings on this machine
// One replay says little: the questions of a call share their room, so any changed text moves a place or two in or out.
// Each call is therefore made nine times: as recorded, with its questions in four other orders, and with two thirds of them four times.
// Last, each question is asked alone, where nothing competes for the room.
// first-calls.json holds only what the agents asked: some recordings are not in Git, because they quote the documents at length.
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { countTokens, firstRetrievalRound } from '../offline-metric.mjs';
import { onScreen, openCorpus, questionSets, recordedRuns, replayed } from '../replay/replay.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const CALLS = path.join(here, 'first-calls.json');
// Outside the repository, because Doktimoi leaves out the files that Git ignores.
const WORK = path.join(os.tmpdir(), 'doktimoi-compare-search');
const [today, changed, ...names] = process.argv.slice(2);

if (today === '--calls') {
  const sets = await questionSets([changed, ...names]);
  const found = {};
  for (const run of await recordedRuns([path.join(here, '..', 'claude'), path.join(here, '..', 'codex')], sets)) {
    const first = firstRetrievalRound(run.calls).calls.filter(call => call.doktimoi.command === 'batch' && !call.error);
    const calls = first.map(call => replayed(run, { root: run.docs }, call));
    const list = (found[run.corpus.name] ??= []);
    if (calls.length && calls.every(Boolean) && !list.some(known => JSON.stringify(known) === JSON.stringify(calls))) list.push(calls);
  }
  const lists = Object.entries(found).map(([name, list]) => `${JSON.stringify(name)}: [\n${list.map(calls => JSON.stringify(calls)).join(',\n')}\n]`);
  await fs.writeFile(CALLS, `{\n${lists.join(',\n')}\n}\n`);
  process.exit();
}
if (!changed) throw new Error('Usage: compare-search.mjs <checkout> <changed checkout> [documents ...]');

/** Random numbers that are the same in every run (mulberry32). */
function random(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A recorded call as it was (0), with its questions in another order (1-4) or with two thirds of them (5-8). */
function variation(args, number, seed) {
  const asks = args.filter((_, i) => args[i - 1] === '--ask');
  if (!number || asks.length < 2) return args;
  const next = random(seed * 100 + number);
  const mixed = asks.map(ask => ({ ask, at: next() })).sort((a, b) => a.at - b.at);
  const others = args.filter((arg, i) => arg !== '--ask' && args[i - 1] !== '--ask');
  return [...others, ...mixed.slice(0, number > 4 ? Math.ceil((asks.length * 2) / 3) : undefined).flatMap(({ ask }) => ['--ask', ask])];
}

/** What one version shows of each question's needed places, and the tokens of its answers. */
async function measure(corpus, calls, checkout, work) {
  const cli = path.resolve(checkout, 'plugin', 'skills', 'doktimoi', 'scripts', 'doktimoi.mjs');
  const opened = await openCorpus(corpus, { cli, work });
  const shown = [];
  const tokens = [];
  const alone = [];
  for (const [n, call] of calls.entries()) {
    for (let number = 0; number < 9; number++) {
      const outputs = [];
      for (const args of call) outputs.push(await opened.batch(variation(args, number, n + 1), 'lexical'));
      shown.push(corpus.positives.map(question => onScreen(question, outputs)));
      tokens.push(outputs.reduce((sum, output) => sum + countTokens(output), 0));
    }
  }
  for (const question of corpus.positives) alone.push(onScreen(question, [await opened.batch(['--ask', question.ask], 'lexical')]));
  await opened.close();
  return { shown, tokens, alone };
}

const mean = list => list.reduce((sum, value) => sum + Number(value), 0) / list.length;
const share = places => (100 * mean(places.flat(2))).toFixed(1);
const signed = value => `${value < 0 ? '-' : '+'}${Math.abs(value).toFixed(1)}`;
const recorded = JSON.parse(await fs.readFile(CALLS, 'utf8'));
for (const corpus of await questionSets(names)) {
  const calls = recorded[corpus.name];
  if (!calls?.length) continue;
  const a = await measure(corpus, calls, today, path.join(WORK, 'today'));
  const b = await measure(corpus, calls, changed, path.join(WORK, 'changed'));
  // Calls of several runs ask the same things, so only the questions count as independent.
  const byQuestion = ({ shown }, q) => 100 * mean(shown.map(call => mean(call[q])));
  const change = corpus.positives.map(({ id }, q) => ({ id, by: byQuestion(b, q) - byQuestion(a, q) }));
  const next = random(1);
  const draw = () => mean(change.map(() => change[Math.floor(next() * change.length)].by));
  const draws = Array.from({ length: 4000 }, draw).sort((x, y) => x - y);
  const moved = change.filter(({ by }) => Math.abs(by) >= 5).sort((x, y) => x.by - y.by);
  console.log(
    [
      `${corpus.name}, ${calls.length} calls nine times: ${share(a.shown)}% -> ${share(b.shown)}% of the needed places`,
      `by question ${signed(mean(change.map(({ by }) => by)))} [${signed(draws[100])}, ${signed(draws[3899])}]`,
      `asked alone ${share(a.alone)}% -> ${share(b.alone)}%`,
      `tokens ${Math.round(mean(a.tokens))} -> ${Math.round(mean(b.tokens))}`,
      ...moved.map(({ id, by }) => `${id} ${signed(by)}`),
    ].join('; '),
  );
}
