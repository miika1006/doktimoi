#!/usr/bin/env node
/**
 * Counts the follow-up work an agent does after its first Doktimoi results, from recorded Claude
 * Code event logs (`*.events.jsonl`): model rounds with tool calls, Doktimoi calls by command,
 * question status lines by status and reason, reads of a file that an earlier `partial ... read
 * <ref>` line named, and batches after the first Doktimoi round. Output-cap and expansion-round
 * changes are judged by these counts next to the paired token and accuracy results.
 *
 * Read-only: it never writes into a run folder. Codex logs have another shape and are skipped.
 *
 *   node benchmarks/followups.mjs <run-dir>... [--json]
 *
 * Each run directory is a benchmark output folder (its arms are subfolders such as `plugin`,
 * `files`, `plugin-repeat`) or one arm folder holding event logs.
 */
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { pathToFileURL } from 'node:url';

const COMMAND = /doktimoi(?:\.mjs)?["']?\s+(batch|search|read|unread|files|status|build|sync|embed|help)\b/;
const STATUS = /^Q\d+ (complete|partial|evidence|ambiguous|no_evidence)(?: (\S+))?[^\n]*/gm;
const CONTINUATION = / read (\S+)$/;

/** The text of a tool result, whose content is a string or a list of text blocks. */
function resultText(block) {
  if (typeof block.content === 'string') return block.content;
  if (Array.isArray(block.content)) return block.content.map(part => part.text ?? '').join('\n');
  return '';
}

/** The quoted arguments of a shell command, in order. */
function quoted(command) {
  return [...command.matchAll(/"([^"]*)"|'([^']*)'/g)].map(match => match[1] ?? match[2]);
}

/** The source path of a Doktimoi reference (`a/b.md:20-65`, `x.pdf:page:2` → the part before the first colon). */
const sourceOf = ref => ref.split(':')[0];

/**
 * Analyses one event log. A round is one model response (a distinct assistant message id) that
 * called at least one tool; parallel calls in one response share a round.
 * @example analyseEvents([]) // { rounds: 0, doktimoiRounds: 0, calls: {}, statuses: {}, reads: 0, suggestedReads: 0, laterBatches: 0, repeatedAsks: 0 }
 */
export function analyseEvents(events) {
  const report = { rounds: 0, doktimoiRounds: 0, calls: {}, statuses: {}, reads: 0, suggestedReads: 0, laterBatches: 0, repeatedAsks: 0 };
  const roundOf = new Map(), toolRounds = new Set(), doktimoiRounds = new Set();
  const pending = new Map();
  const suggested = new Set(), asked = new Set();
  let firstDoktimoiRound;
  for (const event of events) {
    const content = event.message?.content;
    if (!Array.isArray(content)) continue;
    if (event.type === 'assistant') {
      for (const block of content) {
        if (block.type !== 'tool_use') continue;
        const round = event.message.id ?? event.uuid;
        if (!roundOf.has(round)) roundOf.set(round, roundOf.size);
        toolRounds.add(round);
        const command = block.name === 'Bash' || block.name === 'PowerShell' ? String(block.input?.command ?? '') : '';
        const kind = COMMAND.exec(command)?.[1];
        if (!kind) continue;
        doktimoiRounds.add(round);
        firstDoktimoiRound ??= round;
        report.calls[kind] = (report.calls[kind] ?? 0) + 1;
        if (kind === 'read') {
          report.reads++;
          const refs = quoted(command).filter(arg => arg.includes(':') && !/^[a-z]:[\\/]/i.test(arg) && !arg.startsWith('/'));
          if (refs.some(ref => suggested.has(sourceOf(ref)))) report.suggestedReads++;
        }
        if (kind === 'batch') {
          if (round !== firstDoktimoiRound) report.laterBatches++;
          const asks = [...command.matchAll(/--ask\s+(?:"([^"]*)"|'([^']*)')/g)].map(match => (match[1] ?? match[2]).toLowerCase());
          if (asks.some(ask => asked.has(ask))) report.repeatedAsks++;
          for (const ask of asks) asked.add(ask);
        }
        pending.set(block.id, kind);
      }
    }
    if (event.type === 'user') {
      for (const block of content) {
        if (block.type !== 'tool_result' || !pending.has(block.tool_use_id)) continue;
        for (const match of resultText(block).matchAll(STATUS)) {
          const [line, status, next] = match;
          const key = status === 'partial' && next && !/^E\d+$/.test(next) ? `partial ${next}` : status;
          report.statuses[key] = (report.statuses[key] ?? 0) + 1;
          if (/In no source as typed/.test(line)) report.statuses['in no source as typed'] = (report.statuses['in no source as typed'] ?? 0) + 1;
          const continuation = CONTINUATION.exec(line);
          if (continuation) suggested.add(sourceOf(continuation[1]));
        }
      }
    }
  }
  report.rounds = toolRounds.size;
  report.doktimoiRounds = doktimoiRounds.size;
  return report;
}

/** Adds the counts of `report` into `total`. */
function addInto(total, report) {
  for (const [key, value] of Object.entries(report)) {
    if (typeof value === 'number') total[key] = (total[key] ?? 0) + value;
    else {
      total[key] ??= {};
      for (const [name, count] of Object.entries(value)) total[key][name] = (total[key][name] ?? 0) + count;
    }
  }
  return total;
}

/** Reads a JSON-lines file, skipping lines that do not parse (a run cut off mid-write). */
function readEvents(file) {
  const events = [];
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    if (!line.trim()) continue;
    try { events.push(JSON.parse(line)); } catch { /* an incomplete last line */ }
  }
  return events;
}

/**
 * Finds the arm folders under each directory: the directory itself when it holds event logs,
 * otherwise its subfolders that do.
 */
export function armFolders(directories) {
  const arms = [];
  for (const directory of directories) {
    const holdsLogs = dir => fs.readdirSync(dir).some(name => name.endsWith('.events.jsonl'));
    if (holdsLogs(directory)) { arms.push(directory); continue; }
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const sub = path.join(directory, entry.name);
      if (entry.isDirectory() && holdsLogs(sub)) arms.push(sub);
    }
  }
  return arms;
}

