import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { createRequire } from 'node:module';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { openIndex } from '../plugin/skills/doktimoi/scripts/store.mjs';

const cli = fileURLToPath(new URL('../plugin/skills/doktimoi/scripts/doktimoi.mjs', import.meta.url));
const pluginRoot = fileURLToPath(new URL('../plugin', import.meta.url));
const skillRequire = createRequire(new URL('../plugin/skills/doktimoi/package.json', import.meta.url));
const lockfile = skillRequire('proper-lockfile');

/** Runs the CLI and returns its stdout, stderr and exit code. */
function run(args, env = {}, input) {
  // Run by an agent, repeated calls would print what its session has not seen yet.
  const { CLAUDE_CODE_SESSION_ID, CODEX_THREAD_ID, ...rest } = process.env;
  const result = spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8', env: { ...rest, ...env }, input, timeout: 120000, windowsHide: true });
  return { stdout: result.stdout, stderr: result.stderr, status: result.status };
}

/** Creates an indexed folder; `semantic` turns semantic search on without embedding anything, so no model is needed. */
async function folder(t, semantic) {
  const root = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-server-')));
  await fs.writeFile(path.join(root, 'guide.md'), '# Guide\n\nSERVER_TOKEN needs approval.\n\n# Other\n\nUnrelated text.');
  assert.equal(run(['build', root]).status, 0);
  if (semantic) {
    const index = openIndex(path.join(root, '.doktimoi', 'index.sqlite'));
    try { index.enableSemantic(); } finally { index.close(); }
  }
  t.after(async () => { await stopServer(root); await fs.rm(root, { recursive: true, force: true, maxRetries: 20, retryDelay: 250 }); });
  return root;
}

const readInfo = root => fs.readFile(path.join(root, '.doktimoi', 'server.json'), 'utf8').then(JSON.parse).catch(() => null);

/** Tells whether the folder's index has semantic search on, read beside any running server. */
function semanticOn(root) {
  const index = openIndex(path.join(root, '.doktimoi', 'index.sqlite'), { readOnly: true });
  try { return index.semantic(); } finally { index.close(); }
}

/** Sends one raw request line to a server and returns its parsed reply. */
function request(info, body) {
  return new Promise((resolve, reject) => {
    let data = '';
    const socket = net.connect(info.pipe, () => socket.write(`${JSON.stringify(body)}\n`));
    socket.setEncoding('utf8');
    socket.on('data', chunk => { data += chunk; });
    socket.on('error', reject);
    socket.on('close', () => { try { resolve(JSON.parse(data)); } catch (error) { reject(error); } });
  });
}

/** Stops the folder's server, if one runs, and waits until its process has exited. */
async function stopServer(root) {
  const info = await readInfo(root);
  if (!info) return;
  await request(info, { command: 'stop', token: info.token }).catch(() => {});
  for (let i = 0; i < 100 && alive(info.pid); i++) await new Promise(resolve => setTimeout(resolve, 100));
}

/** An unused address in the form the server gives its own pipe or socket. */
function serverPipe() {
  const name = `doktimoi-${randomBytes(8).toString('hex')}`;
  return process.platform === 'win32' ? `\\\\.\\pipe\\${name}` : path.join(os.tmpdir(), `${name}.sock`);
}

function alive(pid) { try { process.kill(pid, 0); return true; } catch { return false; } }

test('help prints usage without creating an index, taking the lock or starting a server', async t => {
  const root = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-help-')));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  for (const args of [['help'], ['--help'], ['search', root, '--query', 'x', '--help'], ['read', '-h']]) {
    const result = run(args);
    assert.equal(result.status, 0, args.join(' '));
    assert.match(result.stdout, /^Usage: node doktimoi\.mjs[\s\S]*--limit N +ranked results, 1-20[\s\S]*file\.md:N-M/);
    assert.equal(result.stderr, '');
  }
  assert.deepEqual(await fs.readdir(root), []);
  assert.match(run(['search', root, '--nope']).stderr, /^doktimoi: Unknown option '--nope'; run with --help for usage\n$/);
});

test('small batch rejects scope changes and extra arguments and falls back without leaking partial evidence', async t => {
  const root = await folder(t, false);
  const sub = path.join(root, 'sub');
  await fs.mkdir(sub);
  const args = ['batch', root, '--small'];
  assert.match(run(args).stdout, /SERVER_TOKEN[\s\S]*No omitted excerpts/);
  for (const invalid of [['batch', sub, '--small'], ['read', root, '--small'], [...args, '--path', 'sub'], [...args, '--requests', '[]']]) {
    const result = run(invalid);
    assert.equal(result.status, 1);
    assert.equal(result.stdout, '');
  }
  await fs.writeFile(path.join(root, 'extra.txt'), 'hidden '.repeat(4000));
  const result = run(args);
  assert.equal(result.status, 0);
  assert.match(result.stdout, /Use normal v1/);
  assert.doesNotMatch(result.stdout, /hidden|SERVER_TOKEN/);
});

test('invalid v1 result limits point to the budget option without accepting either spelling', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-batch-limit-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const q = { ask: 'Cost?', queries: ['delivery fee'] };
  const request = { v: 1, questions: [q] };
  for (const [payload, args] of [[{ ...request, limit: 3 }, []], [{ ...request, questions: [{ ...q, limit: 3 }] }, []], [request, ['--limit', '3']]]) {
    const result = run(['batch', root, ...args], {}, JSON.stringify(payload));
    assert.equal(result.status, 1);
    assert.match(result.stderr, /Remove both limit and --limit\. Use --budget N outside the JSON/);
  }
  assert.deepEqual(await fs.readdir(root), []);
});

