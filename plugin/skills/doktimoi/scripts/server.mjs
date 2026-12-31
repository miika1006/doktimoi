/**
 * Warm background search server: one process per indexed folder keeps the index, and the
 * embedding model once a hybrid search has loaded it, open between CLI calls, so repeated
 * searches skip the 10–25 s model load. The CLI talks to it over a local named pipe or Unix
 * socket and falls back to running in-process whenever the server cannot answer.
 */
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import childProcess, { spawn } from 'node:child_process';
import { existsSync, statSync } from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import { promisify } from 'node:util';
import { atomicWrite } from './extraction.mjs';

/**
 * Hides the window of every child process this process starts from now on, unless a caller
 * asks otherwise. The detached server has no console, so on Windows each console program it
 * starts without windowsHide — such as node-llama-cpp's binding test fork — flashes a window.
 */
export function hideChildWindows() {
  if (process.platform !== 'win32') return;
  for (const name of ['spawn', 'spawnSync', 'fork', 'execFile', 'execFileSync', 'exec', 'execSync']) {
    const original = childProcess[name];
    const hidden = (...args) => original(...withHiddenWindow(name, args));
    // exec and execFile promisify to { stdout, stderr } only through this property, which a plain wrapper loses.
    const promised = original[promisify.custom];
    if (promised) hidden[promisify.custom] = (...args) => promised(...withHiddenWindow(name, args));
    childProcess[name] = hidden;
  }
  syncBuiltinESMExports();
}

/**
 * Returns child_process arguments whose options default windowsHide to true.
 * @example withHiddenWindow('fork', ['m.js', [], { silent: true }]) // ['m.js', [], { windowsHide: true, silent: true }]
 */
export function withHiddenWindow(name, args) {
  const at = name.startsWith('exec') && !name.startsWith('execFile') ? 1 : args[1] == null || Array.isArray(args[1]) ? 2 : 1;
  const given = args[at];
  const result = [...args];
  result.splice(at, typeof given === 'function' ? 0 : 1, { windowsHide: true, ...given });
  return result;
}

/**
 * Sends a request to the folder's server, starting one when none runs. Returns the reply
 * ({ output, notices } or { error }), or null when no server of this script answers, in which
 * case the caller runs the request itself.
 * @param {string} root canonical path of an indexed folder
 * @param {string} script canonical path of the doktimoi.mjs that serves it
 * @param {number} [waitMs] how long to wait for the reply before the caller runs the request itself
 */
export async function viaServer(root, script, request, waitMs = REQUEST_WAIT_MS) {
  if (process.env.DOKTIMOI_NO_SERVER) return null;
  const own = await ownVersion();
  let info = await readInfo(root);
  // Never turn a hook or direct server request into index creation.
  if (!info && !existsSync(path.join(root, CACHE_DIR, 'index.sqlite'))) return null;
  // A newer plugin version takes the folder over, also when updated in place at the same path (its
  // server still runs the old code); an older client leaves a newer server alone.
  if (info && isOlder(info.version, own)) info = await stopServer(root, info);
  if (!info) info = await waitForInfo(root, start(root, script));
  // An older server that did not stop is stuck or closing; waiting for it would only delay the answer.
  if (info?.script !== script || isOlder(info.version, own)) return null;
  try { return await send(info, request, waitMs); }
  catch {
    // A reused PID can make a dead server look alive, and a stuck one never answers; a new server takes
    // over unless the old one still holds the lock.
    start(root, script);
    return null;
  }
}

/**
 * Stops the folder's server, if any, and waits until it has released the index files, so the
 * cache can be rebuilt or deleted (Windows keeps open files undeletable). Always resolves to null,
 * after `waitMs` for the answer and `waitMs` for the exit also when the server is stuck.
 * @example await stopServer('C:\\docs') // before removing C:\docs\.doktimoi
 */
