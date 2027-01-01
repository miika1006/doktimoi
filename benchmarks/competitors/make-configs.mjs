#!/usr/bin/env node
// Writes the competitor adapters for the pre-registered keyword-search comparison
// (benchmarks/preregistration.md, section 2) into configs/, from this machine's paths in
// machine.json (see machine.example.json). Every competitor is pinned to a commit; the runner
// refuses a checkout at any other commit. No config downloads a model or starts an MCP server.
// Usage: node benchmarks/competitors/make-configs.mjs [--machine FILE] [--check]
//   --check validates the configs with the runner's validator without writing them.
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { fileURLToPath } from 'node:url';
import { validateCompetitor } from '../agent-benchmark.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));

// Pinned 2026-12-08 (HEAD of each default branch). Moving a pin is a deviation in the
// pre-registration once section 8 is filled in.
export const PINS = {
  rga: { repository: 'https://github.com/phiresky/ripgrep-all', commit: 'fce1a28683142b3dbd6ea2f7b719d89c90aee227' },
  rgx: { repository: 'https://github.com/danalec/rgx', commit: '1dfbc6f128a84dedfae46b481bd4b1db3d229dc2' },
  qmd: { repository: 'https://github.com/tobi/qmd', commit: 'aa247d0ee2e5dc3b83e1270714c0f06ca94e2514' },
  gno: { repository: 'https://github.com/gmickel/gno', commit: '03a84d973cea4a934c42bf5cbc53a01e4cf99cdf' },
  'bm25-search': { repository: 'https://github.com/ozekimasaki/bm25-search', commit: 'f810eab50be33a5b5ea93adf75011201b7ceca05' },
  bm25s: { repository: 'https://github.com/oaustegard/claude-skills', commit: '7b6b657bde4fc9a7373ec9edabdbd572ae68ad31' },
  // The source of the version the run uses (tag recoll-v1.43.14); the binaries are that version's Ubuntu packages.
  recoll: { repository: 'https://framagit.org/medoc92/recoll', commit: '443fa5e53d466bdb4985ef062f3cc973e8bcff10' },
};

// Shared by every arm so that only the tool differs: cite the source path, and line or page.
const CITE = 'Cite every fact with its corpus file path and the line or page the tool output shows.';