test('lexical searches and the session-start hook reuse a server without enabling a model', async t => {
  const root = await folder(t, false);
  const direct = { DOKTIMOI_NO_SERVER: '1' };
  const search = ['search', root, '--query', 'SERVER_TOKEN'];
  assert.deepEqual(run(search), run(search, direct));
  const first = await readInfo(root);
  assert.ok(first);
  assert.equal(run(['read', root, 'guide.md:3']).stdout, run(['read', root, 'guide.md:3'], direct).stdout);
  await stopServer(root);
  const hook = spawnSync(process.execPath, [path.join(pluginRoot, 'hooks', 'sync.mjs')], {
    input: JSON.stringify({ hook_event_name: 'SessionStart', cwd: root }), env: { ...process.env, CLAUDE_PLUGIN_ROOT: pluginRoot }, encoding: 'utf8', windowsHide: true,
  });
  assert.equal(hook.status, 0, hook.stderr);
  const warmed = await readInfo(root);
  assert.ok(warmed);
  assert.notEqual(warmed.token, first.token);
  assert.deepEqual(run(search), run(search, direct));
  assert.equal((await readInfo(root)).pid, warmed.pid);
  const state = JSON.parse((await request(warmed, { command: 'status', token: warmed.token })).output);
  assert.equal(state.modelLoaded, false);
  assert.match(run(['status', root]).stdout, /Semantic search: off/);
  assert.equal(semanticOn(root), false);
});

