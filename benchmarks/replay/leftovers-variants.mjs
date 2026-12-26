#!/usr/bin/env node
/**
 * Free test for new ways to choose the leftovers of a session: plays recorded runs once per variant and counts the
 * needed places they never saw that a variant would have shown. It chooses by itself, close to the product but
 * not the same; confirm a winner with leftovers.mjs, which runs the product's code.
 *
 *   node benchmarks/replay/leftovers-variants.mjs --corpus NAME --runs FOLDER... --variants JSON [--never] [--work FOLDER] [--save FILE]
 *   node benchmarks/replay/leftovers-variants.mjs --corpus go-docs --runs benchmarks/claude/go-docs-2026-12-22-linux/plugin \
 *     --variants '{"now":{},"before":{"room":6000,"density":true},"near":{"near":0.5}}'
 *
 * A variant sets any of: `room` tokens a call; `density` true to prefer the most chance for a passage's size; `sharp` how fast the
 * chance falls with the score's share of the best; `section` how much the score of a passage's section counts; `near` the share
 * of a shown passage's chance lent to the passages beside it; `split` the share of the room chosen without `near`; `cover`
 * how much a question's need falls with every likely passage shown (1 is all); `partly` counts a passage as unread up to this shown share, in place of the product's own rule;
 * `least` the worth (a passage's chances over all questions) below which nothing more is printed; `mass` stops when the printed passages hold that
 * share of the worth of all unread ones; `again` the room of a call when nothing was asked since the last printed passages; `rank` the part of a question's chance divided by rank (1, 1/2, 1/3 ...)
 * instead of by score; `turn` puts each question's best passages, down to that rank, before the rest and exempts them from `least`; `follow` the share of a passage's chance lent to the footnotes and sections it points to (0.25 as in the product, 0 is off).
 *
 * A place counts once however many runs missed it: ten runs that miss the same place say one thing, not ten.
 */
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { passagesOf } from '../../plugin/skills/doktimoi/scripts/leftovers.mjs';
import { referenceFinder } from '../../plugin/skills/doktimoi/scripts/references.mjs';
import { openIndex } from '../../plugin/skills/doktimoi/scripts/store.mjs';
import { remember, seenBy } from '../../plugin/skills/doktimoi/scripts/unread.mjs';
import { countTokens } from '../offline-metric.mjs';
import { openCorpus, questionSets, recordedRuns, replayed, table, words } from './replay.mjs';

const CLI = fileURLToPath(new URL('../../plugin/skills/doktimoi/scripts/doktimoi.mjs', import.meta.url));
const LINE_NUMBER = /^[^\S\n]*(?:[\w./\\: -]*?[:-])?\s*\d+(?:→|\t|:|-|: )/gm;
// As in the product (leftovers.mjs). The reference and labels of a passage take about 25 tokens and 60 bytes.
const SHARPNESS = 8, NOTHING = 0.4, RANKED = 100, KEPT = 40, ROOM = 5000, LEAD_TOKENS = 20, SHOWN_BYTES = 29400;
const flat = text => ` ${words(text)} `;

