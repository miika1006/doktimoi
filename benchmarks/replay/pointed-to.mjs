#!/usr/bin/env node
/**
 * Free test without agents or recordings: does a session show the footnotes and sections that a relevant text points to?
 * A session asks all questions of a folder in one batch and then two batches of six drawn from them, with the product's
 * command line. The questions ask about the text that points, and `text` stands in the place it points to.
 *
 *   node benchmarks/replay/pointed-to.mjs --folder rust --docs PATH [--cli PATH] [--drawings 5]
 *
 * Download the documents yourself first, at the commit that pointed-to.json names; PATH is the `docs` folder in them.
 * They are copied, so nothing is written there.
 */
import fs from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { countTokens } from '../offline-metric.mjs';
import { table } from './replay.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const flat = text => text.replace(/\s+/g, ' ');

/** The positions of `length` questions in an order that `seed` decides. */
function drawn(length, seed) {
  let x = seed * 7919;
  const next = () => (x = (x * 48271) % 2147483647);
  return Array.from({ length }, (_, i) => [next(), i]).sort((a, b) => a[0] - b[0]).map(([, i]) => i);
}

async function main() {
  const { values } = parseArgs({ options: { folder: { type: 'string' }, docs: { type: 'string' }, drawings: { type: 'string', default: '5' },
    cli: { type: 'string', default: path.join(HERE, '..', '..', 'plugin', 'skills', 'doktimoi', 'scripts', 'doktimoi.mjs') } } });
  const { folders, cases: all } = JSON.parse(await fs.readFile(path.join(HERE, 'pointed-to.json'), 'utf8')), cases = all[values.folder];
  if (!cases || !values.docs) throw new Error(`Give --folder ${Object.keys(all).join('|')} and --docs, see the top of pointed-to.mjs`);
  const base = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-pointed-')), names = folders[values.folder].files, seen = new Map();
  const run = (...args) => {
    const { status, stdout, stderr } = spawnSync(process.execPath, ['--no-warnings', values.cli, ...args],
      { encoding: 'utf8', maxBuffer: 1e8, env: { ...process.env, DOKTIMOI_NO_SERVER: '1', CLAUDE_CODE_SESSION_ID: 'pointed-to' } });
    if (status) throw new Error(stderr);
    return stdout;
  };
  let tokens = 0;
  try {
    for (let seed = 1; seed <= Number(values.drawings); seed++) {
      const root = path.join(base, String(seed)), order = drawn(cases.length, seed);
      if (names) for (const name of names) { await fs.mkdir(root, { recursive: true }); await fs.copyFile(path.join(values.docs, `${name}.rst`), path.join(root, `${name}.rst`)); }
      else await fs.cp(values.docs, root, { recursive: true });
      run('build', root, '--wait');
      let text = '';
      for (const [call, list] of [[...cases.keys()], order.slice(0, 6), order.slice(6, 12)].entries()) {
        const stdout = run('batch', root, ...list.flatMap(i => ['--ask', cases[i].ask]));
        text = flat(`${text}\n${stdout}`);
        tokens += countTokens(stdout) / Number(values.drawings);
        if (call !== 1) for (const { kind, text: needed } of cases) {
          const row = seen.get(kind) ?? seen.set(kind, { places: 0, first: 0, last: 0 }).get(kind), share = 1 / Number(values.drawings);
          if (call) row.places += share;
          if (text.includes(flat(needed))) row[call ? 'last' : 'first'] += share;
        }
      }
    }
  } finally { await fs.rm(base, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); }
  table([values.folder, 'places', 'in the first answer', 'after three calls'], [...seen].map(([kind, { places, first, last }]) => [kind, Math.round(places), first.toFixed(1), last.toFixed(1)]));
  console.log(`${Math.round(tokens)} tokens a session`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
