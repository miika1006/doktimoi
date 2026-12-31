/**
 * The index database of a documentation folder: chunk text, full-text search, extracted records,
 * the manifest, the OCR cache and optional embedding vectors in one SQLite file, through Node's
 * built-in node:sqlite (no native addon).
 *
 * Lexical search reproduces the QMD 2.9.0 index Doktimoi used before, so rankings stay
 * identical: the same FTS5 columns and values (filepath `docs/<chunk>.md`, title, body), the
 * `porter unicode61` tokenizer, bm25 weights 1.5/4.0/1.0, QMD's query syntax and its tie order.
 * Text is stored deflated with its bits flipped and the FTS5 table is contentless, so a grep or
 * Glob for source text finds the sources, not index copies; only the full-text index's terms,
 * lowercased and without diacritics, stay readable in the file.
 *
 * A second contentless table holds the stem keys (stem.mjs) of chunks in inflecting languages
 * other than English, searched only for queries the lexical index cannot match as typed. Two more
 * hold the words and the four-letter pieces of the short passages that a session's leftovers come from
 * (leftovers.mjs).
 */
import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { deflateRawSync, inflateRawSync } from 'node:zlib';
import { passagesOf } from './leftovers.mjs';
import { WORD, keyFunction, normalizeText } from './stem.mjs';
import { composed, isIdentifier } from './terms.mjs';

const require = createRequire(import.meta.url);
// 'dkti': marks a database written by this module; QMD's index and empty files lack it.
const APPLICATION_ID = 0x646b7469;
const SCHEMA_VERSION = 1;
const BUSY_TIMEOUT_MS = 120000;
const hash = value => createHash('sha256').update(value).digest('hex');
let sqlite;

/**
 * Loads node:sqlite without the ExperimentalWarning Node 22 prints for it, leaving every other
 * warning alone: a CLI call must not add output.
 */
export function sqliteModule() {
  if (sqlite) return sqlite;
  const emit = process.emitWarning;
  process.emitWarning = function (warning, ...rest) {
    const type = typeof rest[0] === 'string' ? rest[0] : rest[0]?.type;
    if (type === 'ExperimentalWarning' && /\bSQLite\b/.test(String(warning?.message ?? warning))) return;
    return emit.call(this, warning, ...rest);
  };
  try { sqlite = require('node:sqlite'); } finally { process.emitWarning = emit; }
  return sqlite;
}

/**
 * Opens a SQLite file with the connection settings every index connection shares: a busy timeout
 * long enough to outlast a large index update by another process, and WAL so that searches read
 * while an update writes.
 */
export function openDatabase(file, { readOnly = false } = {}) {
  const { DatabaseSync } = sqliteModule();
  const db = new DatabaseSync(file, { readOnly });
  try {
    db.exec(`PRAGMA busy_timeout = ${BUSY_TIMEOUT_MS}`);
    if (!readOnly) enableWal(db);
    return db;
  } catch (error) { db.close(); throw error; }
}

/** True for SQLite's lock-contention errors. */
const isBusy = error => error?.errcode === 5 || error?.errcode === 6 || /database is (?:locked|busy)/i.test(error?.message ?? '');

/**
 * Switches a connection to WAL. The journal change takes a brief exclusive lock that ignores the
 * busy timeout, so first opens of a new database by parallel processes retry it here.
 */
function enableWal(db) {
  const deadline = Date.now() + BUSY_TIMEOUT_MS;
  for (let attempt = 0; ; attempt++) {
    try { db.exec('PRAGMA journal_mode = WAL'); return; }
    catch (error) {
      if (!isBusy(error) || Date.now() >= deadline) throw error;
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, Math.min(5 + attempt, 25));
    }
  }
}

/**
 * Tells what an index file holds: `doktimoi` (this module's format), `empty` (a new or blank
 * file), or `legacy` (QMD's index of Doktimoi 0.15.15 and earlier, or anything else), with
 * `semantic` when that legacy index had semantic search turned on.
 */
export function indexFormat(db) {
  const tables = new Set(db.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all().map(row => row.name));
  const ours = db.prepare('PRAGMA application_id').get().application_id === APPLICATION_ID;
  // An earlier version run on this index after a downgrade adds QMD's tables, which hold the
  // chunk text in plain form: such an index is replaced like QMD's own.
  if (ours && !tables.has('documents')) return { kind: 'doktimoi' };
  if (!tables.size) return { kind: 'empty' };
  const semantic = tables.has('vectors_by_collection') || tables.has('vectors_vec') || (ours && !!db.prepare("SELECT 1 FROM meta WHERE key = 'semantic'").get());
  return { kind: 'legacy', semantic };
}

// The normalized index: chunk text as stem keys (stem.mjs) in the chunk's language, for queries
// whose words occur only inflected. `chunk_norm` names each chunk's key language ('' for none,
// such as English, which porter already stems) with the text hash and key version it was written
// for, so an update rewrites stale keys even when the chunk text is unchanged.
const NORMALIZED_SCHEMA = `
  CREATE VIRTUAL TABLE IF NOT EXISTS chunks_norm USING fts5(body, tokenize='unicode61', content='', contentless_delete=1);
  CREATE TABLE IF NOT EXISTS chunk_norm (id INTEGER PRIMARY KEY, lang TEXT NOT NULL, hash TEXT NOT NULL);
  CREATE INDEX IF NOT EXISTS chunk_norm_by_lang ON chunk_norm(lang);`;
// Bump with any change to the keys stem.mjs writes, so every chunk's keys are written again.
const NORM_VERSION = 3;
// The share of chunks a language needs before searches reduce query words to its keys.
const NORM_MIN_SHARE = 0.05;

// The source path's words go to the filepath column only, weighted below the body, so a file or
// folder name (world-bank/population.csv) completes a query whose content matches the rest. In
// the heading line the path once became the title and filename-only hits outranked evidence.
const FILEPATH_WEIGHT = 0.5;
const pathTerms = source => source === undefined ? undefined : source.replace(/\.[^./\\]+$/, '').replace(/[\/\\._-]+/g, ' ');