/** Every passage of an index, with its neighbours in the same section. */
function passagesIn(index) {
  const bodies = new Map(), headings = new Map(), all = new Map(), chunks = new Map(), sources = new Map();
  for (const [source, file] of Object.entries(JSON.parse(index.manifest()).files)) {
    chunks.set(source, file.chunks);
    for (const { id, heading } of file.chunks ?? []) { sources.set(id, source); headings.set(id, heading); }
  }
  const linesOf = chunk => {
    if (!bodies.has(chunk)) { const body = index.body(chunk); bodies.set(chunk, body.slice(body.indexOf('\n\n') + 2).split('\n')); }
    return bodies.get(chunk);
  };
  const entryOf = (chunk, first, last) => {
    const lines = linesOf(chunk).slice(first, last + 1), text = lines.join('\n');
    return { chunk, first, last, lines: lines.map(flat).filter(line => line.trim()), flat: flat(text), bytes: Buffer.byteLength(text) + 60, text, heading: headings.get(chunk) };
  };
  for (const { chunk, first, last } of index.db.prepare('SELECT c.name AS chunk, p.first, p.last FROM passages p JOIN chunks c ON c.id = p.chunk ORDER BY p.id').all()) {
    all.set(`${chunk}:${first}`, entryOf(chunk, first, last));
  }
  for (const list of Map.groupBy(all.values(), entry => entry.chunk).values()) {
    list.sort((a, b) => a.first - b.first).forEach((entry, i) => { entry.beside = [list[i - 1], list[i + 1]].filter(Boolean); });
  }
  const notes = new Map(), find = referenceFinder({ chunksOf: source => chunks.get(source), linesOf, opening: lines => passagesOf(lines)[0] });
  /** What an entry points to; a note is not a passage of the index, so it gets an entry of its own. */
  all.pointedTo = entry => entry.points ??= find(sources.get(entry.chunk), entry.chunk, entry.text).map(({ chunk, first, last }) => {
    const passage = all.get(`${chunk}:${first}`), key = `${chunk}:${first}-${last}`;
    return passage?.last === last ? passage : notes.get(key) ?? notes.set(key, { ...entryOf(chunk, first, last), beside: [] }).get(key);
  });
  return all;
}

/** The chances of a question's passages; `section` adds that share of the mean score of the section's three best passages. */
function chances(rows, all, section, follow, sharp, rank = 0) {
  if (section) {
    const best = new Map();
    for (const { chunk, score } of rows) if ((best.get(chunk) ?? best.set(chunk, []).get(chunk)).length < 3) best.get(chunk).push(score);
    rows = rows.map(row => { const list = best.get(row.chunk); return { ...row, score: row.score + section * list.reduce((a, b) => a + b, 0) / list.length }; }).sort((a, b) => b.score - a.score);
  }
  const top = rows.slice(0, RANKED), weights = top.map(({ score }) => Math.exp(sharp * (score / top[0].score - 1)));
  const sum = weights.reduce((a, b) => a + b, top.length ? Math.exp(sharp * (NOTHING / top[0].score - 1)) : 0);
  // The share for the case that nothing answers the question stays out of the division by rank.
  const some = weights.reduce((a, b) => a + b, 0) / sum, ranks = top.reduce((total, _, i) => total + 1 / (i + 1), 0);
  const list = top.slice(0, KEPT).map(({ chunk, first }, i) => [all.get(`${chunk}:${first}`), (1 - rank) * weights[i] / sum + rank * some / (i + 1) / ranks]), lent = new Map();
  if (follow) for (const [entry, chance] of list) for (const other of all.pointedTo(entry)) if (!lent.has(other)) lent.set(other, follow * chance);
  return [...list, ...lent];
}

/** The part of a passage that the given texts already show. */
const shareIn = (entry, shown) => { let got = 0, length = 0; for (const line of entry.lines) { length += line.length; if (shown.some(text => text.includes(line))) got += line.length; } return length ? got / length : 1; };

/** Gives an empty record of what a session was shown each time it is called, with the product's own rule for what is unread. */
async function records() {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-variants-'));
  try {
    await fs.mkdir(path.join(root, '.doktimoi'));
    // The product knows a session only once something was shown to it.
    await remember(root, 'played', 'nothing yet', {});
    return { next: () => seenBy(root, 'played'), remove: () => fs.rm(root, { recursive: true, force: true }) };
  } catch (error) { await fs.rm(root, { recursive: true, force: true }); throw error; }
}