test('one read reference gets the per-call cap by default and the CLI prints no control characters', async t => {
  const root = await folder(t, false);
  const lines = Array.from({ length: 120 }, (_, index) => `Line ${index + 1} explains the ${'retention policy '.repeat(4)}step.`);
  lines[59] = 'Line 60 \u001b[2Jhides \u0007this\u009b text\u{e0041}‮.\fNext\vpage.';
  await fs.writeFile(path.join(root, 'long.md'), `# Long\n\n${lines.join('\n\n')}\n`);
  const read = ['read', root, 'long.md:1-241'];
  for (const env of [{}, { DOKTIMOI_NO_SERVER: '1' }]) {
    const { stdout, status } = run(read, env);
    assert.equal(status, 0);
    assert.match(stdout, /^long\.md:1-241\n/);
    assert.doesNotMatch(stdout, /Continue/);
    assert.match(stdout, /Line 60 \[2Jhides this text\. Next page\.\n[\s\S]*Line 120 /);
  }
  assert.match(run([...read, '--budget', '1600']).stdout, /\[Continue: read "long\.md:\d+-241"\]/);
});

test('a lexical search falls back promptly when its server child exits before listening', async t => {
  const root = await folder(t, false);
  const script = path.join(root, 'cannot-serve.mjs');
  await fs.writeFile(script, 'process.exit(1);');
  const { viaServer } = await import('../plugin/skills/doktimoi/scripts/server.mjs');
  // Time only the fallback: index setup and the CLI run below are slow on Windows runners.
  const started = Date.now();
  assert.equal(await viaServer(root, script, { command: 'search', values: { query: ['SERVER_TOKEN'] } }), null);
  assert.ok(Date.now() - started < 5000, `fallback took ${Date.now() - started} ms; the start wait is 10000 ms`);
  assert.equal(await readInfo(root), null);
  assert.match(run(['search', root, '--query', 'SERVER_TOKEN'], { DOKTIMOI_NO_SERVER: '1' }).stdout, /needs approval/);
});

test('while the index lock is held, the server and in-process searches answer alike from the current index', async t => {
  const root = await folder(t, true);
  await fs.writeFile(path.join(root, 'notes.md'), '# Notes\n\nSERVER_TOKEN appears in notes.');
  const search = ['search', root, '--query', 'SERVER_TOKEN'];
  assert.equal(run(search).status, 0);
  const info = await readInfo(root);
  await fs.writeFile(path.join(root, 'guide.md'), '# Guide\n\nSERVER_TOKEN changed meanwhile.');
  const release = await lockfile.lock(root, { realpath: false, lockfilePath: path.join(root, '.doktimoi', 'write.lock') });
  try {
    const served = run(search);
    assert.equal(served.stdout, 'notes.md:1-3\n# Notes\n\nSERVER_TOKEN appears in notes.\n[Index update in progress; very recent changes may be missing. 1 match was left out: their sources changed after indexing; search again shortly.]\n');
    assert.deepEqual(served, run(search, { DOKTIMOI_NO_SERVER: '1' }));
    assert.equal((await readInfo(root)).pid, info.pid);
  } finally { await release(); }
  assert.match(run(search).stdout, /SERVER_TOKEN changed meanwhile\.\n\nnotes\.md|notes\.md[\s\S]*SERVER_TOKEN changed meanwhile/);
});

test('searches and reads in a semantic folder go through one server with the same output', async t => {
  const root = await folder(t, true);
  const direct = { DOKTIMOI_NO_SERVER: '1' };
  const search = ['search', root, '--query', 'SERVER_TOKEN'];
  const served = run(search);
  assert.deepEqual(served, run(search, direct));
  const info = await readInfo(root);
  assert.equal(info.script, await fs.realpath(cli));
  assert.deepEqual(run(['read', root, 'guide.md:3']), run(['read', root, 'guide.md:3'], direct));
  const range = ['read', root, 'guide.md:4-99', '--lines', '400', '--budget', '256'];
  assert.match(run(range).stdout, /^guide\.md:5-7\n/);
  assert.deepEqual(run(range), run(range, direct));
  const whole = ['read', root, 'guide.md:1-99'];
  assert.match(run(whole).stdout, /^guide\.md:1-7\n# Guide[\s\S]*Unrelated text\.$/m);
  assert.deepEqual(run(whole), run(whole, direct));
  const failing = ['search', root, '--query', 'x', '--budget', '10'];
  assert.deepEqual(run(failing), { stdout: '', stderr: 'doktimoi: budget must be an integer >= 256\n', status: 1 });
  const batch = JSON.stringify([{ queries: ['SERVER_TOKEN'] }]);
  assert.deepEqual(run(['batch', root], {}, batch), run(['batch', root], direct, batch));
  assert.equal((await readInfo(root)).pid, info.pid);
  assert.deepEqual(await request(info, { command: 'search', values: { query: ['SERVER_TOKEN'] } }), { error: 'Unauthorized request' });
  assert.deepEqual(await request(info, { command: 'search', token: 'x'.repeat(64), values: { query: ['SERVER_TOKEN'] } }), { error: 'Unauthorized request' });
  assert.ok(alive(info.pid));
});

test('fallback index cleanup preserves a pending server announcement until the server lock is released', async t => {
  const root = await folder(t, false);
  const cache = path.join(root, '.doktimoi');
  const pending = path.join(cache, 'server.json.12345678-1234-4123-8123-123456789abc.tmp');
  const orphan = path.join(cache, 'index.dead.tmp');
  const release = await lockfile.lock(path.join(cache, 'server.json'), {
    realpath: false, lockfilePath: path.join(cache, 'server.lock'),
  });
  const search = ['search', root, '--query', 'SERVER_TOKEN'];
  const direct = { DOKTIMOI_NO_SERVER: '1' };
  try {
    await fs.writeFile(pending, 'pending');
    await fs.writeFile(orphan, 'orphan');
    assert.match(run(search, direct).stdout, /SERVER_TOKEN needs approval/);
    await assert.rejects(fs.stat(orphan), { code: 'ENOENT' });
    assert.equal(await fs.readFile(pending, 'utf8'), 'pending');
  } finally { await release(); }
  assert.equal(run(search, direct).status, 0);
  await assert.rejects(fs.stat(pending), { code: 'ENOENT' });
});

test('search falls back to running in-process when the recorded server does not answer', async t => {
  const root = await folder(t, true);
  const pipe = process.platform === 'win32' ? '\\\\.\\pipe\\doktimoi-00000000deadbeef' : path.join(os.tmpdir(), 'doktimoi-00000000deadbeef.sock');
  const staleToken = 'a'.repeat(64);
  await fs.writeFile(path.join(root, '.doktimoi', 'server.json'), JSON.stringify({ pipe, token: staleToken, pid: process.pid, script: await fs.realpath(cli), version: skillRequire('./package.json').version }));
  const result = run(['search', root, '--query', 'SERVER_TOKEN']);
  assert.equal(result.status, 0);
  assert.match(result.stdout, /SERVER_TOKEN needs approval/);
  let replacement;
  for (let i = 0; i < 100; i++) {
    replacement = await readInfo(root);
    if (replacement && replacement.token !== staleToken) break;
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  assert.ok(replacement && replacement.token !== staleToken);
  const status = await request(replacement, { command: 'status', token: replacement.token });
  assert.equal(JSON.parse(status.output).pid, replacement.pid);
});

test('a server left running by an older version at the same script path is replaced', async t => {
  const root = await folder(t);
  const search = ['search', root, '--query', 'SERVER_TOKEN'];
  assert.equal(run(search).status, 0);
  const info = await readInfo(root);
  await fs.writeFile(path.join(root, '.doktimoi', 'server.json'), JSON.stringify({ ...info, version: '0.0.1' }));
  assert.match(run(search).stdout, /SERVER_TOKEN needs approval/);
  assert.equal(alive(info.pid), false);
  assert.notEqual((await readInfo(root)).token, info.token);
});

test('stop and build shut the folder server down so the cache can be rebuilt or removed', async t => {
  const root = await folder(t, true);
  assert.equal(run(['search', root, '--query', 'SERVER_TOKEN']).status, 0);
  let info = await readInfo(root);
  assert.ok(info && alive(info.pid));
  assert.equal(run(['stop', root]).status, 0);
  assert.equal(await readInfo(root), null);
  // server.json disappears before the server closes its files; stop must wait for the exit.
  assert.equal(alive(info.pid), false);
  assert.equal(run(['search', root, '--query', 'SERVER_TOKEN']).status, 0);
  info = await readInfo(root);
  assert.ok(info && alive(info.pid));
  assert.equal(run(['build', root]).status, 0);
  assert.equal(await readInfo(root), null);
  assert.equal(alive(info.pid), false);
});

test('stopServer waits for the server process to exit, not only for server.json to go', async t => {
  const { stopServer: stopFolderServer } = await import('../plugin/skills/doktimoi/scripts/server.mjs');
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-stop-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  await fs.mkdir(path.join(root, '.doktimoi'));
  const pipe = serverPipe();
  const info = path.join(root, '.doktimoi', 'server.json');
  // Like the real server: answer stop, remove server.json, then keep running while files close.
  const fake = spawn(process.execPath, ['-e', `
    const fs = require('fs'), net = require('net'), [info, pipe] = process.argv.slice(1);
    net.createServer(s => s.on('data', () => { s.end('{"output":"","notices":[]}\\n'); fs.rmSync(info); setTimeout(() => process.exit(0), 1000); }))
      .listen(pipe, () => fs.writeFileSync(info, JSON.stringify({ pipe, token: 't', pid: process.pid })));
  `, info, pipe], { stdio: 'ignore', windowsHide: true });
  t.after(() => fake.kill());
  for (const deadline = Date.now() + 10000; !await readInfo(root);) {
    assert.ok(Date.now() < deadline, 'fake server did not start');
    await new Promise(resolve => setTimeout(resolve, 50));
  }
  await stopFolderServer(root);
  assert.equal(alive(fake.pid), false);
});

test('a server that accepts and never answers holds up neither a request nor a stop', async t => {
  const { stopServer: stopFolderServer, viaServer } = await import('../plugin/skills/doktimoi/scripts/server.mjs');
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-stuck-'));
  t.after(() => fs.rm(root, { recursive: true, force: true, maxRetries: 20, retryDelay: 250 }));
  await fs.mkdir(path.join(root, '.doktimoi'));
  const script = path.join(root, 'cannot-serve.mjs');
  await fs.writeFile(script, 'process.exit(1);');
  const { version } = skillRequire('./package.json');
  const pipe = serverPipe(), commands = [];
  const stuck = net.createServer(socket => socket.on('error', () => {}).on('data', data => commands.push(JSON.parse(data).command)));
  await new Promise((resolve, reject) => stuck.once('error', reject).listen(pipe, resolve));
  try {
    const announce = values => fs.writeFile(path.join(root, '.doktimoi', 'server.json'), JSON.stringify({ pipe, token: 't', pid: process.pid, script, version, ...values }));
    await announce();
    const started = Date.now();
    assert.equal(await viaServer(root, script, { command: 'search' }, 300), null, 'the caller runs the request itself');
    assert.equal(await stopFolderServer(root, undefined, 300), null);
    assert.ok(Date.now() - started < 10000, `took ${Date.now() - started} ms`);
    assert.deepEqual(commands, ['search', 'stop']);
  } finally { await new Promise(resolve => stuck.close(resolve)); }
});

test('a server.json that names an address the server never makes is ignored', async t => {
  const { isServerPipe, serverStatus } = await import('../plugin/skills/doktimoi/scripts/server.mjs');
  const name = 'doktimoi-0123456789abcdef';
  const local = `\\\\.\\pipe\\${name}`;
  assert.ok(isServerPipe(serverPipe()));
  assert.ok(isServerPipe(local, 'win32'));
  for (const pipe of [`\\\\otherhost\\pipe\\${name}`, `\\\\?\\pipe\\${name}`, `//./pipe/${name}`, '\\\\.\\pipe\\other', `${local}\\x`, `${local}\n`, name]) {
    assert.equal(isServerPipe(pipe, 'win32'), false, pipe);
  }
  // A hook and a command can run with different TMPDIR, so the folder of a socket is free; its owner is checked when it is read.
  for (const dir of ['/tmp', '/var/folders/x/T', '/private/var/folders/x/T', '/tmp/claude-1000']) assert.ok(isServerPipe(`${dir}/${name}.sock`, 'linux'), dir);
  for (const pipe of ['/tmp/evil.sock', `/tmp/${name}.sock.x`, `/tmp/x/../${name}.sock`, `${name}.sock`, `./${name}.sock`, local]) {
    assert.equal(isServerPipe(pipe, 'linux'), false, pipe);
  }

  // A listener outside the server's own form is never contacted, though its process runs.
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-forged-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  await fs.mkdir(path.join(root, '.doktimoi'));
  const pipe = process.platform === 'win32' ? `\\\\.\\pipe\\other-${process.pid}` : path.join(root, 'evil.sock');
  let contacted = false;
  const foreign = net.createServer(socket => { contacted = true; socket.destroy(); });
  await new Promise((resolve, reject) => foreign.once('error', reject).listen(pipe, resolve));
  try {
    await fs.writeFile(path.join(root, '.doktimoi', 'server.json'), JSON.stringify({ pipe, token: 't', pid: process.pid }));
    assert.equal(await serverStatus(root), null);
    assert.equal(contacted, false);
  } finally { await new Promise(resolve => foreign.close(resolve)); }
});

test('status names missing npm packages and the install command, and stays unchanged once complete', async t => {
  const root = await folder(t, false);
  const skill = path.join(await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-copy-'))), 'doktimoi');
  t.after(() => fs.rm(path.dirname(skill), { recursive: true, force: true }));
  await fs.cp(path.join(path.dirname(cli)), path.join(skill, 'scripts'), { recursive: true });
  for (const name of ['package.json', 'package-lock.json']) await fs.copyFile(path.join(path.dirname(cli), '..', name), path.join(skill, name));
  const { dependencies } = JSON.parse(await fs.readFile(path.join(skill, 'package.json'), 'utf8'));
  // An empty package home, so packages a developer installed for their own plugin copy do not count.
  const env = { ...process.env, DOKTIMOI_PACKAGES: path.join(path.dirname(skill), 'packages') };
  const status = () => {
    const result = spawnSync(process.execPath, [path.join(skill, 'scripts', 'doktimoi.mjs'), 'status', root], { encoding: 'utf8', timeout: 120000, windowsHide: true, env });
    assert.equal(result.status, 0, result.stderr);
    return result.stdout;
  };
  const install = async name => {
    await fs.mkdir(path.join(skill, 'node_modules', name), { recursive: true });
    await fs.writeFile(path.join(skill, 'node_modules', name, 'package.json'), '{}');
  };

  assert.ok(status().startsWith(`Not ready: npm packages missing (${Object.keys(dependencies).join(', ')})`));
  assert.ok(status().includes(`install (runs npm ci into "${path.join(env.DOKTIMOI_PACKAGES, "doktimoi-")}`));

  for (const name of Object.keys(dependencies)) if (name !== 'proper-lockfile') await install(name);
  assert.match(status(), /^Not ready: npm packages missing \(proper-lockfile\), /);

  await install('proper-lockfile');
  assert.equal(status(), run(['status', root]).stdout);
  assert.doesNotMatch(status(), /Not ready/);
});

test('status reports a lexical-only folder without starting or locking anything', async t => {
  const root = await folder(t, false);
  const result = run(['status', root]);
  assert.equal(result.status, 0);
  assert.match(result.stdout, /^Index: 1 sources, 2 chunks, 0 extraction warnings, updated \d{4}-\d\d-\d\dT\d\d:\d\d:\d\d[+-]\d\d:\d\d$/m);
  assert.match(result.stdout, /^Semantic search: off \(keyword only\)$/m);
  assert.match(result.stdout, /^Index lock: free$/m);
  assert.match(result.stdout, /^Background server: not running$/m);
  assert.equal(await readInfo(root), null);
  assert.match(run(['status', path.dirname(root)]).stdout, /^No doktimoi index in /);
});

test('files lists indexed sources and folds large folders unless that folder is requested', async t => {
  const root = await folder(t, false);
  await fs.mkdir(path.join(root, 'logs'));
  for (let i = 10; i < 31; i++) await fs.writeFile(path.join(root, 'logs', `${i}.md`), `log ${i}`);
  for (const dir of ['forms', 'forms2']) {
    await fs.mkdir(path.join(root, dir));
    await fs.writeFile(path.join(root, dir, 'a.txt'), 'Cases: 3\nTag: 0011');
    await fs.writeFile(path.join(root, dir, 'b.txt'), 'Cases: 6\nTag: 0010');
  }
  assert.equal(run(['build', root]).status, 0);
  const all = run(['files', root]);
  assert.equal(all.status, 0);
  assert.match(all.stdout, /^logs\/ 21 files: 10\.md … 30\.md$/m);
  assert.match(all.stdout, /^forms\/b\.txt\n  forms\/ fields: Cases, Tag\n/m);
  assert.match(all.stdout, /^  forms2\/ fields: as above$/m);
  assert.doesNotMatch(all.stdout, /\.doktimoi/);
  const logs = run(['files', path.join(root, 'logs')]).stdout;
  assert.match(logs, /^21 sources in logs\nlogs\/10\.md\n/);
  // The record template is printed only under field labels, with this folder as its root.
  assert.match(all.stdout, /\n\nRecord questions \(largest, smallest or latest record.*lookup \("in", "field", "value"\) replaces compare.*A charge needs unit.*\n<doktimoi> batch "[^"]+" --requests '\{"v":1,"questions":\[\{"ask":"<question>","compare".*"editions".*\}'\nOne exact row \(a lookup question\): \{"ask":"<question>","lookup":\{.*"where".*"join":\{"left".*Send the JSON on one line\.\n?$/);
  const template = all.stdout.match(/^<doktimoi> batch "([^"]+)" --requests '(.+)'$/m);
  assert.equal(await fs.realpath(template[1]), await fs.realpath(root));
  assert.equal(JSON.parse(template[2]).v, 1);
  assert.doesNotMatch(logs, /Record questions|--requests/);
  assert.doesNotMatch(all.stdout, /Semantic search is on/);
  assert.equal(await readInfo(root), null);
});

test('status reports a semantic folder server, its busy request and the held lock', async t => {
  const root = await folder(t, true);
  assert.match(run(['status', root]).stdout, /^Semantic search: on, 2 chunks not embedded yet.*\nIndex lock: free\nBackground server: not running$/m);
  // Auto-mode guidance reaches only folders with a semantic index, through files and search hints.
  assert.match(run(['files', root]).stdout, /\n\nSemantic search is on: when lexical hits lack a full match or are off-topic, rerun the search or v1 batch with --mode auto before rephrasing\.(\n|$)/);
  assert.equal(await readInfo(root), null);
  assert.equal(run(['search', root, '--query', 'SERVER_TOKEN']).status, 0);
  const info = await readInfo(root);
  const idle = run(['status', root]).stdout;
  assert.ok(idle.includes(`Background server: running, pid ${info.pid}, version ${info.version}, ${info.script}\n`), idle);
  assert.match(idle, /^ {2}Embedding model: not loaded; idle, exits when idle at \d{4}-\d\d-\d\dT[\d:]{8}[+-]\d\d:\d\d$/m);
  await new Promise(resolve => setTimeout(resolve, 1100));
  assert.equal(run(['status', root]).stdout, idle, 'status must not reset the idle timer');
  // 0.8.0 clients print the `queued` count of a newer server.
  assert.equal(JSON.parse((await request(info, { command: 'status', token: info.token })).output).queued, 0);
  // Holding the index lock keeps the server's next --verify search waiting to sync (a plain search
  // would answer from the current index), so status sees it busy.
  await fs.writeFile(path.join(root, 'guide.md'), '# Guide\n\nSERVER_TOKEN needs approval again.');
  const release = await lockfile.lock(root, { realpath: false, lockfilePath: path.join(root, '.doktimoi', 'write.lock') });
  const search = new Promise(resolve => spawn(process.execPath, [cli, 'search', root, '--query', 'SERVER_TOKEN', '--verify'], { stdio: 'ignore', windowsHide: true }).on('exit', resolve));
  let status = '';
  for (let i = 0; i < 100 && !/busy with search/.test(status); i++) {
    await new Promise(resolve => setTimeout(resolve, 100));
    status = run(['status', root]).stdout;
  }
  await release();
  assert.match(status, /Index lock: held for \d+\.\d s/);
  assert.match(status, /Embedding model: not loaded; busy with search for \d+\.\d s$/m);
  assert.equal(await search, 0);
  assert.equal((await readInfo(root)).pid, info.pid);
});

test('disable-semantic stops the server and leaves a working keyword-only index', async t => {
  const root = await folder(t, true);
  assert.equal(run(['search', root, '--query', 'SERVER_TOKEN']).status, 0);
  const info = await readInfo(root);
  assert.ok(info);
  const result = run(['disable-semantic', root]);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /Semantic search turned off/);
  assert.equal(await readInfo(root), null);
  assert.ok(!alive(info.pid));
  assert.equal(semanticOn(root), false);
  assert.match(run(['search', root, '--query', 'SERVER_TOKEN']).stdout, /needs approval/);
  const lexical = await readInfo(root);
  assert.ok(lexical);
  assert.equal(JSON.parse((await request(lexical, { command: 'status', token: lexical.token })).output).modelLoaded, false);
  assert.match(run(['status', root]).stdout, /Semantic search: off/);
  assert.match(run(['search', root, '--query', 'SERVER_TOKEN', '--mode', 'hybrid']).stderr, /Semantic index missing; run embed/);
});

test('a command on a subfolder uses the parent index for that subfolder and creates nothing', async t => {
  const root = await folder(t, false);
  const sub = path.join(root, 'plans');
  await fs.mkdir(path.join(sub, 'deep'), { recursive: true });
  await fs.writeFile(path.join(sub, 'deep', 'plan.md'), '# Plan\n\nSERVER_TOKEN is planned here.');
  const result = run(['search', sub, '--query', 'SERVER_TOKEN']);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout, 'plans/deep/plan.md:1-3\n# Plan\n\nSERVER_TOKEN is planned here.\n');
  assert.match(run(['read', path.join(sub, 'deep'), 'plans/deep/plan.md:3']).stdout, /SERVER_TOKEN is planned here/);
  assert.match(run(['read', sub, 'guide.md:3']).stdout, /SERVER_TOKEN needs approval/, 'references stay relative to the indexed folder');
  assert.match(run(['search', path.join(sub, 'deep', 'plan.md'), '--query', 'SERVER_TOKEN']).stdout, /^plans\/deep\/plan\.md/);
  assert.match(run(['status', sub]).stdout, /^Indexed folder: .+ \(plans is inside it\)\nIndex: 2 sources/);
  assert.deepEqual(await fs.readdir(sub), ['deep']);
  assert.deepEqual(await fs.readdir(path.join(sub, 'deep')), ['plan.md']);
});

test('a command on a folder without an index fails clearly and creates nothing', async t => {
  const root = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-none-')));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  await fs.writeFile(path.join(root, 'a.md'), '# A');
  for (const args of [['search', root, '--query', 'x'], ['sync', root], ['embed', root], ['read', root, 'a.md:1']]) {
    const result = run(args);
    assert.equal(result.status, 1, args.join(' '));
    assert.match(result.stderr, /^doktimoi: No doktimoi index in .+ or its parent folders\. Set one up first .*build/);
  }
  assert.deepEqual(await fs.readdir(root), ['a.md']);
});

test('search shows scoped incomplete coverage on stdout and status keeps index totals', async t => {
  const root = await folder(t, false);
  await fs.writeFile(path.join(root, 'notes.rst'), 'Notes\n=====\n\nOther text.');
  await fs.writeFile(path.join(root, 'tool.exe'), 'binary');
  const result = run(['search', root, '--query', 'SERVER_TOKEN']);
  assert.equal(result.stderr, '');
  assert.equal(result.stdout, 'guide.md:1-3\n# Guide\n\nSERVER_TOKEN needs approval.\n[Incomplete coverage: unsupported tool.exe; run build for details.]\n');
  assert.doesNotMatch(run(['search', root, '--query', 'SERVER_TOKEN', '--exclude', 'tool.exe']).stdout, /Incomplete coverage/);
  assert.match(run(['status', root]).stdout, /Coverage: 2 indexed, 0 failed, 0 skipped, 1 unsupported/);
  assert.match(run(['status', root]).stdout, /^Index: 2 sources, 3 chunks, 1 extraction warnings[^\n]*\nExtraction warnings: 0 routine OCR notes [^\n]*; 1 other format caveats/m);
  assert.match(run(['search', root, '--query', 'Other text']).stdout, /^notes\.rst:1-4\n[\s\S]*\[Extraction: RST\/AsciiDoc/m);
});

test('subfolder scope, --path, --exclude and the budget cap give the same output via the server', async t => {
  const root = await folder(t, false);
  await fs.mkdir(path.join(root, 'plans'));
  await fs.writeFile(path.join(root, 'plans', 'own.md'), '# Own\n\nSERVER_TOKEN in my plan.');
  await fs.writeFile(path.join(root, 'plans', 'other.md'), '# Other\n\nSERVER_TOKEN in another plan.');
  const direct = { DOKTIMOI_NO_SERVER: '1' };
  const cases = [
    ['search', path.join(root, 'plans'), '--query', 'SERVER_TOKEN', '--exclude', 'plans/own.md'],
    ['search', root, '--query', 'SERVER_TOKEN', '--path', 'plans', '--budget', '99999'],
    ['read', path.join(root, 'plans'), 'guide.md:1-3', '--budget', '7000'],
  ];
  for (const args of cases) {
    const served = run(args);
    assert.equal(served.status, 0, served.stderr);
    assert.deepEqual(served, run(args, direct));
  }
  assert.ok(await readInfo(root), 'the server of the indexed folder answered');
  assert.equal(await fs.stat(path.join(root, 'plans', '.doktimoi')).catch(() => null), null);
  assert.equal(run(cases[0]).stdout, 'plans/other.md:1-3\n# Other\n\nSERVER_TOKEN in another plan.\n');
  assert.match(run(cases[1]).stdout, /^plans\/[\s\S]*\n\[--budget capped at 6000 tokens per call\.\]\n$/);
  const batch = JSON.stringify([{ queries: ['SERVER_TOKEN'], exclude: ['plans'] }]);
  assert.equal(run(['batch', root], {}, batch).stdout, 'Q1\nguide.md:1-3\n# Guide\n\nSERVER_TOKEN needs approval.\n');
});

test('parallel lexical searches through one server all answer with the in-process output', async t => {
  const root = await folder(t, false);
  const args = ['search', root, '--query', 'SERVER_TOKEN'];
  const direct = run(args, { DOKTIMOI_NO_SERVER: '1' });
  assert.equal(run(args).stdout, direct.stdout);
  const runAsync = () => new Promise(resolve => {
    let stdout = '';
    const child = spawn(process.execPath, [cli, ...args], { windowsHide: true });
    child.stdout.on('data', chunk => { stdout += chunk; });
    child.on('exit', status => resolve({ stdout, status }));
  });
  const results = await Promise.all(Array.from({ length: 6 }, runAsync));
  assert.deepEqual(results, Array(6).fill({ stdout: direct.stdout, status: 0 }));
});

test('several references, several questions and exact listing give the same output via the server', async t => {
  const root = await folder(t, false);
  await fs.copyFile(new URL('../examples/office/example.docx', import.meta.url), path.join(root, 'example.docx'));
  const direct = { DOKTIMOI_NO_SERVER: '1' };
  const cases = [
    ['read', root, 'guide.md:1-3', 'guide.md:5-7', 'missing.md:1', '--budget', '2000'],
    ['search', root, '--query', 'SERVER_TOKEN', '--brief', '--next', '--query', 'AutoGen', '--query', 'agents', '--exclude', 'other.md'],
    ['search', root, '--query', 'server_token', '--mode', 'exact', '--next', '--query', 'multiple agents'],
  ];
  for (const args of cases) {
    const served = run(args);
    assert.equal(served.status, 0, served.stderr);
    assert.deepEqual(served, run(args, direct));
  }
  assert.ok(await readInfo(root), 'the server answered');
  assert.equal(run(cases[0]).stdout, 'guide.md:1-3\n# Guide\n\nSERVER_TOKEN needs approval.\n\nguide.md:5-7\n# Other\n\nUnrelated text.\n\nmissing.md:1\n[Error: Not an indexed source: missing.md. Copy paths from search results; linked pages may be absent.]\n');
  assert.match(run(cases[1]).stdout, /^Q1\nguide\.md:1-3 — Guide\n {2}SERVER_TOKEN needs approval\.\n\nQ2\nexample\.docx:/);
  // The small folder is shown whole once before the listings (wholeFolder).
  assert.match(run(cases[2]).stdout, /^example\.docx:[\s\S]*\nguide\.md:1-7\n[\s\S]*\n\[Every indexed line of the 2 sources is shown above; search answers below point into it\.\]\n\nQ1\nguide\.md\n {2}3: SERVER_TOKEN needs approval\.\n\nQ2\nexample\.docx\n {2}extracted-lines:[\d-]+: .*multiple agents/);
  const empty = ['search', root, '--query', 'x', '--next'];
  assert.deepEqual(run(empty), { stdout: '', stderr: 'doktimoi: --next separates questions: put at least one --query before and after each --next\n', status: 1 });
  assert.deepEqual(run(empty), run(empty, direct));
});

test('child processes started by the server default to hidden windows', async () => {
  const { withHiddenWindow } = await import('../plugin/skills/doktimoi/scripts/server.mjs');
  assert.deepEqual(withHiddenWindow('fork', ['m.js', [], { silent: true }]), ['m.js', [], { windowsHide: true, silent: true }]);
  assert.deepEqual(withHiddenWindow('fork', ['m.js']), ['m.js', { windowsHide: true }]);
  assert.deepEqual(withHiddenWindow('spawn', ['git', ['status']]), ['git', ['status'], { windowsHide: true }]);
  assert.deepEqual(withHiddenWindow('execFile', ['git', ['x'], { windowsHide: false }]), ['git', ['x'], { windowsHide: false }]);
  const callback = () => {};
  assert.deepEqual(withHiddenWindow('exec', ['dir', callback]), ['dir', { windowsHide: true }, callback]);
  assert.deepEqual(withHiddenWindow('execSync', ['dir', { cwd: 'C:/' }]), ['dir', { windowsHide: true, cwd: 'C:/' }]);
  assert.deepEqual(withHiddenWindow('exec', ['dir', undefined, callback]), ['dir', { windowsHide: true }, callback]);
  assert.deepEqual(withHiddenWindow('execFile', ['git', ['x'], undefined, callback]), ['git', ['x'], { windowsHide: true }, callback]);
  assert.deepEqual(withHiddenWindow('spawn', ['git', undefined, { cwd: 'C:/' }]), ['git', undefined, { windowsHide: true, cwd: 'C:/' }]);
});

test('promisified exec and execFile keep their result shape and hide windows', { skip: process.platform !== 'win32' }, () => {
  // A separate process, because hideChildWindows changes child_process for the whole process.
  const script = `
    import { ChildProcess, exec, execFile } from 'node:child_process';
    import { promisify } from 'node:util';
    import { hideChildWindows } from ${JSON.stringify(new URL('../plugin/skills/doktimoi/scripts/server.mjs', import.meta.url).href)};
    const start = ChildProcess.prototype.spawn, hidden = [];
    ChildProcess.prototype.spawn = function (options) { hidden.push(options.windowsHide); return start.call(this, options); };
    hideChildWindows();
    const results = [
      await promisify(execFile)(process.execPath, ['-p', '1']),
      await promisify(execFile)(process.execPath, ['-p', '1'], { windowsHide: false }),
      await promisify(exec)('echo 1'),
      await promisify(exec)('echo 1', { windowsHide: false }),
    ].map(({ stdout, stderr }) => [stdout.trim(), stderr]);
    console.log(JSON.stringify({ results, hidden }));`;
  const result = spawnSync(process.execPath, ['--input-type=module', '-e', script], { encoding: 'utf8', windowsHide: true });
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout), { results: Array(4).fill(['1', '']), hidden: [true, false, true, false] });
});

test('a folder in a Git repository answers repeated requests alike via the server and in-process', async t => {
  const root = await folder(t, false);
  assert.equal(spawnSync('git', ['init', '-q', root], { windowsHide: true }).status, 0);
  for (const args of [['search', root, '--query', 'SERVER_TOKEN'], ['read', root, 'guide.md:1-3'], ['batch', root, '--ask', 'SERVER_TOKEN approval']]) {
    const direct = run(args, { DOKTIMOI_NO_SERVER: '1' });
    assert.equal(direct.status, 0, direct.stderr);
    assert.deepEqual(run(args), direct);
    assert.deepEqual(run(args), direct);
  }
  assert.ok(await readInfo(root), 'the server answered');
});

test('v1 inline, stdin and server transports render the same scoped citations', async t => {
  const root = await folder(t, false);
  const body = JSON.stringify({ v: 1, fingerprints: true, questions: [
    { ask: 'Find the approval clause', queries: ['SERVER_TOKEN'] },
    { ask: 'Only the missing edition', paths: ['missing.md'] },
  ] });
  const args = ['batch', root, '--requests', body];
  const direct = run(args, { DOKTIMOI_NO_SERVER: '1' });
  assert.equal(direct.status, 0, direct.stderr);
  assert.match(direct.stdout, /^Q1 evidence E1\nQ2 partial unknown_path.*missing.md/m);
  assert.deepEqual(run(args), direct);
  assert.deepEqual(run(['batch', root], {}, body), direct);
});

test('--ask and v1 JSON produce identical scoped evidence locally and over the server', async t => {
  const root = await folder(t, false);
  const sub = path.join(root, 'warehouse rules');
  await fs.mkdir(sub);
  await fs.writeFile(path.join(sub, 'winter.md'), 'Yön lämpötila on viisi astetta.');
  await fs.writeFile(path.join(sub, 'old.md'), 'Yön lämpötila oli seitsemän astetta.');
  const terms = ['yön lämpötila', 'SERVER_TOKEN'];
  const args = ['batch', sub, '--exclude', 'warehouse rules/old.md', '--budget', '1200'];
  const body = JSON.stringify({ v: 1, questions: terms.map(ask => ({ ask, queries: [ask] })) });
  const prose = [...args, ...terms.flatMap(term => ['--ask', term])];
  const direct = { DOKTIMOI_NO_SERVER: '1' };
  const expected = run([...args, '--requests', body], direct);
  assert.equal(expected.status, 0, expected.stderr);
  assert.match(expected.stdout, /viisi astetta/);
  assert.doesNotMatch(expected.stdout, /seitsemän|needs approval/);
  assert.deepEqual(run(prose, direct), expected);
  assert.deepEqual(run(prose), expected);
  assert.deepEqual(run([...args, '--requests', body]), expected);
});

test('files names files separately when one listed folder holds different field labels', async t => {
  const root = await folder(t, false);
  await fs.mkdir(path.join(root, 'mixed'));
  await fs.writeFile(path.join(root, 'mixed', 'a.txt'), 'Cases: 3\nTag: 0011');
  await fs.writeFile(path.join(root, 'mixed', 'b.txt'), 'Cases: 6\nTag: 0010');
  await fs.writeFile(path.join(root, 'mixed', 'c.txt'), 'Colour: green\nSize: 3');
  assert.equal(run(['build', root]).status, 0);
  const listing = run(['files', root]).stdout;
  assert.match(listing, /^ {2}a\.txt, b\.txt fields: Cases, Tag$/m);
  assert.match(listing, /^ {2}c\.txt fields: Colour, Size$/m);
  assert.doesNotMatch(listing, /mixed\/ fields:/);
});

test('files leaves out front matter keys, code and prose fragments and names the folder language', async t => {
  const root = await folder(t, false);
  await fs.mkdir(path.join(root, 'docs'));
  await fs.mkdir(path.join(root, 'forms'));
  await fs.writeFile(path.join(root, 'docs', 'guide.md'), [
    '---', 'title: Pod Security', 'weight: 20', 'content_type: concept', 'reviewers:', '- someone', '---', '',
    'To achieve this, you can: run the checks below. The cluster then rejects pods that break the policy',
    'and records an event for each one. Note: the policy applies to every namespace.', '',
    '```yaml', 'apiVersion: v1', 'kind: Pod', 'metadata:', '  name: demo', '```', '',
    '   ```go', '   if err != nil {', '   message, err := greet("x")', '   ```', '',
    '| Profile | Description |', '| --- | --- |', '| Baseline | Minimally restrictive |', '| Restricted | Hardened |', '',
  ].join('\n'));
  await fs.writeFile(path.join(root, 'forms', 'slip.txt'), 'LÄHETE\nSinetti: 152511-080\nPaketteja: 7\nVastaanottaja: Paju');
  await fs.writeFile(path.join(root, 'forms', 'ohje.md'), 'Lähetys tarkistetaan aina ennen kuin se kuitataan vastaanotetuksi, ja poikkeamat kirjataan päiväkirjaan.');
  assert.equal(run(['build', root]).status, 0);
  const listing = run(['files', root]).stdout;
  assert.match(listing, /^docs\/guide\.md\n {2}docs\/ fields: Profile, Description$/m);
  assert.match(listing, /^forms\/slip\.txt\n {2}forms\/ fields: Sinetti, Paketteja, Vastaanottaja$/m);
  assert.doesNotMatch(listing, /title|weight|content_type|reviewers|To achieve|Note|apiVersion|kind|metadata|if err|message/);
  assert.match(listing, /^\d+ sources\nLanguage: (?:en|fi) \d+%, (?:en|fi) \d+%\n/);
  const forms = run(['files', path.join(root, 'forms')]).stdout;
  assert.match(forms, /^2 sources in forms\nLanguage: fi 100%\n/);
});

test('files has no language line when no text has a detectable language', async t => {
  const root = await folder(t, false);
  await fs.writeFile(path.join(root, 'table.csv'), 'id,qty\n1,4\n2,9\n');
  assert.equal(run(['build', root]).status, 0);
  assert.doesNotMatch(run(['files', root]).stdout, /Language:/);
});

test('a strict build names every incomplete source', async t => {
  const root = await folder(t, false);
  for (const name of ['one.exe', 'two.exe', 'three.exe']) await fs.writeFile(path.join(root, name), 'binary');
  const result = run(['build', root, '--strict']);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Incomplete coverage: unsupported \S+\.exe; unsupported \S+\.exe; unsupported \S+\.exe\./);
  assert.doesNotMatch(result.stderr, /run build for details/);
});

