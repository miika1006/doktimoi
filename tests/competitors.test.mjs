import test from 'node:test';
import assert from 'node:assert/strict';
import { buildConfigs, PINS } from '../benchmarks/competitors/make-configs.mjs';
import { validateCompetitor } from '../benchmarks/agent-benchmark.mjs';

const machine = {
  competitorsDir: '/opt/competitors', python: '/usr/bin/python3', rga: '/opt/competitors/ripgrep-all/target/release/rga',
  rgx: '/opt/competitors/rgx/target/release/rgx', qmd: { command: '/usr/bin/node', argsPrefix: ['/opt/competitors/qmd/dist/qmd.js'] },
};
const winMachine = {
  competitorsDir: 'C:/TEMP/c', python: 'C:/Python313/python.exe', rga: 'C:/TEMP/c/rga.exe', rgx: 'C:/TEMP/c/rgx.exe',
  qmd: { command: 'C:/nvm4w/nodejs/node.exe', argsPrefix: ['C:/TEMP/c/qmd/dist/qmd.js'] },
};

test('competitor configs pass the runner validator and stay keyword-only', () => {
  for (const config of Object.values(buildConfigs(process.platform === 'win32' ? winMachine : machine))) {
    validateCompetitor(config);
    assert.equal(config.retrieval ?? 'lexical', 'lexical');
    assert.match(config.commit, /^[a-f0-9]{40}$/);
    assert.equal(config.commit, PINS[config.name].commit);
    const commands = JSON.stringify([config.setup, config.searchCommands, config.readCommands ?? []]);
    assert.doesNotMatch(commands, /"(?:embed|vsearch|query|pull|--mcp|--serve)"/);
  }
});
