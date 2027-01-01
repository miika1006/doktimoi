#!/usr/bin/env node
// Prepares and makes the 50 runs of this comparison (rules: README.md beside this file).
//   node benchmarks/claude/qmd-2027-01-01-linux/run.mjs prepare WORK   (checkout, packages, QMD, Claude Code; no agent)
//   node benchmarks/claude/qmd-2027-01-01-linux/run.mjs run WORK [--dry]
// The second series, QMD's search with its local models (the models must be in WORK/models, see README.md):
//   node benchmarks/claude/qmd-2027-01-01-linux/run.mjs prepare-semantic WORK   (moves WORK's checkout to the second commit; no agent)
//   node benchmarks/claude/qmd-2027-01-01-linux/run.mjs run-semantic WORK [--dry]
// WORK is a folder outside the repository. Both commands go on where they stopped. A run cut off by a usage limit is
// moved to WORK/stopped and made again; a recorded run is never repeated.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url)), repo = path.resolve(here, '../../..');
export const TASKS = ['kubernetes', 'fi-law', 'mixed-notes', 'node-api', 'go-docs'], TOOLS = ['doktimoi', 'qmd'], SEMANTIC = 'qmd-semantic';
const CLAUDE = '2.1.358', MODEL = 'claude-opus-5-5', ROUNDS = 5, AT_ONCE = 3;
// The reranker uses every processor, so two runs side by side would only make each other slower.
const SEMANTIC_AT_ONCE = 1;

/** The runs in order: both tools side by side in every round, the first one alternating. */
export function jobs() {
  const list = [];
  for (let round = 1; round <= ROUNDS; round++) TASKS.forEach((task, i) => {
    for (const tool of (round + i) % 2 ? [...TOOLS].reverse() : TOOLS) list.push({ task, tool, round, name: `${task}-${tool}-${round}` });
  });
  return list;
}

/** The second series: the same five rounds of QMD with its models. */
export const semanticJobs = () => Array.from({ length: ROUNDS }, (_, i) => TASKS.map(task => ({ task, tool: SEMANTIC, round: i + 1, name: `${task}-${SEMANTIC}-${i + 1}` }))).flat();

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

const MODELS = ['hf_ggml-org_embeddinggemma-300M-Q8_0.gguf', 'hf_ggml-org_qwen3-reranker-0.6b-q8_0.gguf', 'hf_tobil_qmd-query-expansion-1.7B-q4_k_m.gguf'];
const docsOf = (work, task) => path.join(checkout(work), task === 'kubernetes' ? 'examples/kubernetes/docs' : `benchmarks/corpora/${task}/docs`);

