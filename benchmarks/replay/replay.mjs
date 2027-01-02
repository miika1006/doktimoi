#!/usr/bin/env node
/**
 * Free test bench: what would a change have shown the agents of recorded runs? It runs the product's
 * own code on their questions and answers, without an agent and without a paid model. See README.md.
 *
 * node benchmarks/replay/replay.mjs law|citations|misses|first|later|extra|reworded|unread [--runs FOLDER]... [--corpus NAME]...
 *   [--mode lexical|default|hybrid|auto]... [--titles N] [--cli PATH] [--work FOLDER] [--save FILE]
 */
import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createHash, randomUUID } from 'node:crypto';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { joinDashedAsks, parseBatch, passageQuestions } from '../../plugin/skills/doktimoi/scripts/requests.mjs';
import { verifyCorpus } from '../agent-benchmark.mjs';
import { answerCitations, corpusLines, countTokens, firstRetrievalRound, mapRoot, prepareCorpus, rangeChecks, recordedEvidence, runCalls, validateQuestionSet } from '../offline-metric.mjs';
import { citations as namedSources, gradeAnswer, loadCorpus, sections } from '../corpora/check-answers.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '..', '..');
const CORPORA = path.join(repo, 'benchmarks', 'corpora');
// The line numbers that Read, grep and an exact search print before a line.
const LINE_NUMBER = /^[^\S\n]*(?:[\w./\\: -]*?[:-])?\s*\d+(?:→|\t|:|-|: )/gm;
const WRONG = new Set(['false_absence', 'value_missing', 'missing']);

/**
 * Text as its words only, so that markup, line breaks and punctuation never hide a phrase.
 * @example words('**Ten** [seconds](a.md#b), not 5') // 'ten seconds not 5'
 */
export function words(text) {
  return String(text).toLowerCase().replace(/<[^>\n]{1,200}>/g, ' ').replace(/\]\([^)\s]*\)/g, ' ').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

/** Keeps the complete plan comparable with recordings that included a search suggestion. */
function comparableTask(text) {
  return text.replace(/\s+/g, ' ').replace('Use efficient selective searches and reads. ', '').trim();
}

/** Tells for each needed place of a question whether these tool outputs held its phrase. */
export function onScreen(question, outputs) {
  const shown = ` ${words(outputs.join('\n').replace(LINE_NUMBER, ' '))} `;
  return question.expected.map(({ phrase }) => shown.includes(` ${words(phrase)} `));
}

/**
 * The question sets of benchmarks/corpora whose needed places are known, and the conditions of the
 * planning task (plans.json), by the hash that recorded runs name their documents with.
 */
export async function questionSets(names) {
  const sets = [];
  const add = async (name, file, folder) => {
    if (!existsSync(file) || names?.length && !names.includes(name)) return;
    const set = JSON.parse(await fs.readFile(file, 'utf8'));
    if (folder && set.role !== 'heldout') return;
    if (set.sealed) { console.error(`left out, still sealed: ${name}`); return; }
    const documents = folder ?? path.join(repo, set.location);
    const manifest = createHash('sha256').update(JSON.stringify(JSON.parse(await fs.readFile(path.join(documents, 'sources.json'), 'utf8')))).digest('hex');
    // Runs of several tasks used the Kubernetes documents, so a plan is known by its task as well.
    const task = set.task && comparableTask(await fs.readFile(path.join(repo, set.task), 'utf8'));
    sets.push({ name, file, documents, manifest, task, set: validateQuestionSet(set, file), positives: set.questions.filter(q => q.kind === 'positive') });
  };
  for (const name of (await fs.readdir(CORPORA)).sort()) await add(name, path.join(CORPORA, name, 'questions.json'), path.join(CORPORA, name));
  await add('kubernetes', path.join(here, 'plans.json'));
  return sets;
}

/** Every folder below `folder` that holds a recorded benchmark, at most three levels down. */
async function runFolders(folder, depth = 0) {
  if (existsSync(path.join(folder, 'summary.json'))) return [folder];
  if (depth === 3) return [];
  const inside = (await fs.readdir(folder, { withFileTypes: true })).filter(entry => entry.isDirectory());
  return (await Promise.all(inside.map(entry => runFolders(path.join(folder, entry.name), depth + 1)))).flat().sort();
}