// The passages of the active chunks: the lines of its chunk's text each covers, a full-text row of its
// words and one of their pieces. The list of indexed pieces tells how many passages hold one.
const PASSAGE_SCHEMA = `
  CREATE VIRTUAL TABLE IF NOT EXISTS passages_fts USING fts5(path, heading, text, tokenize='unicode61', content='', contentless_delete=1);
  CREATE VIRTUAL TABLE IF NOT EXISTS pieces_fts USING fts5(pieces, tokenize='unicode61', content='', contentless_delete=1);
  CREATE VIRTUAL TABLE IF NOT EXISTS pieces_list USING fts5vocab(pieces_fts, 'row');
  CREATE TABLE IF NOT EXISTS passages (id INTEGER PRIMARY KEY, chunk INTEGER NOT NULL, first INTEGER NOT NULL, last INTEGER NOT NULL);
  CREATE INDEX IF NOT EXISTS passages_by_chunk ON passages(chunk);`;

const SCHEMA = `
  CREATE TABLE meta (key TEXT PRIMARY KEY, value BLOB NOT NULL);
  CREATE TABLE chunks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    hash TEXT NOT NULL,
    body BLOB NOT NULL,
    active INTEGER NOT NULL DEFAULT 1
  );
  CREATE INDEX chunks_by_hash ON chunks(hash);
  CREATE INDEX chunks_by_active ON chunks(active, name);
  CREATE VIRTUAL TABLE chunks_fts USING fts5(filepath, title, body, tokenize='porter unicode61', content='', contentless_delete=1);
${NORMALIZED_SCHEMA}
${PASSAGE_SCHEMA}
  CREATE TABLE records (hash TEXT PRIMARY KEY, data BLOB NOT NULL);
  CREATE TABLE ocr (key TEXT PRIMARY KEY, data BLOB NOT NULL);
  CREATE TABLE vectors (
    hash TEXT NOT NULL,
    seq INTEGER NOT NULL,
    pos INTEGER NOT NULL,
    total INTEGER NOT NULL,
    model TEXT NOT NULL,
    fingerprint TEXT NOT NULL,
    embedding BLOB NOT NULL,
    PRIMARY KEY (hash, seq)
  );`;

/**
 * Opens a folder's index database, creating the schema in a new or empty file. Returns null for
 * a legacy index, which the caller replaces under the index lock (see `indexFormat`).
 * @param {string} file path of index.sqlite
 * @param {{ create?: boolean, readOnly?: boolean }} [options] `create: false` refuses a missing schema
 */
export function openIndex(file, { create = true, readOnly = false } = {}) {
  const db = openDatabase(file, { readOnly });
  try {
    const { kind } = indexFormat(db);
    if (kind === 'legacy' || (kind === 'empty' && (!create || readOnly))) { db.close(); return null; }
    if (kind === 'empty') {
      transaction(db, () => {
        // A parallel first open may have created the schema while this one waited for the write lock.
        if (indexFormat(db).kind !== 'empty') return;
        db.exec(SCHEMA);
        db.exec(`PRAGMA application_id = ${APPLICATION_ID}`);
        db.exec(`PRAGMA user_version = ${SCHEMA_VERSION}`);
      });
    }
    const version = db.prepare('PRAGMA user_version').get().user_version;
    if (version !== SCHEMA_VERSION) throw new Error(`Index format ${version} is newer than this doktimoi supports; update the plugin, or remove the disposable .doktimoi folder and build again`);
    // Indexes of earlier versions lack the normalized or passage tables; the next full update fills them.
    if (!readOnly && !hasTable(db, 'chunk_norm')) transaction(db, () => db.exec(NORMALIZED_SCHEMA));
    if (!readOnly && !hasTable(db, 'pieces_fts')) transaction(db, () => db.exec(PASSAGE_SCHEMA));
    return new Index(db);
  } catch (error) { if (db.isOpen) db.close(); throw error; }
}

// What doktimoi 0.15.15 and earlier kept beside QMD's database: text copies of chunks and records, OCR results, the manifest.
const LEGACY_ENTRIES = ['chunks', 'records', 'ocr', 'manifest.json', 'dirty'];
const exists = file => fs.lstat(file).then(() => true, error => { if (error.code === 'ENOENT') return false; throw error; });

/** Tells whether a `.doktimoi` folder holds files of the index layout before this module. */
export async function hasLegacyFiles(cache) {
  for (const name of LEGACY_ENTRIES) if (await exists(path.join(cache, name))) return true;
  return false;
}

/**
 * Opens a folder's index for writing, first replacing an index of doktimoi 0.15.15 and earlier
 * (QMD's database beside chunk, record and OCR files). Semantic search stays on if it was; the
 * next sync rebuilds everything else from the sources, and embeddings are created again. Call it
 * holding the index lock.
 * shortcut: QMD's vectors live in sqlite-vec shadow tables and are not carried over; read them
 * from `vectors_vec_vector_chunks00` if re-embedding after the upgrade costs users too much.
 */
export async function openIndexReplacingLegacy(cache) {
  const file = path.join(cache, 'index.sqlite');
  let semantic = false;
  if (await exists(file)) {
    const db = openDatabase(file);
    let format;
    try { format = indexFormat(db); } finally { db.close(); }
    if (format.kind === 'legacy') {
      semantic = format.semantic;
      for (const name of ['index.sqlite', 'index.sqlite-wal', 'index.sqlite-shm']) await removeLegacy(path.join(cache, name));
    }
  }
  const index = openIndex(file);
  try {
    if (semantic) index.enableSemantic();
    for (const name of LEGACY_ENTRIES) await removeLegacy(path.join(cache, name));
    return index;
  } catch (error) { index.close(); throw error; }
}

/** Deletes a legacy file or folder, retrying while another process (such as an old server) briefly holds it. */
async function removeLegacy(target) {
  try { await fs.rm(target, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }); }
  catch (error) {
    throw new Error(`Cannot replace the index of an earlier doktimoi version (${error.code ?? error.message}: ${target}); its background search server may still hold it: run the stop command for this folder, then retry`, { cause: error });
  }
}

