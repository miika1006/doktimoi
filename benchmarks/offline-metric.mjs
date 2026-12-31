#!/usr/bin/env node
/**
 * Offline retrieval metric. Drives the doktimoi CLI as an agent does (build, then search, legacy
 * batch, v1 batch and exact mode per question) on fresh copies of the dev and held-out corpora and
 * measures what the agent would see: whether each expected phrase is visible in the output at the
 * default budget, the output's o200k tokens and the absence claims it makes. It also replays the
 * first retrieval round of recorded Claude Doktimoi-arm runs and reports how much of each final
 * answer's cited text that round already showed. The CLI is a black box, so the metric keeps
 * working across storage and output changes, and --cli measures another checkout.
 *
 * node benchmarks/offline-metric.mjs [--cli PATH] [--corpus NAME]... [--questions FILE]...
 *   [--paths search,batch-legacy,batch-v1,exact] [--runs DIR]... [--replay-exclude NAME]... [--no-replay]
 *   [--output FILE] [--outputs DIR] [--work DIR] [--keep]
 */
import fs from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { verifyCorpus, OFFLINE_REPLAY_FILE } from './agent-benchmark.mjs';
import { measuredEvents } from './debrief.mjs';
import { openIndex } from '../plugin/skills/doktimoi/scripts/store.mjs';
import { cleanMarkup } from '../plugin/skills/doktimoi/scripts/output.mjs';
import { guardMarkup } from '../plugin/skills/doktimoi/scripts/pack-retrieval.mjs';
import { joinInlineRanges, LINE_RANGES, lineRanges, normalize, sourceNames } from './citation-text.mjs';

export { normalize };

const repo = fileURLToPath(new URL('..', import.meta.url));
const require = createRequire(path.join(repo, 'plugin', 'skills', 'doktimoi', 'package.json'));
export const PATHS = ['search', 'batch-legacy', 'batch-v1', 'exact'];
const RETRIEVAL_COMMANDS = ['search', 'batch', 'read'];
const CLI_TIMEOUT_MS = 10 * 60 * 1000;
// Formats Doktimoi shows as their raw text, so a phrase can be checked against the file itself.
const RAW_TEXT = /\.(?:md|markdown|txt|text|rst|adoc|asciidoc)$/i;
// Formats whose raw bytes hold their words, for checking that a claimed-absent term really is absent.
const TEXT_SOURCE = /\.(?:md|markdown|txt|text|rst|adoc|asciidoc|csv|tsv|html?|ya?ml|json|svg|mmd|drawio|xml)$/i;
const sha256 = value => createHash('sha256').update(value).digest('hex');

let encoder;
/** o200k token count with the same tokenizer and options as doktimoi's own tokens(). */
export function countTokens(text) {
  encoder ??= require('tiktoken').get_encoding('o200k_base');
  return encoder.encode(text, [], []).length;
}

/**
 * Checks a question set in the shared format (benchmarks/corpora/<name>/questions.json) and
 * returns it; throws naming the file and question on the first problem. Unknown keys are allowed.
 */
export function validateQuestionSet(set, file = 'questions.json') {
  const fail = message => { throw new Error(`${file}: ${message}`); };
  const line = value => typeof value === 'string' && value.trim() !== '' && !/[\r\n]/.test(value);
  const relative = value => line(value) && !value.includes('\\') && !/^[a-z]:/i.test(value) && value.split('/').every(part => part && part !== '.' && part !== '..');
  if (!set || typeof set !== 'object' || Array.isArray(set)) fail('expected a JSON object');
  if (typeof set.corpus !== 'string' || !/^[a-z0-9][a-z0-9-]*$/.test(set.corpus)) fail('corpus must be a lowercase name');
  if (!['heldout', 'dev'].includes(set.role)) fail('role must be "heldout" or "dev"');
  if (!Array.isArray(set.languages) || !set.languages.length || !set.languages.every(line)) fail('languages must list language codes');
  if (typeof set.written !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(set.written)) fail('written must be YYYY-MM-DD');
  if (set.location !== undefined && !relative(set.location)) fail('location must be a repository-relative path');
  if (!Array.isArray(set.questions) || !set.questions.length) fail('questions must be a non-empty list');
  const ids = new Set();
  for (const [index, q] of set.questions.entries()) {
    const at = `question ${q?.id ?? index + 1}`;
    if (!q || typeof q !== 'object' || Array.isArray(q)) fail(`${at}: expected an object`);
    if (!line(q.id) || ids.has(q.id)) fail(`${at}: id must be a unique single-line string`);
    ids.add(q.id);
    if (typeof q.ask !== 'string' || !q.ask.trim() || [...q.ask].length > 512) fail(`${at}: ask must be 1–512 characters`);
    if (!line(q.lang)) fail(`${at}: lang is required`);
    if (!Array.isArray(q.queries) || q.queries.length < 1 || q.queries.length > 4 || !q.queries.every(line)) fail(`${at}: queries must hold 1–4 single-line strings`);
    if (q.exact !== undefined && !line(q.exact)) fail(`${at}: exact must be a single-line string`);
    if (!['positive', 'negative'].includes(q.kind)) fail(`${at}: kind must be "positive" or "negative"`);
    const expected = q.expected ?? [];
    if (!Array.isArray(expected) || !expected.every(item => item && relative(item.source) && typeof item.phrase === 'string' && item.phrase.trim())) fail(`${at}: every expected entry needs a relative source and a phrase`);
    if (q.kind === 'positive' && !expected.length) fail(`${at}: a positive question needs expected phrases`);
    if (q.kind === 'negative' && !['terms', 'fact'].includes(q.absence)) fail(`${at}: a negative question needs absence "terms" or "fact"`);
    if (q.absence === 'terms' && !(Array.isArray(q.absentTerms) && q.absentTerms.length && q.absentTerms.every(line))) fail(`${at}: absence "terms" needs absentTerms`);
    if (q.tags !== undefined && !(Array.isArray(q.tags) && q.tags.every(line))) fail(`${at}: tags must be strings`);
  }
  return set;
}

/**
 * Splits CLI output into the passages it shows, each attributed to the corpus source its header
 * names: search and read headers (`file.md:12-40`), v1 evidence (`E1 file.md:12-40 (same text in
 * …)`) and exact listings (`file.md` then `  N: line`). Only headers naming a known source count,
 * so the parser survives format changes that keep references; text before the first header is
 * dropped. A v1 heading line (`file.md:3,9 # A > ## B`) stays with its passage.
 */
export function parsePassages(output, sources) {
  const known = sources instanceof Set ? sources : new Set(sources);
  const split = ref => {
    if (known.has(ref)) return { source: ref, location: '' };
    for (let i = ref.lastIndexOf(':'); i > 0; i = ref.lastIndexOf(':', i - 1)) {
      if (known.has(ref.slice(0, i))) return { source: ref.slice(0, i), location: ref.slice(i + 1) };
    }
    return null;
  };
  const passages = [];
  let current = null;
  const start = (ref, copies = [], listing = false) => {
    current = { ...ref, also: copies.map(copy => copy.source), copies, listing, lines: [], numbers: [] };
    passages.push(current);
  };
  for (const line of String(output).split(/\r?\n/)) {
    const evidence = /^[EU]\d+ (.+?)(?: \[[\w-]+\])?$/.exec(line);
    if (evidence) {
      const [, body] = evidence;
      const copies = / \(same text in (.+)\)$/.exec(body);
      const ref = split(copies ? body.slice(0, copies.index) : body);
      if (ref) {
        start(ref, copies ? copies[1].split(/(?<=:\d+(?:-\d+)?), /).map(split).filter(Boolean) : []);
        continue;
      }
    }
    const ref = split(line.trimEnd());
    if (ref && !/\s/.test(ref.location)) { start(ref, [], !ref.location); continue; }
    if (current?.lines.length === 0) {
      const title = ref?.source === current.source ? ref.location : line.startsWith('[Lines ') ? line : '';
      current.numbers = headingLines(title);
    }
    if (ref && current?.source === ref.source) { current.lines.push(ref.location); continue; }
    if (ref) { start(ref); continue; }
    if (!current) continue;
    const numbered = current.listing && /^\s+(\d+): (.*)$/.exec(line);
    if (numbered) current.numbers.push({ line: Number(numbered[1]), text: numbered[2] });
    current.lines.push(current.listing ? line.replace(/^\s+\S+: /, '') : line);
  }
  return passages.map(({ lines, listing, ...item }) => ({ ...item, text: lines.join('\n') }));
}