/**
 * The recorded Claude runs that answered a whole question set or wrote the plan, whatever tools they
 * had: their tool calls, the answer to each question, and whether it is wrong (judged by hand in
 * judged.json, otherwise by check-answers.mjs, which finds wrong values and false absences only).
 */
export async function recordedRuns(folders, sets) {
  const judged = JSON.parse(await fs.readFile(path.join(here, 'judged.json'), 'utf8'));
  const runs = [];
  for (const folder of (await Promise.all(folders.map(entry => runFolders(path.resolve(entry))))).flat()) {
    const summary = JSON.parse(await fs.readFile(path.join(folder, 'summary.json'), 'utf8'));
    const corpus = sets.find(({ manifest }) => manifest === summary.corpus?.manifestSha256);
    if (!corpus || !summary.claude) continue;
    corpus.sources ??= corpus.task ? [] : (await loadCorpus(corpus.documents)).sources;
    const ids = corpus.set.questions.map(q => q.id);
    for (const file of (await fs.readdir(folder)).filter(name => name.endsWith('.answer.md')).sort()) {
      const run = file.slice(0, -'.answer.md'.length);
      // Some recordings stayed on the machine that made them.
      if (!existsSync(path.join(folder, `${run}.events.jsonl`))) { console.error(`no recording: ${path.join(folder, run)}`); continue; }
      const text = await fs.readFile(path.join(folder, file), 'utf8'), parts = sections(text, ids);
      const prompt = await fs.readFile(path.join(folder, `${run}.prompt.txt`), 'utf8').catch(() => '');
      // Leaves out runs of another task on the same documents, such as a single question.
      if (corpus.task ? !comparableTask(prompt).includes(corpus.task) : parts.size < ids.length / 2) continue;
      const name = [...folder.split(path.sep).slice(-2), run].join('/');
      const byHand = judged.wrong[name];
      const status = new Map(gradeAnswer(text, corpus.set, corpus.sources).questions.map(q => [q.id, q.status]));
      const alarms = judged.falseAlarms[corpus.name] ?? [];
      runs.push({
        name, corpus, byHand: !!byHand, plan: !!corpus.task, text, file: path.join(folder, run), model: summary.model, effort: summary.reasoningEffort, tokens: summary.runs?.find(entry => `${entry.pair}-${entry.mode}` === run)?.totalTokens,
        calls: runCalls(await fs.readFile(path.join(folder, `${run}.events.jsonl`), 'utf8')),
        docs: /^The documentation corpus is in (.+?)\.?$/m.exec(prompt)?.[1],
        answers: new Map(corpus.task ? [] : corpus.positives.map(q => [q.id, {
          // The agent's words without the list of sources after them.
          text: (parts.get(q.id) ?? '').replace(/\s*\**(?:Sources?|Lähteet)\**:[\s\S]*$/i, '').trim(),
          wrong: byHand ? byHand.includes(q.id) : WRONG.has(status.get(q.id)) && !alarms.includes(q.id),
        }])),
      });
    }
  }
  return runs;
}

/**
 * Opens a question set's documents in the work folder with the measured code. The copy and its
 * index stay there, because vectors take minutes to make.
 */
export async function openCorpus(corpus, { cli, work, vectors }) {
  const folder = path.join(work, `${corpus.name}-${corpus.manifest.slice(0, 8)}`), root = path.join(folder, 'docs'), done = path.join(folder, 'complete');
  if (!existsSync(done)) {
    await fs.rm(folder, { recursive: true, force: true });
    const { questionErrors } = await prepareCorpus(corpus, root);
    if (questionErrors.length) throw new Error(`${corpus.name}: ${questionErrors.join('; ')}`);
    await fs.writeFile(done, '');
  }
  const [{ execute, openProject }, { proseRequest }] = await Promise.all([cli, path.join(path.dirname(cli), 'requests.mjs')].map(file => import(pathToFileURL(file).href)));
  const project = await openProject(root);
  // A version that cannot read one file answers from the others, as it does for a user.
  await project.sync({ verify: true, explicit: true }).catch(error => { if (!/healthy sources published/.test(error.message)) throw error; });
  if (vectors) await project.embed();
  return {
    root, project, close: () => project.close(),
    /** Runs one batch command line as the command does, in the given mode; returns what it prints. */
    async batch(args, mode) {
      const { values: given } = parseArgs({ args: joinDashedAsks(args), allowPositionals: true, options: {
        ask: { type: 'string', multiple: true }, requests: { type: 'string' }, path: { type: 'string', multiple: true }, exclude: { type: 'string', multiple: true },
        where: { type: 'string', multiple: true }, budget: { type: 'string' }, mode: { type: 'string' }, scope: { type: 'string' },
        verify: { type: 'boolean' }, metrics: { type: 'boolean' },
      } });
      const values = { ...given, mode: mode === 'default' ? undefined : mode };
      const { output, notices } = await execute(project, { command: 'batch', values, input: values.ask ? JSON.stringify(proseRequest(values)) : values.requests });
      if (mode !== 'lexical') notices.forEach(requireMeaning);
      return output;
    },
  };
}