const hasTable = (db, name) => !!db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?").get(name);

/** Runs `work` in one IMMEDIATE transaction, so concurrent writers queue and a failure leaves nothing behind. */
function transaction(db, work) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = work();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    try { db.exec('ROLLBACK'); } catch { /* the failed statement already rolled it back */ }
    throw error;
  }
}

/** Flips every bit of a copy of `bytes`. */
function invert(bytes) {
  const out = Buffer.from(bytes);
  for (let i = 0; i < out.length; i++) out[i] = ~out[i];
  return out;
}

// Deflate keeps short incompressible text, often non-ASCII, as is in a stored block; flipping
// the bits keeps that text from matching a grep of the sources too.
const packBytes = bytes => invert(deflateRawSync(bytes));
const unpackBytes = data => inflateRawSync(invert(data));
const pack = text => packBytes(Buffer.from(text, 'utf8'));
const unpack = data => unpackBytes(data).toString('utf8');

class Index {
  #statements = new Map();
  #normalized;
  constructor(db) { this.db = db; this.#normalized = hasTable(db, 'chunk_norm'); }

  /** A cached prepared statement. */
  sql(text) {
    let statement = this.#statements.get(text);
    if (!statement) {
      statement = this.db.prepare(text);
      // FTS5 writes its segments under rowids above 2^53 and leaves them as the connection's last
      // insert rowid, which run() otherwise converts to a number and throws on; writes read no rows.
      if (statement.columns().length === 0) statement.setReadBigInts(true);
      this.#statements.set(text, statement);
    }
    return statement;
  }

  meta(key) { return this.sql('SELECT value FROM meta WHERE key = ?').get(key)?.value; }

  /** The manifest JSON text, or undefined before the first build. */
  manifest() {
    const value = this.meta('manifest');
    return value === undefined ? undefined : unpack(value);
  }

  /** The manifest with its revision, read in one transaction so they belong together. */
  snapshot() {
    this.db.exec('BEGIN');
    try { return { manifest: this.manifest(), revision: this.revision() }; }
    finally { this.db.exec('COMMIT'); }
  }

  /** Counts manifest writes, so a process notices that another one updated the index. */
  revision() { return Number(this.meta('revision') ?? 0); }

  /** When the manifest was last written, in ms since the epoch; undefined before the first build. */
  updated() { const value = this.meta('updated'); return value === undefined ? undefined : Number(value); }

  /** Names of the chunks that searches can return. */
  activeNames() { return new Set(this.sql('SELECT name FROM chunks WHERE active = 1').all().map(row => row.name)); }

  /** The text of an active chunk, as it was indexed; undefined when the chunk is not active. */
  body(name) {
    const row = this.sql('SELECT body FROM chunks WHERE name = ? AND active = 1').get(name);
    return row && unpack(row.body);
  }

  /** The texts of the active chunks among `names`. */
  bodies(names) {
    const bodies = new Map();
    for (let at = 0; at < names.length; at += 500) {
      const page = names.slice(at, at + 500);
      for (const row of this.db.prepare(`SELECT name, body FROM chunks WHERE active = 1 AND name IN (${page.map(() => '?').join(',')})`).all(...page)) {
        bodies.set(row.name, unpack(row.body));
      }
    }
    return bodies;
  }

  /**
   * Applies an index update in one transaction: indexes `writes` ({ id, body, lang } of new
   * chunks, `lang` the stem.mjs language of their normalized keys, if any; a chunk already active
   * with the same text and keys is left as it is), deactivates the `obsolete` chunk
   * names, stores and removes record files and writes the manifest. Fails, changing nothing,
   * unless exactly `expected` chunks end up active.
   *
   * Rows are never deleted: like QMD, a chunk that returns keeps its row ID, and IDs follow
   * insertion order, which decides the order of equal-scoring hits in anyTerm.
   * shortcut: inactive rows stay in the file as QMD kept them; prune them on build if index size matters.
   * @returns {number} the manifest revision after the update
   */
  update({ writes = [], obsolete = [], expected, manifest, records }) {
    const select = this.sql('SELECT id, hash, active FROM chunks WHERE name = ?');
    return transaction(this.db, () => {
      for (const { id: name, body, lang, source } of writes) {
        // QMD indexed the text as read back from a UTF-8 chunk file: lone surrogates become U+FFFD.
        const content = Buffer.from(body).toString('utf8');
        const digest = hash(content);
        const row = select.get(name);
        if (row?.active === 1 && row.hash === digest) { this.#normalize(row.id, content, digest, lang); this.#writePassages(row.id, content, source); continue; }
        let id = row?.id;
        if (row) {
          this.sql('UPDATE chunks SET hash = ?, body = ?, active = 1 WHERE id = ?').run(digest, pack(content), id);
          if (row.active === 1) this.sql('DELETE FROM chunks_fts WHERE rowid = ?').run(id);
        } else {
          id = Number(this.sql('INSERT INTO chunks (name, hash, body, active) VALUES (?, ?, ?, 1)').run(name, digest, pack(content)).lastInsertRowid);
        }
        this.sql('INSERT INTO chunks_fts (rowid, filepath, title, body) VALUES (?, ?, ?, ?)')
          .run(id, normalizeCjkForFTS(pathTerms(source) ?? `docs/${name}.md`), normalizeCjkForFTS(extractTitle(content, `${name}.md`)), normalizeCjkForFTS(withoutTableTags(content)));
        this.#normalize(id, content, digest, lang);
        this.#writePassages(id, content, source);
      }
      for (const name of obsolete) {
        const row = select.get(name);
        if (row?.active !== 1) continue;
        this.sql('UPDATE chunks SET active = 0 WHERE id = ?').run(row.id);
        this.sql('DELETE FROM chunks_fts WHERE rowid = ?').run(row.id);
        this.#normalize(row.id);
      }
      // Also those of chunks an earlier version, which knows no passages, removed in between.
      this.#removePassages('chunk IN (SELECT id FROM chunks WHERE active = 0)');
      if (expected !== undefined) {
        const active = this.sql('SELECT COUNT(*) AS n FROM chunks WHERE active = 1').get().n;
        if (active !== expected) throw new Error(`Index update left ${active} active chunks instead of ${expected}`);
      }
      for (const [digest, bytes] of records?.put ?? []) this.sql('INSERT OR REPLACE INTO records (hash, data) VALUES (?, ?)').run(digest, packBytes(bytes));
      for (const digest of records?.remove ?? []) this.sql('DELETE FROM records WHERE hash = ?').run(digest);
      if (manifest !== undefined) {
        const set = this.sql('INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)');
        set.run('manifest', pack(manifest));
        set.run('revision', this.revision() + 1);
        set.run('updated', Date.now());
      }
      return this.revision();
    });
  }

  /** Cuts a chunk's text to passages and indexes them in place of its earlier ones. Runs inside update's transaction. */
  #writePassages(id, content, source = '') {
    this.#removePassages('chunk = ?', id);
    const start = content.indexOf('\n\n'), heading = content.slice(2, start), lines = content.slice(start + 2).split('\n');
    for (const { first, last } of passagesOf(lines)) {
      const text = lines.slice(first, last + 1).join('\n');
      const { lastInsertRowid } = this.sql('INSERT INTO passages (chunk, first, last) VALUES (?, ?, ?)').run(id, first, last);
      this.sql('INSERT INTO passages_fts (rowid, path, heading, text) VALUES (?, ?, ?, ?)')
        .run(lastInsertRowid, ...[source, heading, text].map(normalizeCjkForFTS));
      this.sql('INSERT INTO pieces_fts (rowid, pieces) VALUES (?, ?)').run(lastInsertRowid, piecesOf(`${source} ${heading} ${text}`).join(' '));
    }
  }

  /** Removes the passages that a condition on the passages table selects. */
  #removePassages(condition, ...values) {
    for (const { id } of this.sql(`SELECT id FROM passages WHERE ${condition}`).all(...values)) {
      for (const table of ['passages_fts', 'pieces_fts']) this.sql(`DELETE FROM ${table} WHERE rowid = ?`).run(id);
      this.sql('DELETE FROM passages WHERE id = ?').run(id);
    }
  }