export async function stopServer(root, info, waitMs = START_WAIT_MS) {
  info ??= await readInfo(root);
  if (!info) return null;
  await send(info, { command: 'stop' }, waitMs).catch(() => null);
  // server.json goes before the index and model are closed; only process exit releases the files.
  for (const deadline = Date.now() + waitMs; Date.now() < deadline && isRunning(info.pid);) {
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  return null;
}

/** Tells whether a process with this id still runs; EPERM means it runs under another user. */
export function isRunning(pid) {
  try { process.kill(pid, 0); return true; } catch (error) { return error.code === 'EPERM'; }
}

/**
 * Asks the folder's running server what it is doing. Resolves to null when no server runs,
 * `{ info, state }` with the reply, or `{ info, error }` when it does not answer in time.
 * Never starts a server.
 */
export async function serverStatus(root) {
  const info = await readInfo(root);
  if (!info) return null;
  const reply = await send(info, { command: 'status' }, STATUS_WAIT_MS).catch(error => ({ error: error.message }));
  return reply.error !== undefined ? { info, error: reply.error } : { info, state: JSON.parse(reply.output) };
}

/**
 * Serves requests for one folder until it has been idle for `idleMs`; returns at once when
 * another server already owns the folder. Requests run concurrently; `run` serializes what must
 * be. A `status` request is answered at once and does not count as activity.
 * @param {(request: object) => Promise<{ output: string, notices: string[] }>} run handles one request
 * @param {() => Promise<void>} close releases what `run` opened
 * @param {() => object} describe reports the served project's state, such as whether the model is loaded
 */
export async function serve(root, script, version, run, close, describe, idleMs = IDLE_MS) {
  const info = path.join(root, CACHE_DIR, 'server.json');
  let stopping = null;
  const stop = () => (stopping ??= shutdown());
  const { default: lockfile } = await import('proper-lockfile');
  const release = await lockfile.lock(info, {
    realpath: false, lockfilePath: path.join(root, CACHE_DIR, 'server.lock'), stale: 60000, update: 5000,
    onCompromised: () => { stop(); },
  }).catch(() => null);
  if (!release) return;
  const token = crypto.randomBytes(32).toString('hex');
  const name = `doktimoi-${crypto.randomBytes(8).toString('hex')}`;
  const pipe = process.platform === 'win32' ? `\\\\.\\pipe\\${name}` : path.join(os.tmpdir(), `${name}.sock`);
  let idle, idleAt = null;
  const active = new Set();
  const resetIdle = () => { clearTimeout(idle); idleAt = null; if (!active.size) { idle = setTimeout(stop, idleMs); idleAt = Date.now() + idleMs; } };

  /** Describes this server for the `status` request; `busy` is its oldest running request. */
  const state = () => {
    const oldest = active.values().next().value;
    // `queued` keeps 0.8.0 clients, which read it instead of `running`, from printing "undefined queued".
    return { pid: process.pid, version, script, idleExitAt: idleAt, running: active.size, queued: Math.max(0, active.size - 1),
      busy: oldest && { command: oldest.command, ms: Date.now() - oldest.started }, ...describe() };
  };

  /** Answers one connection: a JSON request line with the token, then a JSON reply line. */
  const server = net.createServer(socket => {
    let data = '';
    socket.setEncoding('utf8');
    socket.on('error', () => {});
    socket.on('data', chunk => {
      data += chunk;
      if (data.length > MAX_REQUEST_CHARS) return socket.destroy();
      const end = data.indexOf('\n');
      if (end < 0) return;
      socket.removeAllListeners('data');
      const request = parseRequest(data.slice(0, end));
      if (!request || !sameToken(request.token, token)) return socket.end(`${JSON.stringify({ error: 'Unauthorized request' })}\n`);
      if (request.command === 'status') return socket.end(`${JSON.stringify({ output: JSON.stringify(state()), notices: [] })}\n`);
      if (request.command === 'stop') return socket.end(`${JSON.stringify({ output: '', notices: [] })}\n`, stop);
      const entry = { command: request.command, started: Date.now() };
      active.add(entry);
      clearTimeout(idle);
      idleAt = null;
      entry.done = run(request).catch(error => ({ error: error.message })).then(reply => {
        if (!socket.destroyed) socket.end(`${JSON.stringify(reply)}\n`);
        active.delete(entry);
        resetIdle();
      });
    });
  });

  /** Stops accepting requests, finishes the running ones and removes this server's traces. */
  async function shutdown() {
    clearTimeout(idle);
    server.close();
    await Promise.all([...active].map(entry => entry.done));
    const current = JSON.parse(await fs.readFile(info, 'utf8').catch(() => 'null'));
    if (current?.token === token) await fs.rm(info, { force: true });
    await close().catch(() => {});
    await release().catch(() => {});
    process.exit(0);
  }

  try {
    await new Promise((resolve, reject) => server.once('error', reject).listen(pipe, resolve));
    await atomicWrite(info, JSON.stringify({ pipe, token, pid: process.pid, script, version }));
  } catch {
    // A listening server without server.json would hold server.lock forever; exit so the next search starts a new one.
    return stop();
  }
  for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, stop);
  resetIdle();
}