/** Stops a measurement of the search by meaning that searched by words only, for example because the model did not load. */
function requireMeaning(notice) {
  if (/words only/.test(notice)) throw new Error(notice);
}

/**
 * Would the unread list have named the places a run never saw? Its statements are each question with
 * the run's own answer, or the run's plan. What the run had read comes from its recorded tool output.
 */
async function unread(runs, options) {
  const { remember, statementsOf } = await import(pathToFileURL(path.join(path.dirname(options.cli), 'unread.mjs')).href);
  const rows = [];
  for (const [corpus, list] of Map.groupBy(runs, run => run.corpus)) {
    const opened = await openCorpus(corpus, { ...options, vectors: options.modes.some(mode => mode !== 'lexical') }), texts = new Map();
    const holds = async (ref, phrase) => {
      // All of the passage: without a number of lines, read stops at 40 in a converted document.
      if (!texts.has(ref)) texts.set(ref, ` ${words((await opened.project.read(ref, 1, 10000, 6000)).text)} `);
      return texts.get(ref).includes(` ${words(phrase)} `);
    };
    try {
      for (const run of list) {
        const outputs = run.calls.map(call => call.output);
        // A plan that states the condition anyway knows it from another place.
        const open = corpus.positives.filter(question => !(run.plan && new RegExp(question.stated, 'i').test(run.text)));
        const missing = open.flatMap(question => onScreen(question, outputs).flatMap((shown, i) => shown ? [] : [{ question: question.id, phrase: question.expected[i].phrase }]));
        if (!missing.length) continue;
        const session = `replay ${run.name}`;
        await remember(opened.root, session, run.calls.map(call => call.doktimoi ? call.output : call.output.replace(LINE_NUMBER, '')).join('\n'), {});
        const statements = run.plan || options.draft ? statementsOf(run.text) : corpus.positives.map((q, i) => ({ label: String(i + 1), text: `${q.ask} ${run.answers.get(q.id).text}` }));
        for (const mode of options.modes) {
          const started = performance.now();
          const { output, titles, notice } = await opened.project.unread(statements, { session, mode: mode === 'default' ? undefined : mode, limit: 3, budget: 2000 });
          requireMeaning(notice);
          const row = { run: run.name, corpus: corpus.name, mode, ms: performance.now() - started, tokens: countTokens(output), titles: titles.length, output, places: [] };
          for (const { question, phrase } of missing) {
            const named = [];
            for (const title of titles) if (await holds(title.ref, phrase)) named.push(title);
            row.places.push({ question, phrase, named: named.length > 0, own: named.some(title => title.labels.includes(String(corpus.positives.findIndex(q => q.id === question) + 1))) });
          }
          rows.push(row);
        }
      }
    } finally { await opened.close(); }
  }
  const places = list => list.flatMap(row => row.places.map(place => place.named));
  const line = (name, list) => [name, new Set(list.map(row => row.run)).size, places(list.filter(row => row.mode === options.modes[0])).length,
    ...options.modes.flatMap(mode => { const own = list.filter(row => row.mode === mode); return [percent(places(own)), ...['titles', 'tokens', 'ms'].map(key => Math.round(mean(own.map(row => row[key]))))]; })];
  const groups = [...Map.groupBy(rows, row => row.corpus)];
  table(['places never on screen', 'runs', 'places', ...options.modes.flatMap(mode => [`named ${mode}`, 'titles', 'tokens', 'ms'])], [...groups.map(([name, list]) => line(name, list)), line('all', rows)]);
  return rows;
}

