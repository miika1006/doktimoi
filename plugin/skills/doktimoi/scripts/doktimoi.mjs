#!/usr/bin/env node
import fs from 'node:fs/promises';
import { existsSync, realpathSync, watch } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { performance } from 'node:perf_hooks';
import { spawnSync } from 'node:child_process';
import { missingPackages, packageHome, registerPackageResolution, requirePackage } from './dependencies.mjs';
import { logUsage, readUsage, summarizeUsage, usageEntry } from './usage.mjs';
import { contextLines, contextListing, readContext } from './context.mjs';
import { FRONT_MATTER_SOURCE, frontMatterFields, matchesWhere, parseWhere, whereListing } from './front-matter.mjs';
import { joinDashedAsks, parseBatch, passageQuestions, proseRequest, unreadOptions } from './requests.mjs';
import { askedBefore, followed, foundAgain, likely, lineMarks, noteAsked, passagesOf, renderLeftovers } from './leftovers.mjs';
import { referenceFinder } from './references.mjs';
import { addsPassages, citations, joinRanks, remember, renderUnread, searchText, seenBy, sessionId, statementsOf, unreadBy } from './unread.mjs';
import { detect, languageShares } from './language.mjs';
import { STEM_LANGUAGES } from './stem.mjs';
import { namesIn, queryTokens } from './terms.mjs';
import { LONG_OUTPUT_BYTES, MAX_OUTPUT_BYTES, compactTables, onceWarning, renderRetrieval, guardMarkup, retrievalBudget, retrievalBytes } from './pack-retrieval.mjs';
import { hideChildWindows, serve, serverStatus, stopServer, viaServer } from './server.mjs';
import { PROGRESS_FILE, WORKER_COMMAND, endsWithCommand, longUpdate, noteFailure, noteStopped, progressText, readProgress, runDetached, sendReply, trackProgress, wouldStop } from './background.mjs';
import { NO_TELEMETRY } from './network.mjs';
import { MISSING_CONVERTER, createExtraction, extractionConfig, hash, ifMissing, utf8 } from './extraction.mjs';
import { analyse, applyPlan, cleanRun, complete, displayLines, plan, runs } from './select.mjs';
import { cellValues, cleanMarkup, createPass, nextQuestion, passItem, positionalRow } from './output.mjs';
import { hasLegacyFiles, indexFormat, openDatabase, openIndex, openIndexReplacingLegacy, snippetLine } from './store.mjs';

// tiktoken, the lock library, the converters and semantic search load lazily: a CLI call answered
// by the search server needs none of them, and importing them costs most of a second. Their
// packages are installed outside the plugin, so lazy loads resolve them from there.
registerPackageResolution([path.join(skillDirectory(), 'semantic'), skillDirectory()]);
let encoder;
const stamp = stat => [stat.dev, stat.ino, stat.size, stat.mtimeNs, stat.ctimeNs].join(':');
const since = started => Math.round((performance.now() - started) * 100) / 100;
const EXCEL_NOTE = 'Excel formula results are cached, not recalculated.';
const SPREADSHEET = /\.(?:xls[xmb]?|xlt[xm]|ods)$/i;
// The floor is where node:sqlite ships with FTS5: Node 22.13-22.15 bundle SQLite without it
// ("no such module: fts5"); 22.16.0 and 24.0.0 pass the whole suite. Odd majors are not tested.
export function checkRuntime(version = process.versions.node) {
  const [major, minor] = version.split('.').map(Number);
  if ((major === 22 && minor >= 16) || major === 24 || major >= 26) return;
  throw new Error(`Node ${version} is unsupported; use Node 22.16+, 24+ or 26+ (the latest patch release is recommended). This shell uses ${process.execPath}. Use the quoted absolute path of a supported Node executable; desktop apps and login shells may have a different PATH.`);
}
export function tokens(text) {
  encoder ??= requirePackage(skillDirectory(), 'tiktoken').get_encoding('o200k_base');
  return encoder.encode(text, [], []).length;
}

/**
 * Reuses exact o200k_base counts while comparing excerpts in a single request.
 * A newline immediately before an ASCII letter or digit ends a pre-tokenization
 * match, so no token can straddle these cuts. The final output is counted whole.
 * @example const count = createTokenCounter(); count('Q1 evidence E1\n\nE1 terms.md:1-3')
 */
export function createTokenCounter() {
  const cache = new Map();
  let chars = 0;

  /** Bounds both the retained text and the number of short strings per request. */
  function count(text) {
    if (text.length > MAX_OUTPUT_BYTES) return tokens(text);
    let total = 0;
    for (const part of text.split(/(?<=\n)(?=[A-Za-z0-9])/)) {
      let cost = cache.get(part);
      if (cost === undefined) {
        cost = tokens(part);
        if (cache.size >= 2048 || chars + part.length > 512000) {
          cache.clear();
          chars = 0;
        }
        cache.set(part, cost);
        chars += part.length;
      }
      total += cost;
    }
    return total;
  }
  return count;
}

export const reference = item => `${item.source}:${item.location.replace(/^lines:/, '')}`;

/** Tells whether output stays within the token budget and the byte cap that keeps it inline in Claude Code. */
const fits = (text, budget, maxBytes) => tokens(text) <= budget && Buffer.byteLength(text) <= maxBytes;

/** Cuts text to at most `maxTokens` tokens and `maxBytes` UTF-8 bytes, dropping a split last character. */
function truncate(text, maxTokens, maxBytes) {
  const byTokens = new TextDecoder().decode(encoder.decode(encoder.encode(text, [], []).slice(0, maxTokens)));
  return Buffer.from(byTokens).subarray(0, Math.max(0, maxBytes)).toString('utf8').replace(/\uFFFD$/, '');
}

/**
 * Narrows a line-located item to source lines start..end, kept within the lines it holds.
 * @example clipLines({ location: 'lines:5-13', text }, [8, 99]) // { location: 'lines:8-13', text: lines 8-13 }
 */
function clipLines(item, [start, end]) {
  const [, first, last] = /^lines:(\d+)-(\d+)$/.exec(item.location).map(Number);
  const [low, high] = [Math.max(start, first), Math.min(end, last)];
  return { ...item, location: `lines:${low}-${high}`, text: item.text.split('\n').slice(low - first, high - first + 1).join('\n') };
}

/**
 * A chunk's name, which also lets a search check the stored text. The `path` tag marks chunks
 * whose full-text row holds the source path's words: an index update leaves an unchanged chunk's
 * row alone, so a new row layout needs new names.
 */
function chunkId(source, location, body) {
  return hash(`path\0${source}\0${location}\0${body}`).slice(0, 32);
}

/**
 * Sets the language of each chunk write's normalized keys (stem.mjs): the chunk's detected
 * language, else its source's main one, else the folder's, when that language has a stemmer, and
 * '' otherwise (English is stemmed by the main index). Tables and short chunks rarely tell their
 * language by themselves, yet their words inflect like the prose around them.
 * shortcut: an unchanged chunk keeps its fallback language when the folder's main language
 * changes; converterVersion bumps rewrite every chunk.
 */
function assignKeyLanguages(writes, files) {
  const main = weights => Object.entries(weights ?? {}).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0];
  const folder = {};
  for (const file of Object.values(files)) for (const [lang, weight] of Object.entries(file.languages ?? {})) folder[lang] = (folder[lang] ?? 0) + weight;
  const fallback = main(folder);
  for (const write of writes) {
    const lang = write.lang !== 'unknown' ? write.lang : main(write.languages) ?? fallback;
    write.lang = STEM_LANGUAGES.includes(lang) ? lang : '';
    delete write.languages;
  }
}

/**
 * Collects the terms of all queries for the OR fallback of a lexical search that found
 * nothing; one-letter terms and duplicates are dropped, at most eight terms are kept.
 * @example fallbackTerms(['ABC XYZ analyysi 5–7 vk']) // ['ABC', 'XYZ', 'analyysi', 'vk']
 * @example fallbackTerms(['sinetti 152511-080']) // ['sinetti', '152511-080']
 */
function fallbackTerms(queries) {
  const terms = queries.flatMap(queryTokens).filter(term => term.length > 1);
  const unique = [...new Map(terms.map(term => [term.toLowerCase(), term])).values()];
  return unique.length > 1 ? unique.slice(0, 8) : [];
}

/**
 * The words of queries that absence signals report on: longer than one
 * character, lowercased and unique, in query order.
 * @example signalTerms(['Koiravero summa', 'koiran vero']) // ['koiravero', 'summa', 'koiran', 'vero']
 */
function signalTerms(queries) {
  const terms = queries.flatMap(query => queryTokens(query.normalize('NFC')));
  return [...new Set(terms.filter(term => term.length > 1).map(term => term.toLowerCase()))].slice(0, MAX_SIGNAL_TERMS);
}

/**
 * Indexed text in the form literal scans compare: NFC, lowercase, and once more without the
 * Markdown escapes that conversion adds, so `max_size` is found in `max\_size`.
 */
function literalText(body) {
  const lower = body.normalize('NFC').toLowerCase();
  return lower.includes('\\') ? `${lower}\n${lower.replace(MARKDOWN_ESCAPE, '$1')}` : lower;
}

/** Tells whether `needle` occurs in `text` at the start of a word, not only inside longer words. */
function atWordStart(text, needle) {
  for (let at = text.indexOf(needle); at >= 0; at = text.indexOf(needle, at + 1)) {
    if (!at || !/[\p{L}\p{N}_]/u.test(text[at - 1])) return true;
  }
  return false;
}

/**
 * The first paragraph or list of a section, at most MAX_OPENING_LINES lines, skipping blank lines
 * and an HTML comment. undefined when another heading, a table or a code block comes first.
 * @example sectionOpening(['### `maxRetries`', '', '* Default: `3`', '', 'More.'], 1) // { start: 2, end: 2, text: '* Default: `3`' }
 */
