#!/usr/bin/env node
import fs from 'node:fs/promises';
import { realpathSync, watch } from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { performance } from 'node:perf_hooks';
import { parseBatch } from './requests.mjs';
import { compactTables, onceWarning, renderRetrieval } from './pack-retrieval.mjs';
import { hasSemanticIndex, hideChildWindows, serve, serverStatus, stopServer, unembeddedChunks, viaServer } from './server.mjs';
import { checkReachable } from './network.mjs';
import { MISSING_CONVERTER, atomicWrite, createExtraction, extractionConfig, hash, ifMissing } from './extraction.mjs';

// QMD, tiktoken, the lock library and the converters load lazily: a CLI call answered by the
// search server needs none of them, and importing them costs most of a second.
let encoder, extractSnippet;
const stamp = stat => [stat.dev, stat.ino, stat.size, stat.mtimeNs, stat.ctimeNs].join(':');
const since = started => Math.round((performance.now() - started) * 100) / 100;
const EXCEL_NOTE = 'Excel formula results are cached, not recalculated.';
const SPREADSHEET = /\.(?:xls[xmb]?|xlt[xm]|ods)$/i;
export function checkRuntime(version = process.versions.node) {
  const [major, minor, patch] = version.split('.').map(Number);
  if ((major === 22 && (minor > 22 || (minor === 22 && patch >= 2))) || (major === 24 && minor >= 15) || major >= 26) return;
  throw new Error(`Node ${version} is unsupported; use Node 22.22.2+, 24.15+ or 26+. This shell uses ${process.execPath}. Use the quoted absolute path of a supported Node executable; desktop apps and login shells may have a different PATH.`);
}
export function tokens(text) {
  encoder ??= createRequire(import.meta.url)('tiktoken').get_encoding('o200k_base');
  return encoder.encode(text, [], []).length;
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
 * Collects the terms of all queries for the OR fallback of a lexical search that found
 * nothing; one-letter terms and duplicates are dropped, at most eight terms are kept.
 * @example fallbackTerms(['ABC XYZ analyysi 5–7 vk']) // ['ABC', 'XYZ', 'analyysi', 'vk']
 */
function fallbackTerms(queries) {
  // Relaxing a negative query to OR would return evidence the caller explicitly excluded.
  if (queries.some(query => /(?:^|\s)-\S/.test(query))) return [];
  const terms = queries.flatMap(query => query.match(/(?<![\p{L}\p{N}_])(?<!(?:^|\s)-)[\p{L}\p{N}_]+/gu) ?? []).filter(term => term.length > 1);
  const unique = [...new Map(terms.map(term => [term.toLowerCase(), term])).values()];
  return unique.length > 1 ? unique.slice(0, 8) : [];
}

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

/** Tells whether a root-relative source path is the prefix itself or lies under that folder. */
const under = (source, prefix) => source === prefix || source.startsWith(`${prefix}/`);

/** Creates the retryable error for a source written by someone else while it was being read. */
function sourceChanged(message) { return Object.assign(new Error(message), { code: SOURCE_CHANGED }); }

/** Turns ENOENT from a source deleted between listing and reading into the retryable source-changed error. */
const vanished = source => error => { throw error.code === 'ENOENT' ? sourceChanged(`Source removed while reading: ${source}; retry`) : error; };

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
const MAX_OUTPUT_BYTES = 20000;
const MAX_BUDGET = 6000;
const BUDGET_CAPPED = `--budget capped at ${MAX_BUDGET} tokens per call.`;
const NO_MATCH_HINT = 'Lexical search ANDs the terms of a query: use fewer or rarer terms, one --query per phrasing, or --mode hybrid if semantic search is on.';
const AUTO_FALLBACK = 'No passage has every term of a query; these match some terms or the meaning of the first query.';
const OR_FALLBACK = 'No passage has every term of a query; these match some terms. Use fewer or rarer terms, or one --query per phrasing.';
const SOURCE_CHANGED = 'DOKTIMOI_SOURCE_CHANGED';
const SOURCE_CHANGE_ATTEMPTS = 6;
const SAFETY_SYNC_MS = 60000;
const CHUNK_WRITE_CONCURRENCY = 32;
const QUERY_CACHE_SIZE = 200;
const BRIEF_CHARS = 120;
const MATCH_CHARS = 200;
const MAX_REFS = 20;
// Room kept in a multi-reference read for the notes after the last reference.
const MULTI_READ_RESERVE = { tokens: 300, bytes: 1200 };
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
const UPDATING_NOTE = 'Index update in progress; very recent changes may be missing.';
const SKIPPED_NOTE = 'their sources changed after indexing; search again shortly.';
const LOST_LOCK = 'Index lock lost: this doktimoi process stalled for over 60 s (parallel hybrid searches loading the model, or a busy machine) and another process took over the index. Nothing more was written; retry the search.';

/** Says that results come from an index being updated and how many matches that left out. */
const updatingNote = skipped => `${UPDATING_NOTE}${skipped ? ` ${skipped} ${skipped === 1 ? 'match was' : 'matches were'} left out: ${SKIPPED_NOTE}` : ''}`;

/** Renders one read result with its notes; `extra` is a call-wide note placed before the continuation. */
function renderRead(item, extra) {
  return render({ results: [item], note: [SPREADSHEET.test(item.source) && EXCEL_NOTE, extra, item.continuation].filter(Boolean).join(' ') || undefined });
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

/** Deletes `*.tmp` files left by a process that died mid atomicWrite; call only while holding the lock. */
async function removeOrphanTemps(dir) {
  for (const name of await ifMissing(fs.readdir(dir), [])) {
    if (name.endsWith('.tmp')) await fs.rm(path.join(dir, name), { force: true });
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
  const hit = extractSnippet(text, terms.join(' '), maxChars);
  const lines = text.split('\n');
  const window = lines.slice(Math.max(0, hit.line - 2), hit.line + 2).join('\n');
  if (window.length <= maxChars) return window;
  const line = lines[hit.line - 1];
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

export function render(payload) {
  if (!payload.results.length) return (payload.more ? 'No evidence fits this budget; increase --budget.' : 'No matching evidence.') + (payload.note ? `\n[${payload.note}]` : '');
  if (payload.exact) return renderMatches(payload);
  // Brief results keep the two innermost headings: the outer ones repeat the document title on every hit.
  const warned = new Set();
  let text = payload.brief ? payload.results.map(item => `${reference(item)}${item.heading ? ` — ${item.heading.split(' > ').slice(-2).join(' > ')}` : ''}\n  ${item.text}`).join('\n') : payload.results.map(item => {
    const heading = breadcrumb(item);
    return `${reference(item)}\n${heading ? `${heading}\n` : ''}${compactTables(item.text)}${item.visual ? `\n[Visual: ${item.visual}]` : ''}${item.warning ? `\n${onceWarning(warned, item.warning)}` : ''}${item.excerpt ? '\n[Excerpt; expand before relying on omitted conditions.]' : ''}`;
  }).join('\n\n');
  if (payload.more) text += '\n[More matches available.]';
  if (payload.note) text += `\n[${payload.note}]`;
  return text;
}

/**
 * Renders an exact listing like `rg -n`: each file once, then its matching lines.
 * @example renderMatches({ results: [{ source: 'a.md', lines: [{ at: 12, text: 'Log.Rest stays' }] }], more: 0 }) // 'a.md\n  12: Log.Rest stays'
 */
function renderMatches(payload) {
  const text = payload.results.map(file => `${file.source}\n${file.lines.map(matchLine).join('\n')}`).join('\n');
  const more = payload.more ? `\n[${payload.more} more matching ${payload.more === 1 ? 'line' : 'lines'} not shown; narrow with --path, --exclude or a longer phrase.]` : '';
  return `${text}${more}${payload.note ? `\n[${payload.note}]` : ''}`;
}

/** One line of an exact listing: its source line number or chunk location, then its text. */
const matchLine = line => `  ${line.at}: ${line.text}`;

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
 * index up to date and reloading manifest.json if another process changed it.
 * @param {string} directory the documentation folder
 * @param {{ modelIdleMs?: number, watch?: boolean }} [options] `modelIdleMs`: how long a loaded
 *   embedding model may stay idle; `watch`: watch the folder and sync before a search or read only
 *   after a change (or every minute), instead of on every call, for a long-lived process
 */
export async function openProject(directory, { modelIdleMs, watch: watchSources = false } = {}) {
  checkRuntime();
  const [{ default: lockfile }, qmd, { convert, documentError, inventory, safePath }] = await Promise.all([
    import('proper-lockfile'), import('@tobilu/qmd'), import('./sources.mjs')]);
  extractSnippet = qmd.extractSnippet;
  const root = await fs.realpath(directory);
  const qmdStore = await qmdInternals();
  const converterVersion = JSON.stringify({ version: 26, ...extractionConfig() });
  const cache = await safePath(root, '.doktimoi');
  await fs.mkdir(cache, { recursive: true });
  for (const name of ['chunks', 'records', 'visuals', 'ocr', 'manifest.json', 'index.sqlite', 'index.sqlite-wal', 'index.sqlite-shm', 'dirty', 'write.lock', 'server.json', 'server.lock']) {
    await safePath(cache, name);
  }
  const recordDir = path.join(cache, 'records');
  const chunkDir = path.join(cache, 'chunks');
  const manifestFile = path.join(cache, 'manifest.json');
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
      for (const dir of [cache, chunkDir, recordDir, path.join(cache, 'visuals'), path.join(cache, 'ocr')]) await removeOrphanTemps(dir);
      return await work();
    } finally { await release().catch(error => { if (!current.lost) throw error; }); }
  }

  const gate = createGate();
  // fs.watch misses changes on network and WSL shares (\\server\share, \\wsl.localhost\...); sync on every call there.
  const changes = watchSources && !root.startsWith('\\\\') ? watchFolder(root) : null;

  let store, manifest, manifestStamp, metadata, lastUpdate, incremental, syncing = null, syncStartedAt = 0;
  const queryEmbeddings = new Map();
  let embedding = Promise.resolve();
  const manifestSignature = async () => { const stat = await ifMissing(fs.stat(manifestFile, { bigint: true }), null); return stat && stamp(stat); };

  /** Reloads manifest.json and chunk metadata when another process rewrote it since this process last read or wrote it. */
  async function loadManifest() {
    const signature = await manifestSignature();
    if (manifest && signature === manifestStamp) return;
    const loaded = JSON.parse(await ifMissing(fs.readFile(manifestFile, 'utf8'), '{"version":2,"files":{}}'));
    if (loaded.version !== 2 || !loaded.files || typeof loaded.files !== 'object') throw new Error('Unsupported cache; rebuild in a fresh .doktimoi directory');
    manifest = loaded;
    manifestStamp = signature;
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

  try {
    /** Opens QMD's database and reads the manifest. */
    async function openStore() {
      store = await qmd.createStore({ dbPath: path.join(cache, 'index.sqlite'), config: {
        collections: { docs: { path: chunkDir, pattern: '*.md' } },
      } });
      // QMD unloads the embedding model after 5 idle minutes; the search server keeps it for its own lifetime.
      if (modelIdleMs) store.internal.llm.inactivityTimeoutMs = modelIdleMs;
      guardModelDownload(store.internal.llm);
      incremental = await supportsIncrementalUpdate(qmdStore, store.internal.db);
      await loadManifest();
    }

    // A built index opens without the lock while another process updates it (SQLite's WAL lets readers in), so queries need not wait.
    const built = await ifMissing(fs.stat(path.join(cache, 'index.sqlite')), false) && await ifMissing(fs.stat(manifestFile), false);
    const opened = await locked(async () => {
      await fs.mkdir(chunkDir, { recursive: true });
      if (!await ifMissing(fs.stat(path.join(cache, 'index.sqlite')), false)) await fs.writeFile(path.join(cache, 'dirty'), 'rebuild missing database\n');
      await openStore();
    }, { wait: !built });
    if (opened === BUSY) await openStore();

    async function loadRecords(source) {
      const file = manifest.files[source];
      if (!file?.recordsHash) return [];
      if (!/^[0-9a-f]{64}$/.test(file.recordsHash)) throw new Error('Invalid record cache hash');
      const bytes = await fs.readFile(await safePath(cache, `records/${file.recordsHash}.json`)).catch(vanished(source));
      if (hash(bytes) !== file.recordsHash) throw new Error(`Cached records for ${source} were modified; rebuild the cache`);
      const data = JSON.parse(bytes);
      if (data.source !== source || data.sourceHash !== file.hash || data.converter !== manifest.converter || !Array.isArray(data.records))
        throw new Error(`Invalid record source binding for ${source}; rebuild the cache`);
      return data.records;
    }

    async function sync({ verify = false, explicit = false, strict = false, scope, paths = [], exclude = [] } = {}) {
      const started = performance.now();
      syncStartedAt = Date.now();
      const listing = await inventory(root);
      const next = { version: 2, converter: converterVersion, files: Object.create(null), unsupported: listing.unsupported };
      const recordNames = new Set(await ifMissing(fs.readdir(await safePath(cache, 'records')), []));
      const writes = [];
      let changed = 0, touched = 0, hashedBytes = 0;
      const extraction = createExtraction(path.join(cache, 'visuals'));
      try {
      for (const source of listing.files) {
        const file = await safePath(root, source);
        const before = await fs.stat(file, { bigint: true }).catch(vanished(source));
        const signature = stamp(before);
        const old = manifest.converter === converterVersion ? manifest.files[source] : undefined;
        const missingRecords = old?.recordsHash && !recordNames.has(`${old.recordsHash}.json`);
        if (!missingRecords && verify && old?.recordsHash) await loadRecords(source);
        if (!verify && !missingRecords && old?.stamp === signature) { next.files[source] = old; continue; }
        const raw = await fs.readFile(file).catch(vanished(source));
        hashedBytes += raw.length;
        const after = await fs.stat(file, { bigint: true }).catch(vanished(source));
        if (signature !== stamp(after)) throw sourceChanged(`Source changed while reading: ${source}; retry`);
        const digest = hash(raw);
        // build (verify) retries files skipped for a missing converter, e.g. after LibreOffice was installed.
        if (!missingRecords && old?.hash === digest && !(verify && (old.outcome !== 'indexed' || old.ocrUnavailable))) {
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
          const name = `${recordsHash}.json`;
          const dest = await safePath(cache, `records/${name}`);
          assertLock();
          if (recordNames.has(name)) {
            if (hash(await fs.readFile(dest)) !== recordsHash) throw new Error(`Cached records for ${source} were modified; rebuild the cache`);
          } else {
            await fs.mkdir(recordDir, { recursive: true });
            await atomicWrite(dest, bytes);
            recordNames.add(name);
          }
        }
        const unextracted = result.unextracted || result.warnings.some(warning => /OCR (?:is )?(?:disabled|unavailable)|not OCRed|External image not fetched/i.test(warning));
        // build retries files whose images could not be OCRed, e.g. once the language data is reachable.
        const ocrUnavailable = result.warnings.some(warning => /OCR unavailable/.test(warning));
        next.files[source] = { outcome: result.outcome ?? 'indexed', ...(unextracted && { unextracted }), ...(ocrUnavailable && { ocrUnavailable }), ...(recordsHash && { recordsHash }), hash: digest, stamp: signature, bytes: raw.length, ...(result.skipped && { skipped: true }), warnings: result.warnings, chunks: result.chunks.map(chunk => {
          // Repeating the source path makes filename-only hits outrank actual evidence in BM25.
          // A chunk without a heading gets a title of no search terms: a placeholder word would match queries.
          const body = `# ${chunk.heading || '-'}\n\n${chunk.text}`;
          const id = hash(`${source}\0${chunk.location}\0${body}`).slice(0, 32);
          writes.push({ id, body });
          return { id, location: chunk.location, heading: chunk.heading, visual: chunk.visual };
        }) };
        changed++;
      }
      } finally { await extraction.close(); }
      const removed = Object.keys(manifest.files).filter(source => !next.files[source]).length;
      const dirty = await ifMissing(fs.stat(path.join(cache, 'dirty')), false);
      const wanted = new Set(Object.values(next.files).flatMap(f => f.chunks.map(c => `${c.id}.md`)));
      const existing = await fs.readdir(chunkDir);
      const present = new Set([...existing, ...writes.map(w => `${w.id}.md`)]);
      // Missing unchanged chunks require regeneration; never query a partial cache.
      if ([...wanted].some(name => !present.has(name))) throw new Error('Cached chunks are missing. Stop the search server (doktimoi.mjs stop ROOT), remove the disposable cache and build again.');
      let indexMode;
      if (changed || removed || dirty || existing.some(name => !wanted.has(name)) || !Object.keys(manifest.files).length) {
        // A first build, a converter change, build itself and an interrupted update rescan every chunk.
        const full = verify || !!dirty || manifest.converter !== converterVersion || !Object.keys(manifest.files).length;
        assertLock();
        await fs.writeFile(path.join(cache, 'dirty'), 'updating\n');
        // A chunk's name hashes its text, so an existing file already holds it; a full update rewrites all.
        const kept = new Set(full ? [] : existing);
        await writeChunks(writes.filter(({ id }) => !kept.has(`${id}.md`)));
        const obsolete = existing.filter(name => !wanted.has(name) && /^[a-f0-9]{32}\.md$/.test(name));
        for (const name of obsolete) { assertLock(); await fs.unlink(path.join(chunkDir, name)); }
        indexMode = await updateIndex(full, writes, obsolete, wanted.size);
        assertLock();
        await atomicWrite(path.join(cache, 'manifest.json'), JSON.stringify(next));
        await fs.rm(path.join(cache, 'dirty'), { force: true });
        const visuals = new Set(Object.values(next.files).flatMap(f => f.chunks.map(c => c.visual).filter(Boolean)));
        for (const [dir, pattern] of [['visuals', /^[a-f0-9]{64}\.png$/], ['ocr', /^[a-f0-9]{64}-[a-z+]+\.json$/]]) {
          for (const name of await ifMissing(fs.readdir(path.join(cache, dir)), [])) {
            if (pattern.test(name) && !visuals.has(`.doktimoi/visuals/${name.slice(0, 64)}.png`)) { assertLock(); await fs.unlink(path.join(cache, dir, name)); }
          }
        }
      } else if (touched || JSON.stringify(manifest.unsupported) !== JSON.stringify(next.unsupported)) {
        assertLock();
        await atomicWrite(path.join(cache, 'manifest.json'), JSON.stringify(next));
      }
      const keptRecords = new Set(Object.values(next.files).filter(file => file.recordsHash).map(file => `${file.recordsHash}.json`));
      for (const name of recordNames) if (/^[0-9a-f]{64}\.json$/.test(name) && !keptRecords.has(name)) {
        assertLock();
        await fs.unlink(await safePath(cache, `records/${name}`));
      }
      manifest = next;
      manifestStamp = await manifestSignature();
      indexMetadata();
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
     * Brings QMD's tables in line with the chunk folder: only the written and removed chunks when
     * possible, else (or when that fails) QMD's full rescan of every chunk file. The caller has set
     * the dirty marker, so an interrupted update of either kind is redone in full by the next sync.
     * @returns {Promise<{ index: 'incremental' | 'full', indexFallback?: string }>}
     */
    async function updateIndex(full, writes, obsolete, expected) {
      let indexFallback;
      // A first build or converter change holds every chunk in memory, so QMD need not read them back from disk.
      const complete = full && new Set(writes.map(write => write.id)).size === expected;
      if (incremental && (!full || complete)) {
        // Sorted by chunk name, a full build gives equal-scoring chunks the same order on every platform.
        const ordered = full ? writes.toSorted((a, b) => a.id.localeCompare(b.id)) : writes;
        try { indexChunks(ordered, full ? staleChunks(writes) : obsolete, expected); return { index: full ? 'full' : 'incremental' }; }
        catch (error) { indexFallback = error.message; }
      }
      const indexed = await store.update();
      if (indexed.skipped) throw new Error(`Index update skipped ${indexed.skipped} chunks; check cache readability and retry`);
      return { index: 'full', ...(indexFallback && { indexFallback }) };
    }

    /**
     * Writes chunk files concurrently: each write waits on the disk and virus scanning, not on the CPU.
     * No temp-file rename is needed: the dirty marker set before this makes an interrupted update
     * rewrite every chunk, so a torn file never survives.
     */
    async function writeChunks(chunks) {
      let next = 0;
      await Promise.all(Array.from({ length: Math.min(CHUNK_WRITE_CONCURRENCY, chunks.length) }, async () => {
        while (next < chunks.length) {
          const { id, body } = chunks[next++];
          assertLock();
          await fs.writeFile(path.join(chunkDir, `${id}.md`), body);
        }
      }));
    }

    /** Lists the active indexed chunks that a complete set of written chunks no longer contains. */
    function staleChunks(writes) {
      const names = new Set(writes.map(({ id }) => `${id}.md`));
      return store.internal.db.prepare("SELECT path FROM documents WHERE collection = 'docs' AND active = 1").all()
        .map(row => row.path).filter(name => !names.has(name));
    }

    /**
     * Indexes written chunks and deactivates removed ones in one SQLite transaction, as QMD's
     * update would for those files, and fails (rolling back) unless exactly `expected` chunks end active.
     */
    function indexChunks(writes, obsolete, expected) {
      const db = store.internal.db;
      const now = new Date().toISOString();
      db.transaction(() => {
        for (const { id, body } of writes) {
          // QMD hashes the text as it reads it back from the UTF-8 file, with lone surrogates replaced.
          const content = Buffer.from(body).toString('utf8');
          const digest = hash(content);
          const name = `${id}.md`;
          if (qmdStore.findActiveDocument(db, 'docs', name)?.hash === digest) continue;
          qmdStore.insertContent(db, digest, content, now);
          qmdStore.insertDocument(db, 'docs', name, qmdStore.extractTitle(content, name), digest, now, now);
        }
        for (const name of obsolete) qmdStore.deactivateDocument(db, 'docs', name);
        const active = db.prepare("SELECT COUNT(*) AS n FROM documents WHERE collection = 'docs' AND active = 1").get().n;
        if (active !== expected) throw new Error(`Incremental index update left ${active} active chunks instead of ${expected}`);
      }).immediate();
    }

    /**
     * Resolves a read reference to chunks. A chunk ID or exact reference gives that chunk. For
     * `lines:a-b` sources, `source:N` gives the chunk containing line N, else the next chunk after
     * it, else the last one before it; `source:N-M` gives every chunk overlapping N..M in order
     * with `range` [N, M] set (as `source:N` when none does). Line chunks carry their `first` and `last` lines.
     * @example chunksForReference('Raportointi.md:1-60') // [{ id, first: 1, last: 24 }, { id, first: 26, last: 58 }]
     */
    function chunksForReference(ref, strict = false) {
      if (metadata.has(ref)) return [{ id: ref }];
      const entries = [...metadata.entries()];
      const exact = entries.find(([, item]) => reference(item) === ref);
      if (exact) return [{ id: exact[0] }];
      const [, source, start, end = start, ranged] = /^(.+):(\d+)(?:-((\d+)))?$/.exec(ref) ?? [];
      const chunks = entries.flatMap(([id, item]) => {
        const [, first, last] = item.source === source && /^lines:(\d+)-(\d+)$/.exec(item.location) || [];
        return first ? [{ id, first: Number(first), last: Number(last) }] : [];
      }).sort((a, b) => a.first - b.first);
      const overlapping = chunks.filter(chunk => chunk.first <= Number(end) && Number(start) <= chunk.last);
      if (strict && !overlapping.some(chunk => chunk.first <= Number(start) && Number(start) <= chunk.last)) return [];
      if (strict && !overlapping.some(chunk => chunk.first <= Number(end) && Number(end) <= chunk.last)) return [];
      if (overlapping.length) return ranged ? Object.assign(overlapping, { range: [Number(start), Number(end)] }) : overlapping;
      const near = chunks.find(chunk => chunk.first > Number(start)) ?? chunks.at(-1);
      return near ? [near] : [];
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

    /**
     * Loads a chunk's text after checking its source, cache body and visual hashes. `verified` lets
     * one read share a single source read and hash across the chunks of that source.
     */
    async function evidence(id, verified = new Map()) {
      const entry = metadata.get(id);
      // Callers resolve IDs from the metadata first, so only a read answered during this process's sync gets here.
      if (!entry) throw sourceChanged(`Index changed during read: ${id}; retry`);
      const sourcePath = await safePath(root, entry.source);
      if (!verified.has(entry.source)) verified.set(entry.source, ifMissing(fs.readFile(sourcePath), null).then(current => !!current && hash(current) === entry.hash));
      if (!await verified.get(entry.source)) throw sourceChanged(`Source changed during search: ${entry.source}; retry`);
      const body = await fs.readFile(await safePath(cache, `chunks/${id}.md`), 'utf8').catch(vanished(entry.source));
      if (hash(`${entry.source}\0${entry.location}\0${body}`).slice(0, 32) !== id) throw new Error('Cached evidence was modified; rebuild the cache');
      if (entry.visual && hash(await fs.readFile(await safePath(root, entry.visual))) !== path.basename(entry.visual, '.png')) throw new Error('Cached visual was modified; rebuild the cache');
      const warnings = entry.warnings;
      const warning = warnings.length ? `Extraction: ${warnings.join(' ').slice(0, 240)}${warnings.join(' ').length > 240 ? '… (build lists details)' : ''}` : undefined;
      return { id, source: entry.source, location: entry.location, heading: entry.heading, visual: entry.visual, warning, text: body.slice(body.indexOf('\n\n') + 2) };
    }

    /**
     * Ranks chunks holding any of the terms by BM25, so chunks with more and rarer terms come
     * first. QMD's lexical search only ANDs terms, so this queries its FTS table directly with the
     * same column weights; terms hold only letters, digits and _ and cannot inject FTS syntax.
     */
    function searchAnyTerm(terms, limit) {
      return store.internal.db.prepare(`WITH matches AS (
          SELECT rowid, bm25(documents_fts, 1.5, 4.0, 1.0) AS score FROM documents_fts WHERE documents_fts MATCH ? ORDER BY score LIMIT ?)
        SELECT 'qmd://' || d.collection || '/' || d.path AS filepath, d.collection || '/' || d.path AS displayPath
        FROM matches JOIN documents d ON d.id = matches.rowid WHERE d.active = 1 AND d.collection = 'docs' ORDER BY matches.score`)
        .all(terms.map(term => `"${term.toLowerCase()}"*`).join(' OR '), limit);
    }

    /** Returns the source file of a QMD search row, whose path is the chunk ID. */
    const sourceOf = row => metadata.get(path.posix.basename(row.displayPath, '.md'))?.source;

    /**
     * Builds the source predicate for a search, or null without filters. A `paths` prefix that
     * matches no indexed source is an error, so a typo does not look like missing evidence.
     */
    function sourceFilter(scope, paths, exclude, outerPaths = []) {
      const [include, skip, outer] = [paths, exclude, outerPaths].map(list => list.map(prefixOf));
      const sources = [...Object.keys(manifest.files), ...manifest.unsupported ?? []];
      const unknown = [...include, ...outer].find(prefix => !sources.some(source => under(source, prefix)));
      if (unknown) throw Object.assign(new Error(`No indexed source under --path ${unknown}`), { code: 'UNKNOWN_SOURCE_PATH' });
      if (!scope && !include.length && !outer.length && !skip.length) return null;
      return source => !!source && (!scope || under(source, scope))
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
      // QMD 2.8.3's public wrapper drops maxDurationMs. Explicit full builds can take hours.
      const embeddings = fullBuild && qmdStore?.generateEmbeddings
        ? await qmdStore.generateEmbeddings(store.internal, { maxDurationMs: 0 })
        : await store.embed();
      const pending = (await store.getStatus()).needsEmbedding;
      if (embeddings.errors || pending) throw new Error(`${failure}: ${embeddings.errors} failure(s), ${pending} document(s) pending. Run embed again to resume.`);
      return embeddings;
    }

    const api = {
      sync(options) { return sync({ explicit: true, ...options }); },
      async retrieve(request, options = {}, finalAttempt = false) {
        const { validateV1 } = await import('./requests.mjs');
        validateV1(request, options);
        const { retrieveQuestions } = await import('./retrieve.mjs');
        const { packRetrieval } = await import('./pack-retrieval.mjs');
        const finite = request.questions.some(q => q.compare || q.lookup || q.editions);
        const update = await prepare({ verify: options.verify, force: finite });
        return queryRead(update, async vectorFailure => {
          const started = performance.now();
          const pinned = manifestStamp;
          const verified = new Map();
          const participating = new Set();
          const verifySource = async source => {
            if (!verified.has(source)) {
              const file = await safePath(root, source);
              verified.set(source, ifMissing(fs.readFile(file), null).then(raw => raw && hash(raw) === manifest.files[source].hash));
            }
            if (!await verified.get(source)) throw sourceChanged('Source changed during request: ' + source);
            participating.add(source);
          };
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
            readChunk: id => evidence(id, verified), chunksForReference, metadata, rootRelative,
            rank: (queries, wanted) => rankCandidates(queries, options.mode ?? 'lexical', wanted, vectorFailure),
            selectExcerpt: (item, query) => excerpt(item.text, query, 600, store.internal.db),
            checkInventory: async wanted => {
              const listing = await inventory(root);
              const same = (a, b) => JSON.stringify(a.filter(wanted).sort()) === JSON.stringify(b.filter(wanted).sort());
              if (!same(listing.files, Object.keys(manifest.files)) || !same(listing.unsupported, manifest.unsupported ?? []))
                throw sourceChanged('Source inventory changed during request');
              for (const source of participating) {
                if (!wanted(source)) continue;
                const current = await fs.stat(await safePath(root, source), { bigint: true }).catch(vanished(source));
                if (stamp(current) !== manifest.files[source].stamp) throw sourceChanged('Source changed during request: ' + source);
              }
              if (pinned !== await manifestSignature()) throw sourceChanged('Index changed during request');
            },
          });
          const packed = packRetrieval(request, raw, { budget: options.budget, conversionSignature: manifest.converter, tokens,
            metrics: { updateMs: update.ms, searchMs: since(started), verified: verified.size } });
          packed.metrics = { ...packed.metrics, resultTokens: tokens(renderRetrieval(packed)), tokenizer: 'o200k_base' };
          return packed;
        });
      },
      /**
       * Searches the index. `scope`, `paths` and `exclude` are root-relative (or absolute) folder or
       * file prefixes; `maxBytes` caps the rendered results so batch searches can share one output.
       */
      async search(queries, { mode = 'lexical', brief = false, limit = brief ? 10 : 4, budget = brief ? 800 : 1600, verify = false, scope, paths = [], exclude = [], outerPaths = [], maxBytes = MAX_OUTPUT_BYTES } = {}) {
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
       * Returns the text of a chunk ID or reference (see chunksForReference) from line `from` of
       * that text, at most `lines` lines (default 40 for a chunk, all for a line range) and `budget`
       * tokens. A line range returns exactly its lines within the chunks it overlaps. For line
       * sources the result's location is the source lines shown, and when later lines are left out
       * `continuation` names the line range that reads on.
       */
      async read(ref, from = 1, lines, budget = 1600) {
        if (!Number.isInteger(from) || from < 1 || (lines !== undefined && (!Number.isInteger(lines) || lines < 1))) throw new Error('from >= 1; lines >= 1');
        if (!Number.isInteger(budget) || budget < 256) throw new Error('budget >= 256');
        const update = await prepare();
        return gate.read(() => readReference(ref, from, lines, Math.min(budget, MAX_BUDGET)), { wait: !update.stale });
      },
      /**
       * Reads several references in order as read() does, sharing one call's `budget` tokens
       * (at most the per-call cap) and output bytes. Returns each read's rendered text (an
       * unreadable reference renders as its error) and the references left for another call.
       */
      async readAll(refs, from = 1, lines, budget = MAX_BUDGET) {
        if (!Array.isArray(refs) || !refs.length || refs.length > MAX_REFS) throw new Error(`read takes 1–${MAX_REFS} references`);
        if (!Number.isInteger(from) || from < 1 || (lines !== undefined && (!Number.isInteger(lines) || lines < 1))) throw new Error('from >= 1; lines >= 1');
        if (!Number.isInteger(budget) || budget < 256) throw new Error('budget >= 256');
        const update = await prepare();
        return gate.read(() => readEach(refs, from, lines, Math.min(budget, MAX_BUDGET)), { wait: !update.stale });
      },
      async refresh(options) {
        const update = await sync({ explicit: true, ...options });
        const health = await store.getStatus();
        if (!health.hasVectorIndex || !health.needsEmbedding) return { update };
        return { update, embeddings: await embed('Incremental embedding failed; semantic index is incomplete') };
      },
      async embed() {
        const update = await sync();
        return { update, embeddings: await embed('Embedding failed; semantic index is incomplete', true) };
      },
      /**
       * Loads the embedding model when the folder has a semantic index, without the index lock,
       * so the next hybrid search skips the load; a no-op for lexical-only folders.
       */
      async warm() {
        if ((await store.getStatus()).hasVectorIndex) await gate.read(() => vectorSearch('warm', 1));
      },
      /** Removes all embeddings and the vector table; the keyword index stays as it is. */
      async disableSemantic() { store.internal.clearAllEmbeddings(); },
      modelLoaded: () => !!store.internal.llm?.embedModel,
      async close() { changes?.close(); await store.close(); },
    };
    for (const name of ['sync', 'refresh', 'embed', 'disableSemantic']) {
      const once = api[name];
      api[name] = (...args) => retryOnSourceChange(() => indexWrite(() => once(...args)));
    }
    for (const name of ['search', 'read', 'readAll', 'retrieve']) {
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
      else if (await manifestSignature() !== manifestStamp) await gate.write(loadManifest);
      return update ?? { ...lastUpdate, changed: 0, removed: 0, hashedBytes: 0, ms: 0 };
    }

    // A lexical hit in auto mode never needs the model. Leave the read gate before embedding.
    async function queryRead(update, work) {
      try { return await gate.read(() => work(), { wait: !update.stale }); }
      catch (error) { if (error.code !== 'NEEDS_VECTORS') throw error; }
      let failure;
      const ready = await indexWrite(async () => {
        const health = await store.getStatus();
        if (health.hasVectorIndex && health.needsEmbedding) {
          try { await embed('Incremental embedding failed'); }
          catch (error) {
            if (/^(?:SQLITE_|EIO|EACCES|EPERM)/.test(error.code ?? '')) throw error;
            failure = error;
          }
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

    /** Syncs under the lock; when another process holds it (and `wait` is off), returns a stale update instead. */
    async function syncOrStale(verify, wait) {
      changes?.syncing();
      const update = await indexWrite(() => sync({ verify }), { wait }).catch(error => { changes?.changed(); throw error; });
      if (update !== BUSY) return update;
      changes?.changed();
      if (await manifestSignature() !== manifestStamp) await gate.write(loadManifest);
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
     * Embeds a search query for QMD's vector search one at a time, since a node-llama-cpp embedding
     * context is not reentrant, and remembers recent queries, which agents often repeat.
     */
    function embedQuery(text, options) {
      const key = `${options?.model}\0${text}`;
      const cached = queryEmbeddings.get(key);
      if (cached) { queryEmbeddings.delete(key); queryEmbeddings.set(key, cached); return cached; }
      const result = embedding.then(() => store.internal.llm.embed(text, options));
      embedding = result.catch(() => {});
      queryEmbeddings.set(key, result);
      // QMD returns null for a failed embedding; never keep a failure.
      result.then(value => { if (!value) queryEmbeddings.delete(key); }, () => queryEmbeddings.delete(key));
      if (queryEmbeddings.size > QUERY_CACHE_SIZE) queryEmbeddings.delete(queryEmbeddings.keys().next().value);
      return result;
    }

    /**
     * Runs QMD's vector search with the query embedded through embedQuery. While the index holds
     * only the `docs` collection it passes no collection filter: with one, QMD scans every vector
     * in JavaScript (about a second for 10,000 chunks) instead of sqlite-vec's native KNN (~60 ms).
     */
    function vectorSearch(query, limit) {
      const others = store.internal.db.prepare("SELECT 1 FROM documents WHERE active = 1 AND collection <> 'docs' LIMIT 1").get();
      // QMD checks the session's abort signal after embedding; this lookup is never cancelled.
      return store.internal.searchVec(query, store.internal.llm.embedModelName, limit, others ? 'docs' : undefined, { embed: embedQuery, signal: NEVER_ABORTED });
    }

    /** Ranks scoped candidates before either the legacy or v1 evidence renderer runs. */
    async function rankCandidates(queries, mode, wanted, vectorFailure) {
      // QMD cannot filter by source. Expand until enough eligible hits survive or the ranking is exhausted.
      const ranked = async search => {
        for (let count = 20; ; count *= 2) {
          const rows = await search(count);
          const selected = rows.filter(row => !wanted || wanted(sourceOf(row)));
          if (!wanted || selected.length >= 20 || rows.length < count || count >= metadata.size) return selected.slice(0, 20);
        }
      };
      const lexical = query => ranked(count => store.searchLex(query, { collection: 'docs', limit: count }));
      const lists = [];
      for (const query of queries) lists.push(await lexical(query));
      const matched = lists.some(list => list.length);
      // Auto is lexical search in a folder without a semantic index, so it is safe as a standing choice.
      const health = (mode === 'hybrid' || (mode === 'auto' && !matched)) && await store.getStatus();
      const semantic = health && health.hasVectorIndex;
      if (mode === 'hybrid' && !semantic) throw new Error('Semantic index missing; run embed before hybrid search');
      const vector = () => ranked(async count => {
        if (vectorFailure) throw vectorFailure;
        if (health.needsEmbedding) throw Object.assign(new Error('Semantic index needs incremental embedding'), { code: 'NEEDS_VECTORS' });
        const rows = await vectorSearch(queries[0], count);
        // QMD can log embedding failures and return []; do not label that a successful hybrid search.
        if (!rows.length && metadata.size) throw new Error('Semantic search returned no candidates; check model/GPU availability');
        return rows;
      });
      let note;
      if (mode === 'hybrid') lists.push(await vector());
      else if (!matched) {
        const terms = fallbackTerms(queries);
        lists.push(terms.length ? await ranked(count => searchAnyTerm(terms, count)) : []);
        note = lists.at(-1).length ? OR_FALLBACK : NO_MATCH_HINT;
        // No passage has every term: meaning ranks on equal terms with the partial-term matches.
        if (semantic) {
          try { lists.push(await vector()); note = AUTO_FALLBACK; }
          catch (error) {
            if (error.code === 'NEEDS_VECTORS' || /^(?:SQLITE_|EIO|EACCES|EPERM)/.test(error.code ?? '')) throw error;
            note = 'Vector fallback failed: ' + error.message;
          }
        }
      }
      const fused = new Map();
      for (const list of lists) list.forEach((row, rank) => {
        const previous = fused.get(row.filepath);
        fused.set(row.filepath, { row, rank: (previous?.rank ?? 0) + 1 / (60 + rank + 1) });
      });
      const found = [...fused.values()].sort((a, b) => b.rank - a.rank).map(x => x.row);
      return { found, note, vector: mode === 'hybrid' || note === AUTO_FALLBACK };
    }

    async function find(queries, { mode, brief, limit, budget, wanted, maxBytes, stale, vectorFailure }) {
      const { found, note, vector } = await rankCandidates(queries, mode, wanted, vectorFailure);
      const results = [];
      let omitted = 0, skipped = 0;
      const query = queries.join(' ');
      const verified = new Map();
      for (const row of found) {
        if (results.length >= limit) break;
        const id = path.posix.basename(row.displayPath, '.md');
        // A lock-free query can meet an index another process is rewriting; retry after syncing,
        // or, while an update runs, leave out what changed rather than wait for it.
        if (!metadata.has(id) && !stale) throw sourceChanged(`Index changed during search: ${id}; retry`);
        const item = metadata.has(id) && await evidence(id, verified).catch(error => { if (stale && error.code === SOURCE_CHANGED) return null; throw error; });
        if (!item) { skipped++; continue; }
        let candidate = brief ? { ...item, text: snippet(item.text, query) } : item;
        const fitting = list => fits(render({ brief, results: list }), budget - 100, maxBytes - 400);
        if (!brief && !fitting(mergeAdjacent([...results, candidate]))) {
          candidate = citedExcerpt(item, excerpt(item.text, query, 600, store.internal.db));
        }
        if (!fitting(brief ? [...results, candidate] : mergeAdjacent([...results, candidate]))) { omitted++; continue; }
        results.push(candidate);
      }
      const payload = { ...(brief && { brief }), results: brief ? results : mergeAdjacent(results), more: omitted > 0 || found.length - skipped > results.length, vector };
      payload.note = [results.some(r => SPREADSHEET.test(r.source)) && EXCEL_NOTE, note, stale && updatingNote(skipped)].filter(Boolean).join(' ') || undefined;
      return payload;
    }

    /** Cuts a chunk to one line around its best match for brief results, past the headings the result line already names. */
    function snippet(text, query) {
      const body = text.replace(/^(?:#{1,6}\s.*\n+)+/, '') || text;
      return excerpt(body, query, BRIEF_CHARS, store.internal.db, 12).replace(/\s+/g, ' ').trim().slice(0, BRIEF_CHARS);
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
      return { ...before, location: `${kind}${first}-${last}`, ids: [...idsOf(before), ...idsOf(after)],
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
      const joined = chunks.length === 1 ? await evidence(chunks[0].id) : await joinChunks(chunks);
      const item = chunks.range ? clipLines(joined, chunks.range) : joined;
      lines ??= chunks.range ? Infinity : 40;
      const all = item.text.split('\n');
      if (from > all.length) throw new Error(`Chunk has only ${all.length} lines`);
      const result = { ...item, text: all.slice(from - 1, from - 1 + lines).join('\n'), excerpt: from > 1 || from + lines - 1 < all.length };
      let cut = false;
      if (!fits(render({ results: [result] }), budget - 50, maxBytes - 500)) {
        result.excerpt = cut = true;
        const empty = render({ results: [{ ...result, text: '' }] });
        const available = budget - tokens(empty) - 50;
        if (available < 1) throw new Error('Source reference exceeds budget; increase --budget');
        result.text = truncate(result.text, available, maxBytes - 500 - Buffer.byteLength(empty));
      }
      const span = /^lines:(\d+)-(\d+)$/.exec(item.location);
      if (!span) {
        if (nextPassage) result.continuation = nextPassage;
        return result;
      }
      // A cut last line is only partly shown: the location includes it and the continuation repeats it.
      const first = Number(span[1]) + from - 1;
      const shownLines = result.text.split('\n').length;
      const complete = shownLines - (cut ? 1 : 0);
      result.location = `lines:${first}-${first + shownLines - 1}`;
      if (from + complete <= all.length) {
        const next = first + complete;
        const continueFrom = line => `Continue: read "${item.source}:${line}-${span[2]}"`;
        if (complete) result.continuation = continueFrom(next);
        else if (budget < MAX_BUDGET) result.continuation = 'Line exceeds budget; increase --budget';
        else result.continuation = `Line ${next} exceeds the per-call output cap and is cut.${next < Number(span[2]) ? ` ${continueFrom(next + 1)}` : ''}`;
      }
      if (nextPassage) result.continuation ??= nextPassage;
      return result;
    }

    /**
     * Rewrites a reference typed with backslashes, a leading `./` or the indexed folder's absolute
     * path to the root-relative form search prints; Windows shells and agents produce all three.
     * @example rootRelative('C:\\docs\\plans\\a.md:5-9') // 'plans/a.md:5-9' when the index root is C:\docs
     */
    function rootRelative(ref) {
      const value = String(ref).replaceAll('\\', '/').replace(/^(\.\/)+/, '');
      const base = `${root.replaceAll('\\', '/')}/`;
      const inside = process.platform === 'win32' ? value.toLowerCase().startsWith(base.toLowerCase()) : value.startsWith(base);
      return inside ? value.slice(base.length) : value;
    }

    /** Reads references in order for readAll() until the shared budget or byte cap runs out. */
    async function readEach(refs, from, lines, budget) {
      let tokensLeft = budget - MULTI_READ_RESERVE.tokens, bytesLeft = MAX_OUTPUT_BYTES - MULTI_READ_RESERVE.bytes;
      const pieces = [];
      for (const [index, ref] of refs.entries()) {
        if (tokensLeft < 256 || bytesLeft < 2000) return { pieces, unread: refs.slice(index) };
        const piece = await readReference(ref, from, lines, tokensLeft, bytesLeft).then(item => renderRead(item), error => {
          if (error.code === SOURCE_CHANGED) throw error;
          return `${ref}\n[Error: ${error.message}]`;
        });
        pieces.push(piece);
        tokensLeft -= tokens(piece) + 1;
        bytesLeft -= Buffer.byteLength(piece) + 2;
      }
      return { pieces, unread: [] };
    }

    function* scopedBodies(wanted) {
      let page = [];
      function* readPage() {
        const names = page.map(e => e.chunk.id + '.md');
        const rows = store.internal.db.prepare(`SELECT d.path AS name, c.doc AS body FROM documents d JOIN content c ON c.hash = d.hash
          WHERE d.collection = 'docs' AND d.active = 1 AND d.path IN (${names.map(() => '?').join(',')})`).all(...names);
        const bodies = new Map(rows.map(row => [row.name, row.body]));
        for (const entry of page) yield { ...entry, body: bodies.get(entry.chunk.id + '.md') };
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
     * Lists the lines holding any of the phrases, ignoring case, in the indexed text of every
     * source the filters allow, extracted Office, PDF and OCR text included. Lines of Markdown and
     * text sources carry their source line number, other lines the location of their chunk; both
     * read back with `read`. Shown lines come from verified evidence and fill the budget in source
     * order; `more` counts the matching lines left out.
     */
    async function listMatches(phrases, { budget, wanted, maxBytes, stale }) {
      const needles = phrases.map(phrase => phrase.toLowerCase());
      const results = [], verified = new Map();
      let used = 0, bytes = 0, more = 0, skipped = 0;
      for (const { source, chunk, body } of scopedBodies(wanted)) {
        const count = body === undefined ? 0 : matchingLines({ ...chunk, text: body.slice(body.indexOf('\n\n') + 2) }, needles).length;
        if (!count) continue;
        if (more) { more += count; continue; }
        const item = await evidence(chunk.id, verified).catch(error => { if (stale && error.code === SOURCE_CHANGED) return null; throw error; });
        if (!item) { skipped++; continue; }
        for (const line of matchingLines(item, needles)) {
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
      const note = [results.some(r => SPREADSHEET.test(r.source)) && EXCEL_NOTE, stale && updatingNote(skipped)].filter(Boolean).join(' ') || undefined;
      return { exact: true, results, more, note };
    }

    /**
     * Returns the lines of an evidence item holding any needle (lowercase), each with its source
     * line number for line chunks or else the chunk's location, trimmed around the first match.
     * Extracted text is compared and shown without the Markdown escapes its conversion added.
     * @example matchingLines({ location: 'lines:10-12', text: '# A\n\nLog.Rest stays' }, ['log.rest']) // [{ at: 12, text: 'Log.Rest stays' }]
     */
    function matchingLines(item, needles) {
      const span = LINE_SPAN.exec(item.location);
      return item.text.split('\n').flatMap((raw, index) => {
        const line = span ? raw : raw.replace(MARKDOWN_ESCAPE, '$1');
        const lower = line.toLowerCase();
        const hits = needles.map(needle => lower.indexOf(needle)).filter(at => at >= 0);
        if (!hits.length) return [];
        return [{ at: span ? Number(span[2]) + index : item.location, text: clipAround(line, Math.min(...hits)) }];
      });
    }
  } catch (error) {
    changes?.close();
    if (store) await store.close();
    throw error;
  }
}

/**
 * Loads QMD's store module, whose document functions the incremental index update calls; null
 * when a QMD version no longer has it where expected.
 */
async function qmdInternals() {
  return import(new URL('./store.js', import.meta.resolve('@tobilu/qmd'))).catch(() => null);
}

/**
 * Tells whether this QMD still offers what the incremental index update relies on: its document
 * functions, its content hash (SHA-256 of the text) and the trigger that drops deactivated
 * documents from full-text search. Otherwise every index update rescans all chunks.
 */
async function supportsIncrementalUpdate(qmdStore, db) {
  const functions = ['hashContent', 'extractTitle', 'insertContent', 'insertDocument', 'deactivateDocument', 'findActiveDocument'];
  if (!qmdStore || functions.some(name => typeof qmdStore[name] !== 'function')) return false;
  if (await qmdStore.hashContent('doktimoi ä') !== hash('doktimoi ä')) return false;
  return !!db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'trigger' AND name = 'documents_au'").get();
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

async function main() {
  const { values, positionals } = parseCommandLine();
  const [command, root, ...refs] = positionals;
  // Help must not open the index, take the lock or start a server.
  if (values.help || command === 'help') return console.log(USAGE);
  checkRuntime();
  if (command === 'serve' && root) return serveFolder(root);
  if (!CLI_COMMANDS.includes(command) || !root) {
    throw new Error('Usage: node doktimoi.mjs build|sync|search|batch|read|files|embed|status|disable-semantic|stop ROOT [REFERENCE] [--query TERMS] [--mode lexical|auto|hybrid|exact]; run with --help for details');
  }
  if (values.strict && command !== 'build') throw new Error('--strict requires build');
  const input = command === 'batch' ? (values.requests ?? await readStdin()) : undefined;
  if (command === 'batch') parseBatch(input, values);
  const folder = await fs.realpath(root).catch(() => { throw new Error(`Folder not found: ${root}`); });
  if (command === 'build') await stopServer(folder);
  const index = command === 'build' ? { root: folder } : await findIndex(folder);
  if (command === 'status') return console.log(index ? await status(index.root, index.scope) : `No doktimoi index in ${folder} or its parent folders.`);
  if (command === 'files' && index) return console.log(await files(index.root, index.scope));
  if (command === 'stop') return index && stopServer(index.root);
  if (!index) throw new Error(`No doktimoi index in ${folder} or its parent folders. Set one up first (the doktimoi skill's setup guide), or run: node doktimoi.mjs build "${folder}"`);
  if (command === 'disable-semantic') return console.log(await disableSemantic(index.root));
  const request = { command, refs, values: index.scope ? { ...values, scope: index.scope } : values, input };
  const served = ['search', 'read', 'batch'].includes(command)
    && await viaServer(index.root, await scriptPath(), request).catch(() => null);
  if (served?.error !== undefined) throw new Error(served.error);
  const { output, notices } = served || await runInProcess(index.root, request);
  for (const notice of notices) console.error(notice);
  console.log(output);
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

/** Parses the CLI arguments; an unknown option error points to --help. */
function parseCommandLine() {
  let parsed;
  try {
    parsed = parseArgs({ allowPositionals: true, tokens: true, options: {
      query: { type: 'string', multiple: true }, mode: { type: 'string', default: 'lexical' },
      next: { type: 'boolean', multiple: true },
      requests: { type: 'string' },
      path: { type: 'string', multiple: true }, exclude: { type: 'string', multiple: true },
      budget: { type: 'string' }, limit: { type: 'string' }, brief: { type: 'boolean', default: false },
      strict: { type: 'boolean' }, from: { type: 'string' }, lines: { type: 'string' },
      metrics: { type: 'boolean', default: false },
      verify: { type: 'boolean', default: false },
      help: { type: 'boolean', short: 'h', default: false },
    } });
  } catch (error) { throw new Error(`${error.message.replace(/\. To specify a positional argument.*$/s, '')}; run with --help for usage`, { cause: error }); }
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
export async function execute(project, { command, refs: given = [], id, values, input }) {
  // A client from before multi-reference reads sends one `id`.
  const refs = given.length || id === undefined ? given : [id];
  const notices = [];
  let result;
  if (command === 'build') result = await project.sync({ verify: true, strict: values.strict, explicit: true, scope: values.scope, paths: values.path, exclude: values.exclude });
  if (command === 'sync') result = await project.refresh({ explicit: true, scope: values.scope });
  if (command === 'embed') result = await project.embed();
  if (command === 'batch') {
    const requests = parseBatch(input ?? values.requests, values);
    if (Array.isArray(requests)) {
      result = await searchEach(project, requests.map(request => ({ ...searchOptions({ ...values, brief: request.brief ?? values.brief }), ...request })), values, notices);
    } else {
      const retrieved = await project.retrieve(requests, {
        mode: values.mode ?? 'lexical', scope: values.scope, paths: values.path, exclude: values.exclude,
        budget: values.budget === undefined ? undefined : Number(values.budget), verify: values.verify, metrics: values.metrics,
      });
      result = renderRetrieval(retrieved);
      if (values.metrics) notices.push(JSON.stringify(retrieved.metrics));
      if (capNote(values)) notices.push(capNote(values));
    }
  }
  const lines = values.lines === undefined ? undefined : Number(values.lines);
  if (command === 'read' && refs.length === 1) {
    const item = await project.read(refs[0], Number(values.from ?? 1), lines, Number(values.budget ?? 1600));
    result = renderRead(item, capNote(values));
  }
  if (command === 'read' && refs.length !== 1) {
    const { pieces, unread } = await project.readAll(refs, Number(values.from ?? 1), lines, Number(values.budget ?? MAX_BUDGET));
    const notes = [unread.length && `Output cap reached; not read: ${unread.map(ref => `"${ref}"`).join(' ')}`, capNote(values)].filter(Boolean);
    result = [pieces.join('\n\n'), ...notes.map(note => `[${note}]`)].filter(Boolean).join('\n');
  }
  if (command === 'search' && values.questions) {
    const { questions } = values;
    if (questions.some(queries => !queries.length)) throw new Error('--next separates questions: put at least one --query before and after each --next');
    if (questions.length > MAX_QUESTIONS) throw new Error(`At most ${MAX_QUESTIONS} questions per search call`);
    // --verify rehashes every source once, before the first question.
    result = await searchEach(project, questions.map((queries, index) => ({ ...searchOptions(values), queries, verify: values.verify && !index })), values, notices);
    if (capNote(values)) result += `\n[${capNote(values)}]`;
  }
  if (command === 'search' && !values.questions) {
    const search = await project.search(values.query ?? [], { ...searchOptions(values), verify: values.verify, scope: values.scope });
    result = render({ ...search.payload, note: [search.payload.note, capNote(values)].filter(Boolean).join(' ') || undefined });
    if (values.metrics) notices.push(JSON.stringify(search.metrics));
  }
  if (result === undefined) throw new Error(`Unsupported command: ${command}`);
  return { output: typeof result === 'string' ? result : JSON.stringify(result), notices };
}

/**
 * Runs several searches that share one call's output cap and renders each as its own section,
 * `Q1`, `Q2`, … in order. Each request holds its `queries` and search() options.
 */
async function searchEach(project, requests, values, notices) {
  const outputs = [];
  const notes = new Set();
  let tokensLeft = MAX_BUDGET, bytesLeft = MAX_OUTPUT_BYTES;
  for (const [index, request] of requests.entries()) {
    // Short answers leave room for later full passages instead of forcing another read round.
    const remaining = requests.length - index;
    const share = { budget: Math.max(256, Math.floor(tokensLeft / remaining)), maxBytes: Math.floor(bytesLeft / remaining) };
    const options = { ...request, budget: Math.min(request.budget, share.budget), maxBytes: share.maxBytes, scope: values.scope };
    if (request.strictPaths) {
      options.outerPaths = values.path ?? [];
      options.exclude = [...new Set([...(values.exclude ?? []), ...(options.exclude ?? [])])];
    }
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
    outputs.push(label.startsWith('partial unknown_path') ? `Q${index + 1} ${label}` : `Q${index + 1}\n${label}${render(found.payload)}`);
    if (values.metrics) notices.push(JSON.stringify({ query: index + 1, ...found.metrics }));
    const piece = (index ? '\n\n' : '') + outputs.at(-1);
    tokensLeft -= tokens(piece);
    bytesLeft -= Buffer.byteLength(piece);
  }
  return outputs.join('\n\n');
}

/** Maps the CLI search options to search() options. */
function searchOptions(values) {
  return { mode: values.mode, brief: values.brief, budget: Number(values.budget ?? (values.brief ? 800 : 1600)), limit: Number(values.limit ?? (values.brief ? 10 : 4)),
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
  const manifestFile = path.join(cache, 'manifest.json');
  const manifestStat = await ifMissing(fs.stat(manifestFile), null);
  if (!manifestStat) return `No doktimoi index in ${root}.`;
  const manifest = JSON.parse(await fs.readFile(manifestFile, 'utf8'));
  const files = Object.values(manifest.files ?? {});
  const count = key => files.reduce((sum, file) => sum + (file[key]?.length ?? 0), 0);
  const lines = scope ? [`Indexed folder: ${root} (${scope} is inside it)`] : [];
  lines.push(`Index: ${files.length} sources, ${count('chunks')} chunks, ${count('warnings')} extraction warnings, updated ${localTime(manifestStat.mtime)}`);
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
  lines.push(semanticLine(root));
  if (await ifMissing(fs.stat(path.join(cache, 'dirty')), false)) lines.push('Interrupted update: the next search or sync redoes it');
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
async function files(root, scope) {
  const manifest = JSON.parse(await ifMissing(fs.readFile(path.join(root, '.doktimoi', 'manifest.json'), 'utf8'), '{"files":{}}'));
  const sources = Object.keys(manifest.files ?? {}).filter(source => !scope || under(source, scope)).sort();
  const folders = Map.groupBy(sources, source => path.posix.dirname(source));
  const lines = [`${sources.length} sources${scope ? ` in ${scope}` : ''}`];
  let previous;
  for (const [folder, names] of folders) {
    if (names.length <= FOLD_AT || folder === scope) lines.push(...names.map(name => {
      const outcome = manifest.files[name].outcome;
      return outcome && outcome !== 'indexed' ? `${name} (${outcome})` : name;
    }));
    else lines.push(`${folder}/ ${names.length} files: ${path.posix.basename(names[0])} … ${path.posix.basename(names.at(-1))}`);
    const groups = names.length <= FOLD_AT ? await labelGroups(root, manifest, names) : [];
    if (groups.length > 1) {
      // Files with different fields are named, since a v1 selector must point at the file holding a label.
      for (const [labels, members] of groups) lines.push(`  ${members.map(name => path.posix.basename(name)).join(', ')} fields: ${labels}`);
      previous = undefined;
      continue;
    }
    const labels = (await recordLabels(root, manifest, names)).join(', ');
    if (labels) lines.push(`  ${folder}/ fields: ${labels === previous ? 'as above' : labels}`);
    previous = labels;
  }
  return lines.join('\n');
}

/**
 * Groups sources by their field labels, leaving out sources without records.
 * @example await labelGroups(root, manifest, ['a.csv', 'b.csv', 'c.md']) // [['Tag, Cases', ['a.csv', 'b.csv']]]
 */
async function labelGroups(root, manifest, sources) {
  const groups = new Map();
  for (const source of sources) {
    const labels = (await recordLabels(root, manifest, [source])).join(', ');
    if (labels) groups.set(labels, [...groups.get(labels) ?? [], source]);
  }
  return [...groups];
}

/**
 * Returns the most frequent record field labels of the given sources, so a v1 request can
 * name them without a discovery read. Missing or unreadable record files only shorten the list.
 * @example await recordLabels(root, manifest, ['slips/a.png']) // ['Seal', 'Packages']
 */
async function recordLabels(root, manifest, sources) {
  const counts = new Map();
  for (const source of sources) {
    const recordsHash = manifest.files[source]?.recordsHash;
    if (!/^[0-9a-f]{64}$/.test(recordsHash ?? '')) continue;
    const data = JSON.parse(await ifMissing(fs.readFile(path.join(root, '.doktimoi', 'records', `${recordsHash}.json`), 'utf8'), '{"records":[]}'));
    for (const record of data?.records ?? []) {
      if (record.kind === 'header') continue;
      // Prose yields sentence fragments as labels: a first word before a number, or one "x: y" line in a paragraph.
      // Delimited rows, OCR, spreadsheets and structured data carry their labels by layout and always count.
      // shortcut: a length and field-count heuristic, mark form records at conversion if noise labels remain.
      const tabular = record.table || record.ocr || record.fields.some(field => field.header || field.path);
      const listed = record.fields.filter(field => (tabular || !field.segment) && field.label.length <= 40
        && field.label.split(/\s+/).length <= 4 && !/^row \d+$/.test(field.label));
      if (!tabular && listed.length < 2) continue;
      for (const label of new Set(listed.map(field => field.label))) counts.set(label, (counts.get(label) ?? 0) + 1);
    }
  }
  return [...counts].sort((a, b) => b[1] - a[1]).slice(0, MAX_FOLDER_LABELS).map(([label]) => label.slice(0, 40));
}

/** Tells whether semantic search is on and, when known, how many chunks still await embedding. */
function semanticLine(root) {
  if (!hasSemanticIndex(root)) return 'Semantic search: off (keyword only)';
  const waiting = unembeddedChunks(root);
  return `Semantic search: on${waiting ? `, ${waiting} chunks not embedded yet (changed since the last hybrid search; the next hybrid search or sync embeds them)` : ''}`;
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
    if (!['search', 'read', 'batch', 'warm'].includes(request.command)) throw new Error(`Unsupported server command: ${request.command}`);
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
  return Buffer.concat(parts).toString('utf8');
}

/** Canonical path of this script; the server records it so a different plugin version's server is ignored. */
async function scriptPath() { return fs.realpath(fileURLToPath(import.meta.url)); }

const SERVER_MODEL_IDLE_MS = 31 * 60 * 1000;
const MAX_QUESTIONS = 20;
const MAX_PHRASINGS = 4;
const MAX_EXACT_PHRASES = 20;
const CLI_COMMANDS = ['build', 'sync', 'search', 'batch', 'read', 'files', 'embed', 'status', 'disable-semantic', 'stop'];
const FOLD_AT = 20;
const MAX_FOLDER_LABELS = 10;
const NEVER_ABORTED = new AbortController().signal;
const USAGE = `Usage: node doktimoi.mjs COMMAND ROOT [REFERENCE] [options]

ROOT is the indexed folder or a folder or file inside it: search then covers only that
part, and references stay relative to the indexed folder. Only build creates an index.

Commands:
  search ROOT --query TERMS  Search the index; prints cited source passages
                             Several questions in one call: --query a --query "a alt" --next --query b
  read ROOT REFERENCE...     Print source text by 1-${MAX_REFS} references in order (see References)
  batch ROOT                 Run legacy searches or v1 retrieval from --requests JSON or stdin
  files ROOT                 List indexed sources and each folder's record field labels;
                             folders over ${FOLD_AT} files show a count
                             (pass that folder as ROOT to list it); changes nothing
  status ROOT                Show index, lock and background server state; changes nothing
  build ROOT                 Rehash all sources and update the index (creates it in ROOT if missing)
  sync ROOT                  Index changed sources; updates embeddings if semantic search is on
  embed ROOT                 Turn semantic search on: downloads a local model (ask the user first)
  disable-semantic ROOT      Remove embeddings; keyword search keeps working
  stop ROOT                  Stop the folder's background search server
  help                       Show this text (also --help or -h with any command)

Options:
  --requests JSON  batch: [{"queries":["terms"],"paths":["known/file.md"]},...]; each request
                   has its own queries, paths, exclude, mode, limit, brief, budget and strictPaths
                   Or {"v":1,"questions":[{"ask":"question"}]} for scoped prose, refs or records
  --strict         build: fail on incomplete source coverage
  --query TERMS    search: 1-${MAX_PHRASINGS} single-line queries (exact mode 1-${MAX_EXACT_PHRASES}; repeat the option); terms in a query are
                   ANDed; when no passage has them all, results matching some terms are labeled
  --next           search: starts the next question; each gets its own section (Q1, Q2, …) and
                   a share of the output cap; other options apply to every question
  --mode MODE      lexical (default); auto (lexical, adding semantic matches of the first query
                   only when no passage holds every term; plain lexical if embed was never
                   run); hybrid (needs embed; always fuses lexical and semantic);
                   or exact: list every line holding the phrase, ignoring case, as FILE then
                   "  N: line" (Markdown/text source line N; read FILE:N) or "  LOCATION: line"
                   (Office, PDF, OCR; read FILE:LOCATION); repeated --query are alternatives
  --path PREFIX    search, batch: only sources under this folder or file (repeatable), relative
                   to the indexed folder like references
  --exclude PREFIX search, batch: leave out sources under this folder or file (repeatable)
  --budget N       output tokens, 256-${MAX_BUDGET} (default 1600); larger values are capped so one
                   call's output stays inline; batch and --next split ${MAX_BUDGET} across their
                   searches; a read of several references shares it (default ${MAX_BUDGET}) in order
  --limit N        ranked results, 1-20 (default 4, with --brief 10); exact matches use the output budget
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
  with [Continue: read "file.md:65-120"], the range that reads on. References that did not
  fit a multi-reference read are named in [Output cap reached; not read: ...].
  For converted files use a returned reference. A bare indexed filename gives its first passage.
  CSV/TSV csv-lines:N-M names the original physical lines; its field text is normalized.`;

if (process.argv[1] && await fs.realpath(process.argv[1]).catch(() => null) === await scriptPath()) {
  main().catch(error => { console.error(`doktimoi: ${error.message}${installHint(error)}`); process.exitCode = 1; });
}

/**
 * Makes an unreachable model host fail `embed` within seconds: node-llama-cpp keeps retrying a
 * blocked Hugging Face connection and ignores its abort signal until a download starts.
 * shortcut: checks reachability only; a download that stalls after starting still waits on
 * node-llama-cpp's own retries, upgrade if users report hangs mid-download.
 */
export function guardModelDownload(llm) {
  if (typeof llm?.resolveModel !== 'function' || llm.resolveModel.guarded) return;
  const resolve = llm.resolveModel.bind(llm);
  const guarded = async uri => {
    const hf = /^hf:([^/]+)\/([^/]+)\/(.+)$/.exec(String(uri));
    if (hf && !await modelCached(uri, llm.modelCacheDir)) {
      try { await checkReachable(`https://huggingface.co/${hf[1]}/${hf[2]}/resolve/main/${hf[3]}`); }
      catch (error) {
        throw new Error(`Cannot download the semantic search model: ${error.message}. Allow huggingface.co and its file hosts, or run embed where they are reachable; keyword search keeps working`, { cause: error });
      }
    }
    return resolve(uri);
  };
  guarded.guarded = true;
  llm.resolveModel = guarded;
}

/** Tells whether node-llama-cpp already has the model file, without touching the network. */
async function modelCached(uri, directory) {
  try {
    // shortcut: node-llama-cpp is QMD's dependency, found through npm's hoisting; declare it if that changes.
    const { resolveModelFile } = await import('node-llama-cpp');
    await resolveModelFile(uri, { directory, download: false, cli: false });
    return true;
  } catch { return false; }
}

/** Names the install command when a dependency is missing, so the agent fixes it in the next call. */
function installHint(error) {
  if (!/MODULE_NOT_FOUND$/.test(error.code ?? '')) return '';
  return `\nInstall the dependencies, then retry: npm ci --prefix "${path.dirname(path.dirname(fileURLToPath(import.meta.url)))}"`;
}