/** The first and last line of a phrase in a text, or nothing. */
export function linesOf(text, phrase) {
  const lines = text.split('\n'), wanted = ` ${words(phrase)} `, holds = (from, to) => ` ${words(lines.slice(from, to).join('\n'))} `.includes(wanted);
  for (let to = 1; to <= lines.length; to++) {
    let from = Math.max(0, to - 12);
    if (!holds(from, to)) continue;
    while (from + 1 < to && holds(from + 1, to)) from++;
    return [from + 1, to];
  }
}

/**
 * Checks answers by question against the recorded calls. A source without a line range remains ungraded.
 * @param {Map<string, string>} parts Answer sections by question.
 * @param {object[]} targets Expected source ranges by question and part.
 * @param {string[]} sources Files from the verified manifest.
 * @param {Function} lines Returns the original lines, or null for a converted file.
 * @param {object[]} calls Measured tool calls before the final answer.
 * @example const { expected, citations } = citationChecks(parts, targets, sources, lines, run.calls)
 */
export function citationChecks(parts, targets, sources, lines, calls) {
  const known = new Set(sources);
  const cited = [...parts].flatMap(([question, answer]) => {
    const { ranges, unresolved } = answerCitations(answer, known, source => lines(source)?.length ?? null);
    const found = ranges.map(range => ({ question, ...range }));
    for (const source of namedSources(answer, sources).cited) {
      if (!ranges.some(range => range.source === source)) found.push({ question, source });
    }
    if (unresolved) found.push({ question, unresolved });
    return found;
  });
  const screen = recordedEvidence(calls, known);
  const { round } = firstRetrievalRound(calls);
  const initial = recordedEvidence(round === null ? calls : calls.filter(call => call.round <= round), known);
  const firstChecks = rangeChecks(targets, initial, lines);
  const expected = rangeChecks(targets, screen, lines).map((target, i) => ({
    ...target, initial: firstChecks[i].status, cited: coversTarget(target, cited),
  }));
  return { expected, citations: rangeChecks(cited, screen, lines) };
}

/** Adjacent references within one answer can cover the same passage together. */
function coversTarget(target, cited) {
  if (!target.first) return null;
  let next = target.first;
  const matches = cited.filter(c => c.question === target.question && c.source === target.source);
  for (const { first, last } of matches.sort((a, b) => a.first - b.first)) {
    if (!first) return null;
    if (first > next) return false;
    next = Math.max(next, last + 1);
    if (next > target.last) return true;
  }
  return false;
}

/** Compares printed lines with the answer and each keyed passage, without grading an agent's claims. */
async function citations(runs) {
  const rows = [];
  for (const [corpus, group] of Map.groupBy(runs.filter(run => run.calls.some(call => call.doktimoi)), run => run.corpus)) {
    await verifyCorpus(corpus.documents, undefined, corpus.manifest);
    const known = new Set(corpus.sources), lines = corpusLines(path.join(corpus.documents, 'docs'), known);
    const targets = corpus.positives.flatMap(question => question.expected.map(({ source, phrase }, part) => {
      const raw = lines(source);
      const [first, last] = raw && linesOf(raw.join('\n'), phrase) || [];
      return { question: question.id, part, source, first, last };
    }));
    for (const run of group) {
      const parts = sections(run.text, corpus.set.questions.map(q => q.id));
      rows.push({ corpus: corpus.name, run: run.name, ...citationChecks(parts, targets, corpus.sources, lines, run.calls) });
    }
  }
  const states = ['full', 'partial', 'absent', 'unknown'];
  table(['recorded', 'runs', 'citations', ...states], [...Map.groupBy(rows, row => row.corpus)].map(([name, list]) => {
    const ranges = list.flatMap(row => row.citations);
    return [name, list.length, ranges.length, ...states.map(status => ranges.filter(range => range.status === status).length)];
  }));
  return rows;
}

/**
 * Where did the places stand that a run never saw, against the excerpts it did see? Text files only:
 * the line numbers of a converted document are not those of its text here. Runs without Doktimoi are
 * left out, because the output of other tools does not name the lines it shows.
 */