/**
 * The working folder of a process that outlives its command. Windows lets nobody move or delete a folder a process
 * works in, so neither the caller's folder nor the plugin's will do: an update could not replace the plugin.
 */
export const neutralFolder = script => path.parse(script).root;

/** Starts a detached server for the folder and returns its child process. */
function start(root, script) {
  const child = spawn(process.execPath, [script, 'serve', root], { cwd: neutralFolder(script), detached: true, windowsHide: true, stdio: 'ignore' });
  child.on('error', () => {});
  child.unref();
  return child;
}

/** Waits until a live server has written server.json, the started one exits, or the wait limit passes. */
async function waitForInfo(root, child) {
  let exited = false;
  child.once('exit', () => { exited = true; });
  child.once('error', () => { exited = true; });
  for (const deadline = Date.now() + START_WAIT_MS; Date.now() < deadline;) {
    const info = await readInfo(root);
    if (info || exited) return info;
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  return null;
}

/** Reads server.json, returning null when it is missing, malformed, not from a server of this module or its process is gone. */
async function readInfo(root) {
  const info = await fs.readFile(path.join(root, CACHE_DIR, 'server.json'), 'utf8').then(JSON.parse).catch(() => null);
  if (typeof info?.pipe !== 'string' || !isServerPipe(info.pipe) || !ownSocket(info.pipe) || typeof info.token !== 'string' || !Number.isInteger(info.pid)) return null;
  return isRunning(info.pid) ? info : null;
}

/**
 * Tells whether `pipe` is an address `serve` makes. A folder from someone else can bring its own
 * server.json, and an address like \\host\pipe\x would send the user's sign-in to that host.
 * The folder of a socket is not compared: a hook and a command can run with different TMPDIR.
 * @example isServerPipe('/tmp/doktimoi-0123456789abcdef.sock', 'linux') // true
 */
export function isServerPipe(pipe, platform = process.platform) {
  if (platform === 'win32') return /^\\\\\.\\pipe\\doktimoi-[0-9a-f]{16}$/.test(pipe);
  return path.posix.isAbsolute(pipe) && path.posix.normalize(pipe) === pipe && /^doktimoi-[0-9a-f]{16}\.sock$/.test(path.posix.basename(pipe));
}

/** Tells whether the socket at `pipe` was made by this user, so that no other user's process is taken for the server. A Windows pipe of the server's form is local. */
function ownSocket(pipe) {
  if (process.platform === 'win32') return true;
  try {
    const stat = statSync(pipe);
    return stat.isSocket() && stat.uid === process.getuid();
  } catch { return false; }
}

/** Sends one request line with the server's token and resolves with its parsed reply line; `timeoutMs` limits the wait. */
function send(info, request, timeoutMs) {
  return new Promise((resolve, reject) => {
    let data = '';
    const socket = net.connect(info.pipe, () => socket.write(`${JSON.stringify({ ...request, token: info.token })}\n`));
    if (timeoutMs) socket.setTimeout(timeoutMs, () => socket.destroy(new Error(`no answer within ${timeoutMs / 1000} s`)));
    socket.setEncoding('utf8');
    socket.on('data', chunk => { data += chunk; });
    socket.on('error', reject);
    socket.on('close', () => {
      const reply = parseRequest(data.trim());
      if (reply && (typeof reply.error === 'string' || (typeof reply.output === 'string' && Array.isArray(reply.notices)))) resolve(reply);
      else reject(new Error('Incomplete server reply'));
    });
  });
}

/** Tells whether dotted version `a` is lower than `b`; a missing version counts as older. */
function isOlder(a, b) {
  const [x, y] = [String(a ?? '0'), String(b)].map(v => v.split('.').map(Number));
  for (let i = 0; i < Math.max(x.length, y.length); i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) < (y[i] || 0);
  return false;
}

/** Version of this plugin copy, from its package.json. */
async function ownVersion() {
  return JSON.parse(await fs.readFile(new URL('../package.json', import.meta.url), 'utf8')).version;
}

function parseRequest(line) { try { const value = JSON.parse(line); return value && typeof value === 'object' ? value : null; } catch { return null; } }

function sameToken(given, expected) {
  if (typeof given !== 'string') return false;
  const [a, b] = [Buffer.from(given), Buffer.from(expected)];
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

const CACHE_DIR = '.doktimoi';
const IDLE_MS = 30 * 60 * 1000;
const START_WAIT_MS = 10000;
const STATUS_WAIT_MS = 2000;
const REQUEST_WAIT_MS = 10 * 60 * 1000;
const MAX_REQUEST_CHARS = 8 * 1024 * 1024;