function sectionOpening(lines, from) {
  let start = from;
  while (start < lines.length && !lines[start].trim()) start++;
  if (/^\s*<!--/.test(lines[start] ?? '')) {
    while (start < lines.length && !lines[start].includes('-->')) start++;
    start++;
    while (start < lines.length && !lines[start].trim()) start++;
  }
  if (start >= lines.length || /^\s*(?:#{1,6}\s|\||```|~~~|<!--)/.test(lines[start])) return undefined;
  let end = start;
  while (end + 1 < lines.length && end + 1 < start + MAX_OPENING_LINES && lines[end + 1].trim()) end++;
  return { start, end, text: lines.slice(start, end + 1).join('\n') };
}

const MAX_OPENING_LINES = 4;
// A heading or a table row: where documentation defines a name rather than mentions it.
const DEFINING_LINE = /^\s*(?:#{1,6}\s|\|)/;

const sourcesCount = count => `${count} source${count === 1 ? '' : 's'}`;

/**
 * Resolves an absolute path through its nearest existing ancestor, so a Windows 8.3 short name
 * (RUNNER~1) or other letter case matches the canonical index root, also for a missing file.
 * @example canonical('C:\\Users\\RUNNER~1\\docs\\new.md') // 'C:\\Users\\runneradmin\\docs\\new.md'
 */
function canonical(file) {
  for (let existing = file; ; existing = path.dirname(existing)) {
    try { return path.join(realpathSync.native(existing), path.relative(existing, file)); }
    catch { if (path.dirname(existing) === existing) return file; }
  }
}

/** Chunk IDs of a search result: its own, or those of the adjacent hits merged into it. */
const idsOf = item => item.ids ?? [item.id];

/** Tells whether a root-relative source path is the prefix itself or lies under that folder, in either Unicode normalization form (macOS stores names as NFD). */
const under = (source, prefix) => {
  [source, prefix] = [source.normalize('NFC'), prefix.normalize('NFC')];
  return source === prefix || source.startsWith(`${prefix}/`);
};

/** Names the references a read of several had no room for. */
const notRead = refs => `Output cap reached; not read: ${refs.map(ref => `"${ref}"`).join(' ')}`;

/** Creates the retryable error for a source written by someone else while it was being read. */
function sourceChanged(message) { return Object.assign(new Error(message), { code: SOURCE_CHANGED }); }

/** Turns ENOENT from a source deleted between listing and reading into the retryable source-changed error. */
const vanished = source => error => { throw error.code === 'ENOENT' ? sourceChanged(`Source removed while reading: ${source}; retry`) : error; };

/**
 * The record of a source that cannot be read, usually because another program holds it open. Its empty stamp matches
 * no file, so every sync tries it again.
 */
const unreadSource = error => ({ outcome: 'failed', hash: '', stamp: '', bytes: 0, chunks: [],
  warnings: [`Could not be read (${error.code}): another program may hold it open, or access is denied. It is tried again at the next update of the index.`] });

/**
 * Runs a search or read again (it syncs first) when another writer changed or deleted a source
 * meanwhile; agents writing documents while others search hit this routinely.
 */
async function retryOnSourceChange(run) {
  for (let attempt = 1; ; attempt++) {
    try { return await run(attempt); }
    catch (error) {
      if (error.code !== SOURCE_CHANGED || attempt >= SOURCE_CHANGE_ATTEMPTS) throw error;
      await new Promise(resolve => setTimeout(resolve, 200 * attempt));
    }
  }
}

// Claude Code moves tool output above ~25 KB into a file the agent must read separately.
const MAX_BUDGET = 6000;
// Tag characters and bidi overrides are invisible to a person reading along but not to the model.
const CONTROL_CHARACTERS = /[\u0000-\u0008\u000e-\u001f\u007f-\u009f‪-‮⁦-⁩\u{e0000}-\u{e007f}]/gu;
const BUDGET_CAPPED = `--budget capped at ${MAX_BUDGET} tokens per call.`;
/** The hint after a lexical search without results; auto, not hybrid, is the recommended semantic mode. */
const noMatchHint = (semantic, termless) => (termless ? "No query term is in any passage: try other word forms, synonyms or the documents' language"
  : 'Lexical search ANDs the terms of a query: use fewer or rarer terms, or one --query per phrasing') + (semantic ? ', or --mode auto.' : '.');
// Warnings saying that a source's indexed text may lack words of the original, so absence claims name it.
const PARTIAL_TEXT = /OCR|not (?:fully )?(?:indexed|represented|fetched|extracted)|Unextracted|only up to|deleted text/i;
// A term in at most this many sources is reported as rare beside a weak match.
const RARE_SOURCES = 2;
const CANDIDATES = 20;
const MAX_SIGNAL_TERMS = 12;
const AUTO_FALLBACK = 'No passage has every term of a query; these match some terms or the meaning of the first query.';
const OR_FALLBACK = 'No passage has every term of a query; these match some terms. Use fewer or rarer terms, or one --query per phrasing.';
const SOURCE_CHANGED = 'DOKTIMOI_SOURCE_CHANGED';
const SOURCE_CHANGE_ATTEMPTS = 6;
// What reading a file gives when another program holds it open (Windows) or the user may not read it.
const UNREADABLE = new Set(['EBUSY', 'EACCES', 'EPERM']);
const SAFETY_SYNC_MS = 60000;
// SQLite, I/O and permission errors are the index's own failures, never a semantic fallback note.
const STORAGE_ERROR = /^(?:ERR_SQLITE_|SQLITE_|EIO|EACCES|EPERM)/;
const SEMANTIC_MISSING = 'Semantic index missing; run embed before hybrid search';
// Up to this many changed passages are embedded before a search answers, a few seconds on a processor. Only hybrid
// waits for more: after an update of Doktimoi that can be all of them, half an hour in a large folder.
const EMBED_FIRST = 50;
const BRIEF_CHARS = 120;
const MATCH_CHARS = 200;
const MAX_REFS = 20;
// Room kept in a multi-reference read for the notes after the last reference.
const MULTI_READ_RESERVE = { tokens: 300, bytes: 1200 };
const MULTI_READ_BUDGET = MAX_BUDGET * LONG_OUTPUT_BYTES / MAX_OUTPUT_BYTES;
// Backslash escapes that HTML and Office conversion add to Markdown punctuation (turndown).
const MARKDOWN_ESCAPE = /\\([\\`*_{}[\]()#+\-.!|~<>=])/g;
// Only source-line chunks merge: read resolves a joined range for `lines:` alone, other kinds need an exact chunk reference.
const LINE_SPAN = /^(lines:)(\d+)-(\d+)$/;
// Git rewrites its own files during our inventory; .doktimoi is written by the index itself.
const IGNORED_CHANGE = /^\.(doktimoi|git)([\\/]|$)/;
const LOCK_BUSY = 'Index busy: other doktimoi processes (parallel searches, hybrid model loading or a background index update) held the index lock for over 5 minutes. Run fewer searches at once, or retry later.';
const BUSY = Symbol('index busy');
// How long a query with a usable index waits for an index update before answering from the index as it is.
const BUSY_WAIT_MS = 1000;
const UPDATING_NOTE = 'Index not up to date yet; very recent changes may be missing.';
const SKIPPED_NOTE = 'their sources changed after indexing; search again shortly.';
const LOST_LOCK = 'Index lock lost: this doktimoi process stalled for over 60 s (parallel hybrid searches loading the model, or a busy machine) and another process took over the index. Nothing more was written; retry the search.';

/** Says that results come from an index being updated and how many matches that left out. */
const updatingNote = skipped => `${UPDATING_NOTE}${skipped ? ` ${skipped} ${skipped === 1 ? 'match was' : 'matches were'} left out: ${SKIPPED_NOTE}` : ''}`;

/** Renders one read result with its notes; `extra` is a call-wide note placed before the continuation, `pass` the call's output pass. */
function renderRead(item, extra, pass) {
  return render({ results: [item], note: [SPREADSHEET.test(item.source) && EXCEL_NOTE, extra, item.continuation].filter(Boolean).join(' ') || undefined }, pass);
}

/**
 * Trims a line and cuts it to MATCH_CHARS characters around the match at `at`, marking cuts with an ellipsis.
 * @example clipAround('  short line ', 2) // 'short line'
 */
function clipAround(line, at) {
  if (line.trim().length <= MATCH_CHARS) return line.trim();
  const start = Math.max(0, Math.min(at - 60, line.length - MATCH_CHARS));
  return `${start ? '…' : ''}${line.slice(start, start + MATCH_CHARS).trim()}${start + MATCH_CHARS < line.length ? '…' : ''}`;
}

/** Cleans abandoned writes under the index lock. A replacement server publishes under its own lock. */
async function removeOrphanTemps(dir) {
  for (const name of await ifMissing(fs.readdir(dir), [])) {
    if (!name.endsWith('.tmp')) continue;
    if (name.startsWith('server.json.') && await ifMissing(fs.lstat(path.join(dir, 'server.lock')))) continue;
    await fs.rm(path.join(dir, name), { force: true });
  }
}

export function excerpt(text, query, maxChars = 600, db, words = 48) {
  const terms = (query.match(/[\p{L}\p{N}_]+/gu) ?? []).sort((a, b) => b.length - a.length);
  if (db && terms.length) {
    // Use the same Porter tokenizer as retrieval so inflected/prefix hits survive clipping.
    db.exec("CREATE VIRTUAL TABLE IF NOT EXISTS temp.doktimoi_excerpt USING fts5(body, tokenize='porter unicode61')");
    db.exec('DELETE FROM temp.doktimoi_excerpt');
    try {
      db.prepare('INSERT INTO temp.doktimoi_excerpt(body) VALUES (?)').run(text);
      const row = db.prepare("SELECT snippet(doktimoi_excerpt, 0, '', '', ' … ', ?) AS text FROM temp.doktimoi_excerpt WHERE doktimoi_excerpt MATCH ?")
        .get(words, terms.map(term => `"${term}"*`).join(' OR '));
      if (row?.text) return withMissingTerms(row.text, text, terms);
    } finally { db.exec('DELETE FROM temp.doktimoi_excerpt'); }
  }
  const hit = snippetLine(text, terms.join(' '));
  const lines = text.split('\n');
  const window = lines.slice(Math.max(0, hit - 2), hit + 2).join('\n');
  if (window.length <= maxChars) return window;
  const line = lines[hit - 1];
  const lower = line.toLowerCase();
  const match = terms.map(term => lower.indexOf(term.toLowerCase())).find(index => index >= 0) ?? 0;
  const start = Math.max(0, match - Math.floor(maxChars / 3));
  return line.slice(start, start + maxChars);
}

/**
 * Adds the first line holding each query term that the snippet window missed (at most two lines),
 * because a window drawn to frequent weak matches can hide the rare term that made the passage a hit.
 * @example withMissingTerms('… purposeful access …', 'role: inventory\npurposeful access', ['inventory']) // '… purposeful access … … role: inventory'
 */
function withMissingTerms(snippet, text, terms) {
  const extra = [];
  for (const term of terms.map(value => value.toLowerCase())) {
    if (extra.length >= 2 || term.length < 3 || [snippet, ...extra].some(part => part.toLowerCase().includes(term))) continue;
    const line = text.split('\n').find(candidate => candidate.toLowerCase().includes(term));
    if (line) extra.push(clipAround(line, line.toLowerCase().indexOf(term)));
  }
  return [snippet, ...extra].join(' … ');
}

/** Cite only the source lines visible in a clipped passage when it maps uniquely to the original. */
function citedExcerpt(item, text) {
  const result = { ...item, text, excerpt: true };
  const span = LINE_SPAN.exec(item.location);
  if (!span) return result; // Converted files need their original chunk location for read().
  const visible = text.replace(/^ … | … $/g, '');
  const start = item.text.indexOf(visible);
  if (!visible || start < 0 || item.text.indexOf(visible, start + 1) !== -1) return result;
  const first = Number(span[2]) + item.text.slice(0, start).split('\n').length - 1;
  result.location = `lines:${first}-${first + visible.split('\n').length - 1}`;
  return result;
}

/**
 * Renders a search or read payload. Without `pass` it prints the text as selected, which is what
 * every budget check measures; with the call's output pass (output.mjs) it prints the final
 * output, which only drops or shortens text.
 */
export function render(payload, pass) {
  const note = noteOf(payload);
  if (!payload.results.length) return (payload.more ? 'No evidence fits this budget; increase --budget.' : payload.empty ?? 'No matching evidence.') + (note ? `\n[${note}]` : '');
  if (payload.exact) return renderMatches(payload, pass);
  // Brief results keep the two innermost headings: the outer ones repeat the document title on every hit.
  const warned = new Map();
  let text = payload.brief ? payload.results.map(item => `${reference(item)}${item.heading ? ` — ${item.heading.split(' > ').slice(-2).join(' > ')}` : ''}\n  ${item.text}`).join('\n') : payload.results.map(item => {
    let heading = breadcrumb(item);
    let body = compactTables(guardMarkup(pass ? cleanMarkup(item.text) : item.text));
    if (pass) ({ heading, text: body } = passItem(pass, item, heading, body, numbering(item)));
    return `${reference(item)}\n${heading ? `${heading}\n` : ''}${body}${item.versions ? `\n${item.versions}` : ''}${item.visual ? `\n[Visual: ${item.visual}]` : ''}${item.warning ? `\n${onceWarning(warned, item.warning)}` : ''}${item.excerpt && !item.marked ? '\n[Excerpt; expand before relying on omitted conditions.]' : ''}`;
  }).join('\n\n');
  if (payload.more) text += '\n[More matches available.]';
  if (note) text += `\n[${note}]`;
  return text;
}

/**
 * The source line number of each line of a result's text, or null when its lines have none:
 * from the selection for an excerpt with omission markers, else counted from its `lines:` span.
 */
function numbering(item) {
  if (item.numbers) return item.numbers;
  const span = LINE_SPAN.exec(item.location ?? '');
  const count = item.text.split('\n').length;
  if (!span || item.marked || Number(span[3]) - Number(span[2]) + 1 !== count) return null;
  return Array.from({ length: count }, (_, k) => Number(span[2]) + k);
}

// A date (5.12.2025/1099, 2024-01-31), a year or a version number inside a heading.
const VERSION = /(?<=^|[\s(])(?:\d{1,2}\.\d{1,2}\.\d{4}(?:\/\d+)?|\d{4}-\d{2}-\d{2}|(?:19|20)\d{2}|v?\d+\.\d+(?:\.\d+)?)(?=$|[\s),;:])/g;

/**
 * The last heading of a heading path without its dates and versions, when it has any and what
 * is left still names something (two letters or a §); undefined otherwise.
 * @example versionKey('Laki > Liite (5.12.2025/1099)') // { key: 'Liite', heading: 'Liite (5.12.2025/1099)' }
 */
function versionKey(path) {
  const heading = (path ?? '').split(' > ').at(-1).trim();
  if (!heading.match(VERSION)) return undefined;
  const key = heading.replace(VERSION, '').replace(/\(\s*\)/g, '').replace(/\s+/g, ' ').trim();
  return /\p{L}{2}|§/u.test(key) ? { key, heading } : undefined;
}

/**
 * Names the rows first..last that are not in `present`, as ranges.
 * @example missingRows(4, 9, new Set([4, 5, 9])) // '6-8'
 */
function missingRows(first, last, present) {
  const ranges = [];
  for (let row = first; row <= last; row++) {
    if (present.has(row)) continue;
    if (ranges.at(-1)?.[1] === row - 1) ranges.at(-1)[1] = row; else ranges.push([row, row]);
  }
  return ranges.map(([a, b]) => a === b ? `${a}` : `${a}-${b}`).join(', ') || undefined;
}

/** The note line of a payload: its general notes, then its absence signals (kept apart so batch prints a repeated general note once). */
const noteOf = payload => [payload.note, payload.signal].filter(Boolean).join(' ');

/**
 * Renders an exact listing like `rg -n`: each file once, then its matching lines.
 * @example renderMatches({ results: [{ source: 'a.md', lines: [{ at: 12, text: 'Log.Rest stays' }] }], more: 0 }) // 'a.md\n  12: Log.Rest stays'
 */
function renderMatches(payload, pass) {
  let label;
  const text = payload.results.map(file => {
    const heading = file.fallback && file.fallback !== label ? fallbackLabel(file.fallback) : '';
    label = file.fallback;
    return `${heading}${file.source}\n${(pass ? groupedLines(file) : file.lines.map(matchLine)).join('\n')}`;
  }).join('\n');
  const more = payload.more ? `\n[${payload.more} more matching ${payload.more === 1 ? 'line' : 'lines'} not shown; narrow with --path, --exclude or a longer phrase.]` : '';
  const note = noteOf(payload);
  return `${text}${more}${note ? `\n[${note}]` : ''}`;
}

/**
 * Exact-listing lines of one file for printing: CSV rows under their chunk location, given once
 * per run of rows, with cells by position in tables of at most five columns.
 * @example groupedLines({ lines: [{ at: 'csv-lines:2-9', text: 'row 3: 1="a" | 2="b"' }] }) // ['  csv-lines:2-9:', '    row 3: "a" | "b"']
 */
function groupedLines(file) {
  const out = [];
  let location;
  for (const line of file.lines) {
    if (typeof line.at !== 'string' || !/^csv-lines:/.test(line.at)) { out.push(matchLine(line)); location = undefined; continue; }
    if (line.at !== location) out.push(`  ${line.at}:`);
    location = line.at;
    out.push(`    ${positionalRow(line.text) ?? line.text}`);
  }
  return out;
}

/** One line of an exact listing: its source line number or chunk location, then its text. */
const matchLine = line => `  ${line.at}: ${line.text}`;

/**
 * An exact phrase typed with CSV separators as cells joined by U+0001, the form cellValues rows
 * are compared in; null for a phrase without two cells.
 * @example cellPhrase('"sweden","swe",2024') // 'sweden\u0001swe\u00012024'
 */
function cellPhrase(needle) {
  if (!/[,;\t|]/.test(needle)) return null;
  const parts = needle.split(/[,;\t|]/).map(part => part.trim().replace(/^"(.*)"$/, '$1').trim());
  return parts.filter(Boolean).length >= 2 ? parts.join('\u0001') : null;
}

const isCsvChunk = (source, chunk) => /^csv-lines:/.test(chunk.location) && /\.(?:csv|tsv)$/i.test(source ?? '');

/** Lowercase words of a CSV row or phrase for the in-order fallback; dots inside numbers stay. */
const rowWords = text => (text.toLowerCase().match(/[\p{L}\p{N}.]+/gu) ?? []).map(word => word.replace(/^\.+|\.+$/g, '')).filter(Boolean);

/** Tells whether `wanted` occurs in `words` in order, other words allowed between. */
function inOrder(words, wanted) {
  let next = 0;
  for (const word of words) if (word === wanted[next] && ++next === wanted.length) return true;
  return false;
}

/** The heading of fallback rows in an exact listing, which do not hold the phrase as typed. */
const fallbackLabel = phrase => `[No row holds "${phrase}" as typed; rows with its words in order:]\n`;

/**
 * Returns the heading path of a result without the trailing headings its text already starts
 * with, so a heading is printed once.
 * @example breadcrumb({ heading: 'Guide > Setup', text: '## Setup\n\nRun it.' }) // 'Guide'
 */
function breadcrumb(item) {
  if (!item.heading) return '';
  const lines = item.text.split('\n');
  const body = lines.findIndex(line => line.trim() && !/^#{1,6}\s/.test(line));
  const own = new Set(lines.slice(0, body < 0 ? lines.length : body).filter(Boolean).map(line => line.replace(/^#+\s*/, '')));
  const parts = item.heading.split(' > ');
  while (parts.length && (own.has(parts.at(-1)) || item.text === parts.at(-1) || item.text.startsWith(`${parts.at(-1)}\n`))) parts.pop();
  return parts.join(' > ');
}

/**
 * Opens a folder's index. Index updates (sync, refresh, embed) take the index write lock only
 * while they write; searches and reads run without it, several at a time, after bringing the
 * index up to date and reloading the manifest if another process changed it.
 * @param {string} directory the documentation folder
 * @param {{ modelIdleMs?: number, watch?: boolean, embedder?: object }} [options] `modelIdleMs`: how
 *   long a loaded embedding model may stay idle; `watch`: watch the folder and sync before a search
 *   or read only after a change (or every minute), instead of on every call, for a long-lived
 *   process; `embedder`: a stand-in for the embedding model (tests), see semantic/index.mjs
 */
export async function openProject(directory, { modelIdleMs, watch: watchSources = false, embedder } = {}) {
  checkRuntime();
  const [{ default: lockfile }, { convert, documentError, inventory, safePath, tabularFormats }] = await Promise.all([
    import('proper-lockfile'), import('./sources.mjs')]);
  const root = await fs.realpath(directory);
  const converterVersion = JSON.stringify({ version: 50, ...extractionConfig() });
  const cache = await safePath(root, '.doktimoi');
  await fs.mkdir(cache, { recursive: true });
  // Earlier versions' chunks, records, ocr, manifest.json and dirty are checked too: replacing them deletes them.
  for (const name of ['chunks', 'records', 'visuals', 'ocr', 'manifest.json', 'index.sqlite', 'index.sqlite-wal', 'index.sqlite-shm', 'dirty', 'write.lock', 'server.json', 'server.lock', PROGRESS_FILE]) {
    await safePath(cache, name);
  }
  const indexFile = path.join(cache, 'index.sqlite');
  const visualDir = path.join(cache, 'visuals');
  let held = null;
  const assertLock = () => { if (held?.lost) throw held.lost; };

  /**
   * Runs `work` holding the index write lock, released afterwards so that a long-lived process
   * (the search server) leaves the index to hooks and other sessions between operations.
   */
  async function locked(work, { wait = true } = {}) {
    const current = held = { lost: null };
    let release;
    try {
      release = await lockfile.lock(root, {
        // The default throws from a timer and kills the process mid-write; instead block further index writes.
        onCompromised: error => { current.lost = new Error(LOST_LOCK, { cause: error }); },
        // Loading the embedding model or a busy machine can stall the event loop for seconds; a 10 s
        // threshold made concurrent agents' holders crash with ECOMPROMISED, often mid-write.
        // Refreshing every 5 s keeps older doktimoi versions (10 s threshold) from stealing the lock unless a stall exceeds ~5 s.
        realpath: false, lockfilePath: path.join(cache, 'write.lock'), stale: 60000, update: 5000,
        // A background refresh may hold the lock while extracting Office/PDF/OCR sources; wait up to ~5 minutes,
        // or about a second when the caller can answer from the current index instead.
        retries: wait ? { retries: 300, minTimeout: 100, maxTimeout: 1000 } : { retries: 4, minTimeout: 100, maxTimeout: 400 },
      });
    } catch (error) {
      if (error.code !== 'ELOCKED') throw error;
      if (!wait) return BUSY;
      throw new Error(LOCK_BUSY, { cause: error });
    }
    try {
      for (const dir of [cache, visualDir]) await removeOrphanTemps(dir);
      return await work();
    } finally { await release().catch(error => { if (!current.lost) throw error; }); }
  }

  const gate = createGate();
  // fs.watch misses changes on network and WSL shares (\\server\share, \\wsl.localhost\...); sync on every call there.
  const changes = watchSources && !root.startsWith('\\\\') ? watchFolder(root) : null;

  let index, engine, manifest, revision, metadata, lastUpdate, syncing = null, syncStartedAt = 0, upgrading = null;

  /** Reloads the manifest and chunk metadata when another process updated the index since this process last read or wrote it. */
  function loadManifest() {
    if (manifest && index.revision() === revision) return;
    const snapshot = index.snapshot();
    const loaded = JSON.parse(snapshot.manifest ?? '{"version":2,"files":{}}');
    if (loaded.version !== 2 || !loaded.files || typeof loaded.files !== 'object') throw new Error('Unsupported cache; rebuild in a fresh .doktimoi directory');
    manifest = loaded;
    revision = snapshot.revision;
    indexMetadata();
  }

  /** Maps each cached chunk ID of the manifest to its source metadata. */
  function indexMetadata() {
    metadata = new Map();
    for (const [source, file] of Object.entries(manifest.files)) {
      if (file.recordsHash !== undefined && !/^[0-9a-f]{64}$/.test(file.recordsHash)) throw new Error('Invalid record cache hash');
      for (const chunk of file.chunks) {
        if (!/^[a-f0-9]{32}$/.test(chunk.id)) throw new Error('Invalid cached chunk ID');
        if (chunk.visual && !/^\.doktimoi\/visuals\/[a-f0-9]{64}\.png$/.test(chunk.visual)) throw new Error('Invalid visual reference');
        metadata.set(chunk.id, { ...chunk, source, hash: file.hash, warnings: file.warnings });
      }
    }
  }

  /**
   * Opens the index without the lock when it is built in this version's format, so queries need
   * not wait while another process updates it (SQLite's WAL lets readers in); null otherwise.
   */
  async function openBuilt() {
    if (await hasLegacyFiles(cache) || !await ifMissing(fs.stat(indexFile), false)) return null;
    const opened = openIndex(indexFile, { create: false });
    if (opened?.manifest() !== undefined) return opened;
    opened?.close();
    return null;
  }

  try {
    index = await openBuilt();
    // A new index, or one of an earlier version, is created under the lock; the next sync fills it.
    if (!index) await locked(async () => { index = await openIndexReplacingLegacy(cache); });
    loadManifest();

    /**
     * Loads semantic search on first use. Its package is optional and installed only with the
     * user's consent; without it this throws how to install it.
     */
    async function semanticEngine() {
      if (engine) return engine;
      const semantic = await import('../semantic/index.mjs');
      if (!embedder && !semantic.installed()) throw semanticMissing(semantic.installCommand());
      return (engine = semantic.createEngine({ embedder, idleMs: modelIdleMs }));
    }

    async function loadRecords(source) {
      const file = manifest.files[source];
      if (!file?.recordsHash) return [];
      if (!/^[0-9a-f]{64}$/.test(file.recordsHash)) throw new Error('Invalid record cache hash');
      const bytes = index.record(file.recordsHash);
      // Another process's update removed the records this process's manifest names.
      if (!bytes) throw sourceChanged(`Source removed while reading: ${source}; retry`);
      if (hash(bytes) !== file.recordsHash) throw new Error(`Cached records for ${source} were modified; rebuild the cache`);
      const data = JSON.parse(bytes);
      if (data.source !== source || data.sourceHash !== file.hash || data.converter !== manifest.converter || !Array.isArray(data.records))
        throw new Error(`Invalid record source binding for ${source}; rebuild the cache`);
      return data.records;
    }

    /** The OCR results of earlier updates, kept in the index so unchanged images are not recognized again. */
    const ocrCache = { get: key => index.ocr(key), put: (key, text) => { assertLock(); index.putOcr([[key, text]]); } };

    /** The size of each source that an update has to convert, 0 for one that it skips as unchanged or that is gone. */
    async function bytesToConvert(sources, verify) {
      const sizes = [];
      for (const source of sources) {
        const stat = await fs.stat(path.join(root, source), { bigint: true }).catch(() => null);
        const unchanged = !verify && manifest.converter === converterVersion && stat && manifest.files[source]?.stamp === stamp(stat);
        sizes.push(stat && !unchanged ? Number(stat.size) : 0);
      }
      return sizes;
    }

    /** Synchronizes the index while other processes can see how far it has come. */
    async function sync(options) {
      const progress = trackProgress(cache);
      try { return await syncSources(progress, options); } finally { await progress.close(); }
    }

    /** Converts the changed sources, commits them, then updates the routing hint from the committed inventory. */
    async function syncSources(progress, { verify = false, explicit = false, strict = false, scope, paths = [], exclude = [] } = {}) {
      const started = performance.now();
      syncStartedAt = Date.now();
      const listing = await inventory(root);
      const next = { version: 2, converter: converterVersion, files: Object.create(null), unsupported: listing.unsupported };
      const storedRecords = index.recordHashes();
      const newRecords = new Map();
      const active = index.activeNames();
      const writes = [];
      let changed = 0, touched = 0, hashedBytes = 0;
      const extraction = createExtraction(visualDir, ocrCache);
      progress.total = listing.files.length;
      progress.pictures = () => extraction.stats.ocrCalls + extraction.stats.ocrCacheHits;
      progress.sizes = () => bytesToConvert(listing.files, verify);
      try {
      for (const [at, source] of listing.files.entries()) {
        progress.done = at;
        const file = await safePath(root, source);
        const before = await fs.stat(file, { bigint: true }).catch(vanished(source));
        const signature = stamp(before);
        const old = manifest.converter === converterVersion ? manifest.files[source] : undefined;
        // Records or chunks missing from the index (never after a committed update) are converted again.
        const missing = !!old && ((old.recordsHash && !storedRecords.has(old.recordsHash)) || old.chunks.some(chunk => !active.has(chunk.id)));
        if (!missing && verify && old?.recordsHash) await loadRecords(source);
        if (!verify && !missing && old?.stamp === signature) { next.files[source] = old; continue; }
        const raw = await fs.readFile(file).catch(error => UNREADABLE.has(error.code) ? unreadSource(error) : vanished(source)(error));
        if (raw.outcome) {
          const known = old?.warnings?.[0] === raw.warnings[0];
          next.files[source] = known ? old : raw;
          if (!known) changed++;
          continue;
        }
        hashedBytes += raw.length;
        const after = await fs.stat(file, { bigint: true }).catch(vanished(source));
        if (signature !== stamp(after)) throw sourceChanged(`Source changed while reading: ${source}; retry`);
        const digest = hash(raw);
        // build (verify) retries files skipped for a missing converter, e.g. after LibreOffice was installed.
        if (!missing && old?.hash === digest && !(verify && (old.outcome !== 'indexed' || old.ocrUnavailable || old.warnings?.some(warning => /requires LibreOffice/.test(warning))))) {
          next.files[source] = { ...old, stamp: signature };
          if (old.stamp !== signature) touched++;
          continue;
        }
        const result = await convert(source, raw, extraction).catch(error => {
          if (error.code === MISSING_CONVERTER) return { outcome: 'skipped', skipped: true, warnings: [`${error.message}; skipped until it changes or build runs.`], chunks: [] };
          if (documentError(source, error)) return { outcome: 'failed', warnings: [error.message.slice(0, 300)], chunks: [] };
          throw new Error(`${source}: ${error.message}`, { cause: error });
        });
        let recordsHash;
        if (result.records?.length) {
          const bytes = JSON.stringify({ source, sourceHash: digest, converter: converterVersion, records: result.records });
          recordsHash = hash(bytes);
          if (storedRecords.has(recordsHash)) {
            if (hash(index.record(recordsHash)) !== recordsHash) throw new Error(`Cached records for ${source} were modified; rebuild the cache`);
          } else newRecords.set(recordsHash, Buffer.from(bytes));
        }
        const meta = !result.outcome && FRONT_MATTER_SOURCE.test(source) ? frontMatterFields(utf8(raw), requirePackage(skillDirectory(), 'yaml').parse) : undefined;
        const unextracted = result.unextracted || result.warnings.some(warning => /OCR (?:is )?(?:disabled|unavailable)|not OCRed|External image not fetched/i.test(warning));
        // build retries files whose images could not be OCRed, e.g. once the language data is reachable.
        const ocrUnavailable = result.warnings.some(warning => /OCR unavailable/.test(warning));
        // Text weight per detected language, so files can tell agents which language to query in.
        const detected = result.chunks.map(chunk => detect(chunk.text).lang);
        const languages = {};
        result.chunks.forEach((chunk, i) => { if (detected[i] !== 'unknown') languages[detected[i]] = (languages[detected[i]] ?? 0) + chunk.text.length; });
        next.files[source] = { outcome: result.outcome ?? 'indexed', ...(Object.keys(languages).length && { languages }), ...(unextracted && { unextracted }), ...(ocrUnavailable && { ocrUnavailable }), ...(recordsHash && { recordsHash }), ...(meta && { meta }), hash: digest, stamp: signature, bytes: raw.length, ...(result.skipped && { skipped: true }), warnings: result.warnings, chunks: result.chunks.map((chunk, at) => {
          // The source path goes to its own low-weight column (store.mjs), never into the text:
          // repeated in the text it made filename-only hits outrank actual evidence in BM25.
          // A chunk without a heading gets a title of no search terms: a placeholder word would match queries.
          const body = `# ${chunk.heading || '-'}\n\n${chunk.text}`;
          const id = chunkId(source, chunk.location, body);
          writes.push({ id, body, lang: detected[at], languages, source });
          return { id, location: chunk.location, heading: chunk.heading, visual: chunk.visual };
        }) };
        changed++;
      }
      progress.done = progress.total;
      } finally { await extraction.close(); }
      assignKeyLanguages(writes, next.files);
      const removed = Object.keys(manifest.files).filter(source => !next.files[source]).length;
      const wanted = new Set(Object.values(next.files).flatMap(f => f.chunks.map(c => c.id)));
      const obsolete = [...active].filter(id => !wanted.has(id));
      const keptRecords = new Set(Object.values(next.files).filter(file => file.recordsHash).map(file => file.recordsHash));
      const staleRecords = [...storedRecords].filter(digest => !keptRecords.has(digest));
      const unsupportedChanged = JSON.stringify(manifest.unsupported) !== JSON.stringify(next.unsupported);
      let indexMode;
      if (changed || removed || obsolete.length || !Object.keys(manifest.files).length) {
        const full = verify || manifest.converter !== converterVersion || !Object.keys(manifest.files).length;
        // Sorted by chunk name, a full build gives equal-scoring chunks the same order on every platform.
        const ordered = full ? writes.toSorted((a, b) => a.id.localeCompare(b.id)) : writes;
        assertLock();
        // Chunks, records and manifest change in one transaction: an interrupted update leaves the previous index whole.
        revision = index.update({ writes: ordered, obsolete, expected: wanted.size, manifest: JSON.stringify(next), records: { put: newRecords, remove: staleRecords } });
        indexMode = { index: full ? 'full' : 'incremental' };
        const visuals = new Set(Object.values(next.files).flatMap(f => f.chunks.map(c => c.visual).filter(Boolean)));
        for (const name of await ifMissing(fs.readdir(visualDir), [])) {
          if (/^[a-f0-9]{64}\.png$/.test(name) && !visuals.has(`.doktimoi/visuals/${name}`)) { assertLock(); await fs.unlink(path.join(visualDir, name)); }
        }
        const unusedOcr = index.ocrKeys().filter(key => !visuals.has(`.doktimoi/visuals/${key.slice(0, 64)}.png`));
        if (unusedOcr.length) { assertLock(); index.removeOcr(unusedOcr); }
      } else if (touched || staleRecords.length || unsupportedChanged) {
        assertLock();
        revision = index.update({ manifest: JSON.stringify(next), records: { remove: staleRecords } });
      }
      manifest = next;
      indexMetadata();
      if (changed || removed || touched || !lastUpdate || explicit || unsupportedChanged) { await updateSmallHint(); await updateRecordsHint(); }
      lastUpdate = { files: listing.files.length, chunks: metadata.size, changed, removed, hashedBytes, ...indexMode, ...extraction.stats,
        unsupported: listing.unsupported, warnings: Object.entries(next.files).flatMap(([file, value]) => value.warnings.map(warning => ({ file, warning }))),
        ms: since(started) };
      if (explicit || strict) {
        const wanted = sourceFilter(scope, paths, exclude);
        const failed = Object.entries(manifest.files).find(([source, file]) => (!wanted || wanted(source)) && file.outcome === 'failed');
        if (failed) throw new Error(`${failed[0]}: ${failed[1].warnings[0]} (healthy sources published)`);
        const note = strict && coverageNote(wanted, true);
        if (note) throw new Error(note);
      }
      return lastUpdate;
    }

    /**
     * Resolves a read reference to chunks. A chunk ID or exact reference gives that chunk. For
     * `lines:a-b` sources, `source:N` gives the chunk containing line N, else the next chunk after
     * it, else the last one before it; `source:N-M` gives every chunk overlapping N..M in order
     * with `range` [N, M] set (as `source:N` when none does). `source:csv-lines:N-M` does the same
     * for CSV chunks. Strict references retain all overlapping chunks for clipping, while a
     * single row without an explicit end returns the whole containing chunk.
     * @example chunksForReference('Raportointi.md:1-60') // [{ id, first: 1, last: 24 }, { id, first: 26, last: 58 }]
     */
    function chunksForReference(ref, strict = false) {
      if (metadata.has(ref)) return [{ id: ref }];
      const entries = [...metadata.entries()];
      const exact = entries.find(([, item]) => reference(item) === ref);
      if (exact) return [{ id: exact[0] }];
      const snapped = snapToPassages(ref, entries);
      if (snapped && (!strict || snapped.snapped.inside)) return snapped;
      const [, source, csv, start, end = start, ranged] = /^(.+?)(:csv-lines)?:(\d+)(?:-((\d+)))?$/.exec(ref) ?? [];
      if (!strict && ranged && Number(start) > Number(end)) throw new Error(`The range of ${ref} ends before it starts; put the smaller number first`);
      const ranges = kind => entries.flatMap(([id, item]) => {
        const [, first, last] = item.source === source && new RegExp(`^${kind}:(\\d+)-(\\d+)$`).exec(item.location) || [];
        return first ? [{ id, first: Number(first), last: Number(last) }] : [];
      }).sort((a, b) => a.first - b.first);
      let chunks = csv ? [] : ranges('lines');
      // A CSV source cited as plain `file.csv:1-5` means its csv-lines.
      const csvLines = !chunks.length;
      if (csvLines) chunks = ranges('csv-lines');
      const overlapping = chunks.filter(chunk => chunk.first <= Number(end) && Number(start) <= chunk.last);
      if (strict && (!overlapping.length || Number(start) < 1 || Number(start) > Number(end) || !Number.isSafeInteger(Number(end)))) return [];
      if (csvLines && overlapping.length) {
        if (strict) return Number(start) < chunks[0].first || Number(end) > chunks.at(-1).last ? [] : overlapping;
        return ranged ? Object.assign(overlapping, { rows: [Number(start), Number(end)] }) : overlapping.slice(0, 1);
      }
      if (strict && Number(end) > chunks.at(-1).last) overlapping.checkEnd = Number(end);
      if (overlapping.length) return ranged ? Object.assign(overlapping, { range: [Number(start), Number(end)] }) : overlapping;
      const near = chunks.find(chunk => chunk.first > Number(start)) ?? chunks.at(-1);
      return near ? [near] : [];
    }

    /**
     * A range on a page, OCR page, sheet or other numbered location that does not match a passage
     * (`page:4:extracted-lines:12-46` where the passages are 12-18 and 20-46): the passages of the
     * same location kind that it overlaps, with `inside` set when one passage holds the whole range, as
     * the excerpts of a batch cite it. Every debriefed pdf-office run lost a round to the error.
     */
    function snapToPassages(ref, entries) {
      const source = Object.keys(manifest.files).filter(key => ref.startsWith(key + ':')).sort((a, b) => b.length - a.length)[0];
      const [, prefix, start, end] = source && /^(.*\D)(\d+)-(\d+)$/.exec(ref.slice(source.length + 1)) || [];
      if (!prefix || prefix === 'lines:' || prefix === 'csv-lines:' || Number(start) > Number(end)) return null;
      const pattern = new RegExp(`^${prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(\\d+)-(\\d+)$`);
      const overlapping = entries.flatMap(([id, item]) => {
        const [, first, last] = item.source === source && pattern.exec(item.location) || [];
        return first && Number(first) <= Number(end) && Number(start) <= Number(last) ? [{ id, first: Number(first), last: Number(last), location: item.location }] : [];
      }).sort((a, b) => a.first - b.first);
      return overlapping.length ? Object.assign(overlapping, { snapped: { source, prefix, start: Number(start), end: Number(end), inside: overlapping[0].first <= Number(start) && Number(end) <= overlapping[0].last } }) : null;
    }

    /** The passages a snapped range overlaps, in order, under one location spanning them. */
    async function joinSnapped(chunks) {
      const items = [];
      const verified = new Map();
      for (const chunk of chunks) items.push(await evidence(chunk.id, verified));
      return { ...items[0], location: `${chunks.snapped.prefix}${chunks[0].first}-${chunks.at(-1).last}`, text: items.map(item => item.text).join('\n'), asked: askedLines(chunks, items) };
    }

    /**
     * The lines of a snapped range alone, with their numbers, or null when the passages are not numbered
     * line by line (sheet rows) or hold nothing else.
     */
    function askedLines(chunks, items) {
      const { prefix, start, end } = chunks.snapped;
      if (!prefix.endsWith('lines:')) return null;
      const all = items.flatMap((item, k) => item.text.split('\n').map((text, n) => ({ text, number: chunks[k].first + n, last: chunks[k].last })));
      const asked = all.filter(line => line.number >= start && line.number <= end);
      return asked.length && asked.length < all.length && all.every(line => line.number <= line.last) ? asked : null;
    }

    /**
     * The rows `chunks.rows` [first, last] of a CSV source from the chunks that overlap them, under
     * the file's `columns:` line. `missing` lists the requested rows none of those chunks holds.
     * shortcut: rows are matched by their record number, which equals the physical line unless a
     * quoted cell spans lines or a `sep=` line leads; rows not found are named in the note.
     */
    async function csvRows(chunks) {
      const [first, last] = chunks.rows;
      const verified = new Map();
      const items = [];
      for (const chunk of chunks) items.push(await evidence(chunk.id, verified));
      const all = items.flatMap(item => item.text.split('\n'));
      const number = line => Number(/^row (\d+): /.exec(line)?.[1] ?? NaN);
      const rows = all.filter(line => number(line) >= first && number(line) <= last);
      const header = all.find(line => /^columns: /.test(line)) ?? all.find(line => number(line) === 1)?.replace(/^row 1: /, 'columns: ');
      const present = new Set(rows.map(number));
      const shown = rows.map(number);
      return { ...items[0], location: shown.length ? `csv-lines:${shown[0]}-${shown.at(-1)}` : items[0].location,
        text: [...(header && !present.has(1) ? [header] : []), ...rows].join('\n'), rows: { first, last, missing: missingRows(first, last, present) } };
    }

    /**
     * Ends a clipped CSV read on a whole row, cites the rows shown and names the requested rows it
     * does not show: those the source lacks and those the output cap cut, with the read for the rest.
     */
    function clippedRows(result, item, cut) {
      const number = line => Number(/^row (\d+): /.exec(line)?.[1] ?? NaN);
      let lines = result.text.split('\n');
      if (cut && lines.length > 1) lines = lines.slice(0, -1);
      const shown = lines.map(number).filter(Number.isFinite);
      const { first, last, missing } = item.rows;
      const notes = [];
      if (missing) notes.push(`No ${/[-,]/.test(missing) ? 'rows' : 'row'} ${missing} in ${item.source}.`);
      const after = shown.length ? shown.at(-1) + 1 : first;
      const rest = item.text.split('\n').map(number).filter(row => Number.isFinite(row) && row >= after);
      if (rest.length) notes.push(`Rows ${rest[0]}-${rest.at(-1)} not read (output cap): read "${item.source}:${rest[0]}-${last}".`);
      return { ...result, text: lines.join('\n'), excerpt: !!rest.length, location: shown.length ? `csv-lines:${shown[0]}-${shown.at(-1)}` : result.location,
        ...(notes.length && { continuation: notes.join(' ') }) };
    }

    /**
     * Joins line chunks of one source into one item spanning the first chunk's start to the last
     * chunk's end; blank lines fill the gaps so `--from` still counts source lines.
     */
    async function joinChunks(chunks) {
      const items = [];
      const verified = new Map();
      for (const chunk of chunks) items.push(await evidence(chunk.id, verified));
      const text = items.map((item, i) => (i ? '\n'.repeat(Math.max(0, chunks[i].first - chunks[i - 1].last - 1)) : '') + item.text).join('\n');
      return { ...items[0], location: `lines:${chunks[0].first}-${chunks.at(-1).last}`, text };
    }

    /** The hash of a source as it is now, null when it is gone. One that cannot be read is left to the next sync, which records it as failed. */
    async function currentHash(source) {
      try { return hash(await fs.readFile(await safePath(root, source))); }
      catch (error) {
        if (error.code === 'ENOENT') return null;
        if (!UNREADABLE.has(error.code)) throw error;
        manifest.files[source] = { ...manifest.files[source], stamp: '' };
        changes?.changed();
        throw sourceChanged(`${unreadSource(error).warnings[0]} Source: ${source}`);
      }
    }

    /**
     * Loads a chunk's text after checking its source, cache body and visual hashes. `verified` lets
     * one read share a single source read and hash across the chunks of that source.
     */
    async function evidence(id, verified = new Map()) {
      const entry = metadata.get(id);
      // Callers resolve IDs from the metadata first, so only a read answered during this process's sync gets here.
      if (!entry) throw sourceChanged(`Index changed during read: ${id}; retry`);
      if (!verified.has(entry.source)) verified.set(entry.source, currentHash(entry.source).then(current => current === entry.hash));
      if (!await verified.get(entry.source)) throw sourceChanged(`Source changed during search: ${entry.source}; retry`);
      if (entry.visual && hash(await fs.readFile(await safePath(root, entry.visual))) !== path.basename(entry.visual, '.png')) throw new Error('Cached visual was modified; rebuild the cache');
      return indexedItem(id);
    }

    /** Checks the stored chunk digest before formatting the indexed text. */
    function indexedItem(id) {
      const entry = metadata.get(id);
      const body = index.body(id);
      // Another process's update removed the chunk this process's manifest names.
      if (body === undefined) throw sourceChanged(`Source removed while reading: ${entry.source}; retry`);
      if (chunkId(entry.source, entry.location, body) !== id) throw new Error('Cached evidence was modified; rebuild the cache');
      const warnings = entry.warnings;
      const warning = warnings.length ? `Extraction: ${warnings.join(' ').slice(0, 240)}${warnings.join(' ').length > 240 ? '… (build lists details)' : ''}` : undefined;
      return { id, source: entry.source, location: entry.location, heading: entry.heading, visual: entry.visual, warning, text: body.slice(body.indexOf('\n\n') + 2) };
    }

    /** Limits whole-index reads to complete text sources with bounded conversion and verification costs. */
    function smallCandidate() {
      if (!metadata.size || metadata.size > WHOLE_FOLDER_CHUNKS || manifest.unsupported?.length) return false;
      let bytes = 0;
      for (const [source, file] of Object.entries(manifest.files)) {
        bytes += file.bytes;
        if (bytes > MAX_OUTPUT_BYTES || !/\.(?:md|markdown|txt|text|html?|csv|tsv|rst|json|ya?ml)$/i.test(source) ||
            /[\r\n]/.test(source) || file.outcome !== 'indexed' || !file.chunks.length || file.unextracted || file.ocrUnavailable) return false;
      }
      return true;
    }

    /** Computes the exact rendered limit, including citations, warnings and the final coverage statement. */
    function renderSmall(items) {
      const evidence = items.map((item, i) => ({
        id: 'E' + (i + 1), ref: reference(item), text: item.text, warnings: item.warning ? [item.warning] : [],
      }));
      const questions = [{ ordinal: 'Q1', status: 'evidence', evidence: evidence.map(item => item.id) }];
      const count = Object.keys(manifest.files).length;
      const text = renderRetrieval({ questions, evidence }) +
        '\n[End of all indexed text: ' + count + ' files, ' + items.length + ' excerpts. No omitted excerpts.]';
      const bytes = Buffer.byteLength(text);
      if (bytes > MAX_OUTPUT_BYTES || withoutControls(text) !== text) return null;
      return bytes <= SMALL_INDEX_TOKENS || tokens(text) <= SMALL_INDEX_TOKENS ? text : null;
    }

    /** Records only eligibility for the synchronous hook. A stale hint never authorizes a result. */
    async function updateSmallHint() {
      const marker = path.join(cache, 'small-v1');
      const present = await ifMissing(fs.lstat(marker));
      if (present && (!present.isFile() || present.size)) {
        console.error('doktimoi: ignoring invalid small-v1 marker. Automatic small-index reads are disabled.');
        return;
      }
      let eligible = false;
      if (smallCandidate()) {
        const items = [...metadata.keys()].map(id => indexedItem(id));
        eligible = !!renderSmall(items);
      }
      if (eligible && !present) await fs.writeFile(marker, '', { flag: 'wx' });
      if (!eligible && present) await fs.unlink(marker);
    }

    /** An empty file that tells the session hook, which never opens the index, what suits this folder. Only advice, never an approval. */
    async function setHint(name, wanted) {
      const marker = path.join(cache, name);
      const present = await ifMissing(fs.lstat(marker));
      if (wanted && !present) await fs.writeFile(marker, '', { flag: 'wx' });
      if (!wanted && present?.isFile()) await fs.unlink(marker);
    }

    /**
     * Marks a folder whose indexed sources are mostly tables, so the session hook can start with
     * `files`: the v1 record request is built from its field labels, and a prose batch first
     * costs a round (every open-records debrief named it).
     */
    async function updateRecordsHint() {
      const sources = Object.keys(manifest.files);
      const tabular = sources.filter(source => tabularFormats.has(path.extname(source).toLowerCase())).length;
      await setHint('records-v1', sources.length > 0 && tabular * 2 > sources.length);
    }

    /** Rechecks the selected source list, file identities and index revision before claiming coverage. */
    async function checkInventory(wanted, participating, pinned) {
      const listing = await inventory(root);
      const same = (a, b) => JSON.stringify(a.filter(wanted).sort()) === JSON.stringify(b.filter(wanted).sort());
      if (!same(listing.files, Object.keys(manifest.files)) || !same(listing.unsupported, manifest.unsupported ?? []))
        throw sourceChanged('Source inventory changed during request');
      for (const source of participating) {
        if (!wanted(source)) continue;
        const current = await fs.stat(await safePath(root, source), { bigint: true }).catch(vanished(source));
        if (stamp(current) !== manifest.files[source].stamp) throw sourceChanged('Source changed during request: ' + source);
      }
      if (pinned !== index.revision()) throw sourceChanged('Index changed during request');
    }

    /** Returns the source file of a search row, whose ID is the chunk ID. */
    const sourceOf = row => metadata.get(row.id)?.source;

    /**
     * Builds the source predicate for a search, or null without filters. A `paths` prefix that
     * matches no indexed source is an error, so a typo does not look like missing evidence.
     */
    function sourceFilter(scope, paths, exclude, outerPaths = [], where) {
      if (!scope && !paths.length && !exclude.length && !outerPaths.length && !where) return null;
      const fields = where && parseWhere(where);
      const [include, skip, outer] = [paths, exclude, outerPaths].map(list => list.map(prefixOf));
      const sources = [...Object.keys(manifest.files), ...manifest.unsupported ?? []];
      const unknown = [...include, ...outer].find(prefix => !sources.some(source => under(source, prefix)));
      if (unknown) throw Object.assign(new Error(`No indexed source under --path ${unknown}`), { code: 'UNKNOWN_SOURCE_PATH' });
      return source => !!source && (!scope || under(source, scope))
        && (!fields || matchesWhere(manifest.files[source]?.meta, fields))
        && (!outer.length || outer.some(prefix => under(source, prefix)))
        && (!include.length || include.some(prefix => under(source, prefix))) && !skip.some(prefix => under(source, prefix));
    }

    function coverageNote(wanted, full = false) {
      const problems = [];
      for (const [source, file] of Object.entries(manifest.files)) {
        if (wanted && !wanted(source)) continue;
        if (file.outcome === 'skipped' || file.outcome === 'failed') problems.push(`${file.outcome} ${source}`);
        else if (file.unextracted) problems.push(`unextracted ${source}`);
      }
      for (const source of manifest.unsupported ?? []) if (!wanted || wanted(source)) problems.push(`unsupported ${source}`);
      if (!problems.length) return;
      // build --strict fails on this note, so it names every source instead of asking for another build.
      if (full) return `Incomplete coverage: ${problems.slice(0, 50).join('; ')}${problems.length > 50 ? ` (+${problems.length - 50} other sources)` : ''}.`;
      return `Incomplete coverage: ${problems[0].slice(0, 110)}${problems.length > 1 ? ` (+${problems.length - 1} other sources)` : ''}; run build for details.`;
    }

    /**
     * Normalizes a --path or --exclude value to a root-relative POSIX prefix.
     * @example prefixOf('C:\\docs\\Plans\\') // 'Plans' when the index root is C:\docs
     */
    function prefixOf(value) {
      const relative = path.isAbsolute(value) ? path.relative(root, canonical(value)) : String(value);
      const prefix = relative.replaceAll('\\', '/').replace(/^(\.\/)+/, '').replace(/\/+$/, '');
      if (!prefix || prefix === '.' || prefix.split('/').includes('..')) throw new Error(`--path and --exclude take a folder or file inside ${root}: ${value}`);
      return prefix;
    }

    async function embed(failure, fullBuild = false) {
      const semantic = await semanticEngine();
      // What a piece is about, embedded with it: its nearest headings, or the file name where there are none.
      // shortcut: a text without headings keeps the name it was first embedded with, also in a renamed file or a copy; hash the name with the text if such files are missed.
      const titleOf = name => { const { heading, source } = metadata.get(name); return heading ? heading.split(' > ').slice(-3).join(' > ') : source; };
      // Explicit full builds can take hours; other updates stop after 30 minutes and resume later.
      const embeddings = await semantic.embedPending(index, { titleOf, ...(fullBuild && { maxDurationMs: 0 }) });
      const pending = semantic.pending(index);
      if (embeddings.errors || pending) throw new Error(`${failure}: ${embeddings.errors} failure(s), ${pending} document(s) pending. Run embed again to resume.`);
      await setHint('semantic-v1', true);
      return embeddings;
    }

    const api = {
      sync(options) { return sync({ explicit: true, ...options }); },
      /**
       * Returns every indexed excerpt in a single v1 response, or null when scoped retrieval is needed.
       * Source changes trigger a retry and continued changes fail without exposing a partial result.
       * @example await project.readSmall()
       */
      async readSmall() {
        return retryOnSourceChange(async () => {
          const update = await prepare({ force: true, verify: true });
          if (update.stale) return null;
          return queryRead(update, async () => {
            if (!smallCandidate()) return null;
            const pinned = revision;
            const items = [], verified = new Map();
            for (const id of metadata.keys()) items.push(await evidence(id, verified));
            const text = renderSmall(items);
            if (text) await checkInventory(() => true, verified.keys(), pinned);
            return text;
          });
        });
      },
      /** Packs v1 evidence under the shared budget, with shorter same-file labels for grouped --ask calls. */
      async retrieve(request, options = {}, finalAttempt = false) {
        const { validateV1 } = await import('./requests.mjs');
        validateV1(request, options);
        const { retrieveQuestions } = await import('./retrieve.mjs');
        const { packRetrieval } = await import('./pack-retrieval.mjs');
        const finite = request.questions.some(q => q.compare || q.lookup || q.editions);
        const update = await prepare({ verify: options.verify, force: finite });
        return queryRead(update, async vectorFailure => {
          const started = performance.now();
          const pinned = revision;
          const verified = new Map();
          const participating = new Set();
          const verifySource = async source => {
            // A source that could not be read holds nothing to verify; the answer names it as failed.
            if (manifest.files[source].hash === '') return;
            if (!verified.has(source)) verified.set(source, currentHash(source).then(current => current === manifest.files[source].hash));
            if (!await verified.get(source)) throw sourceChanged('Source changed during request: ' + source);
            participating.add(source);
          };
          const { near, notice } = ['auto', 'hybrid'].includes(options.mode) ? meaning(options.mode, request.questions.map(q => q.ask), vectorFailure) : {};
          const raw = await retrieveQuestions(request, options, {
            manifest, stale: update.stale, finalAttempt, prefixOf, available: [...Object.keys(manifest.files), ...(manifest.unsupported ?? [])],
            loadRecords: async source => { await verifySource(source); return loadRecords(source); },
            exactCandidates(needle, wanted) {
              const candidates = new Set();
              for (const { source, chunk, body } of scopedBodies(wanted)) {
                if (!body) {
                  if (update.stale) throw sourceChanged('Index update in progress: ' + source);
                  throw new Error('Indexed body missing for ' + source + '; rebuild the cache');
                }
                const item = { ...chunk, text: body.slice(body.indexOf('\n\n') + 2) };
                for (const match of matchingLines(item, [needle.toLowerCase()])) candidates.add(source + ':' + match.at);
              }
              return candidates;
            },
            readChunk: id => evidence(id, verified), chunksForReference, metadata, rootRelative, versionsLine, definingLines,
            /** Distinguishes trailing blank lines from references beyond the source. */
            async hasLine(source, line) {
              const bytes = await fs.readFile(await safePath(root, source)).catch(vanished(source));
              if (hash(bytes) !== manifest.files[source].hash) throw sourceChanged('Source changed during request: ' + source);
              return line <= utf8(bytes).split('\n').length;
            },
            rank: (queries, wanted) => rankCandidates(queries, 'lexical', wanted, vectorFailure, update.stale),
            near,
            tokens: createTokenCounter(),
            checkInventory: wanted => checkInventory(wanted, participating, pinned),
          });
          const packed = packRetrieval(request, raw, { budget: options.budget, conversionSignature: manifest.converter, tokens,
            proseBatch: options.proseBatch,
            metrics: { updateMs: update.ms, searchMs: since(started), verified: verified.size } });
          packed.metrics = { ...packed.metrics, resultTokens: tokens(renderRetrieval(packed)), tokenizer: 'o200k_base' };
          packed.notice = notice?.();
          return packed;
        });
      },
      /**
       * Lists the unread passages that fit the statements of a draft (see unread.mjs).
       * @param {{ label: string, text: string }[]} statements
       * @param {{ session?: string, mode?: string, limit: number, budget: number, scope?: string, paths?: string[], exclude?: string[] }} options
       * @returns {Promise<{ output: string, titles: { ref: string, labels: string[] }[], notice?: string }>}
       */
      async unread(statements, { session, mode, limit, budget, scope, paths = [], exclude = [] }) {
        const unreadItem = await unreadBy(root, session);
        return queryRead(await prepare(), async vectorFailure => {
          const wanted = sourceFilter(scope, paths, exclude);
          const searches = statements.map(({ text }) => searchText(text));
          const { near, notice } = meaning(mode, searches.map(search => search.text), vectorFailure);
          // Nothing is recorded of an unknown session; what the draft cites was read all the same.
          const cited = new Set(unreadItem ? [] : statements.flatMap(({ text }) => citations(text)).flatMap(ref => chunksForReference(rootRelative(ref), true).map(chunk => chunk.id)));
          const known = new Map();
          const isUnread = id => {
            if (!known.has(id)) known.set(id, unreadItem ? unreadItem(indexedItem(id)) : !cited.has(id));
            return known.get(id);
          };
          const keep = row => metadata.has(row.id) && (!wanted || wanted(sourceOf(row))) && isUnread(row.id);
          const listed = [];
          for (const [i, { text, terms }] of searches.entries()) {
            const lists = [await firstKept(count => index.anyTerm(terms, count), keep)];
            if (near) lists.push(await firstKept(count => near(text, count, wanted), keep));
            listed.push({ label: statements[i].label, ranked: joinRanks(lists.map(rows => rows.map(row => row.id))) });
          }
          const read = [...known.values()].filter(unread => !unread).length;
          const notes = [unreadItem ? `${read} passages that fit are left out: this session has read them.`
            : 'Nothing is recorded of this session, so only the places the draft cites are left out.', coverageNote(wanted)].filter(Boolean).map(note => `[${note}]`);
          return { ...renderUnread(listed, indexedItem, { limit, budget, tokens, notes }), notice: notice?.() };
        });
      },
      /**
       * Finds unread passages for this session inside the current call's scope.
       * Returns an empty string on the first call or when no passages qualify.
       * @param {{ text: string, paths?: string[], exclude?: string[], where?: string[] }[]} questions
       * @param {{ session: string, printed: string, scope?: string, paths?: string[], exclude?: string[], where?: string[] }} options
       * @example await project.leftovers([], { session, printed })
       */
      async leftovers(questions, { session, printed, scope, paths = [], exclude = [], where }) {
        return queryRead(await prepare(), async () => {
          const sections = new Map(), section = id => {
            if (!sections.has(id)) sections.set(id, metadata.has(id) ? indexedItem(id) : undefined);
            return sections.get(id);
          };
          const linesOf = id => section(id)?.text.split('\n') ?? [];
          const pointedTo = referenceFinder({ chunksOf: source => Object.hasOwn(manifest.files, source) ? manifest.files[source].chunks : undefined, linesOf, opening: lines => passagesOf(lines)[0] });
          const allowed = sourceFilter(scope, paths, exclude, [], where);
          const filters = questions.map(q => sourceFilter(undefined, q.paths ?? [], q.exclude ?? [], [], q.where));
          const asked = questions.map((question, i) => {
            const wanted = filters[i];
            const keep = id => metadata.has(id) && (!allowed || allowed(sourceOf({ id }))) && (!wanted || wanted(sourceOf({ id })));
            // shortcut: a scoped question walks all matches in order, about a second for a sentence in
            // 10,000 files; filter in the query when scoped questions in such folders are common.
            const passages = likely(index.passages(question.text, allowed || wanted ? -1 : 100), keep);
            return [...passages, ...followed(passages, ([chunk, first, last]) => pointedTo(sourceOf({ id: chunk }), chunk, linesOf(chunk).slice(first, last + 1).join('\n')), keep)];
          });
          const [before, seen] = await Promise.all([askedBefore(root, session), seenBy(root, session)]);
          // Hashes with the session's ID, because the record holds no names and no text.
          const mark = text => hash(`${session}\n${text}`).slice(0, 12), marks = new Map();
          /** A change of front matter invalidates a match made with a metadata filter. */
          const fieldsOf = id => mark(JSON.stringify(manifest.files[sourceOf({ id })]?.meta));
          /** Saves only session-specific hashes of the source, lines and any filtered metadata. */
          const marked = (entry, filtered) => {
            const [chunk, first, last] = entry, key = `${chunk}:${first}-${last}`;
            if (!marks.has(key)) marks.set(key, [mark(sourceOf({ id: chunk })), lineMarks(linesOf(chunk).slice(first, last + 1), mark)]);
            return [...entry, ...marks.get(key), ...(filtered ? [fieldsOf(chunk)] : [])];
          };
          if (asked.length) await noteAsked(root, session, asked.map((list, i) => list.map(entry => marked(entry, where || questions[i].where))));
          if (!before || !seen) return '';
          seen.show(printed);
          const chunksOf = function* (sources) {
            for (const [source, file] of Object.entries(manifest.files)) if (sources.has(mark(source))) for (const { id } of file.chunks) yield { id, source: mark(source), lines: linesOf(id) };
          };
          const described = await readContext(root).catch(() => []);
          const previous = foundAgain(before, { has: id => metadata.has(id), chunksOf, mark });
          const restricted = filters.length && filters.every(Boolean);
          /** Earlier passages must fit the call and at least one of its current question scopes. */
          const inScope = ([id, , , , , , fields]) => {
            const source = sourceOf({ id });
            return (!allowed || allowed(source)) && (!restricted || filters.some(filter => filter(source)))
              && (!fields || fields === fieldsOf(id));
          };
          const visible = previous.map(list => list.filter(inScope));
          return renderLeftovers([...visible, ...asked], section, seen, { printed, tokens, breadcrumb, contextOf: sources => contextLines(described, sources) });
        });
      },
      /**
       * Searches the index. `scope`, `paths` and `exclude` are root-relative (or absolute) folder or
       * file prefixes; `maxBytes` caps the rendered results so batch searches can share one output.
       */
      async search(queries, { mode = 'lexical', brief = false, limit = 10, budget = brief ? 800 : 1600, verify = false, scope, paths = [], exclude = [], outerPaths = [], maxBytes = MAX_OUTPUT_BYTES } = {}) {
        if (!['lexical', 'auto', 'hybrid', 'exact'].includes(mode)) throw new Error('mode must be lexical, auto, hybrid or exact');
        const maxQueries = mode === 'exact' ? MAX_EXACT_PHRASES : MAX_PHRASINGS;
        if (!Array.isArray(queries) || !queries.length || queries.length > maxQueries || queries.some(q => typeof q !== 'string' || !q.trim() || /[\r\n]/.test(q))) {
          throw new Error(mode === 'exact' ? `Provide 1–${MAX_EXACT_PHRASES} single-line phrases in exact mode`
            : `Provide 1–${MAX_PHRASINGS} single-line queries per question; put other questions after --next, or list up to ${MAX_EXACT_PHRASES} names or phrases with --mode exact`);
        }
        if (!Number.isInteger(budget) || budget < 256) throw new Error('budget must be an integer >= 256');
        if (!Number.isSafeInteger(limit) || limit < 1 || (mode !== 'exact' && limit > 20)) throw new Error('limit must be a positive integer, at most 20 for ranked search');
        budget = Math.min(budget, MAX_BUDGET);
        const update = await prepare({ verify });
        return queryRead(update, async vectorFailure => {
          const started = performance.now();
          const wanted = sourceFilter(scope, paths, exclude, outerPaths);
          const coverage = coverageNote(wanted);
          const options = { mode, brief, limit, budget: coverage ? budget - tokens(coverage) - 2 : budget, wanted,
            maxBytes: coverage ? maxBytes - Buffer.byteLength(coverage) - 4 : maxBytes, stale: update.stale, vectorFailure };
          const payload = mode === 'exact' ? await listMatches(queries, options) : await find(queries, options);
          if (coverage) payload.note = [payload.note, coverage].filter(Boolean).join(' ');
          return { payload, metrics: { mode, vector: !!payload.vector, updateMs: update.ms, searchMs: since(started),
            resultTokens: tokens(render(payload)), tokenizer: 'o200k_base', changed: update.changed, removed: update.removed,
            unsupportedCount: update.unsupported.length, warningCount: update.warnings.length, hashedBytes: update.hashedBytes,
            ...(update.stale && { stale: true }) } };
        });
      },
      /**
       * The whole indexed text of the sources in scope as read renders it, when it fits `budget`
       * tokens and `maxBytes` before the output pass: a folder of a few small files costs less
       * shown once whole than searched and read piece by piece. Null when it does not fit or a
       * path matches no source (search reports that). `note` says every indexed line is shown and
       * names sources whose text is not, or not fully, indexed.
       */
      async wholeFolder({ scope, paths = [], exclude = [], budget, maxBytes = MAX_OUTPUT_BYTES }) {
        const inScope = () => {
          let wanted;
          try { wanted = sourceFilter(scope, paths, exclude); } catch { return null; }
          const sources = Object.keys(manifest.files).filter(source => !wanted || wanted(source)).sort();
          const chunks = sources.reduce((sum, source) => sum + (manifest.files[source].chunks?.length ?? 0), 0);
          // One source is what search and read already show; the block pays off when several
          // small files would otherwise each be searched and read.
          return sources.length >= 2 && chunks && chunks <= WHOLE_FOLDER_CHUNKS ? { wanted, sources } : null;
        };
        // Large folders are ruled out from the loaded manifest, before any sync.
        if (!manifest || !inScope()) return null;
        const update = await prepare();
        // An index being updated may not hold every line; the ordinary search answers then.
        if (update.stale) return null;
        return queryRead(update, async () => {
          const found = inScope();
          if (!found) return null;
          const indexed = found.sources.filter(source => manifest.files[source].outcome === 'indexed' && manifest.files[source].chunks?.length);
          const ids = indexed.flatMap(source => manifest.files[source].chunks.map(chunk => chunk.id));
          const bodies = index.bodies(ids);
          // Chunk tokens rule out most folders before sources are read and verified.
          let total = 0;
          for (const id of ids) total += tokens(bodies.get(id) ?? '');
          if (total > budget) return null;
          const items = [];
          for (const source of indexed) {
            const chunks = manifest.files[source].chunks;
            const spans = chunks.map(chunk => LINE_SPAN.exec(chunk.location));
            if (spans.every(Boolean)) items.push(await joinChunks(chunks.map((chunk, k) => ({ id: chunk.id, first: Number(spans[k][2]), last: Number(spans[k][3]) }))));
            else for (const chunk of chunks) items.push(await evidence(chunk.id));
          }
          return { items, found };
        }).then(result => {
          if (!result?.items.length) return null;
          const { items, found } = result;
          const count = new Set(items.map(item => item.source)).size;
          const note = [`Every indexed line of the ${count === 1 ? 'source' : `${count} sources`}${scope || paths.length || exclude.length ? ' in scope' : ''} is shown above; search answers below point into it.`, coverageNote(found.wanted, true)].filter(Boolean).join(' ');
          const text = `${render({ results: items })}\n[${note}]`;
          return fits(text, budget, maxBytes) ? { items, note } : null;
        }, error => {
          // A source changed while it was read: the search that follows syncs and retries.
          if (error.code === SOURCE_CHANGED) return null;
          throw error;
        });
      },
      /**
       * The sources in scope whose front matter satisfies `where`, and how many sources in scope
       * lack one of its keys, so a filter on a key only some files carry says what it skipped.
       * `paths` and `exclude` narrow the sources, not the count.
       */
      async whereSources(where, scope, paths = [], exclude = []) {
        // The search that follows is limited to these sources, so its own sync would miss a document that is new or changed.
        await prepare();
        const inScope = Object.entries(manifest.files).filter(([source]) => !scope || under(source, scope));
        const keys = Object.keys(where), [include, skip] = [paths, exclude].map(list => list.map(prefixOf));
        const kept = source => (!include.length || include.some(prefix => under(source, prefix))) && !skip.some(prefix => under(source, prefix));
        return { sources: inScope.filter(([source, file]) => matchesWhere(file.meta, where) && kept(source)).map(([source]) => source),
          lacking: inScope.filter(([, file]) => keys.some(key => !file.meta?.[key])).length };
      },
      /**
       * The hint of a ranked search that found nothing for any question: the languages of the
       * indexed text in scope and its record field lines, sibling folders with the same fields
       * folded into one line, at most MAX_HINT_FIELDS lines.
       */
      async emptyHint(scope) {
        const sources = Object.keys(manifest.files).filter(source => !scope || under(source, scope));
        const language = languageLine(sources.map(source => manifest.files[source]));
        const listing = await listFiles({ manifest, record: async digest => index.record(digest)?.toString('utf8') }, scope);
        return { language, fields: foldFields(listing) };
      },
      root,
      /**
       * Returns the text of a chunk ID or reference (see chunksForReference) from line `from` of
       * that text, at most `lines` lines (default 40 for a chunk, all for a line range) and `budget`
       * tokens. A line range returns exactly its lines within the chunks it overlaps. For line
       * sources the result's location is the source lines shown, and when later lines are left out
       * `continuation` names the line range that reads on.
       */
      async read(ref, from = 1, lines, budget = MAX_BUDGET) {
        if (!Number.isInteger(from) || from < 1 || (lines !== undefined && (!Number.isInteger(lines) || lines < 1))) throw new Error('from >= 1; lines >= 1');
        if (!Number.isInteger(budget) || budget < 256) throw new Error('budget >= 256');
        const update = await prepare();
        return gate.read(() => readReference(ref, from, lines, Math.min(budget, MAX_BUDGET)), { wait: !update.stale });
      },
      /**
       * Reads several references in order as read() does, sharing one call's tokens and output bytes.
       * Without a `budget` they share the ceilings of a long batch, because what is left out costs another call;
       * a given one is at most the per-call cap. Returns each read's rendered text (an
       * unreadable reference renders as its error) and the references left for another call.
       */
      async readAll(refs, from = 1, lines, budget) {
        if (!Array.isArray(refs) || !refs.length || refs.length > MAX_REFS) throw new Error(`read takes 1–${MAX_REFS} references`);
        if (!Number.isInteger(from) || from < 1 || (lines !== undefined && (!Number.isInteger(lines) || lines < 1))) throw new Error('from >= 1; lines >= 1');
        if (budget !== undefined && (!Number.isInteger(budget) || budget < 256)) throw new Error('budget >= 256');
        const update = await prepare();
        return gate.read(() => budget === undefined ? readEach(refs, from, lines, MULTI_READ_BUDGET, LONG_OUTPUT_BYTES)
          : readEach(refs, from, lines, Math.min(budget, MAX_BUDGET), MAX_OUTPUT_BYTES), { wait: !update.stale });
      },
      async refresh(options) {
        const update = await sync({ explicit: true, ...options });
        if (!index.semantic()) return { update };
        try {
          if (!(await semanticEngine()).pending(index)) return { update };
          return { update, embeddings: await embed('Incremental embedding failed; semantic index is incomplete') };
        } catch (error) { throw Object.assign(new Error(`Keyword index updated; ${error.message}`, { cause: error }), { code: error.code }); }
      },
      async embed() {
        const update = await sync();
        // Also with nothing left to embed: the folder's vectors may come from another computer.
        await (await semanticEngine()).fetchModel();
        return { update, embeddings: await embed('Embedding failed; semantic index is incomplete', true) };
      },
      /**
       * Loads the embedding model when the folder has a semantic index, without the index lock,
       * so the next hybrid search skips the load; a no-op for lexical-only folders.
       */
      async warm() {
        if (!index.semantic()) return;
        // Without its optional package semantic search is not used, so there is nothing to load.
        const semantic = await semanticEngine().catch(() => null);
        if (semantic) await gate.read(() => semantic.warm());
      },
      /** Removes all embeddings and turns semantic search off; the keyword index stays as it is. */
      async disableSemantic() { index.disableSemantic(); await setHint('semantic-v1', false); },
      upgrade,
      modelLoaded: () => !!engine?.loaded(),
      async close() { changes?.close(); await engine?.close(); index.close(); },
    };
    for (const name of ['sync', 'refresh', 'embed', 'disableSemantic']) {
      const once = api[name];
      api[name] = (...args) => retryOnSourceChange(() => indexWrite(() => once(...args)));
    }
    for (const name of ['search', 'read', 'readAll', 'retrieve', 'unread', 'whereSources']) {
      const once = api[name];
      // A retry follows a source or index change that a lock-free query ran into; sync before it.
      api[name] = (...args) => retryOnSourceChange(attempt => {
        if (attempt > 1) changes?.changed();
        return name === 'retrieve' ? once(args[0], args[1], attempt === SOURCE_CHANGE_ATTEMPTS) : once(...args);
      });
    }
    return api;

    /** Runs an index update in this process alone, under the index lock, on the current manifest. */
    function indexWrite(work, options) {
      return gate.write(() => locked(async () => { await loadManifest(); return work(); }, options));
    }

    /**
     * Brings the index up to date before a search or read: syncs under the lock unless the folder
     * watcher saw no change since the last sync, else reloads a manifest another process rewrote. While another process or this one updates a usable
     * index for longer than about a second, answers from the current index instead (`stale`).
     * Returns the sync result, or the last one when skipped.
     */
    async function prepare({ verify = false, force = false } = {}) {
      let update;
      // Without a finished sync there is no result to report; a parallel first sync may still fail.
      if (force || verify || syncing || !changes?.fresh() || !lastUpdate) update = await syncForQuery(verify);
      else if (index.revision() !== revision) await gate.write(loadManifest);
      return update ?? { ...lastUpdate, changed: 0, removed: 0, hashedBytes: 0, ms: 0 };
    }

    // A lexical hit in auto mode never needs the model. Leave the read gate before embedding.
    async function queryRead(update, work) {
      try { return await gate.read(() => work(), { wait: !update.stale }); }
      catch (error) { if (error.code !== 'NEEDS_VECTORS') throw error; }
      let failure;
      const ready = await indexWrite(async () => {
        try { if (index.semantic() && (await semanticEngine()).pending(index)) await embed('Incremental embedding failed'); }
        catch (error) {
          if (STORAGE_ERROR.test(error.code ?? '')) throw error;
          failure = error;
        }
      }, { wait: !usable() });
      if (ready === BUSY) failure = new Error('Semantic index update in progress');
      return gate.read(() => work(failure), { wait: !update.stale });
    }

    /**
     * Syncs for a search or read. Concurrent callers share one sync, unless the folder watcher saw
     * a change after it started (then the next sync queues behind it); with a usable index they
     * wait for a running sync, or for the lock another process holds, only briefly. A verified
     * search waits like an index command, since it promises to see every change.
     */
    async function syncForQuery(verify) {
      const wait = verify || !usable();
      if (!wait && !await upgrade()) return currentIndex();
      const running = !verify && syncing;
      const revision = changes?.revision();
      const run = running && changes?.fresh() !== false ? running : syncOrStale(verify, wait);
      if (!verify && run !== running) {
        syncing = run;
        run.finally(() => { if (syncing === run) syncing = null; }).catch(() => {});
      }
      if (!running || wait) return run;
      const update = await Promise.race([run, delay(BUSY_WAIT_MS).then(staleUpdate)]);
      // A caller may join a fresh scan and receive its next file event while waiting.
      return run === running && changes?.revision() !== revision ? { ...update, stale: true } : update;
    }

    /**
     * Rebuilds a usable index of an earlier doktimoi version in a process of its own, since reading a
     * folder's pictures again can take most of an hour. Waits only briefly: after that the queries
     * answer from the index as it is, like during any other update. Resolves to false while the
     * rebuild goes on, and where a sandbox ends it with this command.
     */
    async function upgrade() {
      if (!usable() || manifest.converter === converterVersion) return true;
      upgrading ??= (async () => {
        if (await longUpdate(root) || await wouldStop(root)) return false;
        if (await runDetached(root, await scriptPath(), { command: 'update' })) return true;
        if (endsWithCommand()) await noteStopped(cache);
        return false;
      })().finally(() => { upgrading = null; });
      return upgrading;
    }

    /** Syncs under the lock; when another process holds it (and `wait` is off), returns a stale update instead. */
    async function syncOrStale(verify, wait) {
      changes?.syncing();
      const update = await indexWrite(() => sync({ verify }), { wait }).catch(error => { changes?.changed(); throw error; });
      if (update !== BUSY) return update;
      return currentIndex();
    }

    /** Lets a query answer from the index as it is while another process updates it; the next query checks again. */
    async function currentIndex() {
      changes?.changed();
      if (index.revision() !== revision) await gate.write(loadManifest);
      return staleUpdate();
    }

    /** Tells whether the index has been built, so a query may use it while it is being updated. */
    function usable() { return Object.keys(manifest.files).length > 0; }

    /** The update result of a query answered from the index as it is, during another update. */
    function staleUpdate() {
      const base = lastUpdate ?? { files: Object.keys(manifest.files).length, chunks: metadata.size, unsupported: [], warnings: [] };
      return { ...base, changed: 0, removed: 0, hashedBytes: 0, ms: 0, stale: true };
    }

    /**
     * Tells whether a read reference names a source file that is not indexed but was written since
     * the last sync started, i.e. a new file whose watcher event this process has not seen yet.
     */
    async function createdSinceSync(ref) {
      const source = /^(.+?)(?::\d+(?:-\d+)?)?$/.exec(ref)?.[1];
      if (!source || manifest.files[source]) return false;
      const stat = await safePath(root, source).then(file => fs.stat(file)).catch(() => null);
      // ctime, unlike mtime, also moves when a file is copied or moved in with its old mtime.
      return !!stat?.isFile() && stat.ctimeMs >= syncStartedAt;
    }

    /**
     * The search by meaning that joins a request's word search, or nothing in a folder without
     * vectors and with --mode lexical. A model that fails costs the answer its search by meaning
     * only, but hybrid promises both searches and fails with it.
     * `texts` are all the texts the request may ask for, so that they are embedded together.
     */
    function meaning(mode, texts, failure) {
      const strict = mode === 'hybrid';
      if (!strict && (mode === 'lexical' || !index.semantic())) return {};
      let notice, failed = false;
      /** Embeds a few changed passages first, by throwing NEEDS_VECTORS to queryRead; many would keep an agent waiting. */
      async function ready() {
        if (!index.semantic()) throw new Error(SEMANTIC_MISSING);
        if (failure && strict) throw failure;
        const engine = await semanticEngine(), pending = engine.pending(index);
        if (pending && !failure && (strict || pending <= EMBED_FIRST)) throw Object.assign(new Error('Semantic index needs incremental embedding'), { code: 'NEEDS_VECTORS' });
        if (pending) notice = `${pending} changed passages are searched by their words only; run embed to add them to the search by meaning.`;
        await engine.embedQueries(texts);
        return engine;
      }
      const allowed = new Map();
      const inScope = (row, wanted) => {
        const source = sourceOf(row);
        if (!allowed.has(source)) allowed.set(source, source !== undefined && (!wanted || wanted(source)));
        return allowed.get(source);
      };
      return {
        /** The `limit` pieces nearest in meaning to a text in the sources `wanted` accepts, as { id, pos }: a passage and the piece's first line in it. */
        async near(text, limit, wanted) {
          if (failed) return [];
          try { return await (await ready()).nearest(index, text, limit, row => inScope(row, wanted)); }
          catch (error) {
            if (strict || error.code === 'NEEDS_VECTORS' || STORAGE_ERROR.test(error.code ?? '')) throw error;
            failed = true;
            notice = `Searched by words only: ${error.message}`;
            return [];
          }
        },
        /** What the search by meaning could not cover, to tell the reader. */
        notice: () => notice,
      };
    }

    /**
     * The first 20 rows of a ranked search that pass `keep`. The index ranks all sources, so the
     * search is asked for more rows until enough of them pass or the ranking ends.
     */
    async function firstKept(search, keep) {
      for (let count = CANDIDATES; ; count *= 2) {
        const rows = await search(count);
        const selected = keep ? rows.filter(keep) : rows;
        if (!keep || selected.length >= CANDIDATES || rows.length < count) return selected.slice(0, CANDIDATES);
      }
    }

    /** Ranks scoped candidates before either the legacy or v1 evidence renderer runs. */
    async function rankCandidates(queries, mode, wanted, vectorFailure, stale = false) {
      const ranked = search => firstKept(search, wanted && (row => wanted(sourceOf(row))));
      const lexical = query => ranked(count => index.lexical(query, count));
      const lists = [];
      for (const query of queries) lists.push(await lexical(query));
      // A query whose words occur only inflected (Finnish `kauppa` for "kaupan") matches on the
      // normalized keys. A query that matches as typed keeps exactly its lexical ranking.
      const inflected = index.normLanguages().length > 0;
      // Fusing normalized hits into queries that do match was measured and not kept: on Finnish
      // law it traded one covered question for another at more tokens.
      const typed = lists.some(list => list.length);
      const keyed = new Set();
      if (inflected) for (const [i, query] of queries.entries()) {
        if (!lists[i].length) keyed.add(lists[i] = await ranked(count => index.normalized(query, count)));
      }
      // A query with no full match beside queries that have one, holding a word found only in a
      // file or folder name (population for world-bank/population.csv), keeps the best passage of
      // each subset that drops one term: a question's queries can name different parts of it (one
      // country each), and the name completes one part's match but not another's. Narrowed to
      // path-only words because relaxing every unmatched query took budget from full matches in
      // replays of recorded runs; a term in no source is never relaxed around, so absences stay.
      const relaxed = new Set();
      if (typed) for (const [i, query] of queries.entries()) {
        if (lists[i].length) continue;
        const terms = fallbackTerms([query]);
        if (terms.length < 3 || !terms.some(term => index.pathOnlyTerm(term))) continue;
        if (terms.some(term => !index.termChunks(term).length)) continue;
        const best = new Map();
        for (const [drop] of terms.entries()) {
          const subset = terms.filter((_, k) => k !== drop).map(term => /[\s"]/.test(term) ? '' : term).join(' ');
          const [row] = await ranked(count => index.lexical(subset, count));
          if (row && !best.has(row.id)) best.set(row.id, row);
        }
        // A new list, not the empty one: that may be a key-match list, whose hits rank lower.
        if (best.size) lists[i] = [...best.values()], relaxed.add(i);
      }
      // A match the file name completes lacks a term in the text, so it is partial: the
      // partial-term passages still print beside it. Without them a replayed Kubernetes search
      // (immutable ConfigMap) showed only a summary whose path held configmap.
      const matched = lists.some(list => list.length && !list[0].pathOnly);
      // Key matches of some phrasings add to the partial-term fallback, never replace it: one
      // inflected match must not hide the passage that holds most terms of the other phrasings.
      const partialToo = !typed && lists.some(list => !list.length);
      // Auto is lexical search in a folder without a semantic index, so it is safe as a standing choice.
      const semantic = (mode === 'hybrid' || (mode === 'auto' && !matched)) && index.semantic();
      if (mode === 'hybrid' && !semantic) throw new Error(SEMANTIC_MISSING);
      let pending;
      const vector = () => ranked(async count => {
        if (vectorFailure) throw vectorFailure;
        const engine = await semanticEngine();
        pending ??= engine.pending(index);
        if (pending > EMBED_FIRST && mode === 'auto') throw new Error(`${pending} changed passages are not embedded yet; run embed`);
        if (pending) throw Object.assign(new Error('Semantic index needs incremental embedding'), { code: 'NEEDS_VECTORS' });
        return engine.search(index, queries[0], count);
      });
      let note, meaningOnly, termless = false;
      if (mode === 'hybrid') lists.push(await vector());
      else if (!matched || partialToo) {
        const terms = fallbackTerms(queries);
        const partial = [terms.length ? await ranked(count => index.anyTerm(terms, count)) : []];
        if (inflected && terms.length) {
          const list = await ranked(count => index.normalizedAnyTerm(terms, count));
          keyed.add(list);
          partial.push(list);
        }
        lists.push(...partial);
        const some = partial.some(list => list.length);
        if (!matched) {
          termless = !some && signalTerms(queries).every(term => !index.termChunks(term).length);
          // Where vectors exist the weak match names auto, so SKILL.md need not teach it to everyone.
          note = some ? (index.semantic() ? OR_FALLBACK.replace(/\.$/, ', or --mode auto.') : OR_FALLBACK) : noMatchHint(index.semantic(), termless);
        }
        // No passage has every term: meaning ranks on equal terms with the partial-term matches.
        if (semantic && !matched) {
          try {
            const keyword = new Set(lists.flat().map(row => row.id));
            lists.push(await vector());
            note = AUTO_FALLBACK;
            meaningOnly = new Set(lists.at(-1).map(row => row.id).filter(id => !keyword.has(id)));
          } catch (error) {
            if (error.code === 'NEEDS_VECTORS' || STORAGE_ERROR.test(error.code ?? '')) throw error;
            note = `Vector fallback failed: ${error.message}.`;
          }
        }
      }
      const fused = new Map();
      for (const list of lists) list.forEach((row, rank) => {
        const previous = fused.get(row.id);
        fused.set(row.id, { row, rank: (previous?.rank ?? 0) + 1 / (60 + rank + 1) });
      });
      // Key matches are an expansion of the as-typed search. Beside a phrasing that matches every
      // term as typed, an inflected hit no other list found takes no slot from it; one that
      // another list also found is confirmed and ranks higher. In the partial-term fallback the
      // as-typed hits may hold only common words (on, mikä), so an unconfirmed inflected hit stays
      // when the query terms it holds weigh at least as much as the best as-typed hit's.
      const votes = new Map();
      for (const list of lists) for (const row of list) votes.set(row.id, (votes.get(row.id) ?? 0) + 1);
      const keyOnly = new Set();
      if (lists.some(list => list.length && !keyed.has(list))) {
        let weak = () => true;
        if (!typed) {
          const words = signalTerms(queries);
          const idf = new Map(words.map(term => [term, Math.log((metadata.size + 1) / (index.termChunks(term).length + 1))]));
          const weight = id => words.reduce((sum, term) => sum + (index.chunkHasTerm(id, term) ? idf.get(term) : 0), 0);
          let best = 0;
          for (const list of lists) if (!keyed.has(list)) for (const row of list) best = Math.max(best, weight(row.id));
          weak = id => weight(id) < best;
        }
        for (const list of keyed) for (const row of list) if (votes.get(row.id) === 1 && weak(row.id)) keyOnly.add(row.id);
      }
      // A question that holds a file's whole name asks about that file, so its passages come first:
      // another file can repeat every term more often and take the question's whole share of a batch.
      const named = new Map();
      const isNamed = row => {
        const source = sourceOf(row);
        if (!named.has(source)) named.set(source, queries.some(query => namesFile(query, source)));
        return named.get(source);
      };
      const found = [...fused.values()].sort((a, b) => isNamed(b.row) - isNamed(a.row) || b.rank - a.rank).map(x => x.row).filter(row => !keyOnly.has(row.id));
      // Terms of the queries no passage fully matched: say which are absent or rare, so an agent
      // can tell a missing fact from a wording mismatch without more searches.
      const open = queries.map((query, i) => [query, i + 1]).filter((_, i) => !lists[i].length || relaxed.has(i));
      const hints = !matched && !semantic && !stale && queries.length === 1 ? { spellings: new Map(), mentions: [] } : undefined;
      const report = open.length ? termSignal(signalTerms(open.map(([query]) => query)), wanted, stale, hints) : () => undefined;
      if (hints?.spellings.size) {
        const first = new Map([...hints.spellings.keys()].map(id => [id, { id }]));
        for (const row of found) first.set(row.id, row);
        found.splice(0, found.length, ...first.values());
        if (termless) note = 'A possible spelling differs in spacing or punctuation.';
        termless = false;
      }
      const prefix = matched ? `${open.length === 1 ? 'Query' : 'Queries'} ${open.map(([, n]) => n).join(', ')}: no passage has every term. ` : '';
      // The first shown result decides what it lacks; only a fallback ranking makes that worth saying.
      const signal = (shown = []) => { const text = report(matched ? [] : shown); return text && prefix + text; };
      return { found, matched, note, signal, termless, meaningOnly, hints, vector: mode === 'hybrid' || note === AUTO_FALLBACK };
    }

    /** Locates two complete words joined by one space or hyphen in place of a single unbroken word. */
    function spacedWord(term) {
      if (!/^\p{L}[\p{L}\p{N}]{5,39}$/u.test(term)) return;
      const letters = [...term], spellings = [];
      for (let i = 1; i < letters.length; i++) {
        spellings.push(letters.slice(0, i).join('') + '[\\p{Zs}\\u2010\\u2011-]' + letters.slice(i).join(''));
      }
      return new RegExp('(?<![\\p{L}\\p{M}\\p{N}_])(?:' + spellings.join('|') + ')(?![\\p{L}\\p{M}\\p{N}_])', 'u');
    }

    /** Finds a word also when spaces, line breaks or dashes split it anywhere: too loose to suggest, enough to not call a split form absent. */
    function splitWord(term) {
      return new RegExp('(?<![\\p{L}\\p{M}\\p{N}_])' + [...term].join('[\\s\\p{Pd}]*') + '(?![\\p{L}\\p{M}\\p{N}_])', 'u');
    }

    /**
     * Reports query terms by the sources holding them: those in no source (checked by a literal,
     * case-insensitive scan of every indexed text, as grep would), those only inside longer words,
     * rare ones, and the terms the first shown result lacks. A term counts as present in any
     * form the lexical index (English stems, word starts) or the normalized index (stems of
     * Finnish, Swedish, German, Estonian, French, Spanish) matches; other languages' inflected
     * forms can escape both, so messages say "as typed". Absence is not claimed while the index is being updated. Returns a function
     * of the chunk IDs of the first shown result that gives the message, undefined when nothing is
     * worth reporting.
     */
    function termSignal(terms, wanted, stale, hints) {
      if (!terms.length) return () => undefined;
      const stats = terms.map(term => {
        const sources = new Set();
        let count = 0, only;
        for (const id of index.termChunks(term)) {
          const source = metadata.get(id)?.source;
          if (!source || wanted && !wanted(source)) continue;
          sources.add(source);
          count++;
          only = id;
        }
        if (hints && count === 1) hints.mentions.push({ id: only, term });
        return { term, sources: sources.size, only: sources.size === 1 ? [...sources][0] : undefined, inside: false };
      });
      const zero = stats.filter(stat => !stat.sources);
      let complete = true;
      if (zero.length) {
        // The tokenizer misses compounds and splits some words otherwise; a literal scan decides.
        const hits = new Map(zero.map(stat => {
          const pattern = hints && spacedWord(stat.term);
          return [stat.term, { sources: new Set(), wordStart: false, pattern, anySplit: pattern && splitWord(stat.term), gaps: new Map() }];
        }));
        for (const { source, chunk, body } of scopedBodies(wanted)) {
          if (body === undefined) { complete = false; continue; }
          const text = literalText(body);
          for (const [term, hit] of hits) {
            if (!text.includes(term)) {
              if (hit.pattern && !hit.sources.size && hit.gaps.size < CANDIDATES && text.includes(term[0])) {
                if (!hit.anySplit.test(text)) continue;
                hit.split = true;
                const gap = hit.pattern.exec(text);
                if (!gap) continue;
                if (terms.every(word => word === term || index.chunkHasTerm(chunk.id, word))) hit.gaps.set(chunk.id, gap[0]);
              }
              continue;
            }
            hit.sources.add(source);
            hit.wordStart ||= atWordStart(text, term);
          }
        }
        for (const stat of zero) {
          const hit = hits.get(stat.term);
          stat.noSplit = !!hit.pattern && !hit.split;
          if (!hit.sources.size) for (const [id, spelling] of hit.gaps) hints.spellings.set(id, spelling);
          stat.sources = hit.sources.size;
          stat.only = hit.sources.size === 1 ? [...hit.sources][0] : undefined;
          stat.inside = stat.sources > 0 && !hit.wordStart;
        }
      }
      const absent = stale ? [] : stats.filter(stat => !stat.sources).map(stat => stat.term);
      // Short terms sit inside many unrelated words, so only longer ones are worth naming.
      const inside = stats.filter(stat => stat.inside && stat.term.length >= 4);
      const rare = stats.filter(stat => !stat.inside && stat.sources > 0 && stat.sources <= RARE_SOURCES);
      const parts = [];
      const scoped = wanted && Object.keys(manifest.files).some(source => !wanted(source)) ? ' in scope' : '';
      if (absent.length) parts.push(`In no source${scoped} as typed: ${absent.join(', ')}.`);
      if (inside.length) parts.push(`Only inside longer words: ${inside.map(stat => `${stat.term} (${sourcesCount(stat.sources)})`).join(', ')}.`);
      if (rare.length) parts.push(`Rare: ${rare.map(stat => `${stat.term} (${sourcesCount(stat.sources)})`).join(', ')}.`);
      const caveat = absent.length && partialTextNote(wanted);
      if (hints && absent.length && complete && !caveat) hints.noSplit = zero.every(stat => stat.sources || stat.noSplit);
      return (ids = []) => {
        // A merged result spans several chunks: a term lacks only when none of them holds it.
        const texts = ids.map(id => index.body(id)).filter(Boolean).map(literalText);
        const lacks = texts.length ? stats.filter(stat => stat.sources > 0
          && !texts.some(text => text.includes(stat.term)) && !ids.some(id => index.chunkHasTerm(id, stat.term)))
          // A lacking term held by one source: name it, so the agent can scope or read it directly.
          .map(stat => stat.only && !stat.inside ? `${stat.term} (only in ${stat.only})` : stat.term) : [];
        const spaced = ids.map(id => hints?.spellings.get(id)).find(Boolean);
        return [...parts, spaced && 'Possible spelling: ' + spaced + '.', lacks.length && `First result lacks: ${lacks.join(', ')}.`, caveat].filter(Boolean).join(' ') || undefined;
      };
    }

    /**
     * Names the sources whose indexed text may lack words of the original (OCR, skipped images,
     * failed or unsupported files), so that an absence claim is never read as covering them.
     * @example partialTextNote() // 'OCR or partial text in 3 sources: kuitit/L-49.png, kuitit/L-50.png (+1).'
     */
    function partialTextNote(wanted) {
      const partial = Object.entries(manifest.files).filter(([source, file]) => (!wanted || wanted(source))
        && (file.outcome !== 'indexed' || file.unextracted || file.warnings?.some(warning => PARTIAL_TEXT.test(warning)))).map(([source]) => source);
      partial.push(...(manifest.unsupported ?? []).filter(source => !wanted || wanted(source)));
      if (!partial.length) return undefined;
      return `OCR or partial text in ${sourcesCount(partial.length)}: ${partial.slice(0, 2).join(', ')}${partial.length > 2 ? ` (+${partial.length - 2})` : ''}.`;
    }

    async function find(queries, { mode, brief, limit, budget, wanted, maxBytes, stale, vectorFailure }) {
      const { found, note, signal, termless, meaningOnly, vector } = await rankCandidates(queries, mode, wanted, vectorFailure, stale);
      const items = [];
      let skipped = 0;
      const query = queries.join(' ');
      const verified = new Map();
      for (const row of found) {
        if (items.length >= limit) break;
        const { id } = row;
        // A lock-free query can meet an index another process is rewriting; retry after syncing,
        // or, while an update runs, leave out what changed rather than wait for it.
        if (!metadata.has(id) && !stale) throw sourceChanged(`Index changed during search: ${id}; retry`);
        const item = metadata.has(id) && await evidence(id, verified).catch(error => { if (stale && error.code === SOURCE_CHANGED) return null; throw error; });
        if (!item) { skipped++; continue; }
        items.push(item);
      }
      if (!brief) for (const item of items) item.versions = versionsLine(item);
      let results;
      if (brief) {
        results = [];
        for (const item of items) {
          const candidate = { ...item, text: snippet(item.text, query) };
          if (fits(render({ brief, results: [...results, candidate] }), budget - 100, maxBytes - 400)) results.push(candidate);
        }
      } else results = selectResults(items, queries, budget, list => fits(render({ results: list }), budget - 100, maxBytes - 400));
      const shown = new Set(results.flatMap(idsOf)).size;
      const payload = { ...(brief && { brief }), results, more: found.length - skipped > shown, vector };
      // Semantic fallback hits are neighbours in meaning, not evidence that the fact is there.
      const related = meaningOnly && payload.results.flatMap((item, i) => idsOf(item).every(id => meaningOnly.has(id)) ? [i + 1] : []);
      const relatedNote = related?.length && (related.length === payload.results.length ? 'All results match only by meaning and may lack the fact.'
        : `${related.length === 1 ? 'Result' : 'Results'} ${related.join(', ')} ${related.length === 1 ? 'matches' : 'match'} only by meaning and may lack the fact.`);
      if (termless && !payload.results.length) Object.assign(payload, { empty: 'No passage matches any query term.', termless: true });
      payload.note = [results.some(r => SPREADSHEET.test(r.source)) && EXCEL_NOTE, note, relatedNote, stale && updatingNote(skipped)].filter(Boolean).join(' ') || undefined;
      const signalText = signal(payload.results.length ? idsOf(payload.results[0]) : []);
      if (signalText) payload.signal = signalText;
      return payload;
    }

    /**
     * Names the other sections of a result's file whose heading differs from its own only by a
     * date or version, in document order: a law or price table kept in several editions in one
     * file, where an older edition can outrank the one in force. Undefined when there are none.
     * Other files are not compared: dated release notes and posts matched there, none a superseded copy.
     * @example versionsLine({ source: 'vero.md', heading: 'Laki > Liite (21.12.2023/1236)' }) // '[Other versions in this file: lines 159-297 "Liite (5.12.2025/1099)"]'
     */
    function versionsLine(item) {
      const chunks = manifest.files[item.source]?.chunks ?? [];
      const own = versionKey(item.heading);
      if (!own || chunks.length < 2) return undefined;
      const siblings = new Map();
      // A sibling inside the shown lines (adjacent chunks merge into one result) needs no pointer.
      const shown = LINE_SPAN.exec(item.location);
      const inside = span => shown && span && Number(span[2]) <= Number(shown[3]) && Number(span[3]) >= Number(shown[2]);
      for (const chunk of chunks) {
        const sibling = versionKey(chunk.heading);
        if (sibling?.key !== own.key || sibling.heading === own.heading || inside(LINE_SPAN.exec(chunk.location))) continue;
        const last = sibling.heading;
        const span = LINE_SPAN.exec(chunk.location);
        const entry = siblings.get(last);
        if (entry && span && entry.span) entry.span[1] = span[3];
        else if (!entry) siblings.set(last, { span: span ? [span[2], span[3]] : null, location: chunk.location });
      }
      if (!siblings.size) return undefined;
      const parts = [...siblings].map(([heading, { span, location }]) => `${span ? `lines ${span[0]}-${span[1]}` : location} "${heading}"`);
      return `[Other versions in this file: ${parts.join('; ')}]`;
    }

    /**
     * Picks what to show of ranked chunks with the shared query-focused plan (select.mjs): whole
     * chunks where they fit, otherwise their best units with omission markers that name the lines
     * left out. Falls back to the old snippet when not even the best unit fits.
     */
    function selectResults(items, queries, budget, fitting) {
      const analysed = analyse(items, queries, tokens);
      const lineName = entry => {
        const span = LINE_SPAN.exec(entry.chunk.location);
        return index => span ? String(Number(span[2]) + index) : '';
      };
      const build = selection => mergeAdjacent([...selection.keys()].sort((a, b) => a - b).map(index => {
        const entry = analysed[index], selected = selection.get(index), name = lineName(entry);
        if (complete(entry, selected)) return { ...entry.chunk, text: displayLines(entry, selected, name).text };
        const shown = runs(entry, selected);
        // One shown run of source lines cites exactly those lines, as a clipped excerpt always has.
        if (shown.length === 1 && name(0)) {
          const [from, to] = shown[0];
          return { ...entry.chunk, location: `lines:${name(from)}-${name(to)}`, text: cleanRun(entry, from, to, name), excerpt: true };
        }
        const { text, indexes } = displayLines(entry, selected, name);
        return { ...entry.chunk, text, excerpt: true, marked: true, ...(name(0) && { numbers: indexes.map(k => k === null ? null : Number(name(k))) }) };
      }));
      const selection = applyPlan(plan(analysed, budget), selection => fitting(build(selection)));
      if (selection.size || !items.length) return build(selection);
      const clipped = citedExcerpt(items[0], excerpt(items[0].text, queries.join(' '), 600, index.db));
      return fitting([clipped]) ? [clipped] : [];
    }

    /** Cuts a chunk to one line around its best match for brief results, past the headings the result line already names. */
    function snippet(text, query) {
      const body = text.replace(/^(?:#{1,6}\s.*\n+)+/, '') || text;
      return excerpt(body, query, BRIEF_CHARS, index.db, 12).replace(/\s+/g, ' ').trim().slice(0, BRIEF_CHARS);
    }

    /**
     * Joins results that are consecutive chunks of one line-located source into one result at the
     * place of the first, so adjacent hits cost one reference and heading.
     */
    function mergeAdjacent(results) {
      for (const [i, before] of results.entries()) {
        const j = results.findIndex(after => follows(before, after));
        if (j < 0) continue;
        const rest = results.filter((_, k) => k !== i && k !== j);
        rest.splice(Math.min(i, j), 0, joinResults(before, results[j]));
        return mergeAdjacent(rest);
      }
      return results;
    }

    /** Tells whether `after` holds the full, unexcerpted chunk that directly follows `before` in its source. */
    function follows(before, after) {
      if (before.source !== after.source || before.excerpt || after.excerpt || !LINE_SPAN.test(before.location) || !LINE_SPAN.test(after.location)) return false;
      const chunks = manifest.files[before.source]?.chunks ?? [];
      const index = chunks.findIndex(chunk => chunk.id === idsOf(before).at(-1));
      return index >= 0 && chunks[index + 1]?.id === idsOf(after)[0];
    }

    /** Joins two consecutive results into one; blank lines fill the gap so source lines still count. */
    function joinResults(before, after) {
      const [, kind, first, end] = LINE_SPAN.exec(before.location);
      const [, , start, last] = LINE_SPAN.exec(after.location);
      const location = `${kind}${first}-${last}`;
      // The joined lines may hold a version the pointer named.
      return { ...before, location, ids: [...idsOf(before), ...idsOf(after)], ...(before.versions && { versions: versionsLine({ ...before, location }) }),
        text: `${before.text}\n${'\n'.repeat(Math.max(0, Number(start) - Number(end) - 1))}${after.text}` };
    }

    /**
     * Names the source's indexed references closest to a guessed position, so a wrong range is
     * corrected in the next call instead of by another search.
     * @example nearestReferences('guide.docx', 'guide.docx:extracted-lines:280-330') // 'Valid references: "guide.docx:extracted-lines:290-308", …'
     */
    function nearestReferences(source, ref) {
      // Sheet and page locations end in a number too; only chunks of the same sheet or page kind compete by distance.
      const split = text => { const [, kind = text, start = 0] = /^(.*?)(\d+)(?:-\d+)?$/.exec(text) ?? []; return [kind, Number(start)]; };
      const [wantedKind, wanted] = split(ref.slice(source.length));
      const rank = item => { const [kind, start] = split(item.slice(source.length)); return [kind === wantedKind ? 0 : 1, Math.abs(start - wanted)]; };
      const nearest = manifest.files[source].chunks.map(chunk => reference({ source, location: chunk.location }))
        .sort((a, b) => { const [ka, da] = rank(a), [kb, db] = rank(b); return ka - kb || da - db; }).slice(0, 5);
      return `Valid references: ${nearest.map(item => `"${item}"`).join(', ')}.`;
    }

    /** Reads a reference for read(), on an up-to-date index. */
    async function readReference(ref, from, lines, budget, maxBytes = MAX_OUTPUT_BYTES) {
      ref = rootRelative(ref);
      const chunks = chunksForReference(ref);
      // An agent may have a bare filename from a citation, without lines or a sheet/page reference.
      const fileChunks = !chunks.length && manifest.files[ref]?.chunks;
      if (fileChunks?.length) chunks.push(fileChunks[0]);
      const disposition = manifest.files[ref] ?? Object.entries(manifest.files).find(([source, file]) => file.outcome !== 'indexed' && ref.startsWith(source + ':'))?.[1];
      if (disposition && ['failed', 'skipped'].includes(disposition.outcome)) throw new Error(`${ref}: ${disposition.outcome}: ${disposition.warnings[0]}`);
      if (manifest.unsupported?.includes(ref)) throw new Error(`${ref}: unsupported source format`);
      let nextPassage = fileChunks?.length > 1 && `First of ${fileChunks.length} passages; next: read "${reference({ source: ref, location: fileChunks[1].location })}". Search with --path for other sections.`;
      if (fileChunks?.length && SPREADSHEET.test(ref)) {
        const sheets = new Map();
        for (const item of fileChunks) {
          const sheet = /^(.*)!rows:/.exec(item.location)?.[1];
          if (sheet && !sheets.has(sheet)) sheets.set(sheet, reference({ source: ref, location: item.location }));
        }
        const refs = [];
        for (const item of sheets.values()) {
          if (!fits(refs.concat(item).join(' '), Math.floor(budget / 3), Math.floor(maxBytes / 3))) break;
          refs.push(item);
        }
        if (refs.length) nextPassage = [nextPassage, `Sheets: ${refs.join('; ')}${refs.length < sheets.size ? '; more sheets: increase --budget' : ''}.`].filter(Boolean).join(' ');
      }
      if (!chunks.length && await createdSinceSync(ref)) throw sourceChanged(`Source not indexed yet: ${ref}; retry`);
      if (!chunks.length) {
        const source = ref.split(':')[0];
        const chunkId = /^[0-9a-f]{16,}$/i.test(ref);
        if (manifest.files[source]?.chunks.length) throw new Error(`Unknown or obsolete chunk: ${ref}. ${nearestReferences(source, ref)}`);
        throw new Error(chunkId || manifest.files[source] ? `Unknown or obsolete chunk: ${ref}`
          : `Not an indexed source: ${source}. Copy paths from search results; linked pages may be absent.`);
      }
      if (chunks.snapped && !chunks.snapped.inside) {
        const names = chunks.map(chunk => `"${reference({ source: chunks.snapped.source, location: chunk.location })}"`).join(', ');
        nextPassage = [`No passage has exactly this range; showing ${chunks.length > 1 ? 'the passages it overlaps' : 'the passage it overlaps'}: ${names}.`, nextPassage].filter(Boolean).join(' ');
      }
      const { asked: alone, ...joined } = chunks.snapped ? await joinSnapped(chunks) : chunks.rows ? await csvRows(chunks) : chunks.length === 1 ? await evidence(chunks[0].id) : await joinChunks(chunks);
      lines ??= chunks.range || chunks.rows || chunks.snapped ? Infinity : 40;
      // Cut from its start, a long passage could end before the lines asked for and leave no room for the next references.
      const asked = from === 1 && lines === Infinity && !fits(render({ results: [joined] }), budget - 50, maxBytes - 500) && alone;
      const item = asked ? { ...joined, text: asked.map(line => line.text).join('\n') } : chunks.range ? clipLines(joined, chunks.range) : joined;
      if (asked) nextPassage = `Only the lines asked for; the passage around them: read "${reference(joined)}".`;
      const all = item.text.split('\n');
      if (from > all.length) throw new Error(`Chunk has only ${all.length} lines`);
      const result = { ...item, text: all.slice(from - 1, from - 1 + lines).join('\n'), excerpt: Boolean(asked) || from > 1 || from + lines - 1 < all.length };
      let cut = false;
      if (!fits(render({ results: [result] }), budget - 50, maxBytes - 500)) {
        result.excerpt = cut = true;
        const empty = render({ results: [{ ...result, text: '' }] });
        const available = budget - tokens(empty) - 50;
        if (available < 1) throw new Error('Source reference exceeds budget; increase --budget');
        result.text = truncate(result.text, available, maxBytes - 500 - Buffer.byteLength(empty));
      }
      if (chunks.rows) return clippedRows(result, item, cut);
      // The lines of a text file have numbers; those of a converted passage count from its start.
      const span = /^lines:(\d+)-(\d+)$/.exec(item.location);
      // A cut last line is only partly shown: the location includes it and the continuation repeats it.
      const first = span ? Number(span[1]) + from - 1 : from;
      const shownLines = result.text.split('\n').length;
      const complete = shownLines - (cut ? 1 : 0);
      if (span) result.location = `lines:${first}-${first + shownLines - 1}`;
      if (asked) result.location = `${chunks.snapped.prefix}${asked[0].number}-${asked[shownLines - 1].number}`;
      if (from + complete <= all.length) {
        const next = first + complete;
        const continueFrom = line => asked ? `Continue: read "${item.source}:${chunks.snapped.prefix}${asked[line - 1].number}-${asked.at(-1).number}"` : span ? `Continue: read "${item.source}:${line}-${span[2]}"` : `Continue: read "${ref}" --from ${line}`;
        if (complete) result.continuation = continueFrom(next);
        else if (budget < MAX_BUDGET) result.continuation = 'Line exceeds budget; increase --budget';
        else result.continuation = `Line ${next} exceeds the per-call output cap and is cut.${next < (span ? Number(span[2]) : all.length) ? ` ${continueFrom(next + 1)}` : ''}`;
      }
      if (nextPassage) result.continuation = span ? result.continuation ?? nextPassage : [nextPassage, result.continuation].filter(Boolean).join(' ');
      return result;
    }

    /**
     * Rewrites a reference typed with backslashes, a leading `./` or the indexed folder's absolute
     * path to the root-relative form search prints; Windows shells and agents produce all three.
     * @example rootRelative('C:\\docs\\plans\\a.md:5-9') // 'plans/a.md:5-9' when the index root is C:\docs
     */
    function rootRelative(ref) {
      let value = String(ref).replaceAll('\\', '/').replace(/^(\.\/)+/, '');
      const windows = process.platform === 'win32', base = `${root.replaceAll('\\', '/')}/`;
      const inside = () => windows ? value.toLowerCase().startsWith(base.toLowerCase()) : value.startsWith(base);
      const absolute = (windows ? /^([a-z]:[^:]*)(.*)$/i : /^(\/[^:]*)(.*)$/).exec(value);
      // The folder may be named by a link to it, as every path below /tmp is on macOS.
      if (absolute && (windows || !inside())) value = canonical(absolute[1]).replaceAll('\\', '/') + absolute[2];
      return indexedSpelling(inside() ? value.slice(base.length) : value);
    }

    /**
     * Rewrites the source name in a reference to the Unicode normalization form the index holds.
     * @example indexedSpelling('Ka\u0308yttoohje.md:1-3') // 'K\u00e4yttoohje.md:1-3' when the index holds the NFC name
     */
    function indexedSpelling(ref) {
      const typed = ref.normalize('NFC');
      // shortcut: non-ASCII text after the source name (a sheet name) comes back NFC, when a sheet name is stored in another form
      const source = [...Object.keys(manifest.files), ...(manifest.unsupported ?? [])]
        .find(name => { const nfc = name.normalize('NFC'); return typed === nfc || typed.startsWith(`${nfc}:`); });
      return source ? source + typed.slice(source.normalize('NFC').length) : ref;
    }

    /**
     * Reads references in order for readAll() until the shared budget or byte cap runs out. No single
     * reference gets more than it would alone, so that a long one leaves room for the others.
     */
    async function readEach(refs, from, lines, budget, maxBytes) {
      // A small budget keeps room only for naming the other references, so that the first one gives text.
      const small = Math.min(256, budget - tokens(notRead(refs.slice(1))) - 4);
      let tokensLeft = Math.max(small, budget - MULTI_READ_RESERVE.tokens), bytesLeft = maxBytes - MULTI_READ_RESERVE.bytes;
      const pieces = [];
      const pass = createPass();
      for (const [index, ref] of refs.entries()) {
        if (index && (tokensLeft < 256 || bytesLeft < 2000)) return { pieces, unread: refs.slice(index) };
        // The share left is measured before the output pass, as in search.
        const [piece, plain] = await readReference(ref, from, lines, Math.min(tokensLeft, MAX_BUDGET), Math.min(bytesLeft, MAX_OUTPUT_BYTES)).then(item => [renderRead(item, undefined, pass), renderRead(item)], error => {
          if (error.code === SOURCE_CHANGED) throw error;
          return [`${ref}\n[Error: ${error.message}]`, `${ref}\n[Error: ${error.message}]`];
        });
        pieces.push(piece);
        tokensLeft -= tokens(plain) + 1;
        bytesLeft -= Buffer.byteLength(plain) + 2;
      }
      return { pieces, unread: [] };
    }

    function* scopedBodies(wanted) {
      let page = [];
      function* readPage() {
        const bodies = index.bodies(page.map(entry => entry.chunk.id));
        for (const entry of page) yield { ...entry, body: bodies.get(entry.chunk.id) };
        page = [];
      }
      for (const source of Object.keys(manifest.files).sort()) {
        if (wanted && !wanted(source)) continue;
        for (const chunk of manifest.files[source].chunks) {
          page.push({ source, chunk });
          if (page.length === 128) yield* readPage();
        }
      }
      if (page.length) yield* readPage();
    }

    /**
     * Finds the lines that define each code-like name: a heading or table row holding it as a whole
     * name, in one scan of the indexed text of the sources `wanted` allows (all without it). A
     * heading gives the text that opens its section, where the type and default value stand, with
     * itself as the context. Returns a map from each lowercased name to its lines.
     * shortcut: only sources with line-numbered chunks (Markdown, text) are scanned; extend when converted formats need it.
     * @example definingLines(['max_retry_count']) // Map { 'max_retry_count' => [{ source: 'docs/limits.md', line: 14, text: '| MAX_RETRY_COUNT | 5 |' }] }
     */
    function definingLines(names, wanted) {
      const found = new Map(names.map(name => [name.toLowerCase(), new Map()]));
      for (const { source, chunk, body } of scopedBodies(wanted)) {
        const span = body && LINE_SPAN.exec(chunk.location ?? '');
        if (!span) continue;
        let fenced = false;
        body.slice(body.indexOf('\n\n') + 2).split('\n').forEach((line, k, lines) => {
          // A `# comment` inside a code sample is not a heading.
          if (/^\s*(?:```|~~~)/.test(line)) fenced = !fenced;
          if (fenced || !DEFINING_LINE.test(line)) return;
          const at = Number(span[2]) + k;
          for (const name of namesIn(line)) {
            const opening = found.has(name.toLowerCase()) && /^\s*#/.test(line) && sectionOpening(lines, k + 1);
            found.get(name.toLowerCase())?.set(`${source}:${at}`, opening
              ? { source, line: at + opening.start - k, end: at + opening.end - k, text: opening.text, context: [{ ref: `${source}:${at}`, text: line }] }
              : { source, line: at, text: line });
          }
        });
      }
      return new Map([...found].map(([name, lines]) => [name, [...lines.values()]]));
    }

    /**
     * Lists the lines holding any of the phrases, ignoring case, in the indexed text of every
     * source the filters allow, extracted Office, PDF and OCR text included. Lines of Markdown and
     * text sources carry their source line number, other lines the location of their chunk; both
     * read back with `read`. Shown lines come from verified evidence and fill the budget in source
     * order; `more` counts the matching lines left out.
     */
    async function listMatches(phrases, { budget, wanted, maxBytes, stale }) {
      const needles = phrases.map(phrase => phrase.normalize('NFC').toLowerCase());
      // CSV text is indexed as `row 9: 1="Finland" | 2="FIN"`, not as the file's `Finland,FIN`:
      // a phrase typed with separators is also compared cell by cell, as grep would match the raw row.
      const cellNeedles = needles.map(cellPhrase);
      const results = [], verified = new Map();
      // Per phrase: whether a line holds it, and the chunks where it only spans a line break.
      const found = needles.map(() => false), spans = needles.map(() => []);
      const unwrapped = needles.map(needle => literalText(needle).replace(/\s+/g, ' ').trim());
      let used = 0, bytes = 0, more = 0, skipped = 0;
      for (const { source, chunk, body } of scopedBodies(wanted)) {
        const text = body === undefined ? '' : body.slice(body.indexOf('\n\n') + 2);
        const matched = body === undefined ? [] : matchingLines({ ...chunk, source, text }, needles, cellNeedles);
        const count = matched.length;
        if (body !== undefined && found.includes(false)) {
          const literal = literalText(text);
          let joined;
          needles.forEach((needle, i) => {
            if (found[i]) return;
            if (literal.includes(needle) || cellNeedles[i] && matched.some(line => line.cells?.includes(i))) found[i] = true;
            else if (/\s/.test(unwrapped[i]) && spans[i].length < 3 && (joined ??= literal.replace(/\s+/g, ' ')).includes(unwrapped[i])) spans[i].push(reference({ source, location: chunk.location }));
          });
        }
        if (!count) continue;
        if (more) { more += count; continue; }
        const item = await evidence(chunk.id, verified).catch(error => { if (stale && error.code === SOURCE_CHANGED) return null; throw error; });
        if (!item) { skipped++; continue; }
        for (const line of matchingLines(item, needles, cellNeedles)) {
          let file = results.at(-1)?.source === source ? results.at(-1) : null;
          const cost = (file ? 0 : tokens(`${source}\n`)) + tokens(`${matchLine(line)}\n`);
          const size = (file ? 0 : Buffer.byteLength(source) + 1) + Buffer.byteLength(matchLine(line)) + 1;
          if (more || used + cost > budget - 150 || bytes + size > maxBytes - 600) { more++; continue; }
          if (!file) results.push(file = { source, lines: [] });
          file.lines.push(line);
          used += cost;
          bytes += size;
        }
      }
      // A phrase no CSV row holds even cell by cell may still name a row in other words
      // (`Finland 2024`): such rows are listed under a label saying they do not hold it as typed.
      const fallback = new Set();
      if (!stale) {
        for (const [i, phrase] of phrases.entries()) {
          const words = rowWords(needles[i]);
          if (found[i] || spans[i].length || words.length < 2) continue;
          for (const { source, chunk, body } of scopedBodies(wanted)) {
            if (body === undefined || !isCsvChunk(source, chunk)) continue;
            const text = body.slice(body.indexOf('\n\n') + 2);
            const rows = text.split('\n').filter(line => inOrder(rowWords(cellValues(line)?.join(' ') ?? ''), words));
            if (!rows.length) continue;
            if (more) { more += rows.length; fallback.add(i); continue; }
            const item = await evidence(chunk.id, verified);
            for (const line of item.text.split('\n').filter(line => inOrder(rowWords(cellValues(line)?.join(' ') ?? ''), words))) {
              let file = results.at(-1)?.source === source && results.at(-1).fallback === phrase ? results.at(-1) : null;
              const entry = { at: chunk.location, text: clipAround(line, 0) };
              const cost = (file ? 0 : tokens(`${source}\n`) + tokens(fallbackLabel(phrase))) + tokens(`${matchLine(entry)}\n`);
              const size = (file ? 0 : Buffer.byteLength(source) + 1 + Buffer.byteLength(fallbackLabel(phrase))) + Buffer.byteLength(matchLine(entry)) + 1;
              fallback.add(i);
              if (more || used + cost > budget - 150 || bytes + size > maxBytes - 600) { more++; continue; }
              if (!file) results.push(file = { source, fallback: phrase, lines: [] });
              file.lines.push(entry);
              used += cost;
              bytes += size;
            }
          }
        }
      }
      // A literal scan of every indexed line is as strong as grep: say plainly which phrases no line holds.
      const absent = stale ? [] : phrases.filter((_, i) => !found[i] && !spans[i].length && !fallback.has(i)).map(phrase => `"${phrase}"`);
      const spanning = phrases.flatMap((phrase, i) => !found[i] && spans[i].length ? [`"${phrase}" spans a line break in ${spans[i].join(', ')}`] : []);
      const scoped = wanted && Object.keys(manifest.files).some(source => !wanted(source)) ? ' in scope' : '';
      let empty;
      if (!results.length && !more && absent.length === phrases.length) {
        const count = Object.entries(manifest.files).filter(([source, file]) => file.outcome === 'indexed' && (!wanted || wanted(source))).length;
        empty = !count ? `No indexed source${scoped}.` : `No line of the ${count} indexed ${count === 1 ? 'source' : 'sources'}${scoped} contains ${absent.join(' or ')} (case-insensitive).`;
      } else if (!results.length && !more && spanning.length) empty = 'No single line holds the phrase.';
      const signal = [spanning.length && `${spanning.join('; ')}.`, !empty && absent.length && `No line${scoped} contains ${absent.join(' or ')}.`, absent.length && partialTextNote(wanted)].filter(Boolean).join(' ');
      const note = [results.some(r => SPREADSHEET.test(r.source)) && EXCEL_NOTE, stale && updatingNote(skipped)].filter(Boolean).join(' ') || undefined;
      return { exact: true, results, more, note, ...(signal && { signal }), ...(empty && { empty }) };
    }

    /**
     * Returns the lines of an evidence item holding any needle (lowercase), each with its source
     * line number for line chunks or else the chunk's location, trimmed around the first match.
     * Extracted text is compared and shown without the Markdown escapes its conversion added.
     * @example matchingLines({ location: 'lines:10-12', text: '# A\n\nLog.Rest stays' }, ['log.rest']) // [{ at: 12, text: 'Log.Rest stays' }]
     */
    function matchingLines(item, needles, cellNeedles) {
      const span = LINE_SPAN.exec(item.location);
      const csv = cellNeedles?.some(Boolean) && isCsvChunk(item.source, item);
      return item.text.split('\n').flatMap((raw, index) => {
        const line = (span ? raw : raw.replace(MARKDOWN_ESCAPE, '$1')).normalize('NFC');
        const lower = line.toLowerCase();
        const hits = needles.map(needle => lower.indexOf(needle)).filter(at => at >= 0);
        const joined = csv && cellValues(line)?.join('\u0001');
        const cells = joined ? cellNeedles.flatMap((needle, i) => needle && joined.includes(needle) ? [i] : []) : [];
        if (!hits.length && !cells.length) return [];
        return [{ at: span ? Number(span[2]) + index : item.location, text: clipAround(line, hits.length ? Math.min(...hits) : 0), ...(cells.length && { cells }) }];
      });
    }
  } catch (error) {
    changes?.close();
    await engine?.close();
    index?.close();
    throw error;
  }
}

const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Lets this process's searches and reads run together while its index updates run alone: an
 * update waits for running queries, and queries wait for queued updates, so they never starve.
 * A read with `wait: false` answers from the index as it is during an update.
 */
function createGate() {
  let tail = Promise.resolve(), writers = 0;
  const readers = new Set();
  return {
    write(work) {
      writers++;
      const run = tail.then(async () => {
        while (readers.size) await Promise.allSettled([...readers]);
        return work();
      }).finally(() => { writers--; });
      tail = run.catch(() => {});
      return run;
    },
    async read(work, { wait = true } = {}) {
      while (wait && writers) await tail;
      const run = work();
      readers.add(run);
      try { return await run; } finally { readers.delete(run); }
    },
  };
}

/**
 * Watches a folder recursively so a long-lived process syncs only after a change. `fresh()` is
 * false after a change outside `.doktimoi` and `.git`, after a watcher error (then always, as
 * without a watcher, e.g. on platforms without recursive watching) and a minute after the last
 * sync, as a safety net for missed events. `syncing()` marks the start of a sync, `changed()`
 * forces the next one.
 */
function watchFolder(root) {
  let revision = 0, scanned = -1, syncedAt = 0, watcher = null;
  try {
    watcher = watch(root, { recursive: true }, (event, name) => { if (!name || !IGNORED_CHANGE.test(name)) revision++; });
    watcher.on('error', () => { watcher?.close(); watcher = null; });
    watcher.unref();
  } catch { watcher = null; }
  return {
    revision: () => revision,
    fresh: () => !!watcher && scanned === revision && Date.now() - syncedAt < SAFETY_SYNC_MS,
    syncing: () => { scanned = revision; syncedAt = Date.now(); },
    changed: () => { revision++; },
    close: () => watcher?.close(),
  };
}

/** Validates CLI requests before opening the selected index. */
async function main() {
  const { values, positionals } = parseCommandLine();
  const [command, root, ...refs] = positionals;
  // Help must not open the index, take the lock or start a server.
  if (values.help || command === 'help') return console.log(USAGE);
  checkRuntime();
  if (command === 'mcp') {
    if (process.argv.length !== 3) throw new Error('Use mcp without a folder or options');
    const { serveMcp } = await import('./mcp.mjs');
    return serveMcp();
  }
  if (command === 'install') {
    const semantic = process.argv.length === 4 && root === 'semantic';
    if (process.argv.length !== 3 && !semantic) throw new Error('Use install, or install semantic for the optional semantic search package, without a folder or options');
    return install(semantic ? path.join(skillDirectory(), 'semantic') : skillDirectory());
  }
  if (command === 'unread') {
    if (refs.length) throw new Error('unread takes no references, only --ask or --draft');
    unreadOptions(values);
  } else if (values.ask && (command !== 'batch' || refs.length)) throw new Error('Use batch ROOT --ask "terms" once per question, without extra arguments');
  if (values.draft !== undefined && command !== 'unread') throw new Error('--draft requires unread');
  if (command === 'search' && refs.length) throw new Error(`Not used: "${refs.join(' ')}". Put the whole query in quotes: search ROOT --query "two terms"`);
  if (command === 'serve' && root) return serveFolder(root);
  if (command === WORKER_COMMAND && refs.length === 1) return updateWorker(root, JSON.parse(refs[0]));
  if (!CLI_COMMANDS.includes(command) || !root) {
    throw new Error('Usage: node doktimoi.mjs build|sync|search|batch|read|unread|files|embed|status|disable-semantic|stop ROOT [REFERENCE] [--query TERMS] [--mode lexical|auto|hybrid|exact], install [semantic], or mcp; run with --help for details');
  }
  if (values.strict && command !== 'build') throw new Error('--strict requires build');
  if (values.wait && !UPDATE_COMMANDS.includes(command)) throw new Error('--wait requires build or sync');
  if (values.where && !['search', 'batch'].includes(command)) throw new Error('--where requires search or batch');
  if (values.fields && (command !== 'files' || process.argv.length !== 5)) throw new Error('Use files ROOT --fields without other options');
  if (values.where) parseWhere(values.where);
  if ((values.usage || values.days !== undefined) && command !== 'status') throw new Error('--usage and --days require status');
  if (values.days !== undefined && !(values.usage && /^[1-9]\d{0,2}$/.test(values.days) && Number(values.days) <= 365)) throw new Error('--days takes a whole number from 1 to 365, with --usage');
  if (values.small && (command !== 'batch' || process.argv.length !== 5 || process.argv[4] !== '--small')) {
    throw new Error('Use batch ROOT --small without any other options');
  }
  const input = command === 'batch' && !values.small ? await readBatchInput(values) : values.draft === undefined ? undefined : await readDraft(values.draft);
  const folder = await fs.realpath(root).catch(() => { throw new Error(`Folder not found: ${root}`); });
  if (command === 'build') await stopServer(folder);
  const index = command === 'build' ? { root: folder } : await findIndex(folder);
  if (command === 'status' && values.usage) {
    const days = Number(values.days ?? 30);
    return console.log(index ? summarizeUsage(await readUsage(index.root, days), days) : `No doktimoi index in ${folder} or its parent folders.`);
  }
  if (command === 'status') return console.log(withoutControls(index ? await status(index.root, index.scope) : `No doktimoi index in ${folder} or its parent folders.`));
  if (command === 'files' && index) return console.log(withoutControls(await files(index.root, index.scope, values.fields)));
  if (command === 'stop') return index && stopServer(index.root);
  if (!index) throw new Error(`No doktimoi index in ${folder} or its parent folders. Set one up first (the doktimoi skill's setup guide), or run: node doktimoi.mjs build "${folder}"`);
  if (command === 'disable-semantic') return console.log(withoutControls(await disableSemantic(index.root)));
  const started = performance.now();
  const queried = SERVED_COMMANDS.includes(command);
  const building = queried && await longUpdate(index.root);
  if (building && !await isSearchable(index.root)) throw new Error(firstBuildNote(building, index.root));
  if (values.small) {
    if (index.scope) throw new Error('--small requires the index root. Use scoped v1 requests here.');
    const project = await openProject(index.root);
    let output;
    try {
      output = await project.readSmall() ?? '[Use normal v1 batch --requests for this folder. No evidence returned.]';
      console.log(output);
    } finally { await project.close(); }
    await remember(index.root, sessionId(), output);
    await logUsage(index.root, usageEntry({ command, output, ms: performance.now() - started, questions: 1 }));
    return;
  }
  const session = sessionId();
  const own = command === 'unread' ? { session, exclude: [...values.exclude ?? [], ...await ownDraft(values.draft, index.root)] }
    : addsPassages() && { session };
  const request = { command, refs, values: { ...values, ...(index.scope && { scope: index.scope }), ...own }, input };
  // --strict is a check whose exit code its caller needs, so it waits as --wait does.
  const served = UPDATE_COMMANDS.includes(command) && !values.wait && !values.strict ? await updateInBackground(index.root, request)
    : queried && await viaServer(index.root, await scriptPath(), request).catch(() => null);
  if (served?.error !== undefined) throw Object.assign(new Error(served.error), { code: served.code });
  const { output, notices } = served || await runInProcess(index.root, request);
  const updating = queried && await longUpdate(index.root);
  if (updating) notices.push(`[The index is being updated in the background: ${progressText(updating)}. These results come from the previous index and can be used now; do not wait for the update.]`);
  if (queried && await wouldStop(index.root)) notices.push(`[An earlier doktimoi version built this index, so files changed since then are missing from these results. This sandbox ends the update with each command. Run this once and leave it running until it ends, in the background if you can: ${commandName()} build "${index.root}"]`);
  for (const notice of notices) console.error(withoutControls(notice));
  console.log(withoutControls(output));
  // Bytes, not tokens: counting tokens would load the tokenizer in this client even when the
  // search server answered, which costs more than the search.
  if (queried) {
    if (command !== 'unread') await remember(index.root, session, output);
    const questions = command === 'read' ? refs.length : values.questions?.length ?? (input === undefined ? 1 : (output.match(/^Q\d+\b/gm) ?? []).length || 1);
    await logUsage(index.root, usageEntry({ command, output, ms: performance.now() - started, questions }));
  }
}

/**
 * Runs `build` or `sync` in a process of its own and returns its report, or, when it takes longer
 * than a moment, what to tell the user meanwhile. A second call during a long update reports that one.
 */
async function updateInBackground(root, request) {
  const running = await longUpdate(root);
  const searchable = await isSearchable(root);
  let told = false;
  /** Reports to the agent that has to leave this command running. */
  async function report() {
    const progress = progressText(await readProgress(root) ?? {});
    console.error(told ? `[Index update: ${progress}]` : `[The index is being updated: ${progress}. ${SLOW_PART} This sandbox ends background work when a command ends, so leave this command running, tell the user and go on. ${searchable ? 'Searches work meanwhile and answer from the previous index.' : 'Searches work once it is finished.'}]`);
    told = true;
  }
  const reply = running ? null : await runDetached(root, await scriptPath(), request, { stopWithCaller: true, ...(endsWithCommand() && { onWait: report }) });
  if (reply) return reply;
  const progress = running ?? await readProgress(root) ?? {};
  if (!searchable) return { output: firstBuildNote(progress, root), notices: [] };
  return { output: `The index is being updated in the background: ${progressText(progress)}. ${SLOW_PART} Searches work now and answer from the previous index. ${LEAVE_IT} ${statusHint(root)}`, notices: [] };
}

/** What to tell while a folder's first index is still being built and nothing can be searched. */
function firstBuildNote(progress, root) {
  return `The first index of this folder is being built in the background: ${progressText(progress)}. ${SLOW_PART} Searches work once it is finished. ${LEAVE_IT} ${statusHint(root)}`;
}

/** Names the command that shows the progress. */
function statusHint(root) { return `Progress: ${commandName()} status "${root}"`; }

/** Tells whether the folder has an index of this format with sources in it, so that searches can answer. */
async function isSearchable(root) {
  const state = await readIndexState(root).catch(() => null);
  state?.close();
  return !!state && !state.legacy && Object.keys(state.manifest.files ?? {}).length > 0;
}

/** Runs one index update for the command that started this process, which may have stopped waiting. */
async function updateWorker(root, request) {
  hideChildWindows();
  const work = request.command === 'update' ? bringUpToDate(root) : runInProcess(root, request);
  const reply = await work.catch(error => ({ error: error.message, code: error.code }));
  // Another update held the lock all the time: that one brings the index up to date.
  if (reply.error && reply.error !== LOCK_BUSY) await safeCache(root).then(cache => noteFailure(cache, reply.error)).catch(() => {});
  await sendReply(reply);
}

/** Indexes what changed, without a report. */
async function bringUpToDate(root) {
  const project = await openProject(root);
  try { await project.sync(); } finally { await project.close(); }
  return { output: '', notices: [] };
}

/** The folder's `.doktimoi`, refused when it is a link to somewhere else. */
async function safeCache(root) {
  const { safePath } = await import('./sources.mjs');
  return safePath(root, '.doktimoi');
}

/**
 * Removes control and invisible formatting characters other than tab and line breaks, so a
 * document cannot move the terminal cursor or hide text from a person reading the output. Page
 * and vertical-tab breaks from converted files become spaces, keeping words and line numbers apart.
 * @example withoutControls('a\u001b[2Jb\tc\fd\n') // 'a[2Jb\tc d\n'
 */
function withoutControls(text) {
  return String(text).replace(/[\v\f]/g, ' ').replace(CONTROL_CHARACTERS, '');
}

/**
 * Finds the indexed folder for a command: the folder itself or its nearest ancestor with a
 * `.doktimoi` index. `scope` is the given folder or file relative to that index, when it is inside it.
 * @example await findIndex('C:\\docs\\Plans') // { root: 'C:\\docs', scope: 'Plans' }
 */
async function findIndex(folder) {
  for (let dir = folder; ; dir = path.dirname(dir)) {
    if ((await fs.stat(path.join(dir, '.doktimoi')).catch(() => null))?.isDirectory()) {
      return { root: dir, scope: path.relative(dir, folder).split(path.sep).join('/') || undefined };
    }
    if (path.dirname(dir) === dir) return null;
  }
}

/** Validates the original payload and explains stripped inline JSON quotes before opening an index. */
async function readBatchInput(values) {
  if (values.ask) return JSON.stringify(proseRequest(values));
  const input = values.requests ?? await readStdin();
  try {
    parseBatch(input, values);
  } catch (error) {
    if (process.platform !== 'win32' || !(error instanceof SyntaxError) || !/^\s*\{\s*(?:v|questions)\s*:/.test(values.requests ?? '')) throw error;
    throw new SyntaxError(error.message + String.raw`
JSON keys arrived unquoted. On Windows with PowerShell 5.1 or Legacy mode use & "<node>" --% "<script>" batch "<folder>" --requests "{\"v\":1,\"questions\":[{\"ask\":\"fact\",\"queries\":[\"two terms\"]}]}" on one line. Avoid %NAME% expansion. In Standard or Windows mode use single-quoted JSON without --% or backslash-escaped quotes.`, { cause: error });
  }
  return input;
}

/** Parses the CLI arguments; an unknown option error points to --help. */
function parseCommandLine() {
  let parsed;
  try {
    parsed = parseArgs({ args: joinDashedAsks(process.argv.slice(2)), allowPositionals: true, tokens: true, options: {
      query: { type: 'string', multiple: true }, mode: { type: 'string' },
      next: { type: 'boolean', multiple: true },
      requests: { type: 'string' }, ask: { type: 'string', multiple: true }, small: { type: 'boolean' }, draft: { type: 'string' },
      path: { type: 'string', multiple: true }, exclude: { type: 'string', multiple: true },
      budget: { type: 'string' }, limit: { type: 'string' }, brief: { type: 'boolean', default: false },
      strict: { type: 'boolean' }, wait: { type: 'boolean' }, from: { type: 'string' }, lines: { type: 'string' },
      metrics: { type: 'boolean', default: false },
      verify: { type: 'boolean', default: false },
      usage: { type: 'boolean' }, days: { type: 'string' }, where: { type: 'string', multiple: true }, fields: { type: 'boolean' },
      help: { type: 'boolean', short: 'h', default: false },
    } });
  } catch (error) { throw new Error(`${error.message.replace(/\. To specify a positional argument.*$/s, '')}; run with --help for usage`, { cause: error }); }
  // The last of two would win without a word, and the other plan stay unchecked.
  if (parsed.tokens.filter(token => token.name === 'draft').length > 1) throw new Error('unread takes one --draft; run it once for each file');
  const { next, ...values } = parsed.values;
  if (next) values.questions = questionGroups(parsed.tokens);
  return { values, positionals: parsed.positionals };
}

/**
 * Splits the --query options at each --next into the questions of one search call.
 * @example questionGroups(tokens of '--query a --query b --next --query c') // [['a', 'b'], ['c']]
 */
function questionGroups(tokens) {
  const groups = [[]];
  for (const token of tokens) {
    if (token.kind === 'option' && token.name === 'next') groups.push([]);
    if (token.kind === 'option' && token.name === 'query') groups.at(-1).push(token.value);
  }
  return groups;
}

/**
 * Runs one CLI command against an open project and returns its stdout text and stderr notices,
 * so the in-process path and the search server print exactly the same.
 */
export async function execute(project, { command, refs: given = [], id, values: requested, input }) {
  // A client from before multi-reference reads sends one `id`.
  const refs = given.length || id === undefined ? given : [id];
  const notices = [];
  const filtered = requested.where?.length && project.whereSources ? await whereFilter(project, requested) : null;
  if (filtered?.empty) return { output: filtered.empty, notices };
  const values = filtered?.values ?? requested;
  let result, requests;
  if (command === 'build') result = await project.sync({ verify: true, strict: values.strict, explicit: true, scope: values.scope, paths: values.path, exclude: values.exclude });
  if (command === 'sync') result = await project.refresh({ explicit: true, scope: values.scope });
  if (command === 'embed') result = await project.embed();
  if (command === 'batch') {
    requests = parseBatch(input ?? values.requests, values);
    if (Array.isArray(requests)) {
      result = await searchEach(project, requests.map(request => ({ ...searchOptions({ ...values, brief: request.brief ?? values.brief }), ...request })), values, notices);
    } else {
      const retrieved = await project.retrieve(requests, {
        proseBatch: values.ask?.length > 1,
        mode: values.mode, scope: values.scope, paths: values.path, exclude: values.exclude,
        budget: values.budget === undefined ? undefined : Number(values.budget), verify: values.verify, metrics: values.metrics,
      });
      result = renderRetrieval(retrieved);
      // An all-empty prose request gets the same language and record-field hint as search, so a
      // question asked in the wrong language or about records needs no separate files round.
      const prose = requests.questions.every(q => q.queries && !q.compare && !q.lookup);
      if (prose && retrieved.questions.every(q => q.status === 'no_evidence')) {
        const hint = await emptyHint(project, values, retrieved.questions.map(q => ({ results: [], termless: /In no source/.test(q.terms ?? '') && !/no passage has every term|Rare:/.test(q.terms ?? '') })));
        const cap = retrievalBudget(requests, values.budget), maxBytes = retrievalBytes(requests);
        if (fits(result + hint, cap, maxBytes)) result += hint;
        else {
          const short = '\n[Run files for languages and record fields.]';
          if (fits(result + short, cap, maxBytes)) result += short;
        }
      }
      result = await withContext(project, result, retrieved.evidence.map(item => item.source ?? item.ref.replace(/:[^:]*$/, '')), retrievalBudget(requests, values.budget), retrievalBytes(requests));
      if (retrieved.notice) notices.push(`[${retrieved.notice}]`);
      if (values.metrics) notices.push(JSON.stringify({ ...retrieved.metrics, resultTokens: tokens(result) }));
      if (capNote(values)) notices.push(capNote(values));
    }
  }
  if (command === 'unread') {
    const { session, scope, ...options } = values;
    const statements = [...(values.ask ?? []).map((text, i) => ({ label: String(i + 1), text })), ...(input === undefined ? [] : statementsOf(input))];
    if (!statements.length) throw new Error('The draft holds no statements');
    const { output, notice } = await project.unread(statements, { ...unreadOptions(options), session, scope, mode: values.mode, paths: values.path, exclude: values.exclude });
    if (notice) notices.push(`[${notice}]`);
    result = output;
  }
  const lines = values.lines === undefined ? undefined : Number(values.lines);
  if (command === 'read' && refs.length === 1) {
    const item = await project.read(refs[0], Number(values.from ?? 1), lines, Number(values.budget ?? MAX_BUDGET));
    result = renderRead(item, capNote(values), createPass());
  }
  if (command === 'read' && refs.length !== 1) {
    const { pieces, unread } = await project.readAll(refs, Number(values.from ?? 1), lines, values.budget === undefined ? undefined : Number(values.budget));
    const notes = [unread.length && notRead(unread), capNote(values)].filter(Boolean);
    result = [pieces.join('\n\n'), ...notes.map(note => `[${note}]`)].filter(Boolean).join('\n');
  }
  if (command === 'search' && values.questions) {
    const { questions } = values;
    if (questions.some(queries => !queries.length)) throw new Error('--next separates questions: put at least one --query before and after each --next');
    if (questions.length > MAX_QUESTIONS) throw new Error(`At most ${MAX_QUESTIONS} questions per search call`);
    const whole = await wholeBlock(project, values);
    const payloads = [];
    // --verify rehashes every source once, before the first question.
    result = await searchEach(project, questions.map((queries, index) => ({ ...searchOptions(values), queries, verify: values.verify && !index })), values, notices, { whole, payloads });
    if (whole) result = `${whole}\n\n${result}`;
    else result += await emptyHint(project, values, payloads);
    result = await withContext(project, result, payloads.flatMap(payload => (payload.results ?? []).map(item => item.source)),
      Math.min(MAX_BUDGET, searchOptions(values).budget * questions.length));
    if (capNote(values)) result += `\n[${capNote(values)}]`;
  }
  if (command === 'search' && !values.questions) {
    const whole = await wholeBlock(project, values);
    const search = await project.search(values.query ?? [], { ...searchOptions(values), verify: values.verify, scope: values.scope });
    const payload = { ...search.payload, note: [search.payload.note, capNote(values)].filter(Boolean).join(' ') || undefined };
    const pass = createPass();
    nextQuestion(pass, 1, values.mode === 'exact' ? null : values.query);
    result = whole ? `${whole}\n\n${inWholeFolder(payload, pass)}` : render(payload, pass) + await emptyHint(project, values, [payload]);
    if (values.mode !== 'exact') result = await withContext(project, result, (search.payload.results ?? []).map(item => item.source), Math.min(MAX_BUDGET, searchOptions(values).budget));
    if (values.metrics) notices.push(JSON.stringify(search.metrics));
  }
  if (result === undefined) throw new Error(`Unsupported command: ${command}`);
  if (filtered?.note && typeof result === 'string') result += `\n${filtered.note}`;
  if (values.session && ['batch', 'read'].includes(command)) result += await leftovers(project, requests, values, result);
  return { output: typeof result === 'string' ? result : JSON.stringify(result), notices };
}

/**
 * The session's unread passages to print after a batch or read, or ''. They come on top of a
 * call's --budget, which agents set on most later searches. Never throws: the call's own answer must come through.
 */
async function leftovers(project, requests, values, printed) {
  try {
    const questions = requests ? passageQuestions(requests) : [];
    if (!questions) return '';
    const text = await project.leftovers(questions, {
      session: values.session, printed, scope: values.scope, paths: values.path, exclude: values.exclude, where: values.where,
    });
    return text && `\n\n${text}`;
  } catch (error) {
    process.stderr.write(`doktimoi: unread passages not added: ${error.message}\n`);
    return '';
  }
}

/**
 * Turns --where into the exact sources to search: those in scope whose front matter matches, kept
 * only under the call's --path folders. Returns the narrowed values and a note naming how many
 * sources in scope lack a filtered key, or `empty` when no source matches.
 */
async function whereFilter(project, values) {
  const where = parseWhere(values.where);
  const { sources: kept, lacking } = await project.whereSources(where, values.scope, values.path, values.exclude);
  const label = values.where.map(option => JSON.stringify(option)).join(' ');
  const skipped = lacking ? ` ${lacking} source(s) in scope lack ${Object.keys(where).join(' or ')} and were not searched.` : '';
  if (!kept.length) return { empty: `No indexed source in scope matches --where ${label}.${skipped}` };
  return { values: { ...values, path: kept }, note: `[--where ${label}: ${kept.length} source(s) searched.${skipped}]` };
}

/**
 * Appends the user's .doktimoicontext descriptions of the printed sources when they fit the
 * call's cap; they are dropped before any evidence, which was selected first.
 */
async function withContext(project, output, sources, cap, maxBytes = MAX_OUTPUT_BYTES) {
  if (!project.root || !sources.length) return output;
  const lines = contextLines(await readContext(project.root).catch(() => []), sources);
  let text = output;
  for (const line of lines) if (fits(`${text}\n${line}`, cap, maxBytes)) text += `\n${line}`;
  return text;
}

/**
 * Runs several searches that share one call's output cap and renders each as its own section,
 * `Q1`, `Q2`, … in order. Each request holds its `queries` and search() options.
 */
async function searchEach(project, requests, values, notices, { whole = null, payloads = [] } = {}) {
  const outputs = [];
  // Later questions point to runs an earlier one printed; exact listings and reads never do.
  const pass = createPass({ repeats: requests.length > 1 });
  const notes = new Set();
  // A whole-folder block printed above the answers counts against the call's cap.
  let tokensLeft = MAX_BUDGET - (whole ? tokens(whole) : 0), bytesLeft = MAX_OUTPUT_BYTES - (whole ? Buffer.byteLength(whole) : 0);
  for (const [index, request] of requests.entries()) {
    // Short answers leave room for later full passages instead of forcing another read round.
    const remaining = requests.length - index;
    const share = { budget: Math.max(256, Math.floor(tokensLeft / remaining)), maxBytes: Math.floor(bytesLeft / remaining) };
    const options = { ...request, budget: Math.min(request.budget, share.budget), maxBytes: share.maxBytes, scope: values.scope };
    if (request.strictPaths) {
      options.outerPaths = values.path ?? [];
      options.exclude = [...new Set([...(values.exclude ?? []), ...(options.exclude ?? [])])];
    } else if (values.where?.length && request.paths !== values.path) options.outerPaths = values.path; // The sources --where kept.
    let found, label = '';
    try {
      found = await project.search(request.queries, options);
    } catch (error) {
      if (error.code !== 'UNKNOWN_SOURCE_PATH') throw error;
      // Agents guess paths from links to pages outside the folder; widening that one question, with
      // a label, answers it now instead of costing another round, and keeps the other answers.
      if (request.strictPaths) {
        found = { payload: { results: [] }, metrics: { status: 'partial', reason: 'unknown_path' } };
        const message = `partial unknown_path ${error.message}`;
        label = fits(message, options.budget - 10, options.maxBytes - 16) ? message
          : truncate(message, options.budget - 12, options.maxBytes - 20) + '…';
      } else {
        found = await project.search(request.queries, { ...options, paths: [] });
        label = `[${error.message}; searched all sources instead.]\n`;
      }
    }
    // A coverage or Excel note shared by every question is printed once, after its first answer.
    if (found.payload.note && notes.has(found.payload.note)) found.payload.note = undefined;
    else if (found.payload.note) notes.add(found.payload.note);
    payloads.push(found.payload);
    nextQuestion(pass, index + 1, (request.mode ?? 'lexical') === 'exact' ? null : request.queries);
    const unknown = label.startsWith('partial unknown_path');
    const shown = unknown ? '' : whole ? inWholeFolder(found.payload, pass) : render(found.payload, pass);
    outputs.push(unknown ? `Q${index + 1} ${label}` : `Q${index + 1}\n${label}${shown}`);
    if (values.metrics) notices.push(JSON.stringify({ query: index + 1, ...found.metrics }));
    // Later questions get the share the selected text left, measured before the output pass, so
    // what the pass removes never lets a later question show other evidence.
    const piece = (index ? '\n\n' : '') + (unknown || whole ? outputs.at(-1) : `Q${index + 1}\n${label}${render(found.payload)}`);
    tokensLeft -= tokens(piece);
    bytesLeft -= Buffer.byteLength(piece);
  }
  return outputs.join('\n\n');
}

/**
 * Renders the whole folder for a search call when it fits the first question's budget (at most
 * WHOLE_FOLDER_TOKENS), or returns null. Only steps that keep every line apply to it.
 */
async function wholeBlock(project, values) {
  const options = searchOptions(values);
  if (options.brief) return null;
  const whole = await project.wholeFolder({ scope: values.scope, paths: options.paths, exclude: options.exclude, budget: Math.min(options.budget, WHOLE_FOLDER_TOKENS) });
  return whole && `${render({ results: whole.items }, createPass())}\n[${whole.note}]`;
}

/**
 * A question's answer under a whole-folder block: an exact listing as usual; for a ranked search
 * the references of its best matches, which the block shows, and its absence notes.
 */
function inWholeFolder(payload, pass) {
  if (payload.exact) return render(payload, pass);
  const note = noteOf(payload);
  const refs = [...new Set(payload.results.map(reference))].slice(0, 5);
  return (refs.length ? `Best matches: ${refs.join(', ')}` : payload.empty ?? 'No matching evidence.') + (note ? `\n[${note}]` : '');
}

/**
 * The hint after a ranked search call in which no question found a passage: the languages of the
 * indexed text and, when at least two questions found none of their terms in any source and the
 * scope has record fields, those fields with the v1 request template, so a record question
 * written in the wrong words reaches its v1 request without a separate `files` round.
 */
async function emptyHint(project, values, payloads) {
  if (values.mode === 'exact' || !payloads.length || payloads.some(payload => payload.exact || payload.results.length)) return '';
  const { language, fields } = await project.emptyHint(values.scope);
  const termless = payloads.filter(payload => payload.termless).length;
  const lines = [language && `[${language}]`, ...(termless >= 2 && fields.length ? [...fields, recordTemplate(project.root)] : [])].filter(Boolean);
  return lines.length ? `\n${lines.join('\n')}` : '';
}

/**
 * The `fields:` lines of a `files` listing with full paths, sibling folders that share their
 * labels folded into one line, at most MAX_HINT_FIELDS lines.
 * @example foldFields('2 sources\na/x/f.txt\n  a/x/ fields: Seal\na/y/g.txt\n  a/y/ fields: as above') // ['  a/ (2 folders) fields: Seal']
 */
function foldFields(listing) {
  const entries = [];
  let folder = '.', previous;
  for (const line of listing.split('\n').slice(1)) {
    const field = /^ {2}(.+?) fields: (.*)$/.exec(line);
    if (!field) {
      if (/^Language: /.test(line)) continue;
      const folded = /^(.+?)\/ \d+ files: /.exec(line);
      folder = folded ? folded[1] : path.posix.dirname(line.replace(/ \((?:failed|skipped)\)$/, ''));
      continue;
    }
    const labels = field[2] === 'as above' ? previous : field[2];
    previous = labels;
    const name = field[1].endsWith('/') ? field[1] : field[1].split(', ').map(base => folder === '.' ? base : `${folder}/${base}`).join(', ');
    entries.push({ name, labels });
  }
  // Folders under one parent folder with the same labels print as one line, where the first stood.
  const groups = new Map();
  for (const { name, labels } of entries) {
    const parent = name.endsWith('/') ? path.posix.dirname(name.slice(0, -1)) : '.';
    const key = parent === '.' ? `\0${name}` : `${parent}\0${labels}`;
    if (!groups.has(key)) groups.set(key, { parent, names: [], labels });
    groups.get(key).names.push(name);
  }
  const lines = [...groups.values()].map(({ parent, names, labels }) => names.length > 1 ? `  ${parent}/ (${names.length} folders) fields: ${labels}` : `  ${names[0]} fields: ${labels}`);
  return lines.length > MAX_HINT_FIELDS ? [...lines.slice(0, MAX_HINT_FIELDS), `  (+${lines.length - MAX_HINT_FIELDS} more fields lines: run files)`] : lines;
}

/** Maps the CLI search options to search() options. */
function searchOptions(values) {
  return { mode: values.mode, brief: values.brief, budget: Number(values.budget ?? (values.brief ? 800 : 1600)), limit: Number(values.limit ?? 10),
    paths: values.path ?? [], exclude: values.exclude ?? [] };
}

/** Says that a --budget above the per-call cap was lowered, so the agent knows why output is shorter. */
const capNote = values => Number(values.budget) > MAX_BUDGET ? BUDGET_CAPPED : undefined;

/**
 * Separates the routine OCR accuracy notes, one per OCR'd image or page, from other extraction
 * caveats, so a large warning total is not mistaken for failed indexing. '' when there are none.
 * @example warningBreakdown(['Image: OCR may misread text; …', 'YAML: aliases …']) // 'Extraction warnings: 1 routine OCR notes …; 1 other …'
 */
export function warningBreakdown(warnings) {
  if (!warnings.length) return '';
  const ocr = warnings.filter(warning => /OCR may misread/.test(warning)).length;
  return `Extraction warnings: ${ocr} routine OCR notes (text read from images or scanned pages may contain recognition errors; not indexing failures); ${warnings.length - ocr} other format caveats (build lists them)`;
}

/**
 * Describes the folder's index, lock and background server in a few lines without changing
 * anything: no lock, sync, server start or model load.
 * `scope` names the folder asked about when it lies inside the indexed `root`.
 * @example await status('C:\\docs') // 'Index: 12 sources, 340 chunks, 0 extraction warnings, updated 2026-11-09T10:12:03+02:00\n…'
 */
async function status(root, scope) {
  const cache = path.join(root, '.doktimoi');
  const state = await readIndexState(root);
  const update = updateLine(await readProgress(root), !!state);
  if (!state) return [update, `No doktimoi index in ${root}${update ? ' yet' : ''}.`].filter(Boolean).join('\n');
  const { manifest } = state;
  state.close();
  const files = Object.values(manifest.files ?? {});
  const count = key => files.reduce((sum, file) => sum + (file[key]?.length ?? 0), 0);
  const lines = scope ? [`Indexed folder: ${root} (${scope} is inside it)`] : [];
  const missing = missingPackages(skillDirectory());
  if (missing.length) lines.push(`Not ready: npm packages missing (${missing.join(', ')}), so ${missing.join() === 'onnxruntime-node' ? 'files with pictures or scanned pages are not fully extracted; searches of other text work' : 'searches, reads and index updates fail'}. Install them: ${commandName()} install (runs ${installCommand()})`);
  lines.push(`Index: ${files.length} sources, ${count('chunks')} chunks, ${count('warnings')} extraction warnings, updated ${localTime(state.updated)}`);
  if (update) lines.push(update);
  const counts = { indexed: 0, failed: 0, skipped: 0, unsupported: (manifest.unsupported ?? []).filter(source => !scope || under(source, scope)).length };
  for (const [source, file] of Object.entries(manifest.files ?? {})) if (!scope || under(source, scope)) counts[file.outcome ?? (file.skipped ? 'skipped' : 'indexed')]++;
  const breakdown = warningBreakdown(files.flatMap(file => file.warnings ?? []));
  if (breakdown) lines.push(breakdown);
  const noOcr = Object.entries(manifest.files ?? {}).filter(([source, file]) => file.ocrUnavailable && (!scope || under(source, scope)));
  if (noOcr.length) {
    const reason = noOcr[0][1].warnings.find(warning => /OCR unavailable/.test(warning))?.replace(/^.*?OCR unavailable(?:: [^;]*)?; /, '');
    lines.push(`OCR unavailable: images in ${noOcr.length} source(s) are not searchable, e.g. ${noOcr[0][0]}: ${reason}`);
  }
  lines.push(`Coverage${scope ? ' in ' + scope : ''}: ${Object.entries(counts).map(([state, count]) => `${count} ${state}`).join(', ')}`);
  lines.push(await semanticLine(state));
  if (state.legacy) lines.push('Index format: from an earlier doktimoi version; the next search or sync rebuilds it from the sources');
  lines.push(await lockLine(path.join(cache, 'write.lock')));
  lines.push(...serverLines(await serverStatus(root), await scriptPath()));
  return lines.join('\n');
}

/**
 * Lists the indexed sources from the manifest, so an agent can see the folder layout without
 * listing index internals. Folders with more than FOLD_AT direct files collapse to a count;
 * pass that folder as ROOT to list it. Read-only: no lock, server or refresh.
 * @example await files('/docs', 'kuitit') // '3 sources in kuitit\nkuitit/L-49.png\n…'
 */
async function files(root, scope, withFields = false) {
  const state = await readIndexState(root) ?? { manifest: { files: {} }, record: () => undefined, close() {} };
  try {
    const listing = await listFiles(state, scope);
    // Guidance that only some folders need is printed here, where it applies, instead of costing
    // every session that loads SKILL.md.
    const notes = [state.semantic && SEMANTIC_NOTE, / fields: /.test(listing) && recordTemplate(root)].filter(Boolean);
    const described = contextListing(await readContext(root).catch(() => []));
    // Front-matter values only on request: Hugo-style folders carry many keys in every file.
    const fields = withFields ? whereListing(Object.entries(state.manifest.files ?? {}).filter(([source]) => !scope || under(source, scope)).map(([, file]) => file)) || 'No front-matter fields in scope.' : '';
    return [described, listing, fields, ...notes].filter(Boolean).join('\n\n');
  } finally { state.close(); }
}

const SEMANTIC_NOTE = 'Semantic search is on: when lexical hits lack a full match or are off-topic, rerun the search or v1 batch with --mode auto before rephrasing.';

/**
 * The v1 request shape for record questions (largest, latest, lookup or join by identifier),
 * printed only under a listing with field labels, where the agent builds it from those labels.
 */
function recordTemplate(root) {
  const request = '{"v":1,"questions":[{"ask":"<question>","compare":{"op":"max","in":{"paths":["<records>"]},"field":"<number>","unit":"<unit>"},"join":{"left":"<id>","in":{"paths":["<log>"]},"right":"<id>"},"asOf":{"field":"@date"},"editions":[{"in":{"paths":["<rules>"]},"start":"<effective date>","match":"<rule field>"},{"in":{"paths":["<prices>"]},"start":"<effective date>","charge":{"row":"<category>","rate":"<rate>","cap":"<cap>","currency":"<currency>","group":"<id>"}}]}]}';
  return [
    'Record questions (largest, smallest or latest record, an identifier followed into another source, the rule or price in force on a date): send one v1 request built from the fields: labels above, unchanged and in the sources\' language, without reading sources first. Keep only the parts the question needs; lookup ("in", "field", "value") replaces compare for a known value, and one exact row is lookup plus "where" on its other keys ({"Year": "2024"}); compare takes the same "where" to keep one year or category. A charge needs unit, copied from the rate label (GBP / box -> box). The answer excerpts are the evidence: do not re-read those sources; open an image only when a line ends with inspect; a partial line ends with its next step, so take it. The shapes below are complete: build the request from them without opening a reference file.',
    `<doktimoi> batch "${root}" --requests '${request}'`,
    // The debriefed runs read references/retrieve.md for this shape: the template had no lookup.
    'One exact row (a lookup question): {"ask":"<question>","lookup":{"in":{"paths":["<records>"]},"field":"<key>","value":"<value>","where":{"<other key>":"<value>"}}}. A record followed into another table: add "join":{"left":"<its field>","in":{"paths":["<table>"]},"right":"<same values there, any label>","where":{"<other key>":"<value>"}}. For a ratio or a change between the two records add "calculate":{"op":"divide","left":"<field of the first>","right":"<field of the joined>"}; "subtract" also gives the percentage. The result is computed exactly, so no separate calculation is needed. Send the JSON on one line.',
  ].join('\n');
}

async function listFiles({ manifest, record }, scope) {
  const sources = Object.keys(manifest.files ?? {}).filter(source => !scope || under(source, scope)).sort();
  const folders = Map.groupBy(sources, source => path.posix.dirname(source));
  const lines = [`${sources.length} sources${scope ? ` in ${scope}` : ''}`];
  const language = languageLine(sources.map(source => manifest.files[source]));
  if (language) lines.push(language);
  let previous;
  for (const [folder, names] of folders) {
    if (names.length <= FOLD_AT || folder === scope) lines.push(...names.map(name => {
      const outcome = manifest.files[name].outcome;
      return outcome && outcome !== 'indexed' ? `${name} (${outcome})` : name;
    }));
    else lines.push(`${folder}/ ${names.length} files: ${path.posix.basename(names[0])} … ${path.posix.basename(names.at(-1))}`);
    const groups = names.length <= FOLD_AT ? await labelGroups(record, manifest, names) : [];
    if (groups.length > 1) {
      // Files with different fields are named, since a v1 selector must point at the file holding a label.
      for (const [labels, members] of groups) lines.push(`  ${members.map(name => path.posix.basename(name)).join(', ')} fields: ${labels}`);
      previous = undefined;
      continue;
    }
    const labels = (await recordLabels(record, manifest, names)).join(', ');
    if (labels) lines.push(`  ${folder}/ fields: ${labels === previous ? 'as above' : labels}`);
    previous = labels;
  }
  return lines.join('\n');
}

/**
 * Names the main languages of the listed sources' text, so first queries use the documents'
 * language. Empty when no text has a detected language (code, tables of names, scans).
 * @example languageLine([{ languages: { fi: 920, en: 80 }, chunks: [] }]) // 'Language: fi 92%, en 8%'
 */
function languageLine(entries) {
  const weights = {};
  for (const entry of entries) for (const [lang, weight] of Object.entries(entry?.languages ?? {})) weights[lang] = (weights[lang] ?? 0) + weight;
  const shares = languageShares(weights);
  return shares.length ? `Language: ${shares.map(([lang, share]) => `${lang} ${share}%`).join(', ')}` : '';
}

/**
 * Groups sources by their field labels, leaving out sources without records.
 * @example await labelGroups(record, manifest, ['a.csv', 'b.csv', 'c.md']) // [['Tag, Cases', ['a.csv', 'b.csv']]]
 */
async function labelGroups(record, manifest, sources) {
  const groups = new Map();
  for (const source of sources) {
    const labels = (await recordLabels(record, manifest, [source])).join(', ');
    if (labels) groups.set(labels, [...groups.get(labels) ?? [], source]);
  }
  return [...groups];
}

/**
 * Returns the most frequent record field labels of the given sources, so a v1 request can
 * name them without a discovery read. Missing stored records only shorten the list.
 * @example await recordLabels(record, manifest, ['slips/a.png']) // ['Seal', 'Packages']
 */
async function recordLabels(record, manifest, sources) {
  const counts = new Map();
  for (const source of sources) {
    const recordsHash = manifest.files[source]?.recordsHash;
    if (!/^[0-9a-f]{64}$/.test(recordsHash ?? '')) continue;
    const data = JSON.parse(await record(recordsHash) ?? '{"records":[]}');
    const own = new Map();
    for (const record of data?.records ?? []) {
      // Front matter keys, code and sentence fragments in paragraphs are not fields a request can select.
      if (record.kind === 'header' || record.meta || record.code || record.prose) continue;
      // Delimited rows, OCR, spreadsheets and structured data carry their labels by layout.
      // A plain-text form must look like one: at least two short labels of words, not a first word before a number.
      const tabular = record.table || record.ocr || record.fields.some(field => field.header || field.path);
      const listed = record.fields.filter(field => (tabular || !field.segment && FORM_LABEL.test(field.label)) && columnName(field.label));
      if (!tabular && listed.length < 2) continue;
      for (const label of new Set(listed.map(field => field.label))) {
        const entry = own.get(label) ?? { count: 0, sheet: true };
        own.set(label, { count: entry.count + 1, sheet: entry.sheet && record.sheet != null });
      }
    }
    // A spreadsheet label on few rows is a note above the table (a title, a stray cell), not a column.
    // Other sources keep rare labels: a ledger's occasional field is still a field.
    const most = Math.max(0, ...[...own.values()].map(entry => entry.count));
    for (const [label, { count, sheet }] of own) if (!sheet || count >= most / 4) counts.set(label, (counts.get(label) ?? 0) + count);
  }
  return [...counts].sort((a, b) => b[1] - a[1]).slice(0, MAX_FOLDER_LABELS).map(([label]) => label);
}

/**
 * Tells whether a label reads as a column or form field name, not code, a link, markup or an
 * HTML entity, a sentence or a list fragment ending in a comma. Labels are listed verbatim,
 * since a v1 request matches them exactly.
 * @example columnName('Date added') // true
 * @example columnName('router.GET("/albums/') // false
 */
function columnName(label) {
  const words = label.trim().split(/\s+/).length;
  return /[\p{L}\p{N}@]/u.test(label) && label.length <= 40 && words <= 4 && !/^row \d+$/.test(label)
    && !/[`{}<>"*]|&[a-z]+;|\]\(|\bhttps?\b|[,;]\s*$/i.test(label);
}

/**
 * Reads what status and files report without changing anything (no lock, sync or model load):
 * the manifest and when it was written, whether semantic search is on, how many chunks await
 * embedding, and the stored records by hash. Reads an earlier version's index from its files
 * (`legacy`). Null when the folder has no built index. Call `close` when done.
 */
async function readIndexState(root) {
  const cache = path.join(root, '.doktimoi');
  const file = path.join(cache, 'index.sqlite');
  const exists = async target => !!await ifMissing(fs.stat(target), null);
  const legacyManifest = await ifMissing(fs.stat(path.join(cache, 'manifest.json')), null);
  if (legacyManifest) {
    let semantic = false;
    if (await exists(file)) {
      const db = openDatabase(file, { readOnly: true });
      try { semantic = !!indexFormat(db).semantic; } finally { db.close(); }
    }
    return { legacy: true, manifest: JSON.parse(await fs.readFile(path.join(cache, 'manifest.json'), 'utf8')), updated: legacyManifest.mtime, semantic,
      record: digest => ifMissing(fs.readFile(path.join(cache, 'records', `${digest}.json`), 'utf8'), undefined), close() {} };
  }
  if (!await exists(file)) return null;
  const index = openIndex(file, { readOnly: true });
  const manifest = index?.manifest();
  if (manifest === undefined) { index?.close(); return null; }
  const semantic = index.semantic();
  return { manifest: JSON.parse(manifest), updated: new Date(index.updated()), semantic, unembedded: semantic ? index.unembedded((await import('../semantic/index.mjs')).fingerprint) : 0,
    record: async digest => index.record(digest)?.toString('utf8'), close: () => index.close() };
}

/**
 * Tells whether semantic search is on and how many chunks still await embedding, and names the
 * install command when its optional package is missing.
 */
async function semanticLine({ semantic, unembedded }) {
  if (!semantic) return 'Semantic search: off (keyword only)';
  const line = `Semantic search: on${unembedded ? `, ${unembedded} chunks not embedded yet (changed since the last hybrid search or embedded by an earlier version; the next hybrid search or sync embeds them)` : ''}`;
  const { installed, installCommand } = await import('../semantic/index.mjs');
  return installed() ? line : `${line}; its optional package is not installed (with the user's consent: ${installCommand()})`;
}

/** The error of semantic search without its optional package, which only the user may agree to install. */
function semanticMissing(command) {
  return Object.assign(new Error(`Semantic search needs its optional package, which is not installed. With the user's consent (the setup guide's local AI search section), install it: ${command}. Keyword search keeps working`), { code: 'SEMANTIC_PACKAGE_MISSING' });
}

/** Describes a running or failed index update, or '' when there is none. */
function updateLine(progress, searchable) {
  if (!progress) return '';
  if (progress.error) return `Last index update failed: ${progress.error}`;
  if (progress.stopped) return 'Last index update: ended by a sandbox together with its command; a build that is left running finishes it';
  return `Index update: running, ${progressText(progress)} (pid ${progress.pid}); ${searchable ? 'searches answer from the previous index meanwhile' : 'searches work once it is finished'}`;
}

/** Describes the index write lock: free, held for how long, or stale from a stopped process. */
async function lockLine(lockDir) {
  const lock = await ifMissing(fs.stat(lockDir), null);
  if (!lock) return 'Index lock: free';
  // proper-lockfile refreshes the lock's mtime every 5 s and treats it as stale after 60 s.
  if (Date.now() - lock.mtimeMs > 60000) return 'Index lock: stale, left by a stopped process; the next operation takes it over';
  return `Index lock: held for ${seconds(Date.now() - lock.birthtimeMs)} (a search, sync or index update is running)`;
}

/** Describes the background search server from its status reply. */
function serverLines(server, ownScript) {
  if (!server) return ['Background server: not running'];
  const { info, state, error } = server;
  const other = info.script === ownScript ? '' : ' (another plugin copy)';
  const head = `Background server: running, pid ${info.pid}, version ${info.version ?? 'unknown'}${other}, ${info.script}`;
  // Servers from plugin versions before `status` reply with an unsupported-command error instead.
  if (error) return [head, `  Did not answer the status request: ${error}${/^no answer/.test(error) ? ' (stalled, e.g. loading the model)' : ''}`];
  const model = state.modelLoaded ? 'loaded' : state.warming ? 'loading in the background' : 'not loaded';
  const work = state.busy ? `busy with ${state.busy.command} for ${seconds(state.busy.ms)}` : 'idle';
  // Older plugin copies' servers ran requests one at a time and report `queued` instead of `running`.
  const others = state.running === undefined ? `, ${state.queued} queued` : state.running > 1 ? `, ${state.running - 1} more running` : '';
  const idleExit = state.idleExitAt ? `, exits when idle at ${localTime(new Date(state.idleExitAt))}` : '';
  return [head, `  Embedding model: ${model}; ${work}${others}${idleExit}`];
}

/**
 * Formats a time as local ISO 8601 with its UTC offset.
 * @example localTime(new Date('2026-11-09T08:12:03Z')) // '2026-11-09T10:12:03+02:00' in Helsinki
 */
function localTime(date) {
  const offset = -date.getTimezoneOffset();
  const pad = n => String(Math.floor(Math.abs(n))).padStart(2, '0');
  const local = new Date(date.getTime() + offset * 60000).toISOString().slice(0, 19);
  return `${local}${offset < 0 ? '-' : '+'}${pad(offset / 60)}:${pad(offset % 60)}`;
}

const seconds = ms => `${(ms / 1000).toFixed(1)} s`;

/**
 * Turns semantic search off for an indexed folder: stops its server, then drops the embeddings
 * under the index lock so no embedding model starts again, keeping the keyword index.
 */
async function disableSemantic(root) {
  if (!await ifMissing(fs.stat(path.join(root, '.doktimoi', 'index.sqlite')), false)) throw new Error(`No doktimoi index in ${root}`);
  await stopServer(root);
  const project = await openProject(root);
  try { await project.disableSemantic(); } finally { await project.close(); }
  // A search between the first stop and taking the lock may have started a new server.
  await stopServer(root);
  return 'Semantic search turned off; keyword search keeps working. Run embed to turn it on again.';
}

/** Opens the folder in this process, runs the command and closes the folder again. */
async function runInProcess(root, request) {
  const project = await openProject(root, { watch: true });
  try { return await execute(project, request); } finally { await project.close(); }
}

/** Runs the hidden `serve` command: the folder's warm search server, which keeps one project open. */
async function serveFolder(directory) {
  hideChildWindows();
  const root = await fs.realpath(directory);
  const { version } = JSON.parse(await fs.readFile(new URL('../package.json', import.meta.url), 'utf8'));
  let opening, project, warming = null;
  await serve(root, await scriptPath(), version, async request => {
    if (![...SERVED_COMMANDS, 'warm'].includes(request.command)) throw new Error(`Unsupported server command: ${request.command}`);
    if (request.command === 'batch') parseBatch(request.input ?? request.values?.requests, request.values);
    // Requests run concurrently, so the first ones share one opening project.
    opening ??= openProject(root, { modelIdleMs: SERVER_MODEL_IDLE_MS, watch: true }).catch(error => { opening = null; throw error; });
    project = await opening;
    if (request.command !== 'warm') return execute(project, request);
    // Answer at once so the session-start hook never waits for the model; a failed warm-up only costs the next search the load.
    warming = project.warm().catch(() => {}).finally(() => { warming = null; });
    return { output: '', notices: [] };
  }, async () => { await project?.close(); }, () => ({ modelLoaded: project?.modelLoaded() ?? false, warming: !!warming }));
}

/** Reads the batch requests from stdin, refusing more than 1 MB. */
async function readStdin() {
  const parts = []; let bytes = 0;
  for await (const part of process.stdin) {
    bytes += part.length;
    if (bytes > 1024 * 1024) throw new Error('Batch input exceeds 1 MB');
    parts.push(part);
  }
  return Buffer.concat(parts).toString('utf8').replace(/^\uFEFF/, '');
}

/** Reads the draft of `unread`. */
async function readDraft(file) {
  const raw = await fs.readFile(file).catch(error => { throw new Error(`Draft not readable: ${error.message}`); });
  if (raw.length > 1024 * 1024) throw new Error('The draft exceeds 1 MB');
  // An ANSI file read as UTF-8 would lose its ä and é, and with them the words the search needs.
  let text = '\0';
  try { text = utf8(raw); } catch { /* reported below */ }
  if (text.includes('\0')) throw new Error('The draft is not a UTF-8 text file; save it as UTF-8, or give its statements with --ask');
  return text;
}

/** A draft kept among the documents, as a path to leave out: it would fit its own statements best. */
async function ownDraft(file, root) {
  const relative = file === undefined ? '' : path.relative(root, await fs.realpath(file));
  return !relative || /^\.\.(?:[\\/]|$)/.test(relative) || path.isAbsolute(relative) ? [] : [relative];
}

/** Canonical path of this script; the server records it so a different plugin version's server is ignored. */
async function scriptPath() { return fs.realpath(fileURLToPath(import.meta.url)); }

const SERVER_MODEL_IDLE_MS = 31 * 60 * 1000;
// A folder of more chunks than this is never shown whole (its text would not fit 1,600 tokens anyway).
const WHOLE_FOLDER_CHUNKS = 40;
// The first-question budget a whole folder must fit, at most.
const WHOLE_FOLDER_TOKENS = 1600;
const SMALL_INDEX_TOKENS = 4800;
const MAX_HINT_FIELDS = 8;
const MAX_QUESTIONS = 20;
const MAX_PHRASINGS = 4;
const MAX_EXACT_PHRASES = 20;
// The commands that a folder's background server answers.
const SERVED_COMMANDS = ['search', 'read', 'batch', 'unread'];
const UPDATE_COMMANDS = ['build', 'sync'];
const SLOW_PART = 'Pictures and scanned pages take the longest; each is read only once.';
const LEAVE_IT = 'Tell the user this and go on: do not wait for the update or poll it. It continues by itself, also after this session.';
const CLI_COMMANDS = ['build', 'sync', ...SERVED_COMMANDS, 'files', 'embed', 'status', 'disable-semantic', 'stop'];
const FOLD_AT = 20;
const MAX_FOLDER_LABELS = 10;
// A form label is words, numbers and light punctuation; code (`x.y(`, `if err !`) and links are not.
const FORM_LABEL = /^[\p{L}\p{N}][\p{L}\p{N} _.,'/()%#-]*$/u;
const USAGE = `Usage: node doktimoi.mjs COMMAND ROOT [REFERENCE] [options]

ROOT is the indexed folder or a folder or file inside it: search then covers only that
part, and references stay relative to the indexed folder. Only build creates an index.

Commands:
  search ROOT --query TERMS  Search the index; prints cited source passages
                             Several questions in one call: --query a --query "a alt" --next --query b
  read ROOT REFERENCE...     Print source text by 1-${MAX_REFS} references in order (see References)
  batch ROOT --ask TERMS     Ask one v1 question per --ask, up to 40 in one call
  batch ROOT                 Run v1 searches, reads or record questions from --requests JSON or stdin
  batch ROOT --small         Read all eligible indexed text at the root within ${SMALL_INDEX_TOKENS} tokens and ${MAX_OUTPUT_BYTES} bytes
  unread ROOT --ask TEXT     After a draft: list passages that fit each statement (the question and
                             the answer so far) and that this session has not read; or --draft FILE
  files ROOT                 List indexed sources and each folder's record field labels;
                             folders over ${FOLD_AT} files show a count
                             (pass that folder as ROOT to list it); changes nothing
  status ROOT                Show index, lock and background server state; changes nothing
                             --usage [--days N]: what this folder's searches returned (default 30 days)
  build ROOT                 Rehash all sources and update the index (creates it in ROOT if missing);
                             what takes over 20 seconds goes on in the background
  sync ROOT                  Index changed sources; updates embeddings if semantic search is on
  embed ROOT                 Turn semantic search on: downloads a local model (ask the user first)
  disable-semantic ROOT      Remove embeddings; keyword search keeps working
  stop ROOT                  Stop the folder's background search server
  install                    Install this plugin copy's npm packages (npm ci); needs the network once
  mcp                        Serve doktimoi_batch and doktimoi_read as a stdio MCP server, for
                             agent hosts without skills (see references/index.md)
  help                       Show this text (also --help or -h with any command)

Options:
  --ask TERMS      batch: repeat for independent searches, e.g. --ask "delivery fee" --ask "return window"
  --draft FILE     unread: take the statements from a text file, such as a plan
  --requests JSON  batch: {"v":1,"questions":[{"ask":"question",...}]} for record lookups,
                   comparisons, joins and dated rules (files prints the template under field
                   labels); legacy [{"queries":["terms"]},...] arrays still work
  --strict         build: fail on incomplete source coverage; waits like --wait
  --wait           build, sync: wait until the update is finished, for scripts
  --query TERMS    search: 1-${MAX_PHRASINGS} single-line queries (exact mode 1-${MAX_EXACT_PHRASES}; repeat the option); terms in a query are
                   ANDed; when no passage has them all, results matching some terms are labeled
  --next           search: starts the next question; each gets its own section (Q1, Q2, …) and
                   a share of the output cap; other options apply to every question
  --mode MODE      lexical (default); auto (lexical, adding semantic matches of the first query
                   only when no passage holds every term; plain lexical if embed was never
                   run); hybrid (needs embed; always uses lexical and semantic);
                   or exact: list every line holding the phrase, ignoring case, as FILE then
                   "  N: line" (Markdown/text source line N; read FILE:N) or "  LOCATION: line"
                   (Office, PDF, OCR; read FILE:LOCATION); repeated --query are alternatives
  --where K=V      search, batch: only Markdown sources whose front matter has K=V (repeatable:
                   AND across keys, OR within one key; values ignore case); files ROOT --fields
                   lists the keys and their common values
  --path PREFIX    search, batch: only sources under this folder or file (repeatable), relative
                   to the indexed folder like references
  --exclude PREFIX search, batch: leave out sources under this folder or file (repeatable)
  --budget N       output tokens, 256-${MAX_BUDGET} (search default 1600, unread 2000, read ${MAX_BUDGET}); larger
                   values are capped so one call's output stays inline; batch and --next split
                   ${MAX_BUDGET} across their searches; a read of several references shares it in order,
                   or ${MULTI_READ_BUDGET} when no budget is given;
                   in Claude Code, passages under "Not shown to you before" come on top,
                   up to 5,000 tokens
  --limit N        ranked results, 1-20 (default 10); exact matches use the output budget;
                   unread: passages per statement (default 3)
  --brief          search, batch: only the reference, heading path and one matching line per
                   result (default budget 800); read the reference you need afterwards
  --from N         read: start at line N of the returned text, where line 1 is the first
                   source line of the reference's range (default 1)
  --lines N        read: lines to return (default 40 for a search reference, all for a range);
                   --from and --lines apply to each reference
  --verify         search: rehash every source instead of trusting timestamps
  --metrics        search, batch: print timings and token counts to stderr

References:
  file.md:12-40    a reference copied from search output, or a chunk ID: that chunk
  file.md:N        Markdown, text: the chunk containing line N (or the next one)
  file.md:N-M      Markdown, text: source lines N-M (within indexed chunks), cut to --budget
  Read output starts with the source lines it shows, e.g. file.md:20-64. A cut read ends
  with [Continue: read "file.md:65-120"], the range that reads on, or for a converted file
  with [Continue: read "file.pdf:page:3:extracted-lines:1-60" --from 41]. References that did
  not fit a multi-reference read are named in [Output cap reached; not read: ...].
  For converted files use a returned reference. A bare indexed filename gives its first passage.
  CSV/TSV csv-lines:N-M names the original physical lines; its field text is normalized.`;

if (process.argv[1] && await fs.realpath(process.argv[1]).catch(() => null) === await scriptPath()) {
  main().catch(error => { console.error(withoutControls(`doktimoi: ${error.message}${cliHint(error)}`)); process.exitCode = 1; });
}

/** Gives a corrective action for a misplaced result limit or a missing dependency. */
function cliHint(error) {
  if (/^(?:Unknown (?:question|request) key "limit"(?::|$)|--limit is incompatible with v1$)/.test(error.message)) {
    return '. Remove both limit and --limit. Use --budget N outside the JSON to cap total output tokens.';
  }
  if (!/MODULE_NOT_FOUND$/.test(error.code ?? '')) return '';
  return `\nInstall the dependencies with the user's consent, then retry: ${commandName()} install (runs ${installCommand()})`;
}

/** How to name this CLI in a message: the launcher's short name when it ran, else the script path. */
function commandName() {
  return process.env.DOKTIMOI_LAUNCHER === '1' ? 'doktimoi' : `node "${fileURLToPath(import.meta.url)}"`;
}

/** What install does, for messages: where it puts the packages. */
function installCommand() {
  try { return `npm ci into "${packageHome(skillDirectory())}"`; } catch { return 'npm ci'; }
}

/**
 * Installs a package folder's npm packages (the skill's, or with `semantic` the optional semantic
 * package's) from its lockfile with `npm ci`, into its package home outside the plugin, then
 * checks them. npm runs in a staging folder that is renamed into place only when complete, so an
 * interrupted or concurrent install never leaves a partial home. Plugin copies with the same
 * lockfile share the install, so an update needs this only when the lockfile changed. Never run
 * from a hook: it writes and uses the network.
 * @example await install(skillDirectory()) // prints 'Doktimoi is ready: ...'
 */
async function install(packageDir, { run = spawnSync } = {}) {
  const home = packageHome(packageDir);
  if (!missingPackages(packageDir).length) return console.log(`Doktimoi is ready: all npm packages are installed (${home}).`);
  console.log(`Installing doktimoi's npm packages in ${home}`);
  const staging = `${home}.partial-${process.pid}`;
  try {
    await stagePackageFiles(packageDir, staging);
    let result = runNpmCi(staging, run, '--omit=dev');
    if (result.status === 0 && !textRecognitionLoads(staging)) {
      console.log('The native text recognition runtime does not load on this computer; adding its slower WebAssembly build.');
      result = runNpmCi(staging, run, '--include=dev');
    }
    // cmd reports a missing npm.cmd as a failed command (exit 1 or 9009), not an ENOENT error.
    if (process.platform === 'win32' && result.status !== 0 && !onPath('npm.cmd')) result.error = { code: 'ENOENT' };
    if (result.error?.code === 'ENOENT') throw new Error('npm was not found. Install Node.js with npm, then run install again');
    const missing = missingPackages(staging);
    if (result.status !== 0 || missing.length) {
      process.exitCode = 1;
      return console.error(`Install failed${missing.length ? `; still missing: ${missing.join(', ')}` : ''}. See the npm output above, then run install again.`);
    }
    await dropOtherPlatforms(staging);
    await moveIntoPlace(staging, home, packageDir);
  } finally { await fs.rm(staging, { recursive: true, force: true }); }
  console.log('Doktimoi is ready: all npm packages are installed.');
}

/** Copies what `npm ci` reads into the staging folder: the manifest, the lockfile, .npmrc and vendored tarballs. */
async function stagePackageFiles(packageDir, staging) {
  await fs.rm(staging, { recursive: true, force: true });
  await fs.mkdir(staging, { recursive: true });
  for (const name of ['package.json', 'package-lock.json', '.npmrc', 'vendor']) {
    if (existsSync(path.join(packageDir, name))) await fs.cp(path.join(packageDir, name), path.join(staging, name), { recursive: true });
  }
}

/** Runs `npm ci` in a folder. npm is npm.cmd on Windows, which only cmd runs; the folder is quoted because a profile path can hold spaces. */
function runNpmCi(folder, run, dev) {
  const args = ['ci', '--prefix', folder, '--no-audit', '--no-fund', dev];
  return process.platform === 'win32'
    ? run(process.env.ComSpec || 'cmd.exe', ['/d', '/s', '/c', `"npm.cmd ${args.map(arg => arg === folder ? `"${arg}"` : arg).join(' ')}"`], { stdio: 'inherit', windowsVerbatimArguments: true })
    : run('npm', args, { stdio: 'inherit' });
}

/**
 * Whether a folder's native text recognition runtime loads, tried in a process of its own. It does not on Windows
 * without the Visual C++ runtime, on Intel Macs and on musl Linux. npm cannot choose a package by that, so
 * package.json lists the WebAssembly build as a development dependency, which only those computers install.
 */
function textRecognitionLoads(folder) {
  if (!existsSync(path.join(folder, 'node_modules', 'onnxruntime-node'))) return true;
  return spawnSync(process.execPath, ["-e", "import(\"onnxruntime-node\")"], { cwd: folder, windowsHide: true, env: { ...process.env, ...NO_TELEMETRY } }).status === 0;
}

/** Deletes the runtime's files for other systems, 250 of its 300 MB. */
async function dropOtherPlatforms(folder) {
  const binaries = path.join(folder, 'node_modules', 'onnxruntime-node', 'bin', 'napi-v6');
  for (const platform of await ifMissing(fs.readdir(binaries), [])) for (const arch of await fs.readdir(path.join(binaries, platform))) {
    if (platform !== process.platform || arch !== process.arch) await fs.rm(path.join(binaries, platform, arch), { recursive: true, force: true });
  }
}

/**
 * Renames the finished staging folder to the package home. An install that finished first wins,
 * but a home that still lacks packages (damaged or partly deleted) is replaced; Windows can
 * refuse a rename for a moment while a scanner holds a freshly written file.
 */
async function moveIntoPlace(staging, home, packageDir) {
  for (let attempt = 1; ; attempt++) {
    try { return await fs.rename(staging, home); } catch (error) {
      const damaged = existsSync(home);
      if (damaged) {
        if (!missingPackages(packageDir).length) return;
        await fs.rm(home, { recursive: true, force: true });
      }
      if (!damaged && !['EPERM', 'EACCES', 'EBUSY'].includes(error.code) || attempt === 10) throw error;
      await new Promise(resolve => setTimeout(resolve, 200 * attempt));
    }
  }
}

/** Tells whether an executable file of this name is in a folder on PATH (Path on Windows). */
function onPath(name, env = process.env) {
  const value = Object.entries(env).find(([key]) => key.toUpperCase() === 'PATH')?.[1] ?? '';
  return value.split(path.delimiter).filter(Boolean).some(dir => existsSync(path.join(dir, name)));
}

/** The folder of this skill copy, which holds package.json and node_modules. */
function skillDirectory() { return path.dirname(path.dirname(fileURLToPath(import.meta.url))); }

/**
 * Tells whether a query holds every word of a file's name, for names of two or more words.
 * @example namesFile('getting started go mod init', 'doc/tutorial/getting-started.html') // true
 */
function namesFile(query, source) {
  const words = text => text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
  const name = words(path.posix.basename(source).replace(/\.[^.]+$/, ''));
  const asked = new Set(words(query));
  return name.length > 1 && name.every(word => asked.has(word));
}
