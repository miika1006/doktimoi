#!/usr/bin/env node
// Prepares and makes the 50 runs of this comparison (rules: README.md beside this file).
//   node benchmarks/claude/qmd-2027-01-01-linux/run.mjs prepare WORK   (checkout, packages, QMD, Claude Code; no agent)
//   node benchmarks/claude/qmd-2027-01-01-linux/run.mjs run WORK [--dry]
// WORK is a folder outside the repository. Both commands go on where they stopped. A run cut off by a usage limit is
// moved to WORK/stopped and made again; a recorded run is never repeated.
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url)), repo = path.resolve(here, '../../..');
export const TASKS = ['kubernetes', 'fi-law', 'mixed-notes', 'node-api', 'go-docs'], TOOLS = ['doktimoi', 'qmd'];
const CLAUDE = '2.1.358', ROUNDS = 5, AT_ONCE = 3;

/** The runs in order: both tools side by side in every round, the first one alternating. */
export function jobs() {
  const list = [];
  for (let round = 1; round <= ROUNDS; round++) TASKS.forEach((task, i) => {
    for (const tool of (round + i) % 2 ? [...TOOLS].reverse() : TOOLS) list.push({ task, tool, round, name: `${task}-${tool}-${round}` });
  });
  return list;
}

function must(command, args, options = {}) {
  const done = spawnSync(command, args, { stdio: ['ignore', 'inherit', 'inherit'], ...options });
  if (done.status !== 0) throw new Error(`${command} ${args.join(' ')}: ${done.error?.message ?? `exit ${done.status}`}`);
}
const npm = (args, options) => must('npm', args, { shell: process.platform === 'win32', ...options });
const bin = work => path.join(work, 'claude/node_modules/.bin'), node = work => path.join(bin(work), path.basename(process.execPath));
const checkout = work => path.join(work, 'doktimoi'), config = work => path.join(work, 'qmd.json');

/** The measured code is the commit named in measured-commit.txt, so later edits of this checkout change nothing. */
async function prepare(work) {
  fs.mkdirSync(work, { recursive: true });
  if (!fs.existsSync(path.join(work, 'claude'))) npm(['install', '--no-audit', '--no-fund', '--prefix', path.join(work, 'claude'), `@anthropic-ai/claude-code@${CLAUDE}`]);
  // The runner puts the folder of its own Node first on PATH, and another `claude` can sit beside that Node.
  if (!fs.existsSync(node(work))) { fs.copyFileSync(process.execPath, node(work)); fs.chmodSync(node(work), 0o755); }
  if (!fs.existsSync(checkout(work))) must('git', ['-C', repo, 'worktree', 'add', '--detach', checkout(work), fs.readFileSync(path.join(here, 'measured-commit.txt'), 'utf8').trim()]);
  const skill = path.join(checkout(work), 'plugin/skills/doktimoi');
  if (!fs.existsSync(path.join(skill, 'node_modules'))) npm(['ci', '--no-audit', '--no-fund', '--prefix', skill]);
  const { PINS, buildConfigs } = await import(pathToFileURL(path.join(checkout(work), 'benchmarks/competitors/make-configs.mjs')).href), qmd = path.join(work, 'qmd');
  if (!fs.existsSync(qmd)) must('git', ['clone', '-q', PINS.qmd.repository, qmd]);
  must('git', ['-C', qmd, 'checkout', '-q', PINS.qmd.commit]);
  // Keyword search needs no model and no native model runtime.
  if (!fs.existsSync(path.join(qmd, 'dist/cli/qmd.js'))) npm(['install', '--no-audit', '--no-fund'], { cwd: qmd, env: { ...process.env, NODE_LLAMA_CPP_SKIP_DOWNLOAD: 'true' } });
  const slash = file => file.replace(/\\/g, '/');
  fs.writeFileSync(config(work), `${JSON.stringify(buildConfigs({ competitorsDir: slash(work), python: '/unused', rga: '/unused', rgx: '/unused', qmd: { command: slash(path.join(qmd, 'bin/qmd')) } }).qmd, null, 2)}\n`);
}

/** True when the folder holds a finished run, passed or not. An answer that is an error message, as at a usage limit, is none. */
function recorded(folder) {
  try {
    const { runs } = JSON.parse(fs.readFileSync(path.join(folder, 'summary.json'), 'utf8')), events = fs.readFileSync(path.join(folder, `1-${runs[0].mode}.events.jsonl`), 'utf8');
    return runs.length === 1 && events.trim().split('\n').map(line => JSON.parse(line)).findLast(({ type }) => type === 'result')?.is_error === false;
  } catch { return false; }
}

async function run(work, dry) {
  const queue = jobs().filter(({ name }) => !recorded(path.join(here, name))), left = queue.length, corpora = path.join(checkout(work), 'benchmarks/corpora');
  const at = (...folders) => ({ ...process.env, PATH: [...folders, process.env.PATH].join(path.delimiter) });
  // As the runner starts it, so a wrong version is seen before any run.
  const claude = spawnSync('claude', ['--version'], { env: at(bin(work)), encoding: 'utf8', shell: process.platform === 'win32' }).stdout?.trim();
  if (!claude?.startsWith(CLAUDE)) throw new Error(`Claude Code ${CLAUDE} expected, found ${claude}`);
  let stopped = false;
  async function worker() {
    while (queue.length && !stopped) {
      const { task, tool, name } = queue.shift(), output = path.join(here, name);
      const args = [path.join(checkout(work), 'benchmarks/agent-benchmark.mjs'), '--agent', 'claude', '--pairs', '1', '--offline-replay', 'exclude', '--output', output,
        ...(task === 'kubernetes' ? [] : ['--corpus', path.join(corpora, task), '--task', path.join(corpora, task, 'task.md')]),
        ...(tool === 'qmd' ? ['--arm', 'competitor', '--competitor', config(work)] : ['--arm', 'plugin'])];
      console.log(`${new Date().toISOString()} ${name}${dry ? `: node ${args.join(' ')}` : ''}`);
      if (dry) continue;
      if (fs.existsSync(output)) {
        fs.mkdirSync(path.join(work, 'stopped'), { recursive: true });
        fs.cpSync(output, path.join(work, 'stopped', `${name}-${Date.now()}`), { recursive: true });
        fs.rmSync(output, { recursive: true });
      }
      const log = fs.openSync(path.join(work, `${name}.log`), 'a');
      const code = await new Promise(done => spawn(node(work), args, { cwd: checkout(work), env: at(bin(work), ...(tool === 'qmd' ? [path.join(work, 'qmd/bin')] : [])), stdio: ['ignore', log, log] }).on('close', done));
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
  if (command === 'prepare' && work) await prepare(path.resolve(work));
  else if (command === 'run' && work) await run(path.resolve(work), flag === '--dry');
  else throw new Error('Usage: run.mjs prepare WORK | run.mjs run WORK [--dry]');
}
