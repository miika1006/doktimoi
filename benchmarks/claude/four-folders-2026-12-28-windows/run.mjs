#!/usr/bin/env node
// Prepares and makes the 28 runs of this comparison (rules: README.md beside this file).
//   node benchmarks/claude/four-folders-2026-12-28-windows/run.mjs prepare WORK   (checkouts, packages, documents, Claude Code, indexes; no agent)
//   node benchmarks/claude/four-folders-2026-12-28-windows/run.mjs run WORK [--dry]
// WORK is a folder outside the repository, with no space in its path. Both commands go on where they stopped. A run cut off
// by a usage limit is moved to WORK/stopped and made again; a recorded run is never repeated.
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url)), repo = path.resolve(here, '../../..');
// The measured code: the plugin folder of these two commits, both run by the runner of the first.
export const VERSIONS = { algorithm: '5e10e0b6', development: '57d4d89' };
export const FOLDERS = ['course-fi', 'ely-pdf', 'word-fi', 'business-office'];
const CLAUDE = '2.1.353', ROUNDS = 3, AT_ONCE = 3;

/** The runs in order: both versions side by side in every round, the first one alternating, ordinary files in the second round. */
export function jobs() {
  const list = [];
  for (let round = 1; round <= ROUNDS; round++) {
    FOLDERS.forEach((folder, i) => {
      const pair = Object.keys(VERSIONS);
      if ((round + i) % 2) pair.reverse();
      for (const version of [...pair, ...(round === 2 ? ['files'] : [])]) list.push({ folder, version, round, name: `${folder}-${version}-${round}` });
    });
  }
  return list;
}

function must(command, args, options = {}) {
  const done = spawnSync(command, args, { stdio: ['ignore', 'inherit', 'inherit'], ...options });
  if (done.status !== 0) throw new Error(`${command} ${args.join(' ')}: ${done.error?.message ?? `exit ${done.status}`}`);
}
const npm = (args, options) => must('npm', args, { shell: process.platform === 'win32', ...options });
const corpus = folder => path.join(repo, 'benchmarks/corpora', folder);
// The folder of the pinned Claude Code. On Windows the runner starts `claude` without a shell, so it needs the program
// itself and not npm's command file; the package of the platform holds it.
const tools = work => path.join(work, 'claude/node_modules', process.platform === 'win32' ? `@anthropic-ai/claude-code-win32-${process.arch}` : '.bin');
const node = work => path.join(tools(work), path.basename(process.execPath));
const index = (work, version, folder) => path.join(work, 'index', version, folder);

/**
 * The environment of the runner and its agents: the pinned Claude Code first on PATH, no folder of PATH that holds another
 * `doktimoi` launcher, and none of the variables a Claude Code session gives its children, so that a runner started from
 * such a session measures the same as one started from a plain shell.
 */
function cleanEnv(work) {
  const kept = Object.entries(process.env).filter(([name]) => !/^CLAUDE/i.test(name) || name === 'CLAUDE_CONFIG_DIR');
  const folders = (process.env.PATH ?? '').split(path.delimiter).filter(folder => folder && !fs.existsSync(path.join(folder, 'doktimoi')));
  return { ...Object.fromEntries(kept.filter(([name]) => name.toUpperCase() !== 'PATH')), PATH: [tools(work), ...folders].join(path.delimiter) };
}

function prepare(work) {
  fs.mkdirSync(work, { recursive: true });
  if (!fs.existsSync(path.join(work, 'claude'))) npm(['install', '--no-audit', '--no-fund', '--prefix', path.join(work, 'claude'), `@anthropic-ai/claude-code@${CLAUDE}`]);
  // The runner puts the folder of its own Node first on PATH, and another `claude` can sit beside that Node. A copy of Node
  // beside the pinned one makes sure that it is the one started.
  if (!fs.existsSync(node(work))) { fs.copyFileSync(process.execPath, node(work)); fs.chmodSync(node(work), 0o755); }
  for (const folder of FOLDERS) must(process.execPath, [path.join(repo, 'benchmarks/corpora/fetch-docs.mjs'), corpus(folder)]);
  for (const [version, commit] of Object.entries(VERSIONS)) {
    const checkout = path.join(work, version);
    if (!fs.existsSync(checkout)) {
      must('git', ['-C', repo, 'worktree', 'add', '--detach', checkout, VERSIONS.algorithm]);
      // Files that only one version has must not stay behind.
      must('git', ['-C', checkout, 'rm', '-rq', 'plugin']);
      must('git', ['-C', checkout, 'checkout', commit, '--', 'plugin']);
    }
    const skill = path.join(checkout, 'plugin/skills/doktimoi');
    if (!fs.existsSync(path.join(skill, 'node_modules'))) npm(['ci', '--no-audit', '--no-fund', '--prefix', skill]);
    for (const folder of FOLDERS) {
      const copy = index(work, version, folder), ready = `${copy}.ready`;
      if (fs.existsSync(ready)) continue;
      fs.cpSync(path.join(corpus(folder), 'docs'), copy, { recursive: true });
      const started = Date.now();
      must(process.execPath, [path.join(skill, 'scripts/doktimoi.mjs'), 'build', copy], { stdio: ['ignore', 'ignore', 'ignore'] });
      fs.writeFileSync(ready, `${Math.round((Date.now() - started) / 1000)} s\n`);
      console.log(`${version} ${folder}: indexed in ${fs.readFileSync(ready, 'utf8').trim()}`);
    }
  }
}