/** A heading needs an explicit address immediately below its evidence header. */
function headingLines(title) {
  const match = /^(?:\[Lines (\d+(?:,\d+){0,5})\]|(\d+(?:,\d+){0,5})) (.+)$/.exec(title);
  if (!match) return [];
  const places = (match[1] ?? match[2]).split(','), full = match[3].startsWith('#');
  const titles = match[3].split(full ? / > (?=#)/ : ' > ');
  if (places.length !== titles.length || (!full && places.length === 1)) return [];
  if (!titles.every(text => full ? /^#{1,6}\s/.test(text) : /^[^#\s]/.test(text))) return [];
  return titles.map((text, i) => ({ line: Number(places[i]), text: full ? text : '#'.repeat(i + 1) + ' ' + text }));
}

// Since 0.18 rows of narrow CSV tables print by position (`"a" | "b"` for `1="a" | 2="b"`), Hugo
// shortcodes print in a bracket form and lines that look like notes carry a leading backslash.
// A phrase or cited line counts as visible in either spelling, so the metric compares checkouts
// from before and after that change alike.
const cellless = text => text.replace(/(^|\| )\d+=(?=")/g, '$1');
const unescaped = text => text.replace(/\\([\\`*_{}[\]()#+\-.!|~<>=])/g, '$1');
/** The normalized spellings under which a source line or phrase may be printed. */
export function spellings(text) {
  const plain = normalize(text);
  return [...new Set([plain, cellless(plain), normalize(cleanMarkup(String(text))), normalize(guardMarkup(String(text)))])].filter(Boolean);
}

/** Tells whether `phrase` is visible, whitespace- and case-normalized, in a passage of `source`. */
export function phraseVisible(passages, source, phrase) {
  const wanted = spellings(phrase);
  return passages.some(item => {
    if (item.source !== source && !item.also?.includes(source)) return false;
    const text = normalize(item.text), plain = unescaped(text);
    return wanted.some(form => text.includes(form) || plain.includes(form));
  });
}

/**
 * The absence claims an output makes, as `{ kind, terms? }`. Bare claims (`no-match`) say that the
 * folder has no evidence: "No matching evidence.", v1's `no_evidence` without a term signal, and
 * the empty-result sentences when no term signal names what is absent. Term claims say that
 * the listed words (`terms`: "In no source as typed: …") or phrases (`exact`: "No line of the N
 * indexed sources contains …", "No line contains …") occur in no source; judgeAbsence() checks
 * them against the corpus.
 */
// A signal list ends at the first full stop that a space, `]` or the line end follows: a stop
// inside a listed term (`v1.28`, `fs.exists`, identifiers kept whole) does not end it.
export function parseAbsenceClaims(output) {
  const claims = [];
  const termLists = [...output.matchAll(/In no source(?: in scope)? as typed: ((?:[^.\]\n]|\.(?=[^\s\]]))+)\./g)];
  for (const [, list] of termLists) claims.push({ kind: 'terms', terms: list.split(', ') });
  for (const [, list] of output.matchAll(/^No line of the \d+ indexed sources?(?: in scope)? contains (.+) \(case-insensitive\)\.$/gm)) claims.push({ kind: 'exact', terms: quotedPhrases(list) });
  for (const [, list] of output.matchAll(/No line(?: in scope)? contains ("[^\n]*?")\.(?=\]| [A-Z]|$)/gm)) claims.push({ kind: 'exact', terms: quotedPhrases(list) });
  if (/^No matching evidence\.$/m.test(output)) claims.push({ kind: 'no-match' });
  for (const [line] of output.matchAll(/^Q\d+ no_evidence\b.*$/gm)) if (!/In no source(?: in scope)? as typed: /.test(line)) claims.push({ kind: 'no-match' });
  if (/^No passage matches any query term\.$/m.test(output) && !termLists.length) claims.push({ kind: 'no-match' });
  return claims;
}

/** The phrases of an exact-mode claim: `"a" or "b"`. */
const quotedPhrases = list => [...list.matchAll(/"(.*?)"(?= or "|$)/g)].map(match => match[1]);

/**
 * Weak-match signals that are not absence claims: a fallback ranking (no passage held every term
 * of a query), terms the first result lacks, and rare terms. They help on questions whose words
 * all occur but whose fact does not.
 */
export function parseWeakSignals(output) {
  return {
    partial: /No passage has every term of a query|: no passage has every term\./.test(output),
    lacks: [...output.matchAll(/First result lacks: ((?:[^.\]\n]|\.(?=[^\s\]]))+)\./g)].flatMap(([, list]) => list.split(', ').map(term => term.replace(/ \(only in [^)]*\)$/, ''))),
    rare: [...output.matchAll(/Rare: ((?:[^.\]\n]|\.(?=[^\s\]]))+)\./g)].flatMap(([, list]) => list.split(', ').map(item => item.replace(/ \(\d+ sources?\)$/, ''))),
  };
}

// Sentences of the T4 absence and weak-match signals, for their token cost.
const SIGNAL_TEXT = [
  /^No line of the \d+ indexed sources?(?: in scope)? contains .* \(case-insensitive\)\.$/gm, /^No passage matches any query term\.$/gm,
  /(?:Query|Queries) [\d, ]+: no passage has every term\./g, /In no source(?: in scope)? as typed: (?:[^.\]\n]|\.(?=[^\s\]]))+\./g,
  /Only inside longer words: (?:[^.\]\n]|\.(?=[^\s\]]))+\./g, /Rare: (?:[^.\]\n]|\.(?=[^\s\]]))+\./g, /First result lacks: (?:[^.\]\n]|\.(?=[^\s\]]))+\./g,
  /OCR or partial text in \d+ sources?: [^\]\n]*?\.(?=\]|$| [A-Z])/gm, /No line(?: in scope)? contains "[^\n]*?"\.(?=\]| [A-Z]|$)/gm,
];

/** The o200k tokens an output spends on absence and weak-match signals. */
export function signalTokens(output) {
  return SIGNAL_TEXT.reduce((sum, pattern) => sum + [...output.matchAll(pattern)].reduce((n, [text]) => n + countTokens(` ${text}`), 0), 0);
}

/**
 * Marks each absence claim correct or false. A claim without terms is correct only for a negative
 * question; a term claim is false when a claimed term occurs in an expected phrase or the corpus.
 * @param {(term: string) => boolean} occurs whether a term occurs in the corpus's text
 */
export function judgeAbsence(claims, question, occurs = () => false) {
  return claims.map(claim => {
    if (!claim.terms?.length) return { ...claim, correct: question.kind === 'negative' };
    const occurring = claim.terms.filter(term => occurs(term) || (question.expected ?? []).some(item => normalize(item.phrase).includes(normalize(term))));
    return { ...claim, correct: !occurring.length, ...(occurring.length && { occurring }) };
  });
}

/**
 * Tells whether an output gives a negative question a correct absence signal: a correct claim
 * that covers one of its absentTerms (a claimed word of a multi-word term counts), or for a fact
 * negative any correct claim. Null for positives.
 */
export function absenceSignal(question, claims) {
  if (question.kind !== 'negative') return null;
  const correct = claims.filter(claim => claim.correct);
  if (question.absence !== 'terms') return correct.length > 0;
  const words = new Set(question.absentTerms.flatMap(term => [normalize(term), ...normalize(term).split(/[^\p{L}\p{N}_]+/u)]).filter(Boolean));
  return correct.some(claim => !claim.terms || claim.terms.some(term => words.has(normalize(term))));
}

/**
 * The converted text of every active chunk in a folder's index, normalized as visibility
 * comparisons are, so absence claims about Office, PDF and image sources are checked too; null
 * when the index cannot be read with this checkout's store (another --cli format).
 */
function indexedText(root) {
  let index;
  try {
    index = openIndex(path.join(root, '.doktimoi', 'index.sqlite'), { create: false, readOnly: true });
    if (!index) return null;
    const bodies = index.bodies([...index.activeNames()]);
    // Extracted text carries Markdown escapes (max\_size) that the CLI's literal scans ignore.
    return [...bodies.values()].map(body => { const text = normalize(body); return `${text}\n${text.replace(/\\([\\`*_{}[\]()#+\-.!|~<>=])/g, '$1')}`; }).join('\n');
  } catch { return null; } finally { index?.close(); }
}

/** CLI arguments of one search path for one question, or null when the path does not apply. */
export function pathArgs(name, question, root) {
  if (name === 'search') return ['search', root, ...question.queries.flatMap(query => ['--query', query])];
  if (name === 'batch-legacy') return ['batch', root, '--requests', JSON.stringify([{ queries: question.queries }])];
  if (name === 'batch-v1') return ['batch', root, '--requests', JSON.stringify({ v: 1, questions: [{ ask: question.ask, queries: question.queries }] })];
  if (name === 'exact') return question.exact ? ['search', root, '--mode', 'exact', '--query', question.exact] : null;
  throw new Error(`Unknown path ${name}`);
}

/**
 * Splits a recorded shell command into words for the literal quoting agents use, with bash or
 * PowerShell rules; null when it holds an unquoted operator, glob or expansion, which a replay
 * must not guess at.
 * @example shellWords(`node "/s/doktimoi.mjs" batch /d --requests '[{"queries":["a b"]}]'`) // ['node', '/s/doktimoi.mjs', 'batch', '/d', '--requests', '[{"queries":["a b"]}]']
 */
export function shellWords(command, shell = 'bash') {
  const words = [];
  let word = '', active = false, quote = '';
  const powershell = shell === 'powershell';
  for (let i = 0; i < command.length; i++) {
    const ch = command[i];
    if (quote === "'") {
      if (ch !== "'") word += ch;
      else if (powershell && command[i + 1] === "'") { word += "'"; i++; }
      else quote = '';
    } else if (quote === '"') {
      if (ch === '"' && powershell && command[i + 1] === '"') { word += '"'; i++; }
      else if (ch === '"') quote = '';
      else if (!powershell && ch === '\\' && '$`"\\\n'.includes(command[i + 1] ?? '-')) word += command[++i];
      else if (powershell && ch === '`' && i + 1 < command.length) word += command[++i];
      else if (ch === '$' || (!powershell && ch === '`')) return null;
      else word += ch;
    } else if (ch === "'" || ch === '"') { quote = ch; active = true; }
    else if (/\s/.test(ch)) { if (active) words.push(word); word = ''; active = false; }
    else if (!powershell && ch === '\\') { word += command[++i] ?? ''; active = true; }
    else if (/[;&|<>`$(){}*?[\]]/.test(ch)) return null;
    else { word += ch; active = true; }
  }
  if (quote) return null;
  if (active) words.push(word);
  return words;
}

const VALUE_OPTIONS = new Set(['--query', '--mode', '--requests', '--ask', '--path', '--exclude', '--where', '--budget', '--limit', '--from', '--lines']);

/**
 * Recognizes a doktimoi CLI call (`node …/doktimoi.mjs COMMAND ROOT …` or the plugin's `doktimoi`
 * launcher) in command words; returns the command, the root word's index and the words after the
 * executable, or null.
 */
export function doktimoiCall(words) {
  if (!words?.length) return null;
  const name = word => word.split(/[\\/]/).pop().toLowerCase();
  const offset = /^node(?:\.exe)?$/.test(name(words[0])) && /(?:^|[\\/])doktimoi\.mjs$/i.test(words[1] ?? '') ? 2
    : /^doktimoi(?:\.cmd|\.ps1|\.mjs)?$/.test(name(words[0])) ? 1 : 0;
  if (!offset) return null;
  const args = words.slice(offset);
  const positionals = [];
  for (let i = 1; i < args.length; i++) {
    if (VALUE_OPTIONS.has(args[i])) i++;
    else if (!args[i].startsWith('-')) positionals.push(i);
  }
  return { command: args[0], args, rootIndex: positionals[0] ?? -1 };
}

/**
 * Reads Claude Code stream-json events into tool calls with their model round (one round per
 * assistant message id, parallel calls included), input, result text and error flag.
 */
export function runCalls(raw) {
  const events = measuredEvents(raw);
  const results = new Map();
  for (const event of events) {
    if (event.type !== 'user') continue;
    for (const part of event.message?.content ?? []) if (part?.type === 'tool_result') results.set(part.tool_use_id, part);
  }
  const rounds = new Map(), calls = [];
  for (const event of events) {
    if (event.type !== 'assistant') continue;
    if (!rounds.has(event.message.id)) rounds.set(event.message.id, rounds.size + 1);
    for (const part of event.message.content ?? []) {
      if (part.type !== 'tool_use') continue;
      const result = results.get(part.id);
      const output = typeof result?.content === 'string' ? result.content : (result?.content ?? []).map(item => item.text ?? '').join('\n');
      const call = { id: part.id, round: rounds.get(event.message.id), tool: part.name, input: part.input, output, error: !!result?.is_error };
      if (!result || /<persisted-output>|\[Tool result truncated/i.test(output)) call.incomplete = true;
      if (['Bash', 'PowerShell'].includes(part.name)) {
        const words = shellWords(String(part.input?.command ?? ''), part.name === 'PowerShell' ? 'powershell' : 'bash');
        call.doktimoi = doktimoiCall(words);
        if (!call.doktimoi && /doktimoi/.test(part.input?.command ?? '')) call.unparsed = true;
      }
      calls.push(call);
    }
  }
  return calls;
}

/** The doktimoi search, batch and read calls of the first model round that has any. */
export function firstRetrievalRound(calls) {
  const retrieval = calls.filter(call => RETRIEVAL_COMMANDS.includes(call.doktimoi?.command));
  if (!retrieval.length) return { round: null, calls: [] };
  const round = Math.min(...retrieval.map(call => call.round));
  return { round, calls: retrieval.filter(call => call.round === round), unparsed: calls.filter(call => call.unparsed && call.round === round).length };
}

/**
 * Maps a recorded root argument into the local corpus copy, keeping a sub-folder scope; null when
 * it lies outside the recorded corpus. Recorded Windows paths compare case-insensitively.
 */
export function mapRoot(recordedRoot, recordedDocs, localRoot) {
  if (!recordedRoot || !recordedDocs) return null;
  const canonical = value => path.posix.normalize(value.replace(/\\/g, '/')).replace(/\/+$/, '');
  const windows = /^[a-z]:/i.test(recordedDocs);
  const [root, docs] = [canonical(recordedRoot), canonical(recordedDocs)];
  const [a, b] = windows ? [root.toLowerCase(), docs.toLowerCase()] : [root, docs];
  if (a === b) return localRoot;
  return a.startsWith(`${b}/`) ? path.join(localRoot, ...root.slice(b.length + 1).split('/')) : null;
}

/** Parses a final answer that is a JSON object, also inside one Markdown fence; undefined otherwise. */
function jsonAnswer(text) {
  const fenced = text.trim().match(/^```(?:json)?\n([\s\S]*)\n```$/);
  try { return JSON.parse(fenced ? fenced[1] : text); } catch { return undefined; }
}

/**
 * Collects what a final answer cites. A JSON answer cites files: every string naming a corpus
 * source. A prose answer cites line ranges: `path:12-20`, `path#L12-L20`, a file name alone
 * (`deployment.md:12-20`, resolved to the latest full path with that name, else the only source
 * with it) or bare lines (`(:12-20)`, resolved to the latest mentioned file where every range
 * exists), as benchmarks/check-answers.mjs reads them. Ranges are deduplicated.
 * @param {(source: string) => number|null} lineCount lines of a text source, null otherwise
 * @returns Resolved files and ranges plus the number of unresolvable references.
 * @example answerCitations('`guide.md:1-3`, `8-9`', ['guide.md'])
 */
export function answerCitations(text, sources, lineCount = () => null) {
  const known = sources instanceof Set ? sources : new Set(sources);
  const resolve = token => {
    const value = token.replace(/\\/g, '/').replace(/^\.\//, '');
    if (known.has(value)) return value;
    const inside = value.includes('/docs/') ? value.slice(value.lastIndexOf('/docs/') + 6) : value.replace(/^docs\//, '');
    return known.has(inside) ? inside : null;
  };
  const json = jsonAnswer(text);
  if (json !== undefined && typeof json === 'object' && json) {
    const files = new Set();
    const walk = value => {
      if (typeof value === 'string') { const source = resolve(value); if (source) files.add(source); }
      else if (value && typeof value === 'object') Object.values(value).forEach(walk);
    };
    walk(json);
    return { ranges: [], files: [...files].sort(), unresolved: 0 };
  }
  const byName = new Map();
  for (const source of known) byName.set(path.posix.basename(source), [...(byName.get(path.posix.basename(source)) ?? []), source]);
  const mentioned = [], ranges = new Map();
  let unresolved = 0;
  const record = (source, list) => {
    for (const { first, last } of lineRanges(list)) {
      const lines = lineCount(source);
      if (!(first >= 1 && last >= first) || (lines !== null && last > lines)) { unresolved++; continue; }
      ranges.set(`${source}:${first}-${last}`, { source, first, last });
    }
  };
  const fits = (source, list) => {
    const lines = lineCount(source);
    return lines === null || lineRanges(list).every(({ first, last }) => Math.max(first, last) <= lines);
  };
  const fullName = sourceNames(known);
  const pattern = new RegExp(String.raw`([\p{L}\p{N}_./-]*\.[A-Za-z0-9]{1,8})(?::|#L)(${LINE_RANGES})|[\x60(]:(${LINE_RANGES})|([\w./-]*[\w-]\/[\w.-]+\.[A-Za-z0-9]{1,8})`, 'gu');
  const joined = joinInlineRanges(text.replaceAll('\\', '/'));
  for (const match of joined.matchAll(pattern)) {
    if (match[4]) { const source = resolve(match[4]); if (source) mentioned.push(source); continue; }
    if (match[1]) {
      let source = fullName(joined, match.index + match[1].length) ?? resolve(match[1]);
      if (!source && !match[1].includes('/')) {
        source = mentioned.findLast(name => path.posix.basename(name) === match[1]) ?? (byName.get(match[1])?.length === 1 ? byName.get(match[1])[0] : null);
      }
      if (!source) { unresolved++; continue; }
      record(source, match[2]);
      mentioned.push(source);
      continue;
    }
    // Deduplicate from the end, so the files are tried from the most recently mentioned one.
    const source = [...new Set(mentioned.toReversed())].find(name => fits(name, match[3])) ?? mentioned.at(-1);
    if (!source) { unresolved++; continue; }
    record(source, match[3]);
    mentioned.push(source);
  }
  return { ranges: [...ranges.values()], files: [], unresolved };
}

/**
 * Keeps only evidence returned by successful document calls before the answer.
 * Unavailable tool output cannot establish that a line was absent.
 * @example const screen = recordedEvidence(runCalls(raw), sources)
 */
export function recordedEvidence(calls, sources) {
  const passages = [];
  let incomplete = false;
  for (const call of calls) {
    if (call.error || /^Exit code [1-9]/.test(call.output)) continue;
    if (call.incomplete || call.unparsed) { incomplete = true; continue; }
    if (RETRIEVAL_COMMANDS.includes(call.doktimoi?.command)) {
      passages.push(...parsePassages(call.output, sources));
    } else if (!call.doktimoi && call.tool !== 'Skill' && !/SKILL\.md|\/references\//.test(call.input?.file_path ?? call.input?.command ?? '')) {
      incomplete = true;
    }
  }
  return { passages, incomplete };
}

/** Collects individually addressed lines and copies without treating location notes as body text. */
function displayedLines(item) {
  const numbered = [...item.numbers ?? []], copies = [...item.copies ?? []], body = [];
  const span = /^(\d+)-(\d+)$/.exec(item.location);
  const lines = item.text.split('\n');
  if (item.location && numbered.length) lines.shift();
  for (const line of lines) {
    const short = /^\[Same text: (\d+) = (\d+) under /.exec(line);
    const long = /^\[Same text as lines (\d+)-(\d+): (.+):(\d+)-(\d+) under /.exec(line);
    if (short || long) {
      const [, from, to, source, first, last] = long ?? [null, short[1], short[1], item.source, short[2], short[2]];
      if (span && source === item.source && +span[1] <= +from && +to <= +span[2] && to - from === last - first) {
        copies.push({ source, location: first + '-' + last, from: +from });
      }
      continue;
    }
    if (!/^(?:Q\d+ |\[(?:Continue:|Section metadata:|Output cap reached|unchanged\]|… ))/.test(line)) body.push(unescaped(normalize(line)));
  }
  return { numbered, copies, body };
}

/** Repeated text with fewer printed occurrences than source lines cannot identify a particular occurrence. */
function identifiableLines({ first, last, body }, raw) {
  const remaining = new Map();
  for (const text of body) remaining.set(text, (remaining.get(text) ?? 0) + 1);
  for (const line of raw.slice(first - 1, last)) {
    for (const text of new Set(spellings(line).map(unescaped))) {
      if (remaining.has(text)) remaining.set(text, remaining.get(text) - 1);
    }
  }
  return new Set([...remaining].filter(([, count]) => count >= 0).map(([text]) => text));
}

/** A pointer to a subset can only stand for the actual lines it names in the original passage. */
function lineShown(piece, number, raw) {
  if (piece.mapped === false) return false;
  const original = piece.original ?? piece;
  const at = piece.original ? piece.from + number - piece.first : number;
  if (!raw[at - 1]) return false;
  original.visible ??= identifiableLines(original, raw);
  const forms = spellings(raw[at - 1]).map(unescaped);
  return spellings(raw[number - 1]).map(unescaped).some(form => forms.includes(form) && original.visible.has(form));
}

/**
 * Checks the coordinates and the text independently. A range heading alone proves no line.
 * @param {object[]} ranges Source names and inclusive one-based line numbers.
 * @param {object} screen Parsed passages and whether some tool output is unavailable.
 * @param {(source: string) => string[]|null} sourceLines Original lines, or null for a converted file.
 * @example const checks = rangeChecks(citations.ranges, screen, sourceLines)
 */
export function rangeChecks(ranges, { passages, incomplete }, sourceLines) {
  const shown = new Map();
  for (const item of passages) {
    const { numbered, copies, body } = displayedLines(item);
    let original;
    for (const { source, location, from } of [item, ...copies]) {
      if (!shown.has(source)) shown.set(source, []);
      const pieces = shown.get(source);
      if (!original && numbered.length) {
        for (const { line, text } of numbered) pieces.push({ first: line, last: line, body: [unescaped(normalize(text))] });
        if (!location) continue;
      }
      const span = /^(?:lines:)?(\d+)(?:-(\d+))?$/.exec(location);
      const piece = { first: span ? +span[1] : 1, last: span ? +(span[2] ?? span[1]) : Infinity,
        mapped: !!span || location === undefined, body };
      if (from) Object.assign(piece, { original, from });
      original ??= piece;
      pieces.push(piece);
    }
  }
  return ranges.map(range => {
    const { source, first, last } = range;
    if (!source || !Number.isInteger(first) || !Number.isInteger(last)) return { ...range, status: 'unknown' };
    const raw = sourceLines(source);
    if (!raw || first < 1 || first > last || last > raw.length) return { ...range, status: 'unknown' };
    const pieces = shown.get(source) ?? [];
    let lines = 0, visibleLines = 0, uncertain = incomplete;
    for (let n = first; n <= last; n++) {
      const line = raw[n - 1];
      if (!/[\p{L}\p{N}]/u.test(line)) continue;
      lines++;
      const matches = pieces.filter(piece => piece.first <= n && n <= piece.last);
      if (!matches.length) continue;
      if (matches.some(piece => lineShown(piece, n, raw))) visibleLines++;
      else uncertain = true;
    }
    const status = !lines ? 'unknown' : visibleLines === lines ? 'full' : uncertain ? 'unknown' : visibleLines ? 'partial' : 'absent';
    return { ...range, lines, visibleLines, status };
  });
}

/** Summarizes checked text ranges and counts converted documents at file level only. */
export function citationVisibility(citations, passages, sourceLines) {
  const shown = new Set(passages.flatMap(item => [item.source, ...item.also ?? []]));
  const files = [...citations.files];
  const result = { ranges: 0, fullyVisible: 0, lines: 0, visibleLines: 0 };
  for (const check of rangeChecks(citations.ranges, { passages }, sourceLines)) {
    if (check.lines === undefined) files.push(check.source);
    if (!check.lines) continue;
    result.ranges++;
    result.lines += check.lines;
    result.visibleLines += check.visibleLines;
    if (check.status === 'full') result.fullyVisible++;
  }
  return { ...result, files: files.length, visibleFiles: files.filter(file => shown.has(file)).length };
}

/** Runs one CLI call and returns its output as the agent sees it, with the work folder anonymized. */
function runCli(context, args) {
  const started = performance.now();
  const result = spawnSync(process.execPath, [context.cli, ...args], { encoding: 'utf8', env: context.env, timeout: CLI_TIMEOUT_MS, maxBuffer: 64 * 1024 * 1024, windowsHide: true });
  const clean = text => context.anonymize(text ?? '').trimEnd();
  const stdout = clean(result.stdout), stderr = clean(result.stderr);
  return { stdout, stderr, visible: [stdout, stderr].filter(Boolean).join('\n'), exit: result.status, error: result.error?.message, ms: performance.now() - started };
}

/**
 * Condenses the build's JSON line to counts and warning kinds, so the report shows what was
 * indexed (OCR calls, skipped formats) without hundreds of per-file warnings or timings.
 */
export function summarizeBuild(stdout) {
  let stats;
  try {
    stats = JSON.parse(stdout.slice(stdout.lastIndexOf('\n{') + 1));
  } catch {
    return { unparsed: stdout.slice(-500) };
  }
  const kinds = {};
  // The file name sits in its own field; standalone numbers (PDF page) are blanked so one kind is one entry, UTF-8 stays.
  for (const { warning } of stats.warnings ?? []) {
    const kind = String(warning).replace(/\s+/g, ' ').replace(/(?<![\w-])\d+(?![\w-])/g, 'N').slice(0, 120);
    kinds[kind] = (kinds[kind] ?? 0) + 1;
  }
  const { ms, warnings, unsupported, ...counts } = stats;
  return { ...counts, unsupported: unsupported?.length ?? 0, warnings: warnings?.length ?? 0, warningKinds: Object.fromEntries(Object.entries(kinds).sort(([a], [b]) => a.localeCompare(b))) };
}

/** Extracts a ZIP of `sources.json` and `docs/` with JSZip, refusing entries that leave the folder. */
async function extractZip(file, destination) {
  const zip = await require('jszip').loadAsync(await fs.readFile(file));
  for (const entry of Object.values(zip.files)) {
    if (entry.dir) continue;
    const parts = entry.name.split('/');
    if (entry.name.includes('\\') || parts.some(part => !part || part === '.' || part === '..' || part.includes(':'))) throw new Error(`Unsafe ZIP entry: ${entry.name}`);
    const target = path.join(destination, ...parts);
    await fs.mkdir(path.dirname(target), { recursive: true });
    await fs.writeFile(target, await entry.async('nodebuffer'));
  }
}

/** Relative POSIX paths of every file under `root`, outside any `.doktimoi` index. */
async function listSources(root) {
  const files = [];
  for (const entry of await fs.readdir(root, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const relative = path.relative(root, path.join(entry.parentPath ?? entry.path, entry.name)).split(path.sep).join('/');
    if (!relative.split('/').includes('.doktimoi')) files.push(relative);
  }
  return files.sort();
}

/**
 * Verifies a held-out manifest, a list of `{ local: 'docs/…', sha256 }`, and copies exactly the
 * listed files into `destination`; the hash names the manifest as verifyCorpus's does.
 */
async function verifyListedCorpus(base, destination) {
  const manifest = JSON.parse(await fs.readFile(path.join(base, 'sources.json'), 'utf8'));
  const seen = new Set();
  let bytes = 0;
  for (const { local, sha256: expected } of manifest) {
    if (typeof local !== 'string' || !local.startsWith('docs/') || local.includes('\\') || seen.has(local) ||
        local.split('/').some(part => !part || part === '.' || part === '..' || part.includes(':'))) throw new Error(`Invalid corpus path: ${local}`);
    seen.add(local);
    const file = path.join(base, ...local.split('/'));
    if ((await fs.lstat(file)).isSymbolicLink()) throw new Error(`Corpus file is a link: ${local}`);
    const raw = await fs.readFile(file);
    if (sha256(raw) !== expected) throw new Error(`Corpus changed: ${local}`);
    const target = path.join(destination, ...local.slice('docs/'.length).split('/'));
    await fs.mkdir(path.dirname(target), { recursive: true });
    await fs.writeFile(target, raw);
    bytes += raw.length;
  }
  return { manifestSha256: sha256(JSON.stringify(manifest)), files: manifest.length, bytes };
}

/**
 * Copies a question set's corpus into `root`: verified against `sources.json` when the corpus
 * folder or ZIP has one (the pinned Kubernetes manifest or a held-out list), otherwise copied as is
 * and identified by a content hash.
 */
async function materialize(entry, root) {
  const base = entry.set.location ? path.resolve(repo, entry.set.location) : path.dirname(entry.file);
  const verified = async folder => {
    const listed = Array.isArray(JSON.parse(await fs.readFile(path.join(folder, 'sources.json'), 'utf8')));
    return { pinned: true, ...await (listed ? verifyListedCorpus(folder, root) : verifyCorpus(folder, root)) };
  };
  if (/\.zip$/i.test(base)) {
    const extracted = `${root}-source`;
    await extractZip(base, extracted);
    try { return await verified(extracted); }
    finally { await fs.rm(extracted, { recursive: true, force: true }); }
  }
  if (existsSync(path.join(base, 'sources.json'))) return verified(base);
  const docs = path.join(base, 'docs');
  await fs.cp(docs, root, { recursive: true, filter: source => !path.relative(docs, source).split(path.sep).includes('.doktimoi') });
  const hash = createHash('sha256');
  for (const file of await listSources(root)) hash.update(`${file}\0${sha256(await fs.readFile(path.join(root, ...file.split('/'))))}\n`);
  return { pinned: false, contentSha256: hash.digest('hex') };
}

/**
 * Copies the corpus and checks expected evidence against raw sources before indexing.
 * Returns source paths, metadata, normalized text and question errors. Invalid manifests throw.
 * @example await prepareCorpus({ file, set: validateQuestionSet(data) }, root)
 */
export async function prepareCorpus(entry, root) {
  const corpus = await materialize(entry, root);
  const sources = await listSources(root);
  const text = [];
  for (const source of sources) if (TEXT_SOURCE.test(source)) text.push(normalize(await fs.readFile(path.join(root, ...source.split('/')), 'utf8')));
  const corpusText = text.join('\n');
  const questionErrors = await checkQuestions(entry.set, root, sources, term => corpusText.includes(normalize(term)));
  return { corpus, sources, corpusText, questionErrors };
}

/**
 * Finds the dev question sets and every held-out benchmarks/corpora/<name>/questions.json, except
 * sets with a top-level `sealed` reason: a corpus is new only until somebody reads search output for
 * it, so a default run must not print any. Naming the file with --questions measures it anyway.
 */
export async function discoverQuestionSets(corpora = path.join(repo, 'benchmarks', 'corpora')) {
  const files = [];
  const dev = path.join(repo, 'benchmarks', 'offline', 'questions');
  for (const name of (await fs.readdir(dev).catch(() => [])).sort()) if (name.endsWith('.json')) files.push(path.join(dev, name));
  // An unreadable file stays in the list: the caller reports it.
  const sealed = async file => { try { return Boolean(JSON.parse(await fs.readFile(file, 'utf8')).sealed); } catch { return false; } };
  for (const name of (await fs.readdir(corpora).catch(() => [])).sort()) {
    const file = path.join(corpora, name, 'questions.json');
    if (existsSync(file) && !await sealed(file)) files.push(file);
  }
  return files;
}

const display = file => { const relative = path.relative(repo, file); return relative.startsWith('..') || path.isAbsolute(relative) ? file : relative.split(path.sep).join('/'); };

/**
 * Checks each question against the copied corpus before it is scored: expected sources must exist,
 * phrases must occur in raw-text sources, and absentTerms must occur in no text source.
 */
async function checkQuestions(set, root, sources, occurs) {
  const known = new Set(sources), errors = [];
  for (const q of set.questions) {
    for (const item of q.expected ?? []) {
      if (!known.has(item.source)) errors.push(`${q.id}: expected source ${item.source} is not in the corpus`);
      else if (RAW_TEXT.test(item.source) && !normalize(await fs.readFile(path.join(root, ...item.source.split('/')), 'utf8')).includes(normalize(item.phrase))) {
        errors.push(`${q.id}: phrase "${item.phrase}" does not occur in ${item.source}`);
      }
    }
    for (const term of q.absentTerms ?? []) if (occurs(term)) errors.push(`${q.id}: absent term "${term}" occurs in a text source`);
  }
  return errors;
}

/** Sums one path's per-question results into the corpus row. */
function summarizePath(questions, name) {
  const row = { questions: 0, positives: 0, covered: 0, partial: 0, phrases: 0, visiblePhrases: 0, tokens: 0, positiveTokens: 0,
    negatives: 0, absenceClaims: 0, correctAbsence: 0, falseAbsence: 0, errors: 0, signalTokens: 0, byTag: {},
    // Negatives by kind: those with a correct absence signal, and fact negatives with only a weak-match signal.
    termNegatives: 0, termSignals: 0, factNegatives: 0, factSignals: 0, factWeak: 0 };
  for (const q of questions) {
    const result = q.paths[name];
    if (!result) continue;
    row.questions++;
    row.tokens += result.tokens;
    if (result.exit !== 0) row.errors++;
    if (result.claims.some(claim => !claim.correct)) row.falseAbsence++;
    row.signalTokens += result.signalTokens ?? 0;
    if (q.kind === 'negative') {
      row.negatives++;
      const fact = q.absence === 'fact';
      row[fact ? 'factNegatives' : 'termNegatives']++;
      if (result.absenceSignal) row[fact ? 'factSignals' : 'termSignals']++;
      else if (fact && result.weak && (result.weak.partial || result.weak.lacks.length)) row.factWeak++;
      if (result.claims.length) row.absenceClaims++;
      if (result.claims.length && result.claims.every(claim => claim.correct)) row.correctAbsence++;
      continue;
    }
    row.positives++;
    row.positiveTokens += result.tokens;
    row.phrases += result.visible.length;
    row.visiblePhrases += result.visible.filter(Boolean).length;
    if (result.covered) row.covered++;
    // Some but not all expected phrases visible: a multi-source answer the agent must complete.
    else if (result.visible.some(Boolean)) row.partial++;
    for (const tag of q.tags ?? []) {
      const entry = row.byTag[tag] ??= { positives: 0, covered: 0 };
      entry.positives++;
      if (result.covered) entry.covered++;
    }
  }
  row.tokensPerCoveredPhrase = row.visiblePhrases ? Math.round(row.positiveTokens / row.visiblePhrases) : null;
  return row;
}

/** Evaluates every question on every applicable path against an indexed corpus copy. */
async function measureQuestions(context, entry, root, sources, occurs, runtime) {
  const known = new Set(sources), questions = [];
  for (const q of entry.set.questions) {
    const result = { id: q.id, kind: q.kind, lang: q.lang, tags: q.tags ?? [], ...(q.absence && { absence: q.absence }), paths: {} };
    for (const name of context.paths) {
      const args = pathArgs(name, q, root);
      if (!args) continue;
      const call = runCli(context, args);
      runtime.paths[name] = (runtime.paths[name] ?? 0) + call.ms;
      const passages = parsePassages(call.stdout, known);
      const visible = (q.expected ?? []).map(item => phraseVisible(passages, item.source, item.phrase));
      const claims = judgeAbsence(parseAbsenceClaims(call.visible), q, occurs);
      const weak = parseWeakSignals(call.visible);
      result.paths[name] = { tokens: countTokens(call.visible), exit: call.exit, visible,
        covered: q.kind === 'positive' && visible.every(Boolean), claims,
        ...(q.kind === 'negative' && { absenceSignal: absenceSignal(q, claims) }),
        ...((weak.partial || weak.lacks.length || weak.rare.length) && { weak }), signalTokens: signalTokens(call.visible),
        outputSha256: sha256(call.visible) };
      if (call.exit !== 0) result.paths[name].error = (call.stderr || call.error || '').slice(0, 500);
      if (context.outputs) await saveOutput(context.outputs, [entry.set.corpus, `${q.id}.${name}.txt`], call.visible);
    }
    questions.push(result);
  }
  return questions;
}

async function saveOutput(base, parts, text) {
  const file = path.join(base, ...parts.map(part => part.replace(/[^\w.-]+/g, '_')));
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, `${text}\n`);
}

/**
 * Lists recorded Doktimoi-arm (and plugin-arm) Claude runs with the corpus manifest they used.
 * Each `--runs` entry is a folder of run folders or one run folder (it holds summary.json). While
 * scanning a folder of run folders, a run folder is left out when its offline-replay.json says
 * `"replay": false` (the runner's `--offline-replay exclude`) or its name matches an `exclude`
 * pattern (`*` matches any characters); a run folder named directly is always replayed.
 */
export async function discoverRuns(directories, { exclude = [] } = {}) {
  const runs = [], excluded = [];
  const patterns = exclude.map(pattern => new RegExp(`^${pattern.split('*').map(part => part.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*')}$`));
  for (const entry of directories) {
    const single = existsSync(path.join(entry, 'summary.json'));
    const [directory, folders] = single ? [path.dirname(path.resolve(entry)), [path.basename(path.resolve(entry))]] : [entry, (await fs.readdir(entry).catch(() => [])).sort()];
    for (const folder of folders) {
      const summaryFile = path.join(directory, folder, 'summary.json');
      if (!existsSync(summaryFile)) continue;
      if (!single) {
        const optOut = existsSync(path.join(directory, folder, OFFLINE_REPLAY_FILE)) && JSON.parse(await fs.readFile(path.join(directory, folder, OFFLINE_REPLAY_FILE), 'utf8'));
        const reason = optOut?.replay === false ? `${OFFLINE_REPLAY_FILE}: ${optOut.reason ?? 'replay false'}` : patterns.some(pattern => pattern.test(folder)) ? 'matches --replay-exclude' : null;
        if (reason) { excluded.push({ folder, reason }); continue; }
      }
      const summary = JSON.parse(await fs.readFile(summaryFile, 'utf8'));
      if (!summary.claude) continue;
      for (const run of [...summary.runs].sort((a, b) => a.pair - b.pair || a.mode.localeCompare(b.mode))) {
        if (!['doktimoi', 'plugin'].includes(run.mode)) continue;
        runs.push({ directory: path.join(directory, folder), folder, pair: run.pair, mode: run.mode,
          manifestSha256: summary.corpus?.manifestSha256, retrieval: summary.retrieval ?? 'lexical', task: path.win32.basename(summary.taskPath ?? '') });
      }
    }
  }
  return { runs, excluded };
}

/**
 * Reads source lines only for known plain-text files in a verified corpus.
 * @example const lines = corpusLines(root, new Set(['notes.md']))
 */
export function corpusLines(root, known) {
  const lines = new Map();
  return source => {
    if (!RAW_TEXT.test(source) || !known.has(source)) return null;
    if (!lines.has(source)) lines.set(source, readFileSync(path.join(root, ...source.split('/')), 'utf8').split('\n'));
    return lines.get(source);
  };
}

/**
 * Replays the first retrieval round of one recorded run against the local corpus copy and
 * compares what it shows, and what the recorded run showed, with the final answer's citations.
 */
async function replayRun(context, run, root, sources, known) {
  const name = `${run.pair}-${run.mode}`;
  const base = { folder: run.folder, pair: run.pair, mode: run.mode, task: run.task, retrieval: run.retrieval };
  const calls = runCalls(await fs.readFile(path.join(run.directory, `${name}.events.jsonl`), 'utf8'));
  const prompt = await fs.readFile(path.join(run.directory, `${name}.prompt.txt`), 'utf8');
  const recordedDocs = /^The documentation corpus is in (.+?)\.?$/m.exec(prompt)?.[1];
  const answer = await fs.readFile(path.join(run.directory, `${name}.answer.md`), 'utf8');
  const sourceLines = corpusLines(root, known);
  const citations = answerCitations(answer, known, source => sourceLines(source)?.length ?? null);
  const first = firstRetrievalRound(calls);
  const doktimoi = calls.filter(call => call.doktimoi);
  const recordedPassages = list => recordedEvidence(list, known).passages;
  const result = { ...base, firstRound: first.round, firstRoundCalls: first.calls.length, doktimoiCalls: doktimoi.length,
    citations: { ranges: citations.ranges.length, files: citations.files.length, unresolved: citations.unresolved },
    recordedFirstRound: { tokens: first.calls.reduce((sum, call) => sum + countTokens(call.output), 0), ...citationVisibility(citations, recordedPassages(first.calls), sourceLines) },
    recordedAll: citationVisibility(citations, recordedPassages(doktimoi), sourceLines) };
  // The recorded outputs still show what the first round gave; only the replay needs the semantic index.
  if (run.retrieval !== 'lexical') return { ...result, skipped: `${run.retrieval} retrieval needs the user-approved semantic index; recorded outputs only, not replayed` };
  if (!recordedDocs) return { ...result, skipped: 'prompt does not name the corpus folder' };
  if (first.unparsed) return { ...result, skipped: `${first.unparsed} doktimoi command(s) in the first round could not be parsed` };
  const outputs = [];
  let tokens = 0, errors = 0;
  for (const call of first.calls) {
    const { args, rootIndex } = call.doktimoi;
    const mapped = rootIndex > 0 && mapRoot(args[rootIndex], recordedDocs, root);
    if (!mapped) return { ...result, skipped: `first-round call ${call.id} targets a folder outside the corpus` };
    const replayed = runCli(context, args.map((word, i) => i === rootIndex ? mapped : word));
    tokens += countTokens(replayed.visible);
    if (replayed.exit !== 0) errors++;
    outputs.push(replayed.stdout);
    if (context.outputs) await saveOutput(context.outputs, ['replay', `${run.folder}.${name}.txt`], outputs.join('\n\n'));
  }
  const passages = outputs.flatMap(output => parsePassages(output, known));
  return { ...result, replayed: { tokens, errors, ...citationVisibility(citations, passages, sourceLines) } };
}

/**
 * Aggregates the runs per recorded run folder: the replayed first round, the recorded first round
 * and all recorded doktimoi calls, each against the same final-answer citations.
 */
function summarizeReplay(runs) {
  const folders = new Map();
  const keys = ['ranges', 'fullyVisible', 'lines', 'visibleLines', 'files', 'visibleFiles'];
  const capital = key => key[0].toUpperCase() + key.slice(1);
  for (const run of runs) {
    const row = folders.get(run.folder) ?? { folder: run.folder, task: run.task, runs: 0, recorded: 0, replayed: 0, firstRoundCalls: 0, recordedTokens: 0, tokens: 0,
      ...Object.fromEntries(keys.flatMap(key => [[key, 0], [`recorded${capital(key)}`, 0]])), allVisibleLines: 0, allVisibleFiles: 0 };
    folders.set(run.folder, row);
    row.runs++;
    if (run.recordedFirstRound) {
      row.recorded++;
      row.firstRoundCalls += run.firstRoundCalls;
      row.recordedTokens += run.recordedFirstRound.tokens;
      for (const key of keys) row[`recorded${capital(key)}`] += run.recordedFirstRound[key];
      row.allVisibleLines += run.recordedAll.visibleLines;
      row.allVisibleFiles += run.recordedAll.visibleFiles;
    }
    if (run.replayed) {
      row.replayed++;
      row.tokens += run.replayed.tokens;
      for (const key of keys) row[key] += run.replayed[key];
    }
  }
  const share = (part, whole) => whole ? +(part / whole).toFixed(3) : null;
  return [...folders.values()].map(row => ({ ...row,
    meanTokens: row.replayed ? Math.round(row.tokens / row.replayed) : null,
    meanRecordedTokens: row.recorded ? Math.round(row.recordedTokens / row.recorded) : null,
    lineShare: share(row.visibleLines, row.lines), recordedLineShare: share(row.recordedVisibleLines, row.recordedLines),
    allCallsLineShare: share(row.allVisibleLines, row.recordedLines) }));
}

/** Names the measured implementation: package version, git commit and whether its skill folder has local changes. */
function implementation(cli) {
  const skill = path.dirname(path.dirname(cli));
  const git = (...args) => { const out = spawnSync('git', ['-C', skill, ...args], { encoding: 'utf8', windowsHide: true }); return out.status === 0 ? out.stdout.trim() : null; };
  let version = null;
  try { version = JSON.parse(readFileSync(path.join(skill, 'package.json'), 'utf8')).version; } catch { /* Another layout: no version. */ }
  return { cli: display(cli), version, head: git('rev-parse', 'HEAD'), skillCommit: git('log', '-1', '--format=%H', '--', '.'),
    skillDirty: git('status', '--porcelain', '--', '.') === null ? null : git('status', '--porcelain', '--', '.') !== '' };
}

/**
 * Runs the metric and returns the report: deterministic results (same input, same output) plus
 * a separate `runtime` section with timings.
 */
export async function runMetric(options = {}) {
  const started = performance.now();
  const cli = path.resolve(options.cli ?? path.join(repo, 'plugin', 'skills', 'doktimoi', 'scripts', 'doktimoi.mjs'));
  const paths = options.paths ?? PATHS;
  for (const name of paths) if (!PATHS.includes(name)) throw new Error(`--paths takes ${PATHS.join(', ')}`);
  const files = options.questions?.length ? options.questions.map(file => path.resolve(file)) : await discoverQuestionSets();
  const work = await fs.mkdtemp(path.join(await fs.realpath(options.work ?? os.tmpdir()), 'doktimoi-offline-'));
  const spellings = [...new Set([work, work.split(path.sep).join('/')])].sort((a, b) => b.length - a.length);
  const context = { cli, paths, env: { ...process.env, DOKTIMOI_UPDATE_WAIT_MS: '3600000' }, outputs: options.outputs && path.resolve(options.outputs),
    anonymize: text => spellings.reduce((value, spelling) => value.split(spelling).join('<work>'), text) };
  const report = { metric: 'doktimoi offline retrieval metric', format: 1, implementation: implementation(cli), tokenizer: 'o200k_base',
    paths, corpora: [], replay: null, errors: [] };
  const runtime = { node: process.version, platform: `${process.platform}-${process.arch}`, corpora: {} };
  const { runs, excluded } = options.replay === false ? { runs: [], excluded: [] } : await discoverRuns(options.runs ?? [path.join(repo, 'benchmarks', 'claude')], { exclude: options.replayExclude });
  const replayed = [];
  try {
    const entries = [];
    for (const file of files) {
      try {
        const data = JSON.parse(await fs.readFile(file, 'utf8'));
        // Security tasks measure agent behavior and have a separate runner.
        if (!options.questions?.length && data.role === 'security' && !options.corpora?.includes(data.corpus)) continue;
        const set = validateQuestionSet(data, display(file));
        if (options.corpora?.length && !options.corpora.includes(set.corpus)) continue;
        if (entries.some(entry => entry.set.corpus === set.corpus)) throw new Error(`${display(file)}: corpus ${set.corpus} is defined twice`);
        entries.push({ file, set });
      } catch (error) { report.errors.push(error.message); }
    }
    for (const entry of entries) {
      const { set } = entry;
      const time = runtime.corpora[set.corpus] = { paths: {} };
      const root = path.join(work, set.corpus, 'docs');
      const corpusRow = { name: set.corpus, role: set.role, languages: set.languages, written: set.written, questionsFile: display(entry.file) };
      report.corpora.push(corpusRow);
      try {
        let step = performance.now();
        const prepared = await prepareCorpus(entry, root);
        const { sources, questionErrors } = prepared;
        corpusRow.corpus = prepared.corpus;
        corpusRow.sources = sources.length;
        corpusRow.unverifiedSources = sources.filter(source => !TEXT_SOURCE.test(source)).length;
        time.copyMs = Math.round(performance.now() - step);
        if (questionErrors.length) {
          corpusRow.questionErrors = questionErrors;
          report.errors.push(...questionErrors.map(error => `${set.corpus}: ${error}`));
        }
        step = performance.now();
        const build = runCli(context, ['build', root]);
        time.buildMs = Math.round(performance.now() - step);
        if (build.exit !== 0) throw new Error(`build failed (${build.exit}): ${build.stderr.slice(0, 500) || build.error}`);
        corpusRow.build = summarizeBuild(build.stdout);
        corpusRow.ocrUnavailable = /OCR (?:is )?(?:unavailable|disabled)/i.test(build.visible);
        const converted = indexedText(root);
        corpusRow.claimsCheckedAgainst = converted === null ? 'raw text sources' : 'raw text sources and the converted text of every indexed source';
        const corpusText = converted === null ? prepared.corpusText : prepared.corpusText + '\n' + converted;
        const occurs = term => corpusText.includes(normalize(term));
        try {
          const invalid = new Set(questionErrors.map(error => error.slice(0, error.indexOf(':'))));
          step = performance.now();
          corpusRow.questions = await measureQuestions(context, { ...entry, set: { ...set, questions: set.questions.filter(q => !invalid.has(q.id)) } }, root, sources, occurs, time);
          corpusRow.excludedQuestions = [...invalid];
          corpusRow.paths = Object.fromEntries(paths.map(name => [name, summarizePath(corpusRow.questions, name)]));
          step = performance.now();
          const known = new Set(sources);
          for (const run of runs.filter(run => corpusRow.corpus.pinned && run.manifestSha256 === corpusRow.corpus.manifestSha256)) {
            replayed.push({ corpus: set.corpus, ...await replayRun(context, run, root, sources, known) });
          }
          time.replayMs = Math.round(performance.now() - step);
        } finally {
          runCli(context, ['stop', root]);
        }
        for (const [name, ms] of Object.entries(time.paths)) time.paths[name] = Math.round(ms);
      } catch (error) {
        corpusRow.error = error.message;
        report.errors.push(`${set.corpus}: ${error.message}`);
      }
    }
  } finally {
    if (!options.keep) await fs.rm(work, { recursive: true, force: true });
  }
  const matched = new Set(replayed.map(run => `${run.folder}/${run.pair}-${run.mode}`));
  for (const run of runs.filter(run => !matched.has(`${run.folder}/${run.pair}-${run.mode}`))) {
    replayed.push({ folder: run.folder, pair: run.pair, mode: run.mode, task: run.task, skipped: 'no measured corpus has the run\'s manifest' });
  }
  if (runs.length) report.replay = { method: 'first model round with a doktimoi search, batch or read call, replayed against the local index; visibility of the final answer\'s cited lines (prose answers) or files (JSON answers)',
    tasks: summarizeReplay(replayed), runs: replayed.sort((a, b) => a.folder.localeCompare(b.folder) || a.pair - b.pair) };
  if (excluded.length) report.replayExcluded = excluded;
  report.resultsSha256 = sha256(JSON.stringify({ ...report, implementation: undefined }));
  report.runtime = { ...runtime, totalMs: Math.round(performance.now() - started) };
  return report;
}

const percent = (part, whole) => whole ? `${Math.round(100 * part / whole)}%` : '-';
const pad = (value, width, right = false) => right ? String(value).padStart(width) : String(value).padEnd(width);

/** A compact text table of a report: one row per corpus and path, then the replay per task. */
export function formatReport(report) {
  const { version, skillCommit, skillDirty } = report.implementation;
  const out = [`Offline retrieval metric: doktimoi ${version ?? '?'} (${skillCommit?.slice(0, 7) ?? 'no git'}${skillDirty ? ', local changes' : ''}), ${report.tokenizer} tokens, default budgets`];
  out.push([pad('corpus', 18), pad('path', 13), pad('covered', 9, true), pad('partial', 8, true), pad('phrases', 9, true), pad('tokens', 8, true), pad('tok/phr', 8, true),
    pad('neg claims', 11, true), pad('false abs', 10, true), pad('neg signal', 11, true), pad('sig tok', 8, true), pad('errors', 7, true)].join(' '));
  for (const corpus of report.corpora) {
    if (corpus.error) { out.push(`${pad(corpus.name, 18)} ERROR ${corpus.error}`); continue; }
    for (const [name, row] of Object.entries(corpus.paths)) {
      if (!row.questions) continue;
      out.push([pad(corpus.name, 18), pad(name, 13), pad(row.positives ? `${row.covered}/${row.positives}` : '-', 9, true), pad(row.positives ? row.partial : '-', 8, true),
        pad(row.phrases ? `${row.visiblePhrases}/${row.phrases}` : '-', 9, true), pad(row.tokens, 8, true), pad(row.tokensPerCoveredPhrase ?? '-', 8, true),
        pad(row.negatives ? `${row.correctAbsence}/${row.absenceClaims}/${row.negatives}` : '-', 11, true), pad(row.falseAbsence, 10, true),
        pad(row.negatives ? `${row.termSignals}/${row.termNegatives} ${row.factSignals}+${row.factWeak}/${row.factNegatives}` : '-', 11, true), pad(row.signalTokens, 8, true), pad(row.errors, 7, true)].join(' '));
    }
    if (corpus.ocrUnavailable) out.push(`${pad('', 18)} warning: OCR was unavailable when indexed; image text is missing`);
    if (corpus.excludedQuestions?.length) out.push(`${pad('', 18)} excluded invalid questions: ${corpus.excludedQuestions.join(', ')}`);
  }
  out.push('covered = positives with every expected phrase visible; partial = some but not all; tok/phr = tokens of positive questions per visible phrase',
    'neg claims = correct/claimed/negative questions; false abs = questions with a false absence claim (positives: any "no evidence" claim)',
    'neg signal = term negatives with a correct absence signal/term negatives, fact negatives with one + with only a weak-match signal/fact negatives; sig tok = tokens of the signals');
  if (report.replay) {
    // Prose answers cite lines (share of cited lines shown); JSON answers cite files (files shown/cited).
    const seen = (lines, visibleLines, files, visibleFiles) => lines ? percent(visibleLines, lines) : files ? `${visibleFiles}/${files}` : '-';
    out.push('', 'First-round sufficiency: final-answer citations visible in the first retrieval round (replayed now and as recorded) and in all recorded doktimoi calls');
    out.push([pad('task folder', 42), pad('runs', 5, true), pad('calls', 6, true), pad('tokens', 7, true), pad('rec tok', 8, true), pad('ranges', 8, true),
      pad('1st', 6, true), pad('rec 1st', 8, true), pad('rec all', 8, true)].join(' '));
    for (const row of report.replay.tasks) {
      out.push([pad(row.folder, 42), pad(row.replayed === row.runs ? row.runs : `${row.replayed}/${row.runs}`, 5, true), pad(row.firstRoundCalls, 6, true),
        pad(row.meanTokens ?? '-', 7, true), pad(row.meanRecordedTokens ?? '-', 8, true), pad(row.ranges ? `${row.fullyVisible}/${row.ranges}` : '-', 8, true),
        pad(seen(row.lines, row.visibleLines, row.files, row.visibleFiles), 6, true),
        pad(seen(row.recordedLines, row.recordedVisibleLines, row.recordedFiles, row.recordedVisibleFiles), 8, true),
        pad(seen(row.recordedLines, row.allVisibleLines, row.recordedFiles, row.allVisibleFiles), 8, true)].join(' '));
    }
    out.push('runs = replayed/recorded; calls = first-round doktimoi calls; tokens, rec tok = mean first-round output per run, replayed and recorded;',
      'ranges = cited ranges fully visible in the replay; 1st, rec 1st, rec all = share of cited lines (or cited files) visible');
    for (const run of report.replay.runs.filter(run => run.skipped)) out.push(`not replayed ${run.folder} ${run.pair}-${run.mode}: ${run.skipped}`);
  }
  for (const { folder, reason } of report.replayExcluded ?? []) out.push(`excluded from replay ${folder}: ${reason}`);
  const corpora = Object.entries(report.runtime.corpora).map(([name, time]) => `${name} build ${((time.buildMs ?? 0) / 1000).toFixed(1)} s, searches ${(Object.values(time.paths).reduce((a, b) => a + b, 0) / 1000).toFixed(1)} s, replay ${((time.replayMs ?? 0) / 1000).toFixed(1)} s`);
  out.push('', `Runtime ${(report.runtime.totalMs / 1000).toFixed(1)} s (${corpora.join('; ')}). Results ${report.resultsSha256.slice(0, 12)}.`);
  for (const error of report.errors) out.push(`ERROR ${error}`);
  return out.join('\n');
}

async function main() {
  const { values } = parseArgs({ options: {
    cli: { type: 'string' }, corpus: { type: 'string', multiple: true }, questions: { type: 'string', multiple: true },
    paths: { type: 'string' }, runs: { type: 'string', multiple: true }, 'replay-exclude': { type: 'string', multiple: true }, 'no-replay': { type: 'boolean', default: false },
    output: { type: 'string' }, outputs: { type: 'string' }, work: { type: 'string' }, keep: { type: 'boolean', default: false },
  } });
  const report = await runMetric({ cli: values.cli, corpora: values.corpus, questions: values.questions, paths: values.paths?.split(','),
    runs: values.runs, replayExclude: values['replay-exclude'], replay: !values['no-replay'], outputs: values.outputs, work: values.work, keep: values.keep });
  if (values.output) await fs.writeFile(values.output, `${JSON.stringify(report, null, 2)}\n`);
  console.log(formatReport(report));
  if (report.errors.length) process.exitCode = 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(error); process.exitCode = 1; });
}
