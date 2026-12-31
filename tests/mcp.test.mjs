import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { openProject } from '../plugin/skills/doktimoi/scripts/doktimoi.mjs';
import { toolArgs } from '../plugin/skills/doktimoi/scripts/mcp.mjs';

const cli = fileURLToPath(new URL('../plugin/skills/doktimoi/scripts/doktimoi.mjs', import.meta.url));
const env = { ...process.env, DOKTIMOI_NO_SERVER: '1', DOKTIMOI_USAGE: '0' };

/** Sends JSON-RPC lines to `doktimoi mcp` and resolves with the parsed answers once stdin closes. */
function session(messages) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [cli, 'mcp'], { env, stdio: ['pipe', 'pipe', 'inherit'] });
    let out = '';
    child.stdout.on('data', chunk => { out += chunk; });
    child.on('error', reject);
    child.on('close', () => resolve(out.trim().split('\n').map(line => JSON.parse(line))));
    child.stdin.end(messages.map(message => typeof message === 'string' ? message : JSON.stringify(message)).join('\n') + '\n');
  });
}

test('the MCP server lists two read-only tools and answers like the CLI, byte for byte', async t => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi mcp '));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  await fs.writeFile(path.join(dir, 'policy.md'), '# Returns\n\nThe return window is fourteen days.\n\n# Fees\n\nDelivery costs 5 euros.\n');
  const project = await openProject(dir);
  await project.sync();
  await project.close();
  const call = (id, name, args) => ({ jsonrpc: '2.0', id, method: 'tools/call', params: { name, arguments: args } });
  const answers = await session([
    { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-03-26', capabilities: {}, clientInfo: { name: 't', version: '0' } } },
    { jsonrpc: '2.0', method: 'notifications/initialized' },
    { jsonrpc: '2.0', id: 2, method: 'tools/list' },
    call(3, 'doktimoi_batch', { folder: dir, asks: ['return window', 'delivery fee'], budget: 800 }),
    call(4, 'doktimoi_read', { folder: dir, refs: ['policy.md:1-3'] }),
    call(5, 'doktimoi_batch', { folder: os.tmpdir(), asks: ['x'] }),
    call(6, 'doktimoi_batch', { folder: dir, asks: [] }),
    call(7, 'doktimoi_build', { folder: dir }),
    { jsonrpc: '2.0', id: 8, method: 'resources/list' },
    'not json',
    call(9, 'doktimoi_batch', { folder: dir, asks: ['-v return window'] }),
  ]);
  assert.deepEqual(answers.map(answer => answer.id), [1, 2, 3, 4, 5, 6, 7, 8, null, 9]);
  assert.equal(answers[0].result.protocolVersion, '2025-03-26');
  assert.deepEqual(answers[1].result.tools.map(tool => [tool.name, tool.annotations.readOnlyHint]), [['doktimoi_batch', true], ['doktimoi_read', true]]);
  const cliText = args => spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8', env }).stdout.replace(/\n$/, '');
  assert.equal(answers[2].result.content[0].text, cliText(['batch', dir, '--ask', 'return window', '--ask', 'delivery fee', '--budget', '800']));
  assert.match(answers[2].result.content[0].text, /fourteen days/);
  assert.equal(answers[3].result.content[0].text, cliText(['read', dir, 'policy.md:1-3']));
  assert.equal(answers[4].result.isError, true);
  assert.match(answers[4].result.content[0].text, /No doktimoi index/);
  assert.match(answers[5].result.content[0].text, /asks must list 1-40 non-empty strings/);
  assert.match(answers[6].result.content[0].text, /Unknown tool: doktimoi_build/);
  assert.equal(answers[7].error.code, -32601);
  assert.equal(answers[8].error.code, -32700);
  assert.equal(answers[9].result.isError, false, 'a question may start with a dash');
  assert.match(answers[9].result.content[0].text, /fourteen days/);
  // The folder is never built: no index appears where there was none.
  await assert.rejects(fs.stat(path.join(os.tmpdir(), '.doktimoi', 'index.sqlite')));
});

test('tool arguments are validated and passed as separate arguments, never through a shell', () => {
  assert.deepEqual(toolArgs('doktimoi_batch', { folder: 'docs', asks: ['a; rm -rf /', '$(id)'], path: ['x y'], where: ['k=v'] }, path.resolve('/base')),
    ['batch', path.resolve('/base', 'docs'), '--ask=a; rm -rf /', '--ask=$(id)', '--path=x y', '--where=k=v']);
  // A cut read of a converted passage ends with `Continue: read "a.pdf:page:1:extracted-lines:1-60" --from 41`.
  assert.deepEqual(toolArgs('doktimoi_read', { folder: 'docs', refs: ['a.pdf:page:1:extracted-lines:1-60'], from: 41 }, path.resolve('/base')),
    ['read', path.resolve('/base', 'docs'), '--from', '41', '--', 'a.pdf:page:1:extracted-lines:1-60']);
  assert.deepEqual(toolArgs('doktimoi_read', { folder: 'docs', refs: ['-notes.md:1-3'] }, path.resolve('/base')),
    ['read', path.resolve('/base', 'docs'), '--', '-notes.md:1-3']);
  for (const [args, message] of [
    [{ folder: 'd', asks: ['a'], budget: 100 }, /budget must be an integer from 256 to 6000/],
    [{ folder: 'd', asks: Array(41).fill('a') }, /asks must list 1-40/],
    [{ folder: 'd', asks: ['a'], extra: 1 }, /Unknown argument: extra/],
    [{ asks: ['a'] }, /Missing argument: folder/],
    [{ folder: ' ', asks: ['a'] }, /folder must be a non-empty string/],
  ]) assert.throws(() => toolArgs('doktimoi_batch', args), message);
});