async function misses(all) {
  const runs = all.filter(run => run.calls.some(call => call.doktimoi)), rows = [], where = new Map();
  if (runs.length < all.length) console.log(`Left out, because they did not use Doktimoi: ${all.length - runs.length} runs`);
  for (const run of runs) {
    const outputs = run.calls.map(call => call.output), printed = outputs.join('\n');
    const ranges = text => [...text.matchAll(/([\w./-]+\.\w+):(\d+)-(\d+)/g)].map(([, source, from, to]) => ({ source, from: +from, to: +to }));
    const shown = ranges((printed.match(/^(?:E\d+ )?[\w./-]+\.\w+:\d+-\d+/gm) ?? []).join('\n')), hints = ranges((printed.match(/^Q\d+ .*$/gm) ?? []).join('\n'));
    for (const question of run.corpus.positives) for (const [i, seen] of onScreen(question, outputs).entries()) {
      const { source, phrase } = question.expected[i], key = `${run.corpus.name} ${source} ${phrase}`;
      if (!where.has(key)) where.set(key, linesOf(await fs.readFile(path.join(run.corpus.documents, 'docs', source), 'utf8').catch(() => ''), phrase));
      const at = where.get(key), own = shown.filter(range => range.source === source);
      const gap = at && Math.min(...own.map(({ from, to }) => to < at[0] ? at[0] - to : from > at[1] ? from - at[1] : 0));
      rows.push({ run: run.name, corpus: run.corpus.name, question: question.id, seen, hinted: !!at && hints.some(hint => hint.source === source && hint.from <= at[0] && hint.to >= at[1]),
        place: seen ? 'seen' : !at ? 'converted' : gap <= 15 ? 'near' : gap <= 60 ? 'further' : gap < Infinity ? 'same file' : 'other file' });
    }
  }
  const places = ['near', 'further', 'same file', 'other file', 'converted'];
  table(['places never on screen', 'runs', 'needed', 'unseen', '1-15 lines off', '16-60', 'same file', 'file not shown', 'converted', 'named by a hint'], [...[...Map.groupBy(rows, row => row.corpus)], ['all', rows]].map(([name, list]) => {
    const unseen = list.filter(row => !row.seen);
    return [name, new Set(list.map(row => row.run)).size, list.length, unseen.length, ...places.map(place => unseen.filter(row => row.place === place).length), unseen.filter(row => row.hinted).length];
  }));
  return rows;
}

/**
 * What if each batch had also printed, for every question, the best passages the run had not seen yet?
 * The run's own answers stay as they were. The cost is an upper limit: the added text counts again in
 * every later call, as if none of it saved a call.
 */
async function extra(runs, options) {
  const { remember } = await import(pathToFileURL(path.join(path.dirname(options.cli), 'unread.mjs')).href), rows = [];
  for (const [corpus, list] of Map.groupBy(runs, run => run.corpus)) {
    const opened = await openCorpus(corpus, { ...options, vectors: options.modes.some(mode => mode !== 'lexical') }), texts = new Map();
    const passage = async ref => texts.get(ref) ?? texts.set(ref, `${ref}\n${(await opened.project.read(ref, 1, 10000, 6000)).text}`).get(ref);
    try {
      for (const run of list) {
        const outputs = run.calls.map(call => call.output), before = corpus.positives.map(question => onScreen(question, outputs));
        for (const mode of options.modes) {
          // A new session each time: the work folder still remembers what an earlier measurement added.
          const session = `extra ${randomUUID()}`, added = [];
          let tokens = 0, resent = 0;
          for (const [i, call] of run.calls.entries()) {
            await remember(opened.root, session, call.doktimoi ? call.output : call.output.replace(LINE_NUMBER, ''), {});
            const asks = call.doktimoi?.command === 'batch' && !call.error ? call.doktimoi.args.filter((_, at, args) => args[at - 1] === '--ask') : [];
            if (!asks.length) continue;
            const { titles, notice } = await opened.project.unread(asks.map((text, at) => ({ label: String(at + 1), text })), { session, mode: mode === 'default' ? undefined : mode, limit: options.titles, budget: 60000 });
            requireMeaning(notice);
            const text = (await Promise.all(titles.map(({ ref }) => passage(ref)))).join('\n\n');
            if (!text) continue;
            const count = countTokens(text);
            added.push(text);
            tokens += count;
            resent += count * Math.max(1, run.calls.length - i);
            await remember(opened.root, session, text, {});
          }
          rows.push({ run: run.name, corpus: corpus.name, mode, used: run.tokens, tokens, resent,
            places: corpus.positives.flatMap((question, i) => onScreen(question, [...outputs, ...added]).flatMap((shown, at) => before[i][at] ? [] : [{ question: question.id, shown }])) });
        }
      }
    } finally { await opened.close(); }
  }
  table(['places never on screen', 'runs', 'places', 'tokens now', ...options.modes.flatMap(mode => [`shown ${mode}`, 'added', 'tokens then, at most'])], [...[...Map.groupBy(rows, row => row.corpus)], ['all', rows]].map(([name, list]) => {
    const of = mode => list.filter(row => row.mode === mode), [first] = options.modes, now = mean(of(first).map(row => row.used ?? 0));
    return [name, of(first).length, of(first).flatMap(row => row.places).length, Math.round(now), ...options.modes.flatMap(mode => [of(mode).flatMap(row => row.places).filter(({ shown }) => shown).length, Math.round(mean(of(mode).map(row => row.tokens))), Math.round(now + mean(of(mode).map(row => row.resent)))])];
  }));
  return rows;
}