  /**
   * The passages holding any word or piece of a question, best first; equal scores keep index order.
   * `limit` -1 gives them all, for a caller that filters and stops by itself.
   *
   * Two BM25 scores count the same, one over the question's words and one over their pieces, each as
   * the share of what a passage holding every term could get. That makes scores comparable between
   * questions. The weight counts every occurrence of a word eight times, so the first one gives nearly
   * the whole score: in a text this short a second occurrence says little.
   * @returns {Iterable<{ chunk: string, first: number, last: number, score: number }>} chunk name,
   *   line indexes in its text and a score from 0 to 2
   */
  *passages(question, limit) {
    // Each term with short words as they are, and with their beginnings.
    const [own, begun] = [true, false].map(whole => typedWords(question).flatMap(word => passageTerms(word, whole)));
    const words = new Map(own.map((term, i) => [term, begun[i]])), pieces = [...new Set(piecesOf(question))];
    // An index opened for reading can still have the format of an earlier version.
    if (!words.size || !pieces.length || !hasTable(this.db, 'pieces_fts')) return;
    const all = this.sql('SELECT COUNT(*) AS n FROM passages').get().n;
    // FTS5's BM25 gives a term at most 2.2 times its rarity, which it computes like this. A term that no passage holds
    // counts too: without it a question about something else gets a full score for one stray word.
    const most = counts => 2.2 * counts.reduce((sum, n = 0) => sum + Math.max(1e-6, Math.log((all - n + 0.5) / (n + 0.5))), 0);
    const held = term => this.sql('SELECT COUNT(*) AS n FROM passages_fts WHERE passages_fts MATCH ?').get(term).n;
    // A short word that only its longer forms are found for ("job": "Jobs stop") is not a word the folder lacks.
    const wordMost = most([...words].map(([term, beginning]) => held(term) || held(beginning)));
    const pieceMost = most(pieces.map(piece => this.sql('SELECT doc AS n FROM pieces_list WHERE term = ?').get(piece)?.n));
    // The better of the two word scores counts. With beginnings alone "ram" is as common as "ramp" and says little, and
    // with both added up a short word weighs double.
    const byWords = 'SELECT rowid AS id, bm25(passages_fts, 8, 8, 8) AS score FROM passages_fts WHERE passages_fts MATCH ?';
    // shortcut: every match is scored, about 1 ms a question for 1,000 passages; leave out the pieces
    // that a fifth of the passages hold when folders of 100 MB of text are common.
    const ranked = this.sql(`WITH
        w AS MATERIALIZED (SELECT id, MIN(score) AS score FROM (${byWords} UNION ALL ${byWords}) GROUP BY id),
        p AS MATERIALIZED (SELECT rowid AS id, bm25(pieces_fts) AS score FROM pieces_fts WHERE pieces_fts MATCH ?)
      SELECT id, -SUM(share) AS score FROM (SELECT id, score / ? AS share FROM w UNION ALL SELECT id, score / ? FROM p)
      GROUP BY id ORDER BY score DESC, id LIMIT ?`);
    const place = this.sql('SELECT c.name AS chunk, p.first, p.last FROM passages p JOIN chunks c ON c.id = p.chunk WHERE p.id = ?');
    for (const { id, score } of ranked.iterate([...words.keys()].join(' OR '), [...words.values()].join(' OR '), pieces.map(piece => `"${piece}"`).join(' OR '), wordMost, pieceMost, limit)) yield { ...place.get(id), score };
  }

