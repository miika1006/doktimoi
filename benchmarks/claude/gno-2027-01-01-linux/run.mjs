#!/usr/bin/env node
// Prepares and makes the runs of this comparison (rules: README.md beside this file).
//   node benchmarks/claude/gno-2027-01-01-linux/run.mjs prepare WORK            (checkout, tools, models, Doktimoi's indexes; no agent)
//   node benchmarks/claude/gno-2027-01-01-linux/run.mjs index WORK              (GNO's indexes with vectors; hours without a GPU; no agent)
//   node benchmarks/claude/gno-2027-01-01-linux/run.mjs run WORK ROUNDS [--dry] (may start before `index` is ready: a run waits for its folder)
// WORK is a folder outside the repository. Every command goes on where it stopped. A run cut off by a usage limit is
// moved to WORK/stopped and made again; a recorded run is never repeated.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url)), repo = path.resolve(here, '../../..');
/** What each folder holds: GNO's `context`, which its README tells people to write. */
export const TASKS = {
  'pdf-office': 'US federal directives, forms and statistics in PDF, Word and Excel',
  'mixed-notes': 'Digitraffic open traffic data: guides, API descriptions and release notes in Finnish and English',
  'fi-law': 'Finnish statutes in Finnish, one file per act',
  'course-fi': 'Finnish course material of Full Stack web development',
  'go-docs': 'Go documentation: tutorials, references and release notes',
  'word-fi': 'Finnish public documents in Word format',
  'ely-pdf': 'Finnish PDF reports of the regional ELY centres',
  'node-api': 'Node.js API documentation',
  'business-office': 'Working files of many trades in Excel, Word and PDF: price lists, rosters, protocols, policies',
  // Last, because its index takes GNO the longest.
  kubernetes: 'Kubernetes documentation: concepts, tasks and reference',
};
// Doktimoi's five runs on the other tasks are those of ../qmd-2027-01-01-linux: same code, model and Claude Code.
export const REUSED = ['kubernetes', 'fi-law', 'mixed-notes', 'node-api', 'go-docs'];
// ripgrep-all reads no Excel. bm25s reads text files only. Two rounds each.
const SMALL = { rga: ['pdf-office', 'mixed-notes', 'kubernetes', 'fi-law'], bm25s: ['mixed-notes', 'kubernetes', 'fi-law'] }, SMALL_ROUNDS = 2;
export const TOOLS = ['doktimoi', 'gno', ...Object.keys(SMALL)];
const CLAUDE = '2.1.358', MODEL = 'claude-opus-5-5';
// GNO's models use every processor, so its runs go one at a time; the other tools need little.
const LANES = [{ tools: ['gno'], atOnce: 1 }, { tools: ['doktimoi', ...Object.keys(SMALL)], atOnce: 2 }];

export function jobs(rounds) {
  return Array.from({ length: rounds }, (_, i) => i + 1).flatMap(round => Object.keys(TASKS).flatMap(task => TOOLS
    .filter(tool => tool === 'gno' || tool === 'doktimoi' && !REUSED.includes(task) || round <= SMALL_ROUNDS && SMALL[tool]?.includes(task))
    .map(tool => ({ task, tool, round, name: `${task}-${tool}-${round}` }))));
}

function must(command, args, options = {}) {
  const done = spawnSync(command, args, { stdio: ['ignore', 'inherit', 'inherit'], ...options });
  if (done.status !== 0) throw new Error(`${command} ${args.join(' ')}: ${done.error?.message ?? `exit ${done.status}`}`);
}
const npm = (args, options) => must('npm', args, { shell: process.platform === 'win32', ...options });
const bin = work => path.join(work, 'claude/node_modules/.bin'), node = work => path.join(bin(work), path.basename(process.execPath));
const checkout = work => path.join(work, 'doktimoi'), slash = file => file.replace(/\\/g, '/');
const docsOf = (work, task) => path.join(checkout(work), task === 'kubernetes' ? 'examples/kubernetes/docs' : `benchmarks/corpora/${task}/docs`);
const configOf = (work, tool, task) => path.join(work, 'configs', tool === 'gno' ? `gno-${task}.json` : `${tool}.json`);
const gnoBin = work => path.join(work, 'gno-bin', process.platform === 'win32' ? 'gno.cmd' : 'gno');
const gnoEnv = (work, folder) => ({ GNO_CONFIG_DIR: slash(path.join(folder, 'config')), GNO_DATA_DIR: slash(path.join(folder, 'data')), GNO_CACHE_DIR: slash(path.join(work, 'cache')), GNO_NO_AUTO_DOWNLOAD: '1', GNO_NO_PAGER: '1' });