/** Analyses every event log of every arm; returns per-run reports and per-arm totals. */
export function analyseRuns(directories) {
  const runs = [], arms = {};
  for (const arm of armFolders(directories)) {
    const total = { runs: 0 };
    for (const name of fs.readdirSync(arm).filter(name => name.endsWith('.events.jsonl')).sort()) {
      const report = analyseEvents(readEvents(path.join(arm, name)));
      runs.push({ arm, run: name, ...report });
      total.runs++;
      addInto(total, report);
    }
    arms[arm] = total;
  }
  return { runs, arms };
}

function table({ arms }) {
  const lines = ['| Arm | Runs | Rounds/run | Doktimoi rounds/run | batch | read | read of suggested file | later batches | partial output_cap | all status lines |',
    '| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |'];
  const mean = (value, runs) => (value / runs).toFixed(1);
  for (const [arm, total] of Object.entries(arms)) {
    const statusLines = Object.entries(total.statuses ?? {}).filter(([key]) => key !== 'in no source as typed').reduce((sum, [, count]) => sum + count, 0);
    lines.push(`| ${arm} | ${total.runs} | ${mean(total.rounds ?? 0, total.runs)} | ${mean(total.doktimoiRounds ?? 0, total.runs)} | ${total.calls?.batch ?? 0} | ${total.reads ?? 0} | ${total.suggestedReads ?? 0} | ${total.laterBatches ?? 0} | ${total.statuses?.['partial output_cap'] ?? 0} | ${statusLines} |`);
  }
  return lines.join('\n');
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: { json: { type: 'boolean', default: false } } });
  if (!positionals.length) {
    console.error('usage: node benchmarks/followups.mjs <run-dir>... [--json]');
    process.exit(2);
  }
  const result = analyseRuns(positionals);
  console.log(values.json ? JSON.stringify(result, null, 2) : table(result));
}