  /**
   * Ranks active chunks by BM25 for a query in QMD's lexical syntax (see buildFTS5Query): terms
   * ANDed as prefixes, quoted phrases. Equal scores go to the smaller chunk name, as QMD ordered
   * them by file path.
   * @returns {{ id: string }[]}
   */
  lexical(query, limit) {
    const match = buildFTS5Query(query);
    if (!match) return [];
    // MATERIALIZED keeps SQLite from folding the active filter into the MATCH scan.
    const run = expression => this.sql(`WITH matches AS MATERIALIZED (
        SELECT rowid, bm25(chunks_fts, ${FILEPATH_WEIGHT}, 4.0, 1.0) AS score FROM chunks_fts WHERE chunks_fts MATCH ?)
      SELECT c.name AS id FROM matches m JOIN chunks c ON c.id = m.rowid WHERE c.active = 1
      ORDER BY m.score, c.name LIMIT ?`).all(expression, limit).map(row => ({ id: row.id }));
    // The path only completes a match the text cannot make alone: a file named after the query
    // must never outrank a passage that holds every term.
    const content = run(`{title body} : (${match})`);
    return content.length ? content : run(match).map(row => ({ ...row, pathOnly: true }));
  }

  /**
   * Ranks active chunks holding any of the terms by BM25, so chunks with more and rarer terms come
   * first; a word is a prefix term and an identifier (terms.mjs) the phrase of its parts, written
   * by termMatch, so no term can inject FTS syntax. Equal scores keep row ID order, exactly as
   * Doktimoi's query on QMD's table returned them.
   * @returns {{ id: string }[]}
   */
  anyTerm(terms, limit) {
    const any = terms.map(termMatch).filter(Boolean).join(' OR ');
    if (!any) return [];
    // Content only: a path word matches every chunk of its file, which would crowd out the
    // passages that hold the other terms. The ANDed lexical query keeps the path.
    const match = `{title body} : (${any})`;
    return this.sql(`WITH matches AS (
        SELECT rowid, bm25(chunks_fts, ${FILEPATH_WEIGHT}, 4.0, 1.0) AS score FROM chunks_fts WHERE chunks_fts MATCH ? ORDER BY score, rowid LIMIT ?)
      SELECT c.name AS id FROM matches m JOIN chunks c ON c.id = m.rowid WHERE c.active = 1 ORDER BY m.score, c.id`)
      .all(match, limit).map(row => ({ id: row.id }));
  }

  /**
   * Names of the active chunks holding a query term as the lexical search matches it (a prefix of
   * a stemmed, case- and diacritic-folded word; CJK as a character phrase) or, for a single word,
   * as the normalized search matches it (any inflected form), for the document frequencies of
   * absence signals. Empty for a term the tokenizer drops.
   */
  termChunks(term) {
    const match = termMatch(term);
    const lexical = match ? this.sql(`WITH matches AS MATERIALIZED (SELECT rowid FROM chunks_fts WHERE chunks_fts MATCH ?)
      SELECT c.name AS id FROM matches m JOIN chunks c ON c.id = m.rowid WHERE c.active = 1`).all(match).map(row => row.id) : [];
    // A word that occurs only inflected is not absent: the normalized search finds it.
    const normalized = this.#normalizedTermChunks(term);
    return normalized.length ? [...new Set([...lexical, ...normalized])] : lexical;
  }

  /** Tells whether a query term occurs in some source path but in no chunk's text. */
  pathOnlyTerm(term) {
    const match = termMatch(term);
    if (!match) return false;
    const has = column => Boolean(this.sql(`SELECT 1 FROM chunks_fts f JOIN chunks c ON c.id = f.rowid
      WHERE chunks_fts MATCH ? AND c.active = 1 LIMIT 1`).get(`${column} : (${match})`));
    return has('filepath') && !has('{title body}') && !this.#normalizedTermChunks(term).length;
  }