/** Share of true values in percent, or a dash without any. */
const percent = list => list.length ? `${(100 * list.filter(Boolean).length / list.length).toFixed(1)}%` : '-';
const mean = list => list.reduce((sum, value) => sum + value, 0) / (list.length || 1);

/** Prints rows as aligned columns, the first one left-aligned. */
export function table(head, rows) {
  const all = [head, ...rows].map(row => row.map(String));
  const widths = head.map((_, column) => Math.max(...all.map(row => row[column].length)));
  for (const row of all) console.log(row.map((cell, column) => column ? cell.padStart(widths[column]) : cell.padEnd(widths[column])).join('  '));
}

/** Was everything needed on screen before the agent answered, and was the answer right? */
function law(runs) {
  const rows = runs.flatMap(run => run.corpus.positives.map(question => ({
    run: run.name, corpus: run.corpus.name, byHand: run.byHand, question: question.id, wrong: run.answers.get(question.id).wrong,
    seen: onScreen(question, run.calls.map(call => call.output)).every(Boolean),
  })));
  const line = (label, list) => {
    const [seen, missing] = [true, false].map(state => list.filter(row => row.seen === state));
    return [label, new Set(list.map(row => row.run)).size, seen.length, seen.filter(row => row.wrong).length, missing.length, missing.filter(row => row.wrong).length, percent(missing.map(row => row.wrong))];
  };
  table(['answers', 'runs', 'all seen', 'wrong', 'not all seen', 'wrong', 'share'], [
    ...[...Map.groupBy(rows, row => row.corpus)].map(([name, list]) => line(name, list)),
    line('judged by hand', rows.filter(row => row.byHand)), line('checked by script', rows.filter(row => !row.byHand)), line('all', rows)]);
  return rows;
}

/** The arguments of a recorded batch for the replayed folder, or nothing when it searched another one. */
export function replayed(run, opened, { doktimoi: { args, rootIndex } }) {
  const root = run.docs && mapRoot(args[rootIndex], run.docs, opened.root);
  const scope = root && path.relative(opened.root, root).split(path.sep).join('/');
  return root && [...args.filter((_, i) => i && i !== rootIndex), ...(scope ? ['--scope', scope] : [])];
}

/**
 * Preserves the scope of a recorded batch or read when rebuilding the session.
 * @example const request = askedOf(call, originalRoot, replayRoot)
 */
export function askedOf(call, from, to) {
  if (call.error || call.incomplete || !['batch', 'read'].includes(call.doktimoi?.command)) return undefined;
  const args = replayed({ docs: from }, { root: to }, call);
  return args ? askedIn(args) : undefined;
}

/**
 * Extracts the terms and filters used to select extra passages, including inline v1 requests.
 * @example askedIn(['--ask', 'refund', '--where', 'state=current'])
 */