function play(calls, { room: size = ROOM, section = 0, near = 0, split = 0, cover = 0, partly, follow = 0.25, density = false, sharp = SHARPNESS, least = 0, mass = 1, again = size, rank = 0, turn = 0 }, { all, ranked, seen }) {
  const texts = [], asked = [], added = [];
  let tokens = 0, resent = 0, first = true, asks = 0, answered = -1;
  const cost = entry => entry.tokens ??= countTokens(entry.text) + 25;
  for (const [at, call] of calls.entries()) {
    texts.push(call.text);
    seen.show(call.raw);
    for (const ask of call.asks) { asked.push(chances(ranked(ask), all, section, follow, sharp, rank)); asks++; }
    if (!call.follows) continue;
    if (first) { first = !call.asks.length; continue; }
    const shares = new Map(), out = [], need = new Map(asked.map(question => [question, 1]));
    const share = entry => { if (!shares.has(entry)) shares.set(entry, shareIn(entry, texts)); return shares.get(entry); };
    const unread = entry => partly === undefined ? seen.isUnread(entry) : share(entry) <= partly;
    if (cover) for (const question of asked) for (const [entry, chance] of question) if (!unread(entry)) need.set(question, need.get(question) * (1 - cover * chance));
    let room = (asks === answered ? again : size) - LEAD_TOKENS, bytes = SHOWN_BYTES - call.printed;
    const pick = (lend, keep) => {
      const pool = new Map(), add = (entry, question, chance) => { if (unread(entry)) (pool.get(entry) ?? pool.set(entry, []).get(entry)).push([question, chance]); };
      for (const question of asked) for (const [entry, chance] of question) {
        add(entry, question, chance);
        if (lend && share(entry) > 0.3) for (const other of entry.beside) add(other, question, lend * chance);
      }
      const rate = ([entry, list]) => list.reduce((sum, [question, chance]) => sum + chance * need.get(question), 0) * (partly > 0.5 ? 1 - share(entry) : 1) / (density ? cost(entry) : 1);
      const early = new Set(turn ? asked.flatMap(list => [...list].slice(0, turn).map(([entry]) => entry)) : []);
      const items = [...pool].map(item => [item, rate(item)]).sort((a, b) => early.has(b[0][0]) - early.has(a[0][0]) || b[1] - a[1]);
      const enough = mass * items.reduce((sum, [, worth]) => sum + worth, 0);
      let held = 0;
      while (items.length && held < enough) {
        // The worth of the rest only falls as questions are covered, so only the first needs counting again.
        while (cover && items.length > 1) {
          const now = rate(items[0][0]);
          if (now >= items[1][1]) break;
          const [item] = items.shift(), place = items.findIndex(([, worth]) => worth <= now);
          items.splice(place < 0 ? items.length : place, 0, [item, now]);
        }
        const [[entry, list], worth] = items.shift();
        if (worth < least && !early.has(entry)) break;
        if (cost(entry) > room - keep || entry.bytes > bytes || (partly === undefined ? !seen.isUnread(entry) : shareIn(entry, out) > 0.5)) continue;
        room -= cost(entry);
        bytes -= entry.bytes;
        seen.show(entry.text);
        out.push(entry.flat);
        held += worth;
        tokens += cost(entry);
        resent += cost(entry) * Math.max(1, calls.length - at);
        if (cover) for (const [question, chance] of list) need.set(question, need.get(question) * (1 - cover * Math.min(1, chance)));
      }
    };
    if (split) pick(0, Math.round(split * room));
    pick(near, 0);
    if (out.length) { answered = asks; texts.push(out.join('')); added.push(...out); }
  }
  return { added, tokens, resent };
}

/**
 * The needed places that were never on screen in each run, with the rank of their passage: for the question of the test, the
 * best for any question the agent asked, and among the unread passages by worth ('-' when it is in no list).
 */
async function neverShown(corpus, played, all, ranked, fresh) {
  const rows = [];
  for (const { run, calls } of played) {
    const texts = calls.map(call => call.text), asks = calls.flatMap(call => call.asks), pool = new Map(), seen = await fresh();
    for (const { raw } of calls) seen.show(raw);
    for (const ask of asks) for (const [entry, chance] of chances(ranked(ask), all, 0, 0.25, SHARPNESS)) pool.set(entry, (pool.get(entry) ?? 0) + chance);
    const unread = [...pool].filter(([entry]) => seen.isUnread(entry)).sort((a, b) => b[1] - a[1]);
    for (const question of corpus.positives) for (const { phrase } of question.expected) {
      if (texts.some(text => text.includes(flat(phrase)))) continue;
      const holds = entry => entry?.flat.includes(flat(phrase)), rank = i => i < 0 ? '-' : i + 1;
      const rankFor = ask => ranked(ask).findIndex(({ chunk, first }) => holds(all.get(`${chunk}:${first}`)));
      const best = asks.map(rankFor).filter(i => i >= 0), at = unread.findIndex(([entry]) => holds(entry));
      rows.push([run.name, question.id, rank(rankFor(question.question ?? question.ask)), rank(best.length ? Math.min(...best) : -1), rank(at), at < 0 ? '-' : unread[at][1].toFixed(4), phrase.slice(0, 50)]);
    }
  }
  return rows;
}