  /** Tells whether an active chunk holds a query term as the lexical search matches it (see termChunks). */
  chunkHasTerm(name, term) {
    const match = termMatch(term);
    if (match && this.sql(`SELECT 1 FROM chunks_fts WHERE chunks_fts MATCH ?
      AND rowid = (SELECT id FROM chunks WHERE name = ? AND active = 1)`).get(match, name)) return true;
    const words = term.match(WORD) ?? [];
    if (words.length !== 1 || !this.#normalized) return false;
    const row = this.sql(`SELECT n.lang AS lang FROM chunk_norm n JOIN chunks c ON c.id = n.id WHERE c.name = ? AND c.active = 1`).get(name);
    const key = row?.lang && keyFunction(row.lang);
    return !!key && !!this.sql('SELECT 1 FROM chunks_norm WHERE chunks_norm MATCH ? AND rowid = (SELECT id FROM chunks WHERE name = ?)').get(`"${key(words[0])}"*`, name);
  }

  /**
   * Writes the normalized keys of a chunk in `lang` unless they are current, or removes them
   * (no `content`, or no key language). Runs inside update's transaction.
   */
  #normalize(id, content, digest, lang) {
    if (!this.#normalized) return;
    const key = content !== undefined && keyFunction(lang) ? lang : '';
    const tag = `${digest ?? ''}.${NORM_VERSION}`;
    const stored = this.sql('SELECT lang, hash FROM chunk_norm WHERE id = ?').get(id);
    if (content !== undefined && stored?.lang === key && stored.hash === tag) return;
    if (stored?.lang) this.sql('DELETE FROM chunks_norm WHERE rowid = ?').run(id);
    if (content === undefined) { if (stored) this.sql('DELETE FROM chunk_norm WHERE id = ?').run(id); return; }
    if (key) this.sql('INSERT INTO chunks_norm (rowid, body) VALUES (?, ?)').run(id, normalizeText(withoutTableTags(content), key));
    this.sql('INSERT OR REPLACE INTO chunk_norm (id, lang, hash) VALUES (?, ?, ?)').run(id, key, tag);
  }

  /**
   * Languages of active chunks with normalized keys that hold at least `minShare` of the active
   * chunks: a few misdetected chunks in an English folder must not turn on inflected search there.
   * Empty when the folder has none (e.g. English only).
   */
  normLanguages(minShare = NORM_MIN_SHARE) {
    if (!this.#normalized) return [];
    const rows = this.sql(`SELECT n.lang AS lang, COUNT(*) AS n FROM chunk_norm n JOIN chunks c ON c.id = n.id
      WHERE c.active = 1 GROUP BY n.lang ORDER BY n.lang`).all();
    const total = rows.reduce((sum, row) => sum + row.n, 0);
    return rows.filter(row => row.lang && row.n >= total * minShare).map(row => row.lang);
  }

  /** Runs a MATCH per key language on the normalized index and merges the hits by BM25 score. */
  #normalizedMatches(build, limit, minShare = NORM_MIN_SHARE) {
    const rows = [];
    for (const lang of this.normLanguages(minShare)) {
      const match = build(keyFunction(lang));
      if (!match) continue;
      rows.push(...this.sql(`WITH matches AS MATERIALIZED (
          SELECT rowid, bm25(chunks_norm) AS score FROM chunks_norm WHERE chunks_norm MATCH ?)
        SELECT c.name AS id, m.score AS score FROM matches m JOIN chunk_norm n ON n.id = m.rowid AND n.lang = ?
        JOIN chunks c ON c.id = m.rowid WHERE c.active = 1 ORDER BY m.score, c.name LIMIT ?`).all(match, lang, limit));
    }
    const seen = new Set();
    return rows.sort((a, b) => a.score - b.score || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
      .filter(row => !seen.has(row.id) && seen.add(row.id)).slice(0, limit).map(row => ({ id: row.id }));
  }

  /**
   * Ranks active chunks by BM25 on their normalized keys for a query in the lexical syntax, every
   * word reduced to its key in each language of the folder (see buildNormalizedQuery), so that
   * `tarjous kauppa` finds "tarjouksen kaupan". Empty without normalized chunks.
   * @returns {{ id: string }[]}
   */
  normalized(query, limit) { return this.#normalizedMatches(key => buildNormalizedQuery(query, key), limit); }

  /**
   * Like anyTerm on the normalized keys: chunks holding any of the terms in some inflected form.
   * An identifier stays the phrase of its parts' keys, as in anyTerm.
   */
  normalizedAnyTerm(terms, limit) {
    return this.#normalizedMatches(key => {
      const items = [...new Set(terms.flatMap(term => {
        const keys = (term.match(WORD) ?? []).map(key);
        return isIdentifier(term) ? [`"${keys.join(' ')}"`] : keys.map(item => `"${item}"*`);
      }))].filter(item => item !== '""');
      return items.length ? items.join(' OR ') : null;
    }, limit);
  }

  /** Names of active chunks holding a single query word in some inflected form (normalized keys). */
  #normalizedTermChunks(term) {
    const words = term.match(WORD) ?? [];
    if (words.length !== 1) return [];
    // Every language counts here, however rare: absence is claimed only when no form is found.
    return this.#normalizedMatches(key => `"${key(words[0])}"*`, 1e9, 0).map(row => row.id);
  }

  recordHashes() { return new Set(this.sql('SELECT hash FROM records').all().map(row => row.hash)); }

  /** The bytes of a stored record file, or undefined. */
  record(digest) {
    const row = this.sql('SELECT data FROM records WHERE hash = ?').get(digest);
    return row && unpackBytes(row.data);
  }

  /** A cached OCR result by `<image hash>-<languages>`, or undefined. */
  ocr(key) {
    const row = this.sql('SELECT data FROM ocr WHERE key = ?').get(key);
    return row && unpack(row.data);
  }

  /** Stores OCR results ([key, JSON text] pairs) in one transaction. */
  putOcr(entries) {
    transaction(this.db, () => { for (const [key, text] of entries) this.sql('INSERT OR REPLACE INTO ocr (key, data) VALUES (?, ?)').run(key, pack(text)); });
  }

  ocrKeys() { return this.sql('SELECT key FROM ocr').all().map(row => row.key); }

  removeOcr(keys) { transaction(this.db, () => { for (const key of keys) this.sql('DELETE FROM ocr WHERE key = ?').run(key); }); }

  /** Tells whether semantic search is on: embed stored vectors and disable-semantic has not removed them. */
  semantic() { return this.meta('semantic') !== undefined; }

  /** Turns semantic search on, so that searches and syncs keep its vectors current, also before any vector exists. */
  enableSemantic() { this.sql("INSERT OR IGNORE INTO meta (key, value) VALUES ('semantic', 1)").run(); }

  /** Removes every vector and turns semantic search off; the keyword index stays as it is. */
  disableSemantic() {
    transaction(this.db, () => {
      this.sql('DELETE FROM vectors').run();
      this.sql("DELETE FROM meta WHERE key = 'semantic'").run();
    });
  }

  /** Counts active chunk texts without a complete set of vectors from `model` with `fingerprint`. */
  pendingEmbeddings(model, fingerprint) {
    return this.sql(`SELECT COUNT(DISTINCT c.hash) AS n FROM chunks c
      LEFT JOIN (SELECT hash, COUNT(*) AS count, MAX(total) AS expected FROM vectors WHERE model = ? AND fingerprint = ? GROUP BY hash) v ON v.hash = c.hash
      WHERE c.active = 1 AND (v.hash IS NULL OR v.count < v.expected)`).get(model, fingerprint).n;
  }

  /**
   * Lists the active chunk texts to embed, by text hash, in chunk name order, as QMD did by path.
   * @returns {{ hash: string, name: string }[]}
   */
  pendingDocuments(model, fingerprint) {
    return this.sql(`SELECT c.hash AS hash, MIN(c.name) AS name FROM chunks c
      LEFT JOIN (SELECT hash, COUNT(*) AS count, MAX(total) AS expected FROM vectors WHERE model = ? AND fingerprint = ? GROUP BY hash) v ON v.hash = c.hash
      WHERE c.active = 1 AND (v.hash IS NULL OR v.count < v.expected)
      GROUP BY c.hash ORDER BY MIN(c.name)`).all(model, fingerprint).map(row => ({ hash: row.hash, name: row.name }));
  }

  /** The text stored under a chunk text hash, or undefined. */
  bodyByHash(digest) {
    const row = this.sql('SELECT body FROM chunks WHERE hash = ? LIMIT 1').get(digest);
    return row && unpack(row.body);
  }

