import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const cli = fileURLToPath(new URL('../plugin/skills/doktimoi/scripts/doktimoi.mjs', import.meta.url));
const SEARCH_ANSWER = 'guide.md:1-3\n# Guide\n\nSERVER_TOKEN needs approval.\n';
// The shortest limit of a Unix socket path among the supported systems (macOS; Linux allows 107).
const SOCKET_PATH_LIMIT = 104;

/** Runs the CLI and returns its stdout, stderr and exit code. */
function run(args, env = {}) {
  const result = spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8', env: { ...process.env, ...env }, timeout: 120000, windowsHide: true });
  return { stdout: result.stdout, stderr: result.stderr, status: result.status };
}

/** Creates an indexed folder whose name has a space and an umlaut, and stops its server when the test ends. */
async function folder(t, env = {}) {
  const root = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi palvelin-')));
  await fs.writeFile(path.join(root, 'guide.md'), '# Guide\n\nSERVER_TOKEN needs approval.\n');
  assert.equal(run(['build', root], env).status, 0);
  t.after(async () => { run(['stop', root], env); await fs.rm(root, { recursive: true, force: true, maxRetries: 20, retryDelay: 250 }); });
  return root;
}

const readInfo = root => fs.readFile(path.join(root, '.doktimoi', 'server.json'), 'utf8').then(JSON.parse, () => null);
const exists = file => fs.stat(file).then(() => true, () => false);
const alive = pid => { try { process.kill(pid, 0); return true; } catch { return false; } };

/** Polls until the condition holds or `ms` pass. */
async function until(condition, ms = 10000) {
  for (const deadline = Date.now() + ms; Date.now() < deadline;) {
    if (await condition()) return true;
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  return false;
}

test('a started server listens on a path short enough for every OS and leaves no socket, lock or info file after stop', async t => {
  const root = await folder(t);
  assert.equal(run(['search', root, '--query', 'SERVER_TOKEN']).stdout, SEARCH_ANSWER);
  const info = await readInfo(root);
  assert.ok(info && alive(info.pid), 'a server runs for a folder name with a space and an umlaut');
  if (process.platform === 'win32') assert.match(info.pipe, /^\\\\\.\\pipe\\doktimoi-[0-9a-f]{16}$/);
  else {
    assert.ok(Buffer.byteLength(info.pipe) < SOCKET_PATH_LIMIT, `${info.pipe} is ${Buffer.byteLength(info.pipe)} bytes`);
    assert.ok(await exists(info.pipe), 'the socket file exists while the server runs');
  }
  assert.ok(await exists(path.join(root, '.doktimoi', 'server.lock')));
  assert.equal(run(['stop', root]).status, 0);
  assert.equal(alive(info.pid), false);
  assert.equal(await exists(path.join(root, '.doktimoi', 'server.json')), false);
  assert.equal(await exists(path.join(root, '.doktimoi', 'server.lock')), false, 'the lock is released');
  if (process.platform !== 'win32') assert.equal(await exists(info.pipe), false, 'the socket file is removed');
  await fs.rm(path.join(root, '.doktimoi'), { recursive: true });
});

test('searches and a rebuild work after the server was killed and left its lock and info file behind', async t => {
  const root = await folder(t);
  assert.equal(run(['search', root, '--query', 'SERVER_TOKEN']).stdout, SEARCH_ANSWER);
  const info = await readInfo(root);
  process.kill(info.pid, 'SIGKILL');
  assert.ok(await until(() => !alive(info.pid)), 'the server died');
  const started = Date.now();
  assert.equal(run(['search', root, '--query', 'SERVER_TOKEN']).stdout, SEARCH_ANSWER);
  assert.ok(Date.now() - started < 30000, `the search took ${Date.now() - started} ms`);
  assert.equal(run(['build', root]).status, 0);
  assert.equal(run(['search', root, '--query', 'SERVER_TOKEN']).stdout, SEARCH_ANSWER);
});

test('a temporary folder path longer than a Unix socket path limit does not break searches or reads', {
  skip: process.platform === 'win32' && 'Windows servers use named pipes, which have no such limit',
}, async t => {
  const long = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-long-')));
  const deep = path.join(long, 'd'.repeat(60), 'e'.repeat(60));
  await fs.mkdir(deep, { recursive: true });
  t.after(() => fs.rm(long, { recursive: true, force: true }));
  const env = { TMPDIR: deep };
  assert.ok(Buffer.byteLength(path.join(deep, 'doktimoi-0123456789abcdef.sock')) > 110);
  const root = await folder(t, env);
  assert.equal(run(['search', root, '--query', 'SERVER_TOKEN'], env).stdout, SEARCH_ANSWER);
  assert.equal(run(['read', root, 'guide.md:1-3'], env).stdout, SEARCH_ANSWER);
});

test('the plugin can be replaced while its search server runs', { skip: process.platform !== 'win32' && 'only Windows locks the working folder of a process' }, async t => {
  const root = await folder(t);
  const home = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-plugin-')));
  t.after(() => fs.rm(home, { recursive: true, force: true, maxRetries: 20, retryDelay: 250 }));
  const skill = path.resolve(path.dirname(cli), '..'), installed = path.join(home, 'installed');
  const packages = path.join(skill, 'node_modules');
  await fs.cp(skill, installed, { recursive: true, filter: source => source !== packages });
  await fs.symlink(packages, path.join(installed, 'node_modules'), 'junction');
  const search = spawnSync(process.execPath, [path.join(installed, 'scripts', 'doktimoi.mjs'), 'search', root, '--query', 'SERVER_TOKEN'], { encoding: 'utf8', timeout: 120000, windowsHide: true });
  assert.equal(search.stdout, SEARCH_ANSWER);
  const { pid } = await readInfo(root);
  await fs.rename(installed, path.join(home, 'replaced'));
  assert.ok(alive(pid), 'the server was running all the while');
});
