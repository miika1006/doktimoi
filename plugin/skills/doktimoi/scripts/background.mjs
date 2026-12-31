/**
 * Long index updates run in a process of their own, so that the command that started one ends and
 * the agent can go on. The updating process keeps how far it has come in `.doktimoi/progress.json`,
 * which `status`, searches and a second `build` read to tell the user.
 */
import fs from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { atomicWrite } from './extraction.mjs';
import { isRunning } from './server.mjs';

/**
 * Runs an index update in a detached process and waits for it only as long as `updateWaitMs`.
 * Resolves to its reply ({ output, notices } or { error, code }), or to null when it goes on in the background.
 * @param {string} root canonical path of the folder
 * @param {string} script canonical path of doktimoi.mjs
 * @param {{ command: 'build' | 'sync' | 'update', values?: object }} request `update` brings the index up to date without a report
 * @param {{ stopWithCaller?: boolean, onWait?: () => void }} [options] `stopWithCaller`: Ctrl+C while waiting ends
 *   the update too; `onWait`: wait to the end instead, calling this now and then
 */
export async function runDetached(root, script, request, { stopWithCaller = false, onWait } = {}) {
  const child = spawn(process.execPath, [script, WORKER_COMMAND, root, JSON.stringify(request)],
    { cwd: path.dirname(script), detached: true, windowsHide: true, stdio: ['ignore', 'ignore', 'ignore', 'ipc'] });
  const interrupt = () => { child.kill(); process.exit(130); };
  if (stopWithCaller) process.once('SIGINT', interrupt);
  let timer;
  const reply = await new Promise(resolve => {
    const waited = () => {
      if (!onWait) return resolve(null);
      onWait();
      timer = setTimeout(waited, REPORT_EVERY_MS);
    };
    timer = setTimeout(waited, updateWaitMs());
    child.once('message', resolve);
    child.once('error', error => resolve({ error: error.message }));
    // Unlike `exit`, this never comes before a message that the process still sent.
    child.once('disconnect', () => resolve({ error: 'The index update stopped unexpectedly; the previous index is unchanged. Run the command again.' }));
  });
  clearTimeout(timer);
  process.off('SIGINT', interrupt);
  // Killed with this command anyway, but then its lock would hold up the next command for a minute.
  if (!reply && endsWithCommand()) await new Promise(resolve => { child.once('exit', resolve); child.kill(); });
  if (child.connected) child.disconnect();
  child.unref();
  return reply;
}

/**
 * Tells whether background work dies with the command that started it: the Linux sandboxes of coding
 * agents run each command in a process namespace of its own, whose first process is the sandbox.
 * @example endsWithCommand('/usr/bin/bwrap\0--unshare-pid\0') // true
 */
export function endsWithCommand(firstProcess = firstCommandLine()) {
  return /^(?:[^\0]*\/)?(?:bwrap|codex-linux-sandbox)\0/.test(firstProcess);
}

/** The command line of process 1 on Linux, '' elsewhere. */
function firstCommandLine() {
  try { return readFileSync('/proc/1/cmdline', 'utf8'); } catch { return ''; }
}

/** Sends the worker's reply to the command that still waits for it, if any. */
export async function sendReply(reply) {
  if (process.connected) await new Promise(resolve => process.send(reply, resolve));
  if (process.connected) process.disconnect();
}

/**
 * Keeps the progress file of one index update while the update runs. The caller sets `total` and
 * `done` (files); an update that ends before the first write leaves no trace.
 * @param {string} cache the folder's `.doktimoi`
 */
export function trackProgress(cache) {
  const file = path.join(cache, PROGRESS_FILE);
  const startedAt = Date.now();
  const samples = [];
  const progress = { done: 0, total: 0, close };
  let writing = null;
  const timer = setInterval(() => { writing ??= write().catch(() => {}).finally(() => { writing = null; }); }, Math.min(WRITE_EVERY_MS, updateWaitMs() / 2));
  timer.unref();

  /** Writes the current state. A failed write (a reader has the file open on Windows) is made up for by the next one. */
  async function write() {
    const { done, total } = progress;
    samples.push({ at: Date.now(), done });
    while (samples.length > 2 && samples[0].at < Date.now() - RATE_WINDOW_MS) samples.shift();
    await atomicWrite(file, JSON.stringify({ pid: process.pid, startedAt, done, total, leftMs: timeLeft(samples, total) }));
  }

  /** Ends the tracking and removes the file. */
  async function close() {
    clearInterval(timer);
    await writing;
    await fs.rm(file, { force: true }).catch(() => {});
  }
  return progress;
}

/**
 * Estimates the time left from the files finished lately, since pictures already read pass much
 * faster than new ones. Undefined while no file was finished, as inside a long scan.
 * @example timeLeft([{ at: 0, done: 10 }, { at: 60000, done: 40 }], 100) // 120000
 */
export function timeLeft(samples, total) {
  const first = samples[0], last = samples.at(-1);
  if (!first || last.done <= first.done) return undefined;
  return Math.round((total - last.done) * (last.at - first.at) / (last.done - first.done));
}

/** Keeps why a background update failed, for `status` to tell; the next successful update removes it. */
export async function noteFailure(cache, message) {
  await atomicWrite(path.join(cache, PROGRESS_FILE), JSON.stringify({ error: message }));
}

/**
 * Reads the progress file: `{ done, total, startedAt, pid, leftMs }` of a running update,
 * `{ error }` of a failed one, or null. An update that was killed counts as none.
 */
export async function readProgress(root) {
  const file = path.join(root, '.doktimoi', PROGRESS_FILE);
  try {
    const state = JSON.parse(await fs.readFile(file, 'utf8'));
    if (typeof state.error === 'string') return { error: state.error.replace(/\s+/g, ' ').slice(0, 300) };
    if (![state.pid, state.done, state.total, state.startedAt].every(Number.isInteger)) return null;
    const fresh = Date.now() - (await fs.stat(file)).mtimeMs < STALE_MS;
    return fresh && isRunning(state.pid) ? { ...state, leftMs: Number.isInteger(state.leftMs) ? state.leftMs : undefined } : null;
  } catch { return null; }
}

/** The progress of an update that has already run longer than a command waits for one, or null. */
export async function longUpdate(root) {
  const state = await readProgress(root);
  return state && !state.error && Date.now() - state.startedAt >= updateWaitMs() ? state : null;
}

/**
 * Says how far an update has come.
 * @example progressText({ done: 140, total: 2702, leftMs: 2100000 }) // '140 of 2702 files, about 35 min left'
 */
export function progressText({ done, total, leftMs }) {
  const left = leftMs === undefined ? '' : leftMs < 90_000 ? ', about a minute left' : `, about ${Math.round(leftMs / 60_000)} min left`;
  return total ? `${done} of ${total} files${left}` : 'just started';
}

/** How long a command waits for an index update before leaving it to the background. */
export function updateWaitMs() { return Number(process.env.DOKTIMOI_UPDATE_WAIT_MS) || 20_000; }

export const WORKER_COMMAND = 'update-worker';
export const PROGRESS_FILE = 'progress.json';
const WRITE_EVERY_MS = 2000;
const REPORT_EVERY_MS = 30_000;
const RATE_WINDOW_MS = 60_000;
// A single long scan keeps the file count still, but the file is written all the same.
const STALE_MS = 60_000;