/** GNO's default preset, with the hashes that Hugging Face publishes. */
const MODELS = [
  ['embed', 'hf:Qwen/Qwen3-Embedding-0.6B-GGUF/Qwen3-Embedding-0.6B-Q8_0.gguf', '06507c7b42688469c4e7298b0a1e16deff06caf291cf0a5b278c308249c3e439'],
  ['rerank', 'hf:ggml-org/Qwen3-Reranker-0.6B-Q8_0-GGUF/qwen3-reranker-0.6b-q8_0.gguf', '22c9979ce4fbcdc5acdc310c6641c32797eff1aa980b8f7a2db8a8ea23429a48'],
  ['expand', 'hf:guiltylemon/gno-expansion-slim-retrieval-v1/gno-expansion-auto-entity-lock-default-mix-lr95-f16.gguf', '3b20c99404c2c1d66ad695489bf91cf5b5d3369e8055d5587fc60507ceac3338'],
  ['gen', 'hf:unsloth/Qwen3-1.7B-GGUF/Qwen3-1.7B-Q4_K_M.gguf', 'b139949c5bd74937ad8ed8c8cf3d9ffb1e99c866c823204dc42c0d91fa181897'],
];

// Claude Code otherwise moves a command to the background after ten minutes at most, and the run ends with a second turn.
const PATIENT = { BASH_MAX_TIMEOUT_MS: '1800000', MCP_TIMEOUT: '120000', MCP_TOOL_TIMEOUT: '1800000', CLAUDE_CODE_DISABLE_BACKGROUND_TASKS: '1' };
const CITE = 'Cite every fact with its corpus file path and the line or page the tool output shows.';
const INSTRUCTIONS = work => 'That file is the block which `gno agents install` keeps in Claude\'s instructions, and the complete gno skill it names is '
  + `${slash(path.join(work, 'gno-skill/references/gno-skill.md'))} (cat): load it when you need more than the block says. The collection docs is indexed with vectors and all models are on this computer. `
  + 'GNO\'s MCP server is connected too, with its tools named mcp__gno__. As GNO\'s guide says, start with gno_context when evidence is needed: call it first for every question, with the question as the goal and budgetTokens 40000 '
  + '(the budget counts bytes, mostly bookkeeping, so a smaller one or several questions in one goal leave out needed passages), many calls at once. Answer from the bundles, and use the ladder of the block only for what they leave open. '
  + 'Time does not matter here, so never choose a search for its speed; go down the ladder whenever a result leaves something open. Give every gno query, vsearch, ask and context build a Bash timeout of 1800000. '
  + `Never run setup, init, index, update, embed, models pull, capture, remember, serve, daemon or downloads. ${CITE}`;