async function main() {
  const { values } = parseArgs({ options: { corpus: { type: 'string' }, runs: { type: 'string', multiple: true }, variants: { type: 'string', default: '{"now":{}}' }, never: { type: 'boolean' }, save: { type: 'string' },
    work: { type: 'string', default: path.join(os.tmpdir(), 'doktimoi-leftovers') } } });
  if (!values.corpus || !values.runs) throw new Error('Give --corpus and --runs, see the top of leftovers-variants.mjs');
  const [corpus] = await questionSets([values.corpus]), runs = await recordedRuns(values.runs, [corpus]);
  const opened = await openCorpus(corpus, { cli: CLI, work: path.resolve(values.work) });
  const index = openIndex(path.join(opened.root, '.doktimoi', 'index.sqlite'), { create: false, readOnly: true });
  const all = passagesIn(index), rankings = new Map();
  const ranked = ask => { if (!rankings.has(ask)) rankings.set(ask, [...index.passages(ask, 400)]); return rankings.get(ask); };
  const played = runs.map(run => ({ run, calls: run.calls.map(call => {
    const command = call.doktimoi?.command, args = command === 'batch' && !call.error && replayed(run, opened, call);
    return { follows: !call.error && (command === 'read' || !!args), asks: args ? args.filter((_, i) => args[i - 1] === '--ask') : [], text: flat(call.output.replace(LINE_NUMBER, '')), raw: call.doktimoi ? call.output : call.output.replace(LINE_NUMBER, ''), printed: Buffer.byteLength(call.output) };
  }) }));
  const record = await records();
  if (values.never) {
    table(['run', 'question', 'its rank', 'best rank', 'unread rank', 'worth', 'place'], await neverShown(corpus, played, all, ranked, record.next));
    index.close();
    await record.remove();
    return opened.close();
  }
  const seen = (question, texts) => question.expected.map(({ phrase }) => texts.some(text => text.includes(flat(phrase))));
  let before;
  const rows = [], saved = [];
  for (const [name, variant] of Object.entries(JSON.parse(values.variants))) {
    const places = new Map();
    let tokens = 0, share = 0;
    for (const { run, calls } of played) {
      const result = play(calls, variant, { all, ranked, seen: await record.next() }), base = calls.map(call => call.text);
      tokens += result.tokens / played.length;
      share += result.resent / run.tokens / played.length;
      for (const question of corpus.positives) {
        const after = seen(question, [...base, ...result.added]);
        if (values.save) saved.push({ variant: name, run: run.name, id: question.id, after });
        seen(question, base).forEach((had, i) => { if (!had) { const key = `${question.id} ${i}`; places.set(key, [...places.get(key) ?? [], after[i]]); } });
      }
    }
    const rates = new Map([...places].map(([key, list]) => [key, list.filter(Boolean).length / list.length]));
    before ??= rates;
    const changed = sign => [...rates].filter(([key, rate]) => sign * (rate - before.get(key)) > 0.2).length;
    rows.push([name, played.length, rates.size, [...rates.values()].reduce((a, b) => a + b, 0).toFixed(2), changed(1), changed(-1), Math.round(tokens), `+${(100 * share).toFixed(1)}%`]);
  }
  table([values.corpus, 'runs', 'places', 'shown', 'more often than the first', 'less often', 'tokens added', 'run at most'], rows);
  if (values.save) await fs.writeFile(values.save, `${JSON.stringify(saved)}\n`);
  index.close();
  await record.remove();
  await opened.close();
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