/** True when the folder holds a finished run, passed or not. An answer that is an error message, as at a usage limit, is none. */
function recorded(folder) {
  try {
    // A committed run, made on another computer, comes without its recording.
    if (fs.existsSync(path.join(folder, 'evidence.json'))) return JSON.parse(fs.readFileSync(path.join(folder, 'evidence.json'), 'utf8')).finished;
    const { runs } = JSON.parse(fs.readFileSync(path.join(folder, 'summary.json'), 'utf8')), events = fs.readFileSync(path.join(folder, `1-${runs[0].mode}.events.jsonl`), 'utf8');
    const last = events.trim().split('\n').map(line => JSON.parse(line)).findLast(({ type }) => type === 'result');
    return runs.length === 1 && last?.is_error === false;
  } catch { return false; }
}

async function run(work, dry) {
  const queue = jobs().filter(({ name }) => !recorded(path.join(here, name))), left = queue.length, env = cleanEnv(work);
  // As the runner starts it, so a wrong version is seen before any run.
  const claude = spawnSync('claude', ['--version'], { env, encoding: 'utf8' }).stdout?.trim();
  if (!dry && !claude?.startsWith(CLAUDE)) throw new Error(`Claude Code ${CLAUDE} expected, found ${claude}`);
  let stopped = false;
  async function worker() {
    while (queue.length && !stopped) {
      const { folder, version, name } = queue.shift(), output = path.join(here, name), checkout = path.join(work, version === 'files' ? 'algorithm' : version);
      // After a run with the plugin is measured, its agent is shown the key and asked what would have helped.
      const args = [path.join(checkout, 'benchmarks/agent-benchmark.mjs'), '--agent', 'claude', '--arm', version === 'files' ? 'baseline' : 'plugin', '--pairs', '1',
        '--offline-replay', 'exclude', '--corpus', corpus(folder), '--task', path.join(corpus(folder), 'task.md'), '--output', output,
        ...(version === 'files' ? [] : ['--debrief', '--prepared', index(work, version, folder)])];
      console.log(`${new Date().toISOString()} ${name}${dry ? `: node ${args.join(' ')}` : ''}`);
      if (dry) continue;
      if (fs.existsSync(output)) {
        fs.mkdirSync(path.join(work, 'stopped'), { recursive: true });
        fs.cpSync(output, path.join(work, 'stopped', `${name}-${Date.now()}`), { recursive: true });
        fs.rmSync(output, { recursive: true });
      }
      const log = fs.openSync(path.join(work, `${name}.log`), 'a');
      const code = await new Promise(done => spawn(node(work), args, { cwd: checkout, env, stdio: ['ignore', log, log] }).on('close', done));
      fs.closeSync(log);
      // A failed audit is a recorded run. Anything else, such as a usage limit, stops the rest.
      if (!recorded(output)) { stopped = true; console.log(`${name}: stopped with exit ${code}, see ${path.join(work, `${name}.log`)}`); }
    }
  }
  await Promise.all(Array.from({ length: dry ? 1 : AT_ONCE }, worker));
  console.log(stopped ? 'stopped: run the same command again to go on' : `${left} runs ${dry ? 'to make' : 'made'}`);
  if (stopped) process.exitCode = 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [command, work, flag] = process.argv.slice(2);
  if (command === 'prepare' && work) prepare(path.resolve(work));
  else if (command === 'run' && work) await run(path.resolve(work), flag === '--dry');
  else throw new Error('Usage: run.mjs prepare WORK | run.mjs run WORK [--dry]');
}
