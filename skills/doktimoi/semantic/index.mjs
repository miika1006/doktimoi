/**
 * Optional semantic search: embeds chunk texts with a local GGUF model through node-llama-cpp,
 * stores the vectors in the folder's index database and ranks chunks by cosine similarity to
 * an embedded query. It is a separate package because its runtime is large: install it with
 * `npm ci --prefix <this folder>` only after the user agrees to semantic search.
 *
 * The pipeline reproduces QMD 2.9.0, which embedded the folders of Doktimoi 0.15.15 and earlier:
 * the same default model and model cache, prompt formats, fingerprint, token chunking
 * (900 tokens, 135 overlapping), context truncation, and nearest chunk per document.
 */
import { createHash } from 'node:crypto';
import { accessSync, closeSync, constants, existsSync, mkdirSync, openSync, readSync, statSync, unlinkSync } from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkReachable } from '../scripts/network.mjs';
import { extractTitle } from '../scripts/store.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
// QMD's default; folders embedded by earlier doktimoi versions reuse the downloaded file.
export const DEFAULT_MODEL = 'hf:ggml-org/embeddinggemma-300M-GGUF/embeddinggemma-300M-Q8_0.gguf';
const CHUNK_TOKENS = 900;
const OVERLAP_TOKENS = Math.floor(CHUNK_TOKENS * 0.15);
const WINDOW_TOKENS = 200;
const DOCS_PER_BATCH = 64;
const CHUNKS_PER_CALL = 32;
const RETRY_AFTER_SUCCESSES = 64;
const MAX_ATTEMPTS = 3;
const QUERY_CACHE_SIZE = 200;
export const DEFAULT_MAX_DURATION_MS = 30 * 60 * 1000;
const DEFAULT_IDLE_MS = 5 * 60 * 1000;

/** Tells whether this package's dependencies are installed, without loading them. */
export function installed() {
  return existsSync(path.join(here, 'node_modules', 'node-llama-cpp', 'package.json'));
}

/** The command that installs this package; run it only with the user's consent. */
export const installCommand = () => `npm ci --prefix "${here}"`;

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
 * chunk sizes. Vectors with another fingerprint count as missing and are embedded again.
 */
export function fingerprint(uri) {
  const significant = [
    `model:${uri}`,
    `query:${formatQuery('__qmd_embedding_query_probe__', uri)}`,
    `doc:${formatDocument('__qmd_embedding_document_probe__', '__qmd_embedding_title_probe__', uri)}`,
    `chunk_tokens:${CHUNK_TOKENS}`,
    `chunk_overlap_tokens:${OVERLAP_TOKENS}`,
  ].join('\n');
  return createHash('sha256').update(significant).digest('hex').slice(0, 6);
}

/**
 * Opens semantic search for one folder's index. The model loads on first use and its
 * contexts unload after `idleMs` without calls.
 * @param {{ embedder?: object, idleMs?: number }} [options] `embedder`: a stand-in for the
 *   model with `model`, `embed`, `embedBatch`, `tokenize`, `detokenize`, `loaded` and `close`
 *   (tests use a deterministic one)
 */
export function createEngine({ embedder, idleMs = DEFAULT_IDLE_MS } = {}) {
  const model = embedder?.model ?? modelUri();
  const print = fingerprint(model);
  let backend = embedder ?? null;
  const load = () => (backend ??= llamaEmbedder(model, { idleMs }));
  const queries = new Map();

  /**
   * Embeds a query, remembering recent ones: agents often repeat a query, and a search
   * expanding its candidate list embeds the same query again.
   */
  function embedQuery(text) {
    const cached = queries.get(text);
    if (cached) { queries.delete(text); queries.set(text, cached); return cached; }
    const result = load().embed(text);
    queries.set(text, result);
    // A failed embedding must not stay cached.
    result.then(vector => { if (!vector) queries.delete(text); }, () => queries.delete(text));
    if (queries.size > QUERY_CACHE_SIZE) queries.delete(queries.keys().next().value);
    return result;
  }

  return {
    model,
    fingerprint: print,
    /** Counts the active chunk texts that lack a complete set of vectors from this model. */
    pending: index => index.pendingEmbeddings(model, print),
    embedPending: (index, options) => embedPending(index, load(), model, print, options),
    /**
     * Ranks active chunks by the cosine distance of their nearest piece to the query; equal
     * distances go to the smaller chunk name. Returns [] when the query cannot be embedded.
     * @returns {Promise<{ id: string }[]>}
     */
    async search(index, query, limit) {
      const vector = await embedQuery(formatQuery(query, model));
      if (!vector) return [];
      // shortcut: scans every vector (about 10 ms per 10,000 chunks); past ~100,000 chunks
      // load sqlite-vec with DatabaseSync's loadExtension and query a vec0 table instead.
      const nearest = new Map();
      for (const { id, embedding } of index.vectors(model)) {
        // A zero vector has no direction; rank it last instead of letting NaN scramble the order.
        const distance = cosineDistance(vector, embedding);
        const value = Number.isNaN(distance) ? Infinity : distance;
        if (!nearest.has(id) || value < nearest.get(id)) nearest.set(id, value);
      }
      return [...nearest].sort((a, b) => a[1] - b[1] || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0)).slice(0, limit).map(([id]) => ({ id }));
    },
    /** Loads the model and its contexts so the next search does not wait for them. */
    async warm() { await embedQuery(formatQuery('warm', model)); },
    loaded: () => !!backend?.loaded(),
    async close() { await backend?.close(); },
  };
}