export function askedIn(args) {
  const list = { type: 'string', multiple: true };
  const { values } = parseArgs({ args: joinDashedAsks(args), strict: false, options: {
    ask: list, path: list, exclude: list, where: list, scope: { type: 'string' }, requests: { type: 'string' },
  } });
  const questions = values.requests ? passageQuestions(parseBatch(values.requests)) : (values.ask ?? []).map(text => ({ text }));
  if (!questions) return;
  const options = { scope: values.scope, paths: values.path, exclude: values.exclude };
  if (values.where) options.where = values.where;
  return { questions, options };
}

/**
 * How many of the needed places not yet on screen would each later batch of one to four questions
 * show? Agents ask those for what the first answer lacked, and each question has room for more.
 */
async function later(runs, options) {
  const rows = [];
  for (const [corpus, list] of Map.groupBy(runs, run => run.corpus)) {
    const opened = await openCorpus(corpus, { ...options, vectors: options.modes.some(mode => mode !== 'lexical') });
    try {
      for (const run of list) {
        const first = new Set(firstRetrievalRound(run.calls).calls);
        for (const [i, call] of run.calls.entries()) {
          const asked = call.doktimoi?.command === 'batch' && !call.error && !first.has(call) ? call.doktimoi.args.filter(arg => arg === '--ask').length : 0;
          const args = asked >= 1 && asked <= 4 && replayed(run, opened, call);
          if (!args) continue;
          const before = run.calls.slice(0, i).map(({ output }) => output), open = corpus.positives.map(question => onScreen(question, before));
          for (const mode of options.modes) {
            const started = performance.now(), output = await opened.batch(args, mode);
            rows.push({ run: run.name, call: i, corpus: corpus.name, mode, ms: performance.now() - started, tokens: countTokens(output), outputs: [output],
              places: corpus.positives.map((question, k) => ({ question: question.id, shown: onScreen(question, [output]).filter((_, at) => !open[k][at]) })) });
          }
        }
      }
    } finally { await opened.close(); }
  }
  const [base, ...others] = options.modes, shown = list => list.flatMap(row => row.places.flatMap(place => place.shown));
  const line = (name, list) => {
    const of = mode => list.filter(row => row.mode === mode), words = shown(of(base)), tokens = mode => Math.round(mean(of(mode).map(row => row.tokens)));
    return [name, of(base).length, words.filter(Boolean).length, tokens(base), ...others.flatMap(mode => {
      const now = shown(of(mode));
      return [now.filter(Boolean).length, now.filter((value, i) => value && !words[i]).length, words.filter((value, i) => value && !now[i]).length, tokens(mode)];
    })];
  };
  table(['new places shown', 'calls', base, 'tokens', ...others.flatMap(mode => [mode, 'added', 'lost', 'tokens'])], [...[...Map.groupBy(rows, row => row.corpus)].map(([name, list]) => line(name, list)), line('all', rows)]);
  return rows;
}

/** What would the first answer of each run show now, in each mode, against what the agent saw then? */
async function first(runs, options) {
  const rows = [], skipped = [];
  for (const [corpus, list] of Map.groupBy(runs, run => run.corpus)) {
    const opened = await openCorpus(corpus, { ...options, vectors: options.modes.some(mode => mode !== 'lexical') });
    try {
      for (const run of list) {
        const calls = firstRetrievalRound(run.calls).calls.filter(call => call.doktimoi.command === 'batch' && !call.error);
        const mapped = calls.map(call => replayed(run, opened, call));
        if (!calls.length || !mapped.every(Boolean)) { skipped.push(run.name); continue; }
        const record = (mode, outputs, ms) => rows.push({ run: run.name, corpus: corpus.name, mode, ms, tokens: outputs.reduce((sum, output) => sum + countTokens(output), 0),
          places: corpus.positives.map(question => ({ question: question.id, shown: onScreen(question, outputs) })), outputs });
        record('recorded', calls.map(call => call.output));
        for (const mode of options.modes) {
          const started = performance.now(), outputs = [];
          for (const args of mapped) outputs.push(await opened.batch(args, mode));
          record(mode, outputs, performance.now() - started);
        }
      }
    } finally { await opened.close(); }
  }
  report(rows, ['recorded', ...options.modes]);
  if (skipped.length) console.log(`Not replayed, because the first answer was no batch: ${skipped.length} runs`);
  return rows;
}

