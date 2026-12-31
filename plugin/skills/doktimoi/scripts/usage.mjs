// A local log of what doktimoi's retrieval calls returned, so a user can see whether it pays off
// in their folder (`status --usage`). One JSON line per search, batch, read or unread call in
// .doktimoi/usage.jsonl. A line holds counts and sizes only: never query text or paths, because
// the file sits next to the documents and may be shared or backed up.
import fs from 'node:fs/promises';
import path from 'node:path';

export const USAGE_FILE = 'usage.jsonl';
const ROTATE_BYTES = 1024 * 1024;
const DAY_MS = 24 * 60 * 60 * 1000;
// v1 batch status lines: `Q1 evidence E1`, `Q2 partial output_cap ...`, `Q3 no_evidence ...`.
const STATUS_LINE = /^Q\d+ (evidence|partial|no_evidence)(?: ([a-z_]+))?/gm;

/**
 * The usage line of one call, from its command and printed output. Only v1 batch output has
 * status lines; search and read calls record their size alone.
 * @example usageEntry({ command: 'batch', output: 'Q1 evidence E1', ms: 40 }).statuses // { evidence: 1 }
 */
export function usageEntry({ command, output, ms, questions, now = new Date() }) {
  const statuses = {};
  for (const [, status, reason] of String(output).matchAll(STATUS_LINE)) {
    const key = status === 'partial' && reason ? `partial ${reason}` : status;
    statuses[key] = (statuses[key] ?? 0) + 1;
  }
  return { t: now.toISOString(), command, questions, statuses, bytes: Buffer.byteLength(String(output)), ms: Math.round(ms) };
}

/**
 * Appends one line to the folder's usage log, keeping one previous file once it passes 1 MB.
 * Off with DOKTIMOI_USAGE=0. Never throws: a failed log must not fail the search.
 */
export async function logUsage(root, entry, env = process.env) {
  if (env.DOKTIMOI_USAGE === '0') return;
  const file = path.join(root, '.doktimoi', USAGE_FILE);
  try {
    const size = await fs.stat(file).then(stat => stat.size, () => 0);
    // Two processes may rotate at once; the later rename then fails or moves a fresh file, which
    // loses at most a few lines of a log that is only summarized.
    if (size > ROTATE_BYTES) await fs.rename(file, `${file}.1`).catch(() => {});
    // One write per line, so concurrent appends from the CLI and the server do not interleave.
    await fs.appendFile(file, `${JSON.stringify(entry)}\n`);
  } catch (error) {
    process.stderr.write(`doktimoi: usage log not written: ${error.message}\n`);
  }
}

/** The usage lines of the last `days` days, oldest first, from the current and previous file. */
export async function readUsage(root, days, now = Date.now()) {
  const file = path.join(root, '.doktimoi', USAGE_FILE);
  const since = now - days * DAY_MS;
  const entries = [];
  for (const name of [`${file}.1`, file]) {
    const text = await fs.readFile(name, 'utf8').catch(() => '');
    for (const line of text.split('\n')) {
      if (!line) continue;
      try {
        const entry = JSON.parse(line);
        if (Date.parse(entry.t) >= since) entries.push(entry);
      } catch { /* a torn last line from a crash is skipped */ }
    }
  }
  return entries;
}

/**
 * A summary of measured values only, with no estimated saving: calls per command and day, mean
 * output size per call, and the shares of v1 answers cut by the output cap or with no evidence.
 */
export function summarizeUsage(entries, days) {
  if (!entries.length) return `Usage, last ${days} days: no search, batch or read calls logged.`;
  const lines = [`Usage, last ${days} days: ${entries.length} calls on ${new Set(entries.map(entry => entry.t.slice(0, 10))).size} days`];
  for (const command of ['batch', 'search', 'read', 'unread']) {
    const calls = entries.filter(entry => entry.command === command);
    if (!calls.length) continue;
    const mean = key => Math.round(calls.reduce((sum, entry) => sum + (entry[key] ?? 0), 0) / calls.length);
    lines.push(`${command}: ${calls.length} calls, mean ${mean('bytes')} output bytes and ${mean('ms')} ms per call`);
  }
  const answers = {};
  for (const entry of entries) for (const [status, count] of Object.entries(entry.statuses ?? {})) answers[status] = (answers[status] ?? 0) + count;
  const total = Object.values(answers).reduce((sum, count) => sum + count, 0);
  if (total) {
    const share = status => `${Math.round(100 * (answers[status] ?? 0) / total)}%`;
    lines.push(`batch answers: ${total}; evidence ${share('evidence')}, partial output_cap ${share('partial output_cap')}, other partial ${Math.round(100 * Object.entries(answers).filter(([status]) => status.startsWith('partial') && status !== 'partial output_cap').reduce((sum, [, count]) => sum + count, 0) / total)}%, no_evidence ${share('no_evidence')}`);
  }
  lines.push('Measured on this folder only; logged without query text or paths (.doktimoi/usage.jsonl, off with DOKTIMOI_USAGE=0).');
  return lines.join('\n');
}