test('files lists labels of forms and Markdown tables but not fragments of prose', async t => {
  const root = await folder(t, false);
  await fs.mkdir(path.join(root, 'prose'));
  await fs.mkdir(path.join(root, 'forms'));
  await fs.mkdir(path.join(root, 'tables'));
  await fs.mkdir(path.join(root, 'ledger'));
  await fs.writeFile(path.join(root, 'prose', 'story.md'),
    'The visitor wrote a short note.\n\nLong sentence fragment: x\nWord 12\n\nNothing else matters here.');
  await fs.writeFile(path.join(root, 'forms', 'a.txt'), 'Cases: 3\nTag: 0011');
  await fs.writeFile(path.join(root, 'ledger', 'book.txt'), '01. 2025-03-14 | Tag 0010 | Hub Bay\n02. 2025-03-15 | Tag 0011 | Hub Farm');
  await fs.writeFile(path.join(root, 'tables', 'steps.md'), '| Step | Owner | Due |\n| --- | --- | --- |\n| Count | Team | 2026-01-15 |');
  assert.equal(run(['build', root]).status, 0);
  const listing = run(['files', root]).stdout;
  assert.doesNotMatch(listing, /prose\/ fields:|Long sentence|Word/);
  assert.match(listing, /^ledger\/book\.txt\n {2}ledger\/ fields: Tag, Hub, @date$/m);
  assert.match(listing, /^forms\/a\.txt\n {2}forms\/ fields: Cases, Tag$/m);
  assert.match(listing, /^tables\/steps\.md\n {2}tables\/ fields: Step, Owner, Due, @date$/m);
});