/** One question per call: those of reworded.json as the documents word them and in other words, and all other questions as written. */
async function reworded(sets, options) {
  const { questions } = JSON.parse(await fs.readFile(path.join(here, 'reworded.json'), 'utf8')), rows = [];
  for (const corpus of sets) {
    if (corpus.task) continue;
    const opened = await openCorpus(corpus, { ...options, vectors: options.modes.some(mode => mode !== 'lexical') });
    try {
      const wordings = ({ id, ask }) => questions[id] ? [['as written', ask], ['other words', questions[id]]] : [['other questions', ask]];
      for (const question of corpus.positives) for (const [wording, ask] of wordings(question)) for (const mode of options.modes) {
        const started = performance.now(), output = await opened.batch(['--ask', ask], mode);
        rows.push({ run: `${corpus.name} ${question.id}`, corpus: wording, documents: corpus.name, mode, ms: performance.now() - started, tokens: countTokens(output), places: [{ question: question.id, shown: onScreen(question, [output]) }], outputs: [output] });
      }
    } finally { await opened.close(); }
  }
  report(rows, options.modes);
  return rows;
}

/** Needed places shown and tokens per call, by documents (or wording) and mode. */
function report(rows, modes) {
  const places = list => list.flatMap(row => row.places.flatMap(place => place.shown));
  const groups = [...Map.groupBy(rows, row => row.corpus)];
  table(['needed places shown', 'calls', ...modes.map(mode => mode), ...modes.map(mode => `tokens ${mode}`), ...modes.filter(mode => mode !== 'recorded').map(mode => `ms ${mode}`)], [
    ...groups.map(([name, list]) => [name, new Set(list.map(row => row.run)).size,
      ...modes.map(mode => percent(places(list.filter(row => row.mode === mode)))),
      ...modes.map(mode => Math.round(mean(list.filter(row => row.mode === mode).map(row => row.tokens)))),
      ...modes.filter(mode => mode !== 'recorded').map(mode => Math.round(mean(list.filter(row => row.mode === mode).map(row => row.ms))))]),
    ['mean', '', ...modes.map(mode => `${mean(groups.map(([, list]) => 100 * mean(places(list.filter(row => row.mode === mode)).map(Number)))).toFixed(1)}%`),
      ...modes.map(mode => Math.round(mean(groups.map(([, list]) => mean(list.filter(row => row.mode === mode).map(row => row.tokens)))))), ...modes.filter(mode => mode !== 'recorded').map(() => '')]]);
}

async function main() {
  const { values, positionals: [test] } = parseArgs({ allowPositionals: true, options: {
    runs: { type: 'string', multiple: true, default: [path.join(repo, 'benchmarks', 'claude')] }, corpus: { type: 'string', multiple: true },
    mode: { type: 'string', multiple: true, default: ['lexical'] }, cli: { type: 'string', default: path.join(repo, 'plugin', 'skills', 'doktimoi', 'scripts', 'doktimoi.mjs') },
    draft: { type: 'boolean' }, titles: { type: 'string', default: '2' }, work: { type: 'string', default: path.join(os.tmpdir(), 'doktimoi-replay') }, save: { type: 'string' },
  } });
  const answered = async () => (await recordedRuns(values.runs, sets)).filter(run => !run.plan);
  const tests = {
    citations: async () => citations(await answered()),
    law: async () => law(await answered()), misses: async () => misses(await recordedRuns(values.runs, sets)), extra: async () => extra(await recordedRuns(values.runs, sets), options), first: async () => first(await answered(), options), later: async () => later(await answered(), options),
    reworded: () => reworded(sets, options), unread: async () => unread(await recordedRuns(values.runs, sets), options),
  };
  if (!Object.hasOwn(tests, test ?? '')) throw new Error(`Name one test: ${Object.keys(tests).join(', ')}`);
  const sets = await questionSets(values.corpus);
  const options = { modes: values.mode, draft: values.draft, titles: Number(values.titles), cli: path.resolve(values.cli), work: path.resolve(values.work) };
  const rows = await tests[test]();
  if (values.save) await fs.writeFile(values.save, `${JSON.stringify(rows)}\n`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(error); process.exitCode = 1; });
}