/** Builds the configs from absolute machine paths; forward slashes work on every OS. */
export function buildConfigs(machine) {
  const dir = name => `${machine.competitorsDir}/${name}`;
  const skill = name => path.join(here, 'skills', name, 'SKILL.md').replace(/\\/g, '/');
  const bm25Script = `${dir('bm25-search')}/skills/bm25-search/scripts/bm25.py`;
  const bm25sScript = `${dir('claude-skills')}/bm25/scripts/bm25.py`;
  const qmd = { command: machine.qmd.command, prefix: machine.qmd.argsPrefix ?? [] };
  // Its launcher is called by the short name the project's skill uses; the run needs that folder on PATH.
  const qmdCall = (...args) => ({ command: qmd.command, argsPrefix: [...qmd.prefix, ...args], ...(qmd.prefix.length ? {} : { alias: 'qmd' }) });
  const node = process.execPath.replace(/\\/g, '/');
  const recollWsl = path.join(here, 'recoll-wsl.mjs').replace(/\\/g, '/');
  const qmdEnv = { QMD_CONFIG_DIR: '{workspace}/qmd-config', XDG_CACHE_HOME: '{workspace}/qmd-cache' };
  return {
    rga: {
      name: 'rga', ...PINS.rga, sourcePath: dir('ripgrep-all'), skillPath: skill('rga'),
      // The cache would otherwise persist between runs in the user's cache folder and make later runs faster.
      setup: [{ command: machine.rga, args: ['--rga-cache-path={workspace}/rga-cache', '--rga-list-adapters'] }],
      instructions: `Search the corpus at {docs} with rga, which also reads PDF and Office files. ${CITE}`,
      searchCommands: [{ command: machine.rga, argsPrefix: ['--rga-cache-path={workspace}/rga-cache'] }],
    },
    rgx: {
      name: 'rgx', ...PINS.rgx, sourcePath: dir('rgx'), skillPath: skill('rgx'),
      setup: [{ command: machine.rgx, args: ['--version'] }],
      instructions: `Search the corpus at {docs} with rgx, which also reads PDF and Office files. Never use --mcp, --serve or index builds. ${CITE}`,
      searchCommands: [{ command: machine.rgx, argsPrefix: ['--no-config'] }],
    },
    qmd: {
      name: 'qmd', ...PINS.qmd, sourcePath: dir('qmd'), skillPath: `${dir('qmd')}/skills/qmd/SKILL.md`, env: qmdEnv,
      setup: [{ command: qmd.command, args: [...qmd.prefix, 'collection', 'add', '{docs}', '--name', 'docs', '--mask', '**/*.{md,html}'] }],
      instructions: `Use lexical BM25 search only (qmd search) with collection docs. Never run embed, query, vsearch, pull, model or downloads. ${CITE}`,
      searchCommands: [qmdCall('search')],
      readCommands: [qmdCall('get'), qmdCall('multi-get'), qmdCall('ls'), qmdCall('status'), qmdCall('collection', 'list')],
    },
    'bm25-search': {
      name: 'bm25-search', ...PINS['bm25-search'], sourcePath: dir('bm25-search'), skillPath: `${dir('bm25-search')}/skills/bm25-search/SKILL.md`,
      // The index goes to {docs}/.bm25 inside this run's corpus copy; status logs how many files it took.
      setup: [{ command: machine.python, args: [bm25Script, 'index', '--force', '{docs}'] }, { command: machine.python, args: [bm25Script, 'status', '{docs}'] }],
      instructions: `The index is built. Search with --root {docs}; use --mode doc for prose questions. Read the returned path:start-end ranges. ${CITE}`,
      searchCommands: [{ command: machine.python, argsPrefix: [bm25Script, 'search', '--root', '{docs}'] }],
    },
    bm25s: {
      name: 'bm25s', ...PINS.bm25s, sourcePath: dir('claude-skills'), skillPath: `${dir('claude-skills')}/bm25/SKILL.md`,
      // --no-cache: the skill's cache path is fixed to /home/claude, which other machines lack.
      setup: [{ command: machine.python, args: ['-c', 'import bm25s; print(bm25s.__version__)'] }],
      instructions: `The skill's script is ${bm25sScript}; ignore the /mnt paths in SKILL.md. Search the corpus at {docs} with one or more quoted queries. ${CITE}`,
      searchCommands: [{ command: machine.python, argsPrefix: [bm25sScript, '--no-cache', '{docs}'] }],
    },
    recoll: {
      name: 'recoll', ...PINS.recoll, sourcePath: dir('recoll'), skillPath: skill('recoll'),
      // Recoll runs in WSL (no free native Windows build); the wrapper keeps one index per run and prints Windows paths.
      setup: [{ command: node, args: [recollWsl, 'index', '{docs}'] }],
      instructions: `The index of {docs} is built. Run recollq as "${node}" "${recollWsl}" search "{docs}" followed by recollq's options and the query. ${CITE}`,
      searchCommands: [{ command: node, argsPrefix: [recollWsl, 'search', '{docs}'] }],
    },
  };
}

function main() {
  const { values } = parseArgs({ options: { machine: { type: 'string', default: path.join(here, 'machine.json') }, check: { type: 'boolean', default: false } } });
  const machine = JSON.parse(fs.readFileSync(values.machine, 'utf8'));
  const configs = buildConfigs(machine);
  for (const config of Object.values(configs)) validateCompetitor(config);
  if (values.check) { console.log(`valid: ${Object.keys(configs).join(' ')}`); return; }
  fs.mkdirSync(path.join(here, 'configs'), { recursive: true });
  for (const [name, config] of Object.entries(configs)) fs.writeFileSync(path.join(here, 'configs', `${name}.json`), JSON.stringify(config, null, 2) + '\n');
  console.log(`wrote ${Object.keys(configs).map(name => `configs/${name}.json`).join(' ')}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