/** One index with vectors per task, and the adapter that gives every run its own copy. Embedding takes hours without a GPU and goes on where it stopped. */
async function prepareSemantic(work) {
  must('git', ['-C', checkout(work), 'checkout', '-q', '--detach', fs.readFileSync(path.join(here, 'measured-commit-semantic.txt'), 'utf8').trim()]);
  const artifacts = MODELS.map(name => path.join(work, 'models', name)).map(file => ({ path: file, sha256: crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex') }));
  const base = JSON.parse(fs.readFileSync(config(work), 'utf8')), [add] = base.setup, call = (...argsPrefix) => ({ ...base.searchCommands[0], argsPrefix });
  for (const task of TASKS) {
    const index = path.join(work, 'semantic', task), env = { ...process.env, QMD_FORCE_CPU: '1', QMD_CONFIG_DIR: path.join(index, 'config'), XDG_CACHE_HOME: index };
    linkModels(work, path.join(index, 'qmd'));
    if (!fs.existsSync(path.join(index, 'qmd/index.sqlite'))) must(add.command, add.args.map(arg => arg === '{docs}' ? docsOf(work, task) : arg), { env });
    must(add.command, ['embed'], { env });
    fs.writeFileSync(path.join(work, `${SEMANTIC}-${task}.json`), `${JSON.stringify({ ...base, name: SEMANTIC, retrieval: 'hybrid', hybridEvidence: 'qmd-query', agentMinutes: 180, artifacts,
      backend: { requested: 'cpu' }, env: { ...base.env, QMD_FORCE_CPU: '1' },
      setup: [{ command: node(work), args: [fileURLToPath(import.meta.url), 'copy-index', work, task, '{workspace}/qmd-cache/qmd'] }, add,
        { command: add.command, args: ['context', 'add', 'qmd://docs', CONTEXT[task]] }],
      preflight: { command: add.command, args: ['query', 'lex: documentation\nvec: what this documentation is about', '-c', 'docs', '-n', '3', '--no-rerank', '--format', 'json', '--explain'] },
      instructions: INSTRUCTIONS, searchCommands: [call('query'), call('search'), call('vsearch')] }, null, 2)}\n`);
  }
}
const CONTEXT = { kubernetes: 'Kubernetes documentation: concepts, tasks and reference', 'fi-law': 'Finnish statutes in Finnish, one file per act',
  'mixed-notes': 'Digitraffic open traffic data: guides, API descriptions and release notes in Finnish and English', 'node-api': 'Node.js API documentation', 'go-docs': 'Go documentation: tutorials, references and release notes' };
const INSTRUCTIONS = 'The collection docs is indexed with vectors and all models are on this computer. Start every question with a structured qmd query, the default mode of the skill; after that search as you see fit. '
  + 'Time does not matter here, so never choose a search for its speed. Give every qmd query a Bash timeout of 600000. The quoting $\'...\' of the skill is allowed. Never run embed, update, pull or downloads. Cite every fact with its corpus file path and the line or page the tool output shows.';

function linkModels(work, folder) {
  fs.mkdirSync(folder, { recursive: true });
  if (!fs.existsSync(path.join(folder, 'models'))) fs.symlinkSync(path.join(work, 'models'), path.join(folder, 'models'), 'junction');
}

/** True when the folder holds a finished run, passed or not. An answer that is an error message, as at a usage limit, is none. */
function recorded(folder) {
  try {
    const { runs } = JSON.parse(fs.readFileSync(path.join(folder, 'summary.json'), 'utf8')), events = fs.readFileSync(path.join(folder, `1-${runs[0].mode}.events.jsonl`), 'utf8');
    return runs.length === 1 && events.trim().split('\n').map(line => JSON.parse(line)).findLast(({ type }) => type === 'result')?.is_error === false;
  } catch { return false; }
}

async function run(work, dry, list = jobs(), atOnce = AT_ONCE) {
  const queue = list.filter(({ name }) => !recorded(path.join(here, name))), left = queue.length, corpora = path.join(checkout(work), 'benchmarks/corpora');
  const at = (...folders) => ({ ...process.env, PATH: [...folders, process.env.PATH].join(path.delimiter) });
  // As the runner starts it, so a wrong version is seen before any run.
  const claude = spawnSync('claude', ['--version'], { env: at(bin(work)), encoding: 'utf8', shell: process.platform === 'win32' }).stdout?.trim();
  if (!claude?.startsWith(CLAUDE)) throw new Error(`Claude Code ${CLAUDE} expected, found ${claude}`);
  let stopped = false;
  async function worker() {
    while (queue.length && !stopped) {
      const { task, tool, name } = queue.shift(), output = path.join(here, name);
      const args = [path.join(checkout(work), 'benchmarks/agent-benchmark.mjs'), '--agent', 'claude', '--model', MODEL, '--effort', 'medium', '--pairs', '1', '--offline-replay', 'exclude', '--output', output,
        ...(task === 'kubernetes' ? [] : ['--corpus', path.join(corpora, task), '--task', path.join(corpora, task, 'task.md')]),
        ...(tool === SEMANTIC ? ['--retrieval', 'hybrid'] : []), ...(tool !== 'doktimoi' ? ['--arm', 'competitor', '--competitor', tool === SEMANTIC ? path.join(work, `${SEMANTIC}-${task}.json`) : config(work)] : ['--arm', 'plugin'])];
      console.log(`${new Date().toISOString()} ${name}${dry ? `: node ${args.join(' ')}` : ''}`);
      if (dry) continue;
      if (fs.existsSync(output)) {
        fs.mkdirSync(path.join(work, 'stopped'), { recursive: true });
        fs.cpSync(output, path.join(work, 'stopped', `${name}-${Date.now()}`), { recursive: true });
        fs.rmSync(output, { recursive: true });
      }
      const log = fs.openSync(path.join(work, `${name}.log`), 'a');
      const code = await new Promise(done => spawn(node(work), args, { cwd: checkout(work), env: at(bin(work), ...(tool !== 'doktimoi' ? [path.join(work, 'qmd/bin')] : [])), stdio: ['ignore', log, log] }).on('close', done));
      fs.closeSync(log);
      // A failed audit is a recorded run. Anything else, such as a usage limit, stops the rest.
      if (!recorded(output)) { stopped = true; console.log(`${name}: stopped with exit ${code}, see ${path.join(work, `${name}.log`)}`); }
    }
  }
  await Promise.all(Array.from({ length: dry ? 1 : atOnce }, worker));
  console.log(stopped ? 'stopped: run the same command again to go on' : `${left} runs ${dry ? 'to make' : 'made'}`);
  if (stopped) process.exitCode = 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [command, work, flag] = process.argv.slice(2);
  if (command === 'prepare' && work) await prepare(path.resolve(work));
  else if (command === 'run' && work) await run(path.resolve(work), flag === '--dry');
  else if (command === 'prepare-semantic' && work) await prepareSemantic(path.resolve(work));
  else if (command === 'run-semantic' && work) await run(path.resolve(work), flag === '--dry', semanticJobs(), SEMANTIC_AT_ONCE);
  else if (command === 'copy-index') {
    const [, , , task, target] = process.argv.slice(1);
    linkModels(work, target);
    fs.copyFileSync(path.join(work, 'semantic', task, 'qmd/index.sqlite'), path.join(target, 'index.sqlite'));
  } else throw new Error('Usage: run.mjs prepare|prepare-semantic WORK | run.mjs run|run-semantic WORK [--dry]');
}