  /** Stores vectors (`embedding` a Float32Array) in one transaction and turns semantic search on. */
  putVectors(rows) {
    transaction(this.db, () => {
      for (const { hash: digest, seq, pos, total, model, fingerprint, embedding } of rows) {
        this.sql('INSERT OR REPLACE INTO vectors (hash, seq, pos, total, model, fingerprint, embedding) VALUES (?, ?, ?, ?, ?, ?, ?)')
          .run(digest, seq, pos, total, model, fingerprint, Buffer.from(embedding.buffer, embedding.byteOffset, embedding.byteLength));
      }
      if (rows.length) this.enableSemantic();
    });
  }

  /** Deletes the vectors of a text whose stored parts do not match its expected count, so it is embedded again. */
  removeIncompleteVectors(digest, model, expected) {
    // An earlier version may have cut the text into more parts than this one.
    this.sql('DELETE FROM vectors WHERE hash = ? AND seq >= ?').run(digest, expected);
    const count = this.sql('SELECT COUNT(*) AS n FROM vectors WHERE hash = ? AND model = ?').get(digest, model).n;
    if (count === 0 || count === expected) return 0;
    this.sql('DELETE FROM vectors WHERE hash = ? AND model = ?').run(digest, model);
    return count;
  }

  /** Changes whenever this connection or another one changed the database. */
  version() { return `${this.sql('PRAGMA data_version').get().data_version}.${this.sql('SELECT total_changes() AS n').get().n}`; }

  /**
   * Iterates the vectors of active chunks from `model` with `fingerprint`, in index order: chunk
   * name, part position and embedding.
   * @returns {Iterable<{ id: string, pos: number, embedding: Float32Array }>}
   */
  *vectors(model, fingerprint) {
    for (const row of this.sql(`SELECT c.name AS id, v.pos AS pos, v.embedding AS embedding FROM chunks c
      JOIN vectors v ON v.hash = c.hash WHERE c.active = 1 AND v.model = ? AND v.fingerprint = ? ORDER BY c.id, v.seq`).iterate(model, fingerprint)) {
      const bytes = row.embedding;
      yield { id: row.id, pos: row.pos, embedding: new Float32Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)) };
    }
  }

  /**
   * Counts active chunks whose text lacks a complete set of vectors from any model.
   * @param {(model: string) => string} fingerprint of a model's vectors in this version; a search ignores all others
   */
  unembedded(fingerprint) {
    const usable = this.sql('SELECT DISTINCT model, fingerprint FROM vectors').all().filter(row => row.fingerprint === fingerprint(row.model)).map(row => row.fingerprint);
    return this.sql(`SELECT COUNT(*) AS n FROM chunks c WHERE c.active = 1 AND NOT EXISTS (
      SELECT 1 FROM vectors v WHERE v.hash = c.hash AND v.fingerprint IN (${usable.map(() => '?')}) GROUP BY v.hash HAVING COUNT(*) >= MAX(v.total))`).get(...usable).n;
  }

  close() { if (this.db.isOpen) this.db.close(); }
}

const CJK_CHAR = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u;
const CJK_RUN = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]+/gu;
const TABLE_TAG = /<\/?(?:table|thead|tbody|tfoot|tr|td|th|b|i)\b[^>]*>/gi;
const TABLE_TAG_LINE = /^[ \t]*<\/?(?:table|thead|tbody|tfoot|tr|td|th)\b.*$/gim;
// A run of characters FTS5's unicode61 tokenizer splits on; ' and _ stay so that both sides split them alike.
const SEPARATOR_RUN = /[^\p{L}\p{N}'_]+/u;

/**
 * Removes the table tags of raw HTML lines from the text that is indexed for search, so an HTML
 * table in Markdown ranks like the same table written with pipes instead of being penalised for
 * the length its tags add. The stored chunk keeps the tags.
 * Example: "<td>36,71 senttiä</td>" becomes " 36,71 senttiä ".
 */
export function withoutTableTags(text) {
  return text.replace(TABLE_TAG_LINE, line => line.replace(TABLE_TAG, ' '));
}

/**
 * Spaces out every CJK character, which unicode61 does not segment, so that a CJK query can
 * match as a phrase of single characters while other text keeps the default tokenizer.
 * @example normalizeCjkForFTS('a日本b') // 'a 日 本 b'
 */
export function normalizeCjkForFTS(text) {
  return text.replace(CJK_RUN, run => ` ${Array.from(run).join(' ')} `);
}

const WORD_PART = /[\p{L}\p{N}]+/gu;
const MARK = /[\u0300-\u036f]/g;

/**
 * The words of a question as typed, lowercased and without the punctuation around them; text
 * written without spaces stands apart from the words beside it.
 * @example typedWords('Is `fs.exists` (S-10) set?') // ['is', 'fs.exists', 's-10', 'set']
 */
const typedWords = question => question.normalize('NFC').toLowerCase().replace(MARK, '').replace(CJK_RUN, ' $& ').split(/\s+/)
  .map(word => word.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '')).filter(Boolean);

/**
 * The FTS5 terms of one typed word: a word of three or more letters by its beginning, so that
 * inflected forms match in any language; an identifier as its parts and as their sequence; text
 * written without spaces as pairs of characters.
 * @example passageTerms('policies') // ['"polic"*']
 * @example passageTerms('job') // ['"job"*']
 * @example passageTerms('job', true) // ['"job"'], a short word as it is
 * @example passageTerms('fs.exists') // ['"fs"', '"exis"*', '"fs exists"']
 */
function passageTerms(word, whole = false) {
  if (CJK_CHAR.test(word)) {
    const chars = [...word];
    return chars.length > 1 ? chars.slice(1).map((char, i) => `"${chars[i]} ${char}"`) : [`"${word}"`];
  }
  const parts = word.match(WORD_PART);
  // One or two letters begin too many words, and "S-10" is another name than "S-100".
  const term = part => part.length < (whole ? 5 : 3) || /\p{N}/u.test(part) ? `"${part}"` : `"${part.length > 4 ? part.slice(0, Math.max(4, part.length - 3)) : part}"*`;
  return parts.length > 1 ? [...parts.filter(part => part.length > 1).map(term), `"${parts.join(' ')}"`] : [term(word)];
}

