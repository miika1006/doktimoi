/**
 * Optional semantic search: embeds chunk texts with a local GGUF model through node-llama-cpp,
 * stores the vectors in the folder's index database and ranks short pieces of the chunks by
 * cosine similarity to an embedded query. It is a separate package because its runtime is large:
 * install it with `doktimoi install semantic` only after the user agrees to semantic search.
 *
 * The default model, its cache and the prompt formats are those of QMD 2.9.0, which embedded the
 * folders of Doktimoi 0.15.15 and earlier, so a downloaded model is not downloaded again.
 */
import { createHash } from 'node:crypto';
import { accessSync, closeSync, constants, mkdirSync, openSync, readSync, statSync, unlinkSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { missingPackages, resolvePackage } from '../scripts/dependencies.mjs';
import { checkReachable } from '../scripts/network.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
// QMD's default; folders embedded by earlier doktimoi versions reuse the downloaded file.
export const DEFAULT_MODEL = 'hf:ggml-org/embeddinggemma-300M-GGUF/embeddinggemma-300M-Q8_0.gguf';
// The length of an embedded piece, about 150 tokens. In replays of recorded questions pieces of
// 900 tokens found fewer needed places than keyword search and these found more: a long piece
// blurs the one sentence that answers (docs/meaning-search-plan.md).
const PIECE_CHARS = 600;
const DOCS_PER_BATCH = 64;
const CHUNKS_PER_CALL = 32;
const RETRY_AFTER_SUCCESSES = 64;
const MAX_ATTEMPTS = 3;
const QUERY_CACHE_SIZE = 200;
export const DEFAULT_MAX_DURATION_MS = 30 * 60 * 1000;
const DEFAULT_IDLE_MS = 5 * 60 * 1000;
const NO_VECTOR = 'The embedding model returned no vector; check model/GPU availability';

/** Tells whether this package's dependencies are installed, without loading them. */
export function installed() { return !missingPackages(here).length; }

/** The command that installs this package; run it only with the user's consent. */
export const installCommand = () => `node "${path.join(here, '..', 'scripts', 'doktimoi.mjs')}" install semantic`;

/** The embedding model URI or path: QMD_EMBED_MODEL, as QMD read it, or the default. */
export const modelUri = (env = process.env) => env.QMD_EMBED_MODEL || DEFAULT_MODEL;

/** QMD's model cache, so a model downloaded with an earlier doktimoi is not downloaded again. */
export const modelCacheDir = (env = process.env) => path.join(env.XDG_CACHE_HOME || path.join(os.homedir(), '.cache'), 'qmd', 'models');

const isQwen = uri => ['qwen', 'embed'].every(word => uri.toLowerCase().includes(word));

/**
 * The text embedded for a search query: Qwen embedding models take an instruction, others
 * (embeddinggemma, nomic) a task prefix.
 * @example formatQuery('pod limits', DEFAULT_MODEL) // 'task: search result | query: pod limits'
 */
export function formatQuery(query, uri) {
  return isQwen(uri) ? `Instruct: Retrieve relevant documents for the given query\nQuery: ${query}` : `task: search result | query: ${query}`;
}

/**
 * The text embedded for a chunk piece and its title.
 * @example formatDocument('Body', 'Pods', DEFAULT_MODEL) // 'title: Pods | text: Body'
 */
export function formatDocument(text, title, uri) {
  if (isQwen(uri)) return title ? `${title}\n${text}` : text;
  return `title: ${title || 'none'} | text: ${text}`;
}

/**
 * Identifies what makes stored vectors comparable: the model, both prompt formats and the
 * piece size. Vectors with another fingerprint count as missing and are embedded again.
 */
export function fingerprint(uri) {
  const significant = [
    `model:${uri}`,
    `query:${formatQuery('__qmd_embedding_query_probe__', uri)}`,
    `doc:${formatDocument('__qmd_embedding_document_probe__', '__qmd_embedding_title_probe__', uri)}`,
    `piece_chars:${PIECE_CHARS}`,
  ].join('\n');
  return createHash('sha256').update(significant).digest('hex').slice(0, 6);
}

/**
 * Opens semantic search for one folder's index. The model loads on first use and its
 * contexts unload after `idleMs` without calls.
 * @param {{ embedder?: object, idleMs?: number }} [options] `embedder`: a stand-in for the
 *   model with `model`, `embed`, `embedBatch`, `loaded` and `close` (tests use a deterministic one)
 */
export function createEngine({ embedder, idleMs = DEFAULT_IDLE_MS } = {}) {
  const model = embedder?.model ?? modelUri();
  const print = fingerprint(model);
  let backend = embedder ?? null;
  const load = () => (backend ??= llamaEmbedder(model, { idleMs }));
  // A damaged model file or a faulty graphics driver answers with NaN: every text counted as embedded, and nothing was near a query.
  const usable = vector => vector?.every(Number.isFinite) ? vector : null;
  const embedText = async text => usable(await load().embed(text));
  const embedTexts = async texts => (await load().embedBatch(texts)).map(usable);
  const queries = new Map();

  /**
   * Embeds a query, remembering recent ones: agents often repeat a query, and a search
   * expanding its candidate list embeds the same query again.
   */
  function embedQuery(text, embed = () => embedText(text)) {
    const cached = queries.get(text);
    if (cached) { queries.delete(text); queries.set(text, cached); return cached; }
    const result = embed();
    queries.set(text, result);
    // A failed embedding must not stay cached.
    result.then(vector => { if (!vector) queries.delete(text); }, () => queries.delete(text));
    if (queries.size > QUERY_CACHE_SIZE) queries.delete(queries.keys().next().value);
    return result;
  }

  /** Embeds texts that nearest will be asked for soon, all at once, which is faster than one by one. */
  async function embedQueries(texts) {
    const fresh = [...new Set(texts.map(text => formatQuery(text, model)))].filter(text => !queries.has(text));
    if (fresh.length < 2) return;
    const vectors = embedTexts(fresh);
    await Promise.allSettled(fresh.map((text, i) => embedQuery(text, async () => (await vectors)[i])));
  }

  let stored = {}, counted = {};
  /**
   * The folder's vectors in memory, each of length 1, read again only after the database changed.
   * shortcut: about 3 KB a piece, 30 MB for a million tokens of documents, and 1.5 ms of scanning
   * per question for 1,000 pieces; use sqlite-vec when folders pass ten million tokens.
   */
  function vectors(index) {
    const version = index.version();
    if (stored.version !== version) {
      const rows = [];
      for (const { id, pos, embedding } of index.vectors(model, print)) rows.push({ id, pos, vector: unit(embedding) });
      stored = { version, rows };
    }
    return stored.rows;
  }

  /**
   * The stored pieces nearest in meaning to a text, by cosine similarity, nearest first; equal ones
   * keep the order of the index.
   * @param {(piece: { id: string }) => boolean} [wanted] leaves out the pieces it rejects
   * @returns {Promise<{ id: string, pos: number, score: number }[]>} `pos` is the piece's first line in its chunk
   */
  async function nearest(index, text, limit, wanted) {
    const embedded = await embedQuery(formatQuery(text, model));
    if (!embedded) throw new Error(NO_VECTOR);
    const query = unit(embedded);
    const rows = wanted ? vectors(index).filter(wanted) : vectors(index);
    const scores = new Float32Array(rows.length);
    for (const [at, { vector }] of rows.entries()) {
      let score = 0;
      for (let i = 0; i < query.length; i++) score += query[i] * vector[i];
      scores[at] = score;
    }
    // Sorting the plain numbers first keeps a large folder from sorting an object per piece.
    const least = scores.toSorted().at(-limit) ?? -Infinity;
    const found = [];
    for (const [at, score] of scores.entries()) if (score >= least) found.push({ id: rows[at].id, pos: rows[at].pos, score });
    return found.sort((a, b) => b.score - a.score).slice(0, limit);
  }

  return {
    model,
    fingerprint: print,
    /** Counts the active chunk texts that lack a complete set of vectors from this model. */
    pending(index) {
      const version = index.version();
      if (counted.version !== version) counted = { version, count: index.pendingEmbeddings(model, print) };
      return counted.count;
    },
    embedPending: (index, options) => embedPending(index, { embed: embedText, embedBatch: embedTexts }, model, print, options),
    embedQueries,
    nearest,
    /**
     * Ranks active chunks by their piece nearest to the query.
     * @returns {Promise<{ id: string }[]>}
     */
    async search(index, query, limit) {
      const found = await nearest(index, query, Infinity);
      return [...new Set(found.map(piece => piece.id))].slice(0, limit).map(id => ({ id }));
    },
    /** Downloads the model unless it is on this computer. Only for `embed`, which the user agreed to. */
    async fetchModel() { await load().fetchModel?.(); },
    /** Loads the model and its contexts so the next search does not wait for them. */
    async warm() { await embedQuery(formatQuery('warm', model)); },
    loaded: () => !!backend?.loaded(),
    async close() { await backend?.close(); },
  };
}

/** Scales a vector to length 1, so that the dot product of two is their cosine similarity. */
function unit(vector) {
  const length = Math.sqrt(vector.reduce((sum, value) => sum + value * value, 0)) || 1;
  return vector.map(value => value / length);
}

/**
 * Embeds the active chunk texts that lack vectors from this model, in batches of 64 texts,
 * storing each call's vectors in one transaction so an interrupted run keeps its progress.
 * Failed pieces are retried up to three times; a text left with only some of its pieces
 * loses them, so it counts as pending until a later run completes it.
 * @param {{ maxDurationMs?: number, titleOf?: (name: string) => string }} [options] `maxDurationMs`:
 *   0 for no limit; the default stops after 30 minutes; `titleOf`: what a chunk is about, such as
 *   its headings, embedded with each of its pieces
 * @returns {Promise<{ docsProcessed: number, chunksEmbedded: number, errors: number, durationMs: number, nothingToDo: boolean }>}
 */
async function embedPending(index, backend, model, print, { maxDurationMs = DEFAULT_MAX_DURATION_MS, titleOf = () => '' } = {}) {
  const started = Date.now();
  const docs = index.pendingDocuments(model, print);
  if (!docs.length) return { docsProcessed: 0, chunksEmbedded: 0, errors: 0, durationMs: 0, nothingToDo: true };
  const expired = () => maxDurationMs > 0 && Date.now() - started > maxDurationMs;
  const failed = new Map();
  let embedded = 0, sinceRetry = 0;
  const keyOf = piece => `${piece.hash}:${piece.seq}`;
  const fail = piece => {
    const attempts = (failed.get(keyOf(piece))?.attempts ?? 0) + 1;
    failed.set(keyOf(piece), { piece, attempts, retryable: attempts < MAX_ATTEMPTS });
  };
  const rowOf = (piece, embedding) => ({ hash: piece.hash, seq: piece.seq, pos: piece.pos, total: piece.total, model, fingerprint: print, embedding });
  const stored = pieces => { for (const piece of pieces) { embedded++; sinceRetry++; failed.delete(keyOf(piece)); } };
  async function embedOne(piece) {
    const vector = await backend.embed(formatDocument(piece.text, piece.title, model)).catch(() => null);
    if (!vector) return fail(piece);
    index.putVectors([rowOf(piece, vector)]);
    stored([piece]);
  }
  const retryable = () => [...failed.values()].filter(failure => failure.retryable);
  // Retries failures once enough other pieces succeeded, and at the end of a batch until each recovers or runs out of attempts.
  async function retry(force = false) {
    if (expired() || (!force && sinceRetry < RETRY_AFTER_SUCCESSES) || !retryable().length) return;
    sinceRetry = 0;
    do {
      for (const { piece } of retryable()) await embedOne(piece);
    } while (force && !expired() && retryable().length);
  }
  let probed = false;
  for (let at = 0; at < docs.length && !expired(); at += DOCS_PER_BATCH) {
    const pieces = [], expected = new Map();
    for (const doc of docs.slice(at, at + DOCS_PER_BATCH)) {
      const body = index.bodyByHash(doc.hash) ?? '';
      const title = titleOf(doc.name);
      const parts = piecesOf(body.slice(body.indexOf('\n\n') + 2));
      parts.forEach((part, seq) => pieces.push({ hash: doc.hash, title, text: part.text, seq, pos: part.from, total: parts.length }));
      expected.set(doc.hash, parts.length);
    }
    // A model that cannot embed the run's first piece is broken: fail with the reason rather than record every piece as an error.
    if (pieces.length && !probed) {
      if (!await backend.embed(formatDocument(pieces[0].text, pieces[0].title, model))) throw new Error(NO_VECTOR);
      probed = true;
    }
    for (let start = 0; start < pieces.length; start += CHUNKS_PER_CALL) {
      const rest = pieces.slice(start);
      const tried = embedded + failed.size;
      // Stop when the time is up or most pieces fail (a broken model or GPU), leaving the rest pending.
      if (expired() || (tried >= CHUNKS_PER_CALL && failed.size > tried * 0.8)) { rest.forEach(fail); break; }
      const group = pieces.slice(start, start + CHUNKS_PER_CALL);
      const vectors = await backend.embedBatch(group.map(piece => formatDocument(piece.text, piece.title, model))).catch(() => null);
      if (vectors) {
        const done = group.filter((_, i) => vectors[i]);
        index.putVectors(done.map(piece => rowOf(piece, vectors[group.indexOf(piece)])));
        stored(done);
        group.filter((_, i) => !vectors[i]).forEach(fail);
        await retry();
      } else {
        for (const piece of group) { await embedOne(piece); await retry(); }
      }
    }
    await retry(true);
    for (const [hash, total] of expected) embedded = Math.max(0, embedded - index.removeIncompleteVectors(hash, model, total));
  }
  return { docsProcessed: docs.length, chunksEmbedded: embedded, errors: failed.size, durationMs: Date.now() - started, nothingToDo: false };
}

// Parts of a line too long for one piece, cut at spaces; text without spaces, such as Chinese, anywhere.
const LINE_PARTS = new RegExp(`.{1,${PIECE_CHARS}}(?:\\s|$)|\\S{${PIECE_CHARS}}`, 'gu');
// A picture stored inside a document as base64 is not text.
const ENCODED = /[A-Za-z0-9+/=]{200,}/g;

/**
 * Cuts a chunk's text into the pieces that are embedded: whole lines, together about 600
 * characters, ending at a blank line when one is in the second half. The parts of a longer line
 * all name that line, because an answer shows whole lines. Never returns an empty list, so a
 * chunk without words still counts as embedded.
 * @returns {{ from: number, to: number, text: string }[]} the first and last line of each piece, from 0
 * @example piecesOf('Ferries run daily.\n\nBikes are free.') // [{ from: 0, to: 2, text: 'Ferries run daily.\n\nBikes are free.' }]
 */
export function piecesOf(text) {
  const lines = text.replace(ENCODED, '').split('\n'), pieces = [];
  const blank = line => !lines[line].trim();
  for (let from = 0; from < lines.length;) {
    if (blank(from)) { from++; continue; }
    let to = from, length = lines[from].length, pause;
    while (to + 1 < lines.length && length + lines[to + 1].length < PIECE_CHARS) {
      length += lines[++to].length + 1;
      if (length > PIECE_CHARS / 2 && blank(to)) pause = to;
    }
    if (pause && to + 1 < lines.length) to = pause;
    const next = to + 1;
    while (blank(to)) to--;
    const content = lines.slice(from, to + 1).join('\n');
    for (const part of content.length > PIECE_CHARS ? content.match(LINE_PARTS) : [content]) pieces.push({ from, to, text: part });
    from = next;
  }
  return pieces.length ? pieces : [{ from: 0, to: 0, text: '' }];
}

/**
 * Finds the model's file on this computer. Only `embed`, which the user agreed to, passes `download` to fetch a missing
 * one: a session start, a search or the unread list must never fetch hundreds of megabytes.
 * An unreachable model host fails within seconds: node-llama-cpp keeps retrying a blocked Hugging Face connection and
 * ignores its abort signal until a download starts.
 * shortcut: checks reachability only; a download that stalls after starting still waits on
 * node-llama-cpp's own retries, upgrade if users report hangs mid-download.
 * @param {(uri: string, options: object) => Promise<string>} resolve node-llama-cpp's resolveModelFile
 */
export async function modelFile(uri, resolve, { directory = modelCacheDir(), download = false } = {}) {
  // An address has a scheme, which is longer than a Windows drive letter; anything else is a file of the user's own.
  const address = /^(?:[a-z]{2,}:|hf\.co\/)/i.test(uri);
  let file;
  try { file = await resolve(uri, { directory, download: false, cli: false }); }
  catch (missing) {
    if (!address) throw missing;
    if (!download) throw new Error("The embedding model is not on this computer. With the user's consent, run embed to download it; keyword search keeps working", { cause: missing });
    const hf = /^hf:([^/]+)\/([^/]+)\/(.+)$/.exec(uri);
    if (hf) {
      try { await checkReachable(`https://huggingface.co/${hf[1]}/${hf[2]}/resolve/main/${hf[3]}`); }
      catch (error) {
        throw new Error(`Cannot download the semantic search model: ${error.message}. Allow huggingface.co and its file hosts, or run embed where they are reachable; keyword search keeps working`, { cause: error });
      }
    }
    mkdirSync(directory, { recursive: true });
    file = await resolve(uri, { directory, cli: false });
  }
  checkGguf(file, uri, address);
  return file;
}

/**
 * Runs `work` with process.stdout writes sent to stderr: node-llama-cpp's native build and
 * probe paths print to stdout, which carries the CLI's results.
 */
async function quietStdout(work) {
  if (quiet.depth++ === 0) {
    quiet.write = process.stdout.write;
    process.stdout.write = (...args) => process.stderr.write(...args);
  }
  try { return await work(); }
  finally { if (--quiet.depth === 0) process.stdout.write = quiet.write; }
}
const quiet = { depth: 0, write: null };

const OFF = ['false', 'off', 'none', 'disable', 'disabled', '0'];

/** The GPU backend to ask for: false for CPU (QMD_FORCE_CPU or QMD_LLAMA_GPU=off), a named backend, or auto. */
function gpuMode(env = process.env) {
  const forceCpu = env.QMD_FORCE_CPU?.trim().toLowerCase() ?? '';
  if (forceCpu && !OFF.includes(forceCpu)) return false;
  const value = env.QMD_LLAMA_GPU?.trim().toLowerCase() ?? '';
  if (OFF.includes(value)) return false;
  return ['metal', 'vulkan', 'cuda'].includes(value) ? value : 'auto';
}

/** QMD_EMBED_PARALLELISM, 1-8 embedding contexts, or undefined for automatic sizing. */
function parallelismOverride(env = process.env) {
  const value = Number(env.QMD_EMBED_PARALLELISM?.trim() || NaN);
  return Number.isInteger(value) && value >= 1 ? Math.min(8, value) : undefined;
}

/**
 * The embedding model through node-llama-cpp, loaded on first use: the llama.cpp runtime on
 * the best available backend (falling back to CPU), the model, and one embedding context per
 * share of GPU memory or CPU core, used in parallel for batches.
 */
function llamaEmbedder(uri, { idleMs }) {
  const contextSize = (() => { const value = parseInt(process.env.QMD_EMBED_CONTEXT_SIZE ?? '', 10); return Number.isFinite(value) && value > 0 ? value : 2048; })();
  let module, llama, model, modelPath, contexts = [], loading = null, idle = null, chain = Promise.resolve();
  const embedder = { model: uri };

  const nodeLlamaCpp = () => (module ??= quietStdout(() => import('node-llama-cpp')));

  /** Loads the llama.cpp runtime: GPU when available, else CPU, never compiling where its folder is read-only. */
  async function runtime() {
    const { getLlama, getLlamaGpuTypes, LlamaLogLevel } = await nodeLlamaCpp();
    let canBuild = false;
    try { accessSync(path.join(path.dirname(path.dirname(resolvePackage(here, 'node-llama-cpp'))), 'llama'), constants.W_OK); canBuild = true; } catch { /* read-only install */ }
    const open = (gpu, build = canBuild, override) => quietStdout(() => getLlama({
      build: override ?? (build ? 'auto' : 'never'), logLevel: LlamaLogLevel.error, gpu, progressLogs: false, skipDownload: !build,
    }));
    // Apple Silicon ships a Metal binary but no CPU-only one: then use it with model offloading off.
    const cpu = () => open(false, false).catch(() => open('auto', false));
    const mode = gpuMode();
    if (mode === false) return cpu();
    let loaded;
    try { loaded = await open(mode); } catch { return cpu(); }
    // Auto detection can settle on CPU where a packaged GPU backend would load; try those without compiling.
    if (mode === 'auto' && loaded.gpu === false && getLlamaGpuTypes) {
      for (const candidate of (await getLlamaGpuTypes('allValid')).filter(type => type !== false && type !== 'auto')) {
        const probe = await open(candidate, false, 'never').catch(() => null);
        if (probe?.gpu) { await loaded.dispose().catch(() => {}); return probe; }
        await probe?.dispose().catch(() => {});
      }
    }
    return loaded;
  }

  /**
   * Contexts to create: by free GPU memory (a quarter of it, at most 8; one on Windows CUDA), else
   * one per CPU core (at most 8), because short pieces gain little from several cores each: on four
   * cores 21 pieces a second one per core, 13 when all cores share each piece.
   */
  async function parallelism() {
    const override = parallelismOverride();
    if (override) return override;
    if (gpuMode() !== false && llama.gpu) {
      if (process.platform === 'win32' && llama.gpu === 'cuda') return 1;
      // A context costs about 150 MB for models up to 350 MB; larger models cost about 1.85 times their file size.
      const scale = contextSize / 2048;
      let perContextMB = Math.max(1, Math.round(150 * scale));
      try {
        const modelMB = statSync(modelPath).size / (1024 * 1024);
        if (modelMB > 350) perContextMB = Math.max(1, Math.round(modelMB * 1.85 * scale));
      } catch { /* keep the small-model estimate */ }
      try {
        const freeMB = (await llama.getVramState()).free / (1024 * 1024);
        return Math.max(1, Math.min(8, Math.floor(Math.max(0, freeMB - 1000) * 0.25 / perContextMB)));
      } catch { return 2; }
    }
    return Math.max(1, Math.min(8, llama.cpuMathCores || 4));
  }

  async function load() {
    if (contexts.length) return;
    loading ??= (async () => {
      // The file first: without it there is nothing to start the runtime for.
      if (!model) modelPath = await modelFile(uri, (await nodeLlamaCpp()).resolveModelFile);
      llama ??= await runtime();
      if (!model) model = await llama.loadModel({ modelPath, ...(gpuMode() === false ? { gpuLayers: 0 } : {}) });
      const count = await parallelism();
      const threads = gpuMode() !== false && llama.gpu ? 0 : Math.max(1, Math.floor((llama.cpuMathCores || 4) / count));
      for (let i = 0; i < count; i++) {
        try { contexts.push(await model.createEmbeddingContext({ contextSize, ...(threads ? { threads } : {}) })); }
        catch (error) { if (!contexts.length) throw new Error('Failed to create any embedding context', { cause: error }); break; }
      }
    })().finally(() => { loading = null; });
    await loading;
  }

  /** Runs model calls one at a time (an embedding context is not reentrant) and unloads idle contexts, keeping the model. */
  function serial(work) {
    const run = chain.then(async () => {
      clearTimeout(idle);
      try { return await work(); }
      finally {
        if (idleMs > 0) {
          idle = setTimeout(() => { chain = chain.then(async () => { const old = contexts; contexts = []; for (const context of old) await context.dispose(); }).catch(() => {}); }, idleMs);
          idle.unref();
        }
      }
    });
    chain = run.catch(() => {});
    return run;
  }

  /** Cuts text to the context size the model was trained for, keeping 4 tokens for BOS/EOS. */
  function truncate(text) {
    const trained = model.trainContextSize;
    const max = Number.isFinite(trained) && trained > 0 ? Math.max(1, Math.min(contextSize, trained)) : contextSize;
    const tokens = model.tokenize(text);
    return tokens.length <= max ? text : model.detokenize(tokens.slice(0, Math.max(1, max - 4)));
  }

  const embedOn = async (context, text) => {
    try { return Float32Array.from((await context.getEmbeddingFor(truncate(text))).vector); }
    catch { return null; }
  };

  embedder.fetchModel = async () => { await modelFile(uri, (await nodeLlamaCpp()).resolveModelFile, { download: true }); };
  embedder.embed = text => serial(async () => { await load(); return embedOn(contexts[0], text); });
  embedder.embedBatch = texts => serial(async () => {
    await load();
    const vectors = [];
    let next = 0;
    // Each context takes the next text, so that a few long ones do not keep the others waiting.
    await Promise.all(contexts.map(async context => {
      while (next < texts.length) { const at = next++; vectors[at] = await embedOn(context, texts[at]); }
    }));
    return vectors;
  });
  embedder.loaded = () => !!model;
  embedder.close = async () => {
    clearTimeout(idle);
    await chain;
    for (const context of contexts.splice(0)) await context.dispose().catch(() => {});
    await model?.dispose().catch(() => {});
    await llama?.dispose().catch(() => {});
    model = llama = null;
  };
  return embedder;
}

/**
 * Throws when the model is not a GGUF file. A downloaded one, such as a proxy's web page, is removed so that the next
 * `embed` downloads again; a file that QMD_EMBED_MODEL names is the user's and stays.
 */
function checkGguf(file, uri, downloaded) {
  const header = Buffer.alloc(4);
  try {
    const fd = openSync(file, 'r');
    try { readSync(fd, header, 0, 4, 0); } finally { closeSync(fd); }
  } catch { return; }
  if (header.toString('latin1') === 'GGUF') return;
  if (!downloaded) throw new Error(`QMD_EMBED_MODEL names ${file}, which is not a GGUF model; keyword search keeps working`);
  try { unlinkSync(file); } catch { /* reported below */ }
  throw new Error(`The downloaded model ${uri} is not a GGUF file (a proxy or firewall may have answered instead of huggingface.co); removed ${file}. Run embed again where huggingface.co is reachable; keyword search keeps working`);
}