/** The measured code is the commit named in measured-commit.txt, so later edits of this checkout change nothing. */
async function prepare(work) {
  for (const folder of ['configs', 'gno-bin', 'gno-skill/references/recipes', 'cache/models']) fs.mkdirSync(path.join(work, folder), { recursive: true });
  if (!fs.existsSync(path.join(work, 'claude'))) npm(['install', '--no-audit', '--no-fund', '--prefix', path.join(work, 'claude'), `@anthropic-ai/claude-code@${CLAUDE}`]);
  // The runner puts the folder of its own Node first on PATH, and another `claude` can sit beside that Node.
  if (!fs.existsSync(node(work))) { fs.copyFileSync(process.execPath, node(work)); fs.chmodSync(node(work), 0o755); }
  const commit = fs.readFileSync(path.join(here, 'measured-commit.txt'), 'utf8').trim();
  if (!fs.existsSync(checkout(work))) must('git', ['-C', repo, 'worktree', 'add', '--detach', checkout(work), commit]);
  must('git', ['-C', checkout(work), 'checkout', '-q', '--detach', commit]);
  const skill = path.join(checkout(work), 'plugin/skills/doktimoi');
  if (!fs.existsSync(path.join(skill, 'node_modules'))) npm(['ci', '--no-audit', '--no-fund', '--prefix', skill]);

  const { PINS, buildConfigs } = await import(pathToFileURL(path.join(checkout(work), 'benchmarks/competitors/make-configs.mjs')).href);
  for (const [name, folder] of [['gno', 'gno'], ['rga', 'ripgrep-all'], ['bm25s', 'claude-skills']]) {
    if (!fs.existsSync(path.join(work, folder))) must('git', ['clone', '-q', PINS[name].repository, path.join(work, folder)]);
    must('git', ['-C', path.join(work, folder), 'checkout', '-q', PINS[name].commit]);
  }
  const gno = path.join(work, 'gno'), bun = process.env.BUN ?? 'bun';
  // `bun install` ends with the developers' git hooks, which need a tool that is not in the packages.
  if (!fs.existsSync(path.join(gno, 'node_modules'))) must(bun, ['install', '--production', '--frozen-lockfile', '--ignore-scripts'], { cwd: gno });
  if (process.platform === 'win32') fs.writeFileSync(gnoBin(work), `@"${bun}" "${path.join(gno, 'src/index.ts')}" %*\r\n`);
  else fs.writeFileSync(gnoBin(work), `#!/bin/sh\nexec ${bun} ${path.join(gno, 'src/index.ts')} "$@"\n`, { mode: 0o755 });
  const exe = process.platform === 'win32' ? '.exe' : '', rga = path.join(work, `ripgrep-all/target/release/rga${exe}`), venv = path.join(work, 'py');
  if (!fs.existsSync(rga)) must('cargo', ['build', '--release', '--locked', '--bins'], { cwd: path.join(work, 'ripgrep-all') });
  const python = path.join(venv, process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python');
  if (!fs.existsSync(python)) { must(process.platform === 'win32' ? 'python' : 'python3', ['-m', 'venv', venv]); must(python, ['-m', 'pip', '-q', 'install', 'bm25s==0.3.18']); }

  const entries = [];
  for (const [type, uri, sha256] of MODELS) {
    const file = path.join(work, 'cache/models', path.posix.basename(uri)), [, owner, name, model] = uri.match(/^hf:([^/]+)\/([^/]+)\/(.+)$/);
    if (!fs.existsSync(file)) must('curl', ['-sSfL', '-o', file, `https://huggingface.co/${owner}/${name}/resolve/main/${model}`]);
    const hash = crypto.createHash('sha256');
    for await (const chunk of fs.createReadStream(file)) hash.update(chunk);
    if (hash.digest('hex') !== sha256) throw new Error(`${file} is not the published model`);
    entries.push({ uri, type, path: file, size: fs.statSync(file).size, checksum: sha256, cachedAt: new Date().toISOString(), verification: 'verified' });
  }
  // What `gno models pull` leaves beside the files.
  fs.writeFileSync(path.join(work, 'cache/models/manifest.json'), `${JSON.stringify({ version: '1.0', models: entries }, null, 2)}\n`);

  // GNO puts a short protocol into the agent's instruction file and a large skill that the agent loads when it needs it. Both as they are installed.
  const home = path.join(work, 'gno-skill/installed');
  fs.mkdirSync(home, { recursive: true });
  must(gnoBin(work), ['agents', 'install', '--target', 'claude'], { env: { ...process.env, CLAUDE_CONFIG_DIR: home } });
  fs.copyFileSync(path.join(home, 'CLAUDE.md'), path.join(work, 'gno-skill/SKILL.md'));
  const from = path.join(gno, 'assets/skill'), to = path.join(work, 'gno-skill/references');
  fs.cpSync(from, to, { recursive: true });
  fs.renameSync(path.join(to, 'SKILL.md'), path.join(to, 'gno-skill.md'));

  const small = buildConfigs({ competitorsDir: slash(work), python: slash(python), rga: slash(rga), rgx: '/unused', qmd: { command: '/unused' } });
  for (const tool of Object.keys(SMALL)) fs.writeFileSync(configOf(work, tool), `${JSON.stringify(small[tool], null, 2)}\n`);
  const command = slash(gnoBin(work)), call = (...argsPrefix) => ({ command, argsPrefix, alias: 'gno' });
  for (const [task, description] of Object.entries(TASKS)) {
    fs.writeFileSync(configOf(work, 'gno', task), `${JSON.stringify({ name: 'gno', ...PINS.gno, sourcePath: slash(gno), skillPath: slash(path.join(work, 'gno-skill/SKILL.md')),
      retrieval: 'hybrid', hybridEvidence: 'gno-query', agentMinutes: 180, backend: { requested: 'cpu' }, env: { ...gnoEnv(work, '{workspace}/gno'), ...PATIENT },
      artifacts: entries.map(({ path: file, checksum }) => ({ path: file, sha256: checksum })),
      setup: [{ command: node(work), args: [fileURLToPath(import.meta.url), 'copy-index', work, task, '{workspace}/gno', '{docs}'] }, { command, args: ['context', 'add', 'docs:', description] }],
      preflight: { command, args: ['query', 'what these documents are about', '--fast', '--explain', '-n', '3'] }, instructions: INSTRUCTIONS(work),
      mcp: { name: 'gno', command: node(work), args: [slash(path.join(here, 'text-mcp.mjs')), command, 'mcp'], search: ['gno_context', 'gno_query', 'gno_search', 'gno_vsearch', 'gno_ask'] },
      searchCommands: [call('query'), call('search'), call('vsearch'), call('ask'), call('context', 'build')],
      readCommands: [...['get', 'multi-get', 'ls', 'status', 'peek', 'links', 'backlinks', 'similar', 'graph', 'tags', 'changes', 'doctor'].map(name => call(name)), call('context', 'list'), call('context', 'verify'), call('skill', 'show'), call('collection', 'list'), call('models', 'list')],
    }, null, 2)}\n`);
  }

  for (const task of Object.keys(TASKS).filter(name => !REUSED.includes(name))) {
    const corpus = path.join(checkout(work), 'benchmarks/corpora', task), copy = path.join(work, 'prepared', task), ready = `${copy}.ready`;
    if (fs.existsSync(path.join(corpus, 'sources.json'))) must(process.execPath, [path.join(checkout(work), 'benchmarks/corpora/fetch-docs.mjs'), corpus]);
    if (fs.existsSync(ready)) continue;
    fs.cpSync(path.join(corpus, 'docs'), copy, { recursive: true });
    must(process.execPath, [path.join(skill, 'scripts/doktimoi.mjs'), 'build', copy], { stdio: ['ignore', 'ignore', 'inherit'], env: { ...process.env, DOKTIMOI_UPDATE_WAIT_MS: '3600000' } });
    fs.writeFileSync(ready, '');
    console.log(`doktimoi: ${task} indexed`);
  }
}

const gno = (work, task, args, options) => spawnSync(gnoBin(work), args, { encoding: 'utf8', env: { ...process.env, ...gnoEnv(work, path.join(work, 'index', task)) }, ...options });
/** True when every piece of the folder has its vector. */
function embedded(work, task) {
  const [, chunks, vectors] = gno(work, task, ['status']).stdout?.match(/docs: \d+ docs, (\d+) chunks, (\d+) embedded/) ?? [];
  return chunks !== undefined && chunks === vectors;
}

function index(work) {
  for (const task of Object.keys(TASKS)) {
    const run = args => gno(work, task, args, { stdio: ['ignore', 'ignore', 'inherit'] });
    if (!fs.existsSync(path.join(work, 'index', task, 'data/index-default.sqlite'))) {
      for (const folder of ['config', 'data']) fs.mkdirSync(path.join(work, 'index', task, folder), { recursive: true });
      // `gno setup` refuses a folder with file names like secret.md, so its two ordinary steps are used.
      for (const args of [['init'], ['collection', 'add', docsOf(work, task), '--name', 'docs'], ['update', '--yes']]) run(args);
    }
    patient(path.join(work, 'index', task, 'config/index.yml'));
    for (let i = 0; i < 3 && !embedded(work, task); i++) run(['embed']);
    console.log(`${new Date().toISOString()} ${task} ${embedded(work, task) ? 'ready' : 'NOT READY'}`);
  }
}

/** Lets the models take as long as this computer needs: 30 seconds are too few for the query expansion, and for some pieces when other work goes on. */
function patient(file) {
  const text = fs.readFileSync(file, 'utf8').trimEnd();
  if (text.includes('inferenceTimeout:')) return;
  if (!text.endsWith('}')) throw new Error(`Unexpected form of ${file}`);
  fs.writeFileSync(file, `${text.slice(0, -1)},models: {loadTimeout: 600000,inferenceTimeout: 1200000}}\n`);
}

/** A run's own copy. The folder it names becomes the run's folder. */
function copyIndex(work, task, target, docs) {
  fs.cpSync(path.join(work, 'index', task), target, { recursive: true });
  const file = path.join(target, 'config/index.yml'), text = fs.readFileSync(file, 'utf8'), old = text.match(/path: (.*?),pattern:/)?.[1];
  if (!old) throw new Error(`Unexpected form of ${file}`);
  fs.writeFileSync(file, text.replace(old, () => slash(docs)));
  const db = new DatabaseSync(path.join(target, 'data/index-default.sqlite'));
  db.prepare('UPDATE collections SET path = ? WHERE name = ?').run(slash(docs), 'docs');
  db.close();
}

/** True when the folder holds a finished run, passed or not. An answer that is an error message, as at a usage limit, is none. */
function recorded(folder) {
  try {
    const { runs } = JSON.parse(fs.readFileSync(path.join(folder, 'summary.json'), 'utf8')), events = fs.readFileSync(path.join(folder, `1-${runs[0].mode}.events.jsonl`), 'utf8');
    return runs.length === 1 && events.trim().split('\n').map(line => JSON.parse(line)).findLast(({ type }) => type === 'result')?.is_error === false;
  } catch { return false; }
}

async function run(work, rounds, dry) {
  const todo = jobs(rounds).filter(({ name }) => !recorded(path.join(here, name))), corpora = path.join(checkout(work), 'benchmarks/corpora');
  const env = { ...process.env, PATH: [bin(work), path.join(work, 'gno-bin'), process.env.PATH].join(path.delimiter) };
  // As the runner starts it, so a wrong version is seen before any run.
  const claude = spawnSync('claude', ['--version'], { env, encoding: 'utf8', shell: process.platform === 'win32' }).stdout?.trim();
  if (!claude?.startsWith(CLAUDE)) throw new Error(`Claude Code ${CLAUDE} expected, found ${claude}`);
  let stopped = false;
  async function worker(queue) {
    while (queue.length && !stopped) {
      const { task, tool, name } = queue.shift(), output = path.join(here, name);
      const args = [path.join(checkout(work), 'benchmarks/agent-benchmark.mjs'), '--agent', 'claude', '--model', MODEL, '--effort', 'medium', '--pairs', '1', '--offline-replay', 'exclude', '--output', output,
        ...(task === 'kubernetes' ? [] : ['--corpus', path.join(corpora, task), '--task', path.join(corpora, task, 'task.md')]),
        ...(tool === 'doktimoi' ? ['--arm', 'plugin', '--prepared', path.join(work, 'prepared', task)] : ['--arm', 'competitor', '--competitor', configOf(work, tool, task), ...(tool === 'gno' ? ['--retrieval', 'hybrid'] : [])])];
      const ready = () => tool === 'gno' ? embedded(work, task) : tool !== 'doktimoi' || fs.existsSync(path.join(work, 'prepared', `${task}.ready`));
      while (!dry && !stopped && !ready()) await new Promise(done => setTimeout(done, 60_000));
      if (stopped) return;
      console.log(`${new Date().toISOString()} ${name}${dry ? `: node ${args.join(' ')}` : ''}`);
      if (dry) continue;
      if (fs.existsSync(output)) {
        fs.mkdirSync(path.join(work, 'stopped'), { recursive: true });
        fs.cpSync(output, path.join(work, 'stopped', `${name}-${Date.now()}`), { recursive: true });
        fs.rmSync(output, { recursive: true });
      }
      const log = fs.openSync(path.join(work, `${name}.log`), 'a');
      const code = await new Promise(done => spawn(node(work), args, { cwd: checkout(work), env, stdio: ['ignore', log, log] }).on('close', done));
      fs.closeSync(log);
      // A failed audit is a recorded run. Anything else, such as a usage limit, stops the rest.
      if (!recorded(output)) { stopped = true; console.log(`${name}: stopped with exit ${code}, see ${path.join(work, `${name}.log`)}`); }
    }
  }
  await Promise.all(LANES.flatMap(({ tools, atOnce }) => {
    const queue = todo.filter(({ tool }) => tools.includes(tool));
    return Array.from({ length: dry ? 1 : atOnce }, () => worker(queue));
  }));
  console.log(stopped ? 'stopped: run the same command again to go on' : `${todo.length} runs ${dry ? 'to make' : 'made'}`);
  if (stopped) process.exitCode = 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [command, work, ...rest] = process.argv.slice(2), root = work && path.resolve(work);
  if (command === 'prepare' && root) await prepare(root);
  else if (command === 'index' && root) index(root);
  else if (command === 'run' && root && Number(rest[0]) >= 1) await run(root, Number(rest[0]), rest[1] === '--dry');
  else if (command === 'copy-index') copyIndex(root, ...rest);
  else throw new Error('Usage: run.mjs prepare|index WORK | run.mjs run WORK ROUNDS [--dry]');
}