/**
 * The cosine distance of two vectors in single precision, as sqlite-vec's vec0 computed it
 * for QMD, so that near ties order as they did.
 */
export function cosineDistance(a, b) {
  let dot = 0, aa = 0, bb = 0;
  for (let i = 0; i < a.length; i++) {
    dot = Math.fround(dot + Math.fround(a[i] * b[i]));
    aa = Math.fround(aa + Math.fround(a[i] * a[i]));
    bb = Math.fround(bb + Math.fround(b[i] * b[i]));
  }
  return Math.fround(1 - dot / (Math.sqrt(aa) * Math.sqrt(bb)));
}

/**
 * Embeds the active chunk texts that lack vectors from this model, in batches of 64 texts,
 * storing each call's vectors in one transaction so an interrupted run keeps its progress.
 * Failed pieces are retried up to three times; a text left with only some of its pieces
 * loses them, so it counts as pending until a later run completes it.
 * @param {{ maxDurationMs?: number }} [options] 0 for no limit; the default stops after 30 minutes
 * @returns {Promise<{ docsProcessed: number, chunksEmbedded: number, errors: number, durationMs: number, nothingToDo: boolean }>}
 */
async function embedPending(index, backend, model, print, { maxDurationMs = DEFAULT_MAX_DURATION_MS } = {}) {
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
      if (!body.trim()) continue;
      const title = extractTitle(body, `${doc.name}.md`);
      const parts = await chunkByTokens(body, backend);
      parts.forEach((part, seq) => pieces.push({ hash: doc.hash, title, text: part.text, seq, pos: part.pos, total: parts.length }));
      expected.set(doc.hash, parts.length);
    }
    // A model that cannot embed the run's first piece is broken: fail with QMD's message rather
    // than record every piece as an error (QMD embedded it first to size its vector table).
    if (pieces.length && !probed) {
      if (!await backend.embed(formatDocument(pieces[0].text, pieces[0].title, model)).catch(() => null)) throw new Error('Failed to get embedding dimensions from first chunk');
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

// Markdown break points by quality: headings first, then code fences, rules, paragraphs, list items, lines.
const BREAK_PATTERNS = [
  [/\n#{1}(?!#)/g, 100], [/\n#{2}(?!#)/g, 90], [/\n#{3}(?!#)/g, 80], [/\n#{4}(?!#)/g, 70],
  [/\n#{5}(?!#)/g, 60], [/\n#{6}(?!#)/g, 50], [/\n```/g, 80], [/\n(?:---|\*\*\*|___)\s*\n/g, 60],
  [/\n\n+/g, 20], [/\n[-*]\s/g, 5], [/\n\d+\.\s/g, 5], [/\n/g, 1],
];

/** Lists the positions where a text may be cut, each with the best score of the patterns matching there. */
function scanBreakPoints(text) {
  const best = new Map();
  for (const [pattern, score] of BREAK_PATTERNS) {
    for (const match of text.matchAll(pattern)) if (!best.has(match.index) || score > best.get(match.index).score) best.set(match.index, { pos: match.index, score });
  }
  return [...best.values()].sort((a, b) => a.pos - b.pos);
}

/** Code fence regions, which are never cut; an unclosed fence runs to the end. */
function findCodeFences(text) {
  const regions = [];
  let start = null;
  for (const match of text.matchAll(/\n```/g)) {
    if (start === null) start = match.index;
    else { regions.push({ start, end: match.index + match[0].length }); start = null; }
  }
  if (start !== null) regions.push({ start, end: text.length });
  return regions;
}

/** The best cut at or before `target`: break point scores fall with squared distance across the window. */
function findBestCutoff(points, target, windowChars, fences) {
  let bestScore = -1, bestPos = target;
  for (const point of points) {
    if (point.pos < target - windowChars) continue;
    if (point.pos > target) break;
    if (fences.some(fence => point.pos > fence.start && point.pos < fence.end)) continue;
    const distance = (target - point.pos) / windowChars;
    const score = point.score * (1 - distance * distance * 0.7);
    if (score > bestScore) { bestScore = score; bestPos = point.pos; }
  }
  return bestPos;
}

/** Moves a cut off the middle of a surrogate pair: back by one unit when that stays above `floor`, else forward. */
function adjustSurrogateBoundary(text, pos, floor) {
  if (pos <= 0 || pos >= text.length) return pos;
  const high = text.charCodeAt(pos - 1), low = text.charCodeAt(pos);
  if (!(high >= 0xd800 && high <= 0xdbff && low >= 0xdc00 && low <= 0xdfff)) return pos;
  return pos - 1 > floor ? pos - 1 : pos + 1;
}

/** Cuts text into pieces of at most `maxChars` at the best break points, each starting `overlapChars` before the previous end. */
function chunkDocument(text, maxChars, overlapChars, windowChars) {
  if (text.length <= maxChars) return [{ text, pos: 0 }];
  const points = scanBreakPoints(text), fences = findCodeFences(text), pieces = [];
  for (let pos = 0; pos < text.length;) {
    const target = Math.min(pos + maxChars, text.length);
    let end = target;
    if (end < text.length) {
      const cut = findBestCutoff(points, target, windowChars, fences);
      if (cut > pos && cut <= target) end = cut;
    }
    if (end <= pos) end = Math.min(pos + maxChars, text.length);
    end = adjustSurrogateBoundary(text, end, pos);
    pieces.push({ text: text.slice(pos, end), pos });
    if (end >= text.length) break;
    const last = pieces.at(-1).pos;
    pos = end - overlapChars;
    if (pos <= last) pos = end;
    pos = adjustSurrogateBoundary(text, pos, last);
  }
  return pieces;
}

/** Drops a lone surrogate at either end, which a cut or detokenized text can leave. */
function stripUnpairedSurrogates(text) {
  const isHigh = code => code >= 0xd800 && code <= 0xdbff, isLow = code => code >= 0xdc00 && code <= 0xdfff;
  let start = 0, end = text.length;
  if (end > 0 && (isLow(text.charCodeAt(0)) || (isHigh(text.charCodeAt(0)) && !(end > 1 && isLow(text.charCodeAt(1)))))) start = 1;
  if (end > start) {
    const last = text.charCodeAt(end - 1);
    if (isHigh(last) || (isLow(last) && !(end - 1 > start && isHigh(text.charCodeAt(end - 2))))) end--;
  }
  return start === 0 && end === text.length ? text : text.slice(start, end);
}

/**
 * Splits a chunk text into pieces of at most 900 model tokens: first by characters at
 * 3 characters per token, then any piece still too long again at its measured ratio, by
 * halves when it has no usable break point, and as a last resort its first 900 tokens.
 * @returns {Promise<{ text: string, pos: number }[]>}
 */
export async function chunkByTokens(text, tokenizer) {
  const maxChars = CHUNK_TOKENS * 3, overlapChars = OVERLAP_TOKENS * 3, windowChars = WINDOW_TOKENS * 3;
  const pieces = [];
  async function push(part, pos) {
    const tokens = await tokenizer.tokenize(part);
    if (tokens.length <= CHUNK_TOKENS || part.length <= 1) {
      const safe = stripUnpairedSurrogates(part);
      if (safe) pieces.push({ text: safe, pos });
      return;
    }
    const ratio = part.length / tokens.length;
    let size = Math.floor(CHUNK_TOKENS * ratio * 0.95);
    if (!Number.isFinite(size) || size < 1) size = Math.floor(part.length / 2);
    size = Math.max(1, Math.min(part.length - 1, size));
    const overlap = size <= 1 ? 0 : Math.max(0, Math.min(size - 1, Math.floor(overlapChars * ratio / 2)));
    let parts = chunkDocument(part, size, overlap, Math.max(0, Math.floor(windowChars * ratio / 2)));
    if (parts.length <= 1 || parts[0].text.length === part.length) parts = chunkDocument(part, Math.max(1, Math.floor(part.length / 2)), 0, 0);
    if (parts.length <= 1 || parts[0].text.length === part.length) {
      const safe = stripUnpairedSurrogates(await tokenizer.detokenize(tokens.slice(0, CHUNK_TOKENS)));
      if (safe) pieces.push({ text: safe, pos });
      return;
    }
    for (const sub of parts) await push(part.slice(sub.pos, sub.pos + sub.text.length), pos + sub.pos);
  }
  for (const piece of chunkDocument(text, maxChars, overlapChars, windowChars)) await push(piece.text, piece.pos);
  return pieces;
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
    const { resolveModelFile } = await import('node-llama-cpp');
    await resolveModelFile(uri, { directory, download: false, cli: false });
    return true;
  } catch { return false; }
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
 * share of GPU memory or of four CPU cores, used in parallel for batches.
 */
function llamaEmbedder(uri, { idleMs }) {
  const require = createRequire(import.meta.url);
  const contextSize = (() => { const value = parseInt(process.env.QMD_EMBED_CONTEXT_SIZE ?? '', 10); return Number.isFinite(value) && value > 0 ? value : 2048; })();
  let module, llama, model, modelPath, contexts = [], loading = null, idle = null, chain = Promise.resolve();
  const embedder = { model: uri, modelCacheDir: modelCacheDir() };

  const nodeLlamaCpp = () => (module ??= quietStdout(() => import('node-llama-cpp')));

  /** Loads the llama.cpp runtime: GPU when available, else CPU, never compiling where its folder is read-only. */
  async function runtime() {
    const { getLlama, getLlamaGpuTypes, LlamaLogLevel } = await nodeLlamaCpp();
    let canBuild = false;
    try { accessSync(path.join(path.dirname(path.dirname(require.resolve('node-llama-cpp'))), 'llama'), constants.W_OK); canBuild = true; } catch { /* read-only install */ }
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

  /** Contexts to create: by free GPU memory (a quarter of it, at most 8; one on Windows CUDA), else one per four CPU cores (1-4). */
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
    return Math.max(1, Math.min(4, Math.floor((llama.cpuMathCores || 4) / 4)));
  }

  async function load() {
    if (contexts.length) return;
    loading ??= (async () => {
      llama ??= await runtime();
      if (!model) {
        modelPath = await embedder.resolveModel(uri);
        model = await llama.loadModel({ modelPath, ...(gpuMode() === false ? { gpuLayers: 0 } : {}) });
      }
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

  /** Resolves the model URI to a local file, downloading it to the cache, and rejects a web page saved in its place. */
  embedder.resolveModel = async modelUri => {
    mkdirSync(embedder.modelCacheDir, { recursive: true });
    const { resolveModelFile } = await nodeLlamaCpp();
    const file = await resolveModelFile(modelUri, { directory: embedder.modelCacheDir, cli: false });
    checkGguf(file, modelUri);
    return file;
  };
  guardModelDownload(embedder);
  embedder.embed = text => serial(async () => { await load(); return embedOn(contexts[0], text); });
  embedder.embedBatch = texts => serial(async () => {
    await load();
    // Each context embeds an equal share of the batch in parallel.
    const share = Math.ceil(texts.length / contexts.length);
    const parts = await Promise.all(contexts.map(async (context, i) => {
      const vectors = [];
      for (const text of texts.slice(i * share, (i + 1) * share)) vectors.push(await embedOn(context, text));
      return vectors;
    }));
    return parts.flat();
  });
  embedder.tokenize = text => serial(async () => { await load(); return model.tokenize(text); });
  embedder.detokenize = tokens => serial(async () => { await load(); return model.detokenize(tokens); });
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

/** Throws when a downloaded model is not a GGUF file, such as a proxy's web page, removing it so the next run downloads again. */
function checkGguf(file, uri) {
  const header = Buffer.alloc(4);
  try {
    const fd = openSync(file, 'r');
    try { readSync(fd, header, 0, 4, 0); } finally { closeSync(fd); }
  } catch { return; }
  if (header.toString('latin1') === 'GGUF') return;
  try { unlinkSync(file); } catch { /* reported below */ }
  throw new Error(`The downloaded model ${uri} is not a GGUF file (a proxy or firewall may have answered instead of huggingface.co); removed ${file}. Run embed again where huggingface.co is reachable; keyword search keeps working`);
}