// More of one passage is a line of data, not of words.
const PIECED = 100000;

/**
 * The four-letter pieces of a text's words, shorter words whole, without case and marks. Inflected,
 * compound and misspelt words share most of them with the word meant, in any language (McNamee and
 * Mayfield, Character n-gram tokenization, 2004).
 * @example piecesOf('Refund fees') // ['refu', 'efun', 'fund', 'fees']
 */
function piecesOf(text) {
  const plain = text.slice(0, PIECED).normalize('NFD').replace(MARK, '').normalize('NFC').toLowerCase();
  return (plain.match(WORD_PART) ?? []).flatMap(word => {
    const letters = [...word];
    return letters.length > 4 ? letters.slice(3).map((_, i) => letters.slice(i, i + 4).join('')) : [word];
  });
}

const sanitizeTerm = term => term.replace(/[^\p{L}\p{N}'_]/gu, '').toLowerCase();

/**
 * Splits a query term where the tokenizer split the indexed text and sanitizes each part; a term
 * of punctuation only yields nothing, also of the _ and ' that parts keep: FTS5 finds no word in
 * them, and ANDed with other terms that matches nothing.
 * @example splitCompoundTerm('PIO-1384') // ['pio', '1384']
 */
const splitCompoundTerm = term => /[\p{L}\p{N}]/u.test(term) ? term.split(SEPARATOR_RUN).map(sanitizeTerm).filter(Boolean) : [];

const sanitizePhrase = phrase => normalizeCjkForFTS(phrase).split(/\s+/).flatMap(splitCompoundTerm).join(' ');

/**
 * The FTS5 expression of one query term as buildFTS5Query writes it: a prefix term, or a phrase
 * when the tokenizer splits it; null when nothing searchable is left.
 * @example termMatch('Kubernetes') // '"kubernetes"*'
 */
export function termMatch(term) {
  if (CJK_CHAR.test(term)) { const phrase = sanitizePhrase(term); return phrase ? `"${phrase}"` : null; }
  const parts = splitCompoundTerm(term);
  if (!parts.length) return null;
  return parts.length > 1 ? `"${parts.join(' ')}"` : `"${parts[0]}"*`;
}

/**
 * Translates a lexical query to FTS5: plain terms become prefix terms, terms holding a separator
 * and quoted text become phrases, CJK becomes a character phrase, and all are ANDed. A leading
 * `-` is punctuation, so a command-line flag is searched as its name. Returns null without a term.
 * @example buildFTS5Query('rolling "update strategy"') // '"rolling"* AND "update strategy"'
 * @example buildFTS5Query('multi-agent --dry-run -v') // '"multi agent" AND "dry run" AND "v"*'
 */
export function buildFTS5Query(query) {
  const terms = parseQuery(query).map(({ quoted, text }) => {
    if (!quoted) return termMatch(text);
    const phrase = sanitizePhrase(text);
    return phrase && `"${phrase}"`;
  });
  return terms.filter(Boolean).join(' AND ') || null;
}

/**
 * Splits a lexical query, its letters composed, into quoted phrases (trimmed) and whitespace-separated words.
 * @example parseQuery('a "b c"') // [{ quoted: false, text: 'a' }, { quoted: true, text: 'b c' }]
 */
function parseQuery(query) {
  return [...composed(query).matchAll(/"([^"]*)"?|[^\s"]+/g)].map(([text, phrase]) => (
    phrase === undefined ? { quoted: false, text } : { quoted: true, text: phrase.trim() }));
}

/**
 * Translates a lexical query to FTS5 on the normalized index: every word becomes its key from
 * `key` (see stem.mjs), a single word a prefix term and several words (quoted or joined by a
 * separator) a phrase. CJK text has no key and is left out.
 * @example buildNormalizedQuery('kaupan "uudet tarjoukset"', keyFunction('fi')) // '"kaup"* AND "ude tarjous"'
 */
export function buildNormalizedQuery(query, key) {
  const terms = [];
  for (const { quoted, text } of parseQuery(query)) {
    if (CJK_CHAR.test(text)) continue;
    const keys = (text.normalize('NFC').match(WORD) ?? []).map(key);
    if (!keys.length) continue;
    terms.push(quoted || keys.length > 1 ? `"${keys.join(' ')}"` : `"${keys[0]}"*`);
  }
  return terms.join(' AND ') || null;
}

/**
 * The title QMD indexed for a Markdown chunk file: its first `#` or `##` heading, the next `##`
 * heading after a "Notes" title, else the file name without extension.
 * @example extractTitle('# Pods > Lifecycle\n\nText', 'abc.md') // 'Pods > Lifecycle'
 */
export function extractTitle(content, filename) {
  return markdownTitle(content) || filename.replace(/\.[^.]+$/, '').split('/').pop() || filename;
}

function markdownTitle(content) {
  const match = content.match(/^##?\s+(.+)$/m);
  if (!match) return null;
  const title = (match[1] ?? '').trim();
  if (title === '\u{1F4DD} Notes' || title === 'Notes') {
    const next = content.match(/^##\s+(.+)$/m);
    if (next?.[1]) return next[1].trim();
  }
  return title;
}

/**
 * The 1-based number of the first line holding the most query terms (case-insensitive substring
 * matches of the whitespace-separated terms), as QMD's extractSnippet chose its line.
 * @example snippetLine('a\nb pods\npods node', 'pods node') // 3
 */
export function snippetLine(body, query) {
  const terms = query.toLowerCase().split(/\s+/).filter(term => term.length > 0);
  let best = 0, bestScore = -1;
  body.split('\n').forEach((line, index) => {
    const lower = line.toLowerCase();
    const score = terms.reduce((sum, term) => sum + (lower.includes(term) ? 1 : 0), 0);
    if (score > bestScore) { bestScore = score; best = index; }
  });
  return best + 1;
}
