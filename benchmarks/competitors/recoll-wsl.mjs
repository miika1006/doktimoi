#!/usr/bin/env node
// Runs Recoll from Windows through WSL for the benchmark's recoll arm: Recoll has no free native
// Windows build, so the index and recollq live in a WSL folder (machine.json: recollWslPrefix)
// and this script translates the paths in both directions.
// Usage:
//   node recoll-wsl.mjs index DOCS             build the index of one run's corpus copy
//   node recoll-wsl.mjs search DOCS [recollq options] "words"
// Example: node recoll-wsl.mjs search C:/run/docs -o -n 5 -A -g 3 "rate limit"
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

function main() {
  const [action, docs, ...rest] = process.argv.slice(2);
  if (!['index', 'search'].includes(action) || !docs) throw new Error('usage: recoll-wsl.mjs index|search DOCS [recollq options]');
  const prefix = readPrefix();
  const conf = `${prefix}/confs/${path.basename(path.dirname(path.resolve(docs)))}`;
  if (action === 'index') return runInWsl([`${prefix}/rc-setup.sh`, conf, wslPath(fs.realpathSync.native(docs))]);
  return runInWsl([`${prefix}/rq`, '-c', conf, ...rest]);
}

/** Reads the WSL folder that holds Recoll from machine.json beside this script. */
function readPrefix() {
  const machine = JSON.parse(fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'machine.json'), 'utf8'));
  if (!/^\/[\w./-]+$/.test(machine.recollWslPrefix ?? '')) throw new Error('machine.json needs recollWslPrefix, an absolute WSL path');
  return machine.recollWslPrefix;
}

/** Converts a Windows path to its WSL mount path: C:\a\b becomes /mnt/c/a/b. */
export function wslPath(file) {
  const match = /^([A-Za-z]):[\\/](.*)$/.exec(file);
  if (!match) throw new Error(`Not an absolute Windows path: ${file}`);
  return `/mnt/${match[1].toLowerCase()}/${match[2].replace(/\\/g, '/')}`;
}

/** Converts the WSL mount paths and file URLs in Recoll's output back: /mnt/c/a/b becomes C:/a/b. */
export function windowsPaths(text) {
  return text.replace(/(?:file:\/\/)?\/mnt\/([a-z])\//g, (_, drive) => `${drive.toUpperCase()}:/`);
}

/** Runs one program in WSL without a shell, prints its output with Windows paths and keeps its exit code. */
function runInWsl(args) {
  const run = spawnSync('wsl.exe', ['-e', ...args], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (run.error) throw run.error;
  process.stdout.write(windowsPaths(run.stdout));
  process.stderr.write(run.stderr);
  process.exitCode = run.status ?? 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { main(); } catch (error) { console.error(error.message); process.exitCode = 2; }
}
