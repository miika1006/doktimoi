import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { endsWithCommand, longUpdate, noteFailure, noteStopped, progressText, readProgress, timeLeft } from '../plugin/skills/doktimoi/scripts/background.mjs';
import { openIndex } from '../plugin/skills/doktimoi/scripts/store.mjs';

const cli = fileURLToPath(new URL('../plugin/skills/doktimoi/scripts/doktimoi.mjs', import.meta.url));
const lockfile = createRequire(new URL('../plugin/skills/doktimoi/package.json', import.meta.url))('proper-lockfile');
const FILES = 1000;
// Shorter than a process needs to start, so every update goes on in the background.
const IMPATIENT = { DOKTIMOI_UPDATE_WAIT_MS: '50' };

/** Runs the CLI and returns its stdout, stderr, exit code and duration. */
function run(args, env = {}) {
  const { CLAUDE_CODE_SESSION_ID, CODEX_THREAD_ID, ...rest } = process.env;
  const started = Date.now();
  const result = spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8', env: { ...rest, DOKTIMOI_NO_SERVER: '1', ...env }, timeout: 120000, windowsHide: true });
  return { stdout: result.stdout, stderr: result.stderr, status: result.status, ms: Date.now() - started };
}

/** Creates a folder of many small documents, removed after the test once its update has ended. */
async function manyFiles(t, count = FILES) {
  const root = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-background-')));
  t.after(async () => { await finished(root); await fs.rm(root, { recursive: true, force: true, maxRetries: 20, retryDelay: 250 }); });
  await Promise.all(Array.from({ length: count }, (_, i) => fs.writeFile(path.join(root, `page-${i}.md`), `# Page ${i}\n\nThe warranty of item ${i} is two years.\n`)));
  return root;
}

/** Waits until no update of the folder is running. */
async function finished(root) {
  const lock = path.join(root, '.doktimoi', 'write.lock');
  for (const deadline = Date.now() + 90000; Date.now() < deadline;) {
    if (!(await readProgress(root))?.pid && !await fs.stat(lock).catch(() => null)) return;
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  throw new Error('The background update did not end');
}

/** Makes the folder look like another process has long been updating it, until the returned function is called. */
async function pretendUpdate(root) {
  const cache = path.join(root, '.doktimoi');
  const release = await lockfile.lock(root, { realpath: false, lockfilePath: path.join(cache, 'write.lock') });
  await fs.writeFile(path.join(cache, 'progress.json'), JSON.stringify({ pid: process.pid, startedAt: Date.now() - 60000, done: 140, total: 1200, leftMs: 2100000 }));
  return async () => { await fs.rm(path.join(cache, 'progress.json')); await release(); };
}

/** Makes the index look built by an earlier doktimoi version. */
function age(root) {
  const file = path.join(root, '.doktimoi', 'index.sqlite');
  const index = openIndex(file);
  try { index.update({ manifest: JSON.stringify({ ...JSON.parse(index.manifest()), converter: '{"version":1}' }) }); } finally { index.close(); }
}

/** The converter the index was built with. */
function converterOf(root) {
  const index = openIndex(path.join(root, '.doktimoi', 'index.sqlite'), { readOnly: true });
  try { return JSON.parse(index.manifest()).converter; } finally { index.close(); }
}

test('a first build that takes long goes on in the background and says so', async t => {
  const root = await manyFiles(t);
  const build = run(['build', root], IMPATIENT);
  assert.equal(build.status, 0, build.stderr);
  assert.match(build.stdout, /^The first index of this folder is being built in the background: .*do not wait for the update or poll it.*status "/s);
  for (const deadline = Date.now() + 60000; !run(['status', root]).stdout.includes(`${FILES} sources`);) assert.ok(Date.now() < deadline, 'the build went on after its command ended');
  await finished(root);
  assert.match(run(['search', root, '--query', 'warranty item 77']).stdout, /page-77\.md/);
  assert.doesNotMatch(run(['status', root]).stdout, /Index update/);
});

test('while the first index is being built, a search and status say so at once', async t => {
  const root = await manyFiles(t, 1);
  await fs.mkdir(path.join(root, '.doktimoi'));
  const release = await pretendUpdate(root);
  const search = run(['search', root, '--query', 'warranty item']);
  assert.equal(search.status, 1);
  assert.match(search.stderr, /first index of this folder is being built in the background: 140 of 1200 files, about 35 min left/);
  assert.ok(search.ms < 15000);
  assert.match(run(['status', root]).stdout, /^Index update: running, 140 of 1200 files, about 35 min left \(pid \d+\); searches work once it is finished\nNo doktimoi index in .* yet\./);
  await release();
});

test('a rebuild leaves the previous index searchable, and a second build reports the running one', async t => {
  const root = await manyFiles(t, 80);
  run(['build', root]);
  const release = await pretendUpdate(root);
  const search = run(['search', root, '--query', 'warranty item 77']);
  assert.equal(search.status, 0, search.stderr);
  assert.match(search.stdout, /page-77\.md/);
  assert.match(search.stderr, /being updated in the background: 140 of 1200 files, about 35 min left\. .*do not wait for the update/);
  const build = run(['build', root]);
  assert.match(build.stdout, /^The index is being updated in the background: 140 of 1200 files, about 35 min left\. .*Searches work now and answer from the previous index/);
  assert.ok(build.ms < 15000, 'the second build started no update of its own');
  assert.match(run(['status', root]).stdout, /\nIndex update: running, 140 of 1200 files.*searches answer from the previous index meanwhile\n/);
  await release();
});

test('the first search after a plugin update does not wait for the whole rebuild', async t => {
  const root = await manyFiles(t);
  run(['build', root, '--wait']);
  age(root);
  const search = run(['search', root, '--query', 'warranty item 77'], IMPATIENT);
  assert.equal(search.status, 0, search.stderr);
  assert.match(search.stdout, /page-77\.md/);
  assert.match(search.stdout, /Index not up to date yet/, 'the search answered from the earlier index');
  for (const deadline = Date.now() + 60000; converterOf(root) === '{"version":1}';) {
    assert.ok(Date.now() < deadline, 'the rebuild went on after the search ended');
    await new Promise(resolve => setTimeout(resolve, 200));
  }
});

test('a short build prints its report and leaves no progress behind', async t => {
  const root = await manyFiles(t, 3);
  const build = run(['build', root]);
  assert.equal(JSON.parse(build.stdout).files, 3);
  age(root);
  const search = run(['search', root, '--query', 'warranty item 2']);
  assert.match(search.stdout, /page-2\.md/);
  assert.equal(search.stderr, '');
  assert.notEqual(converterOf(root), '{"version":1}');
  assert.deepEqual((await fs.readdir(path.join(root, '.doktimoi'))).filter(name => name.startsWith('progress')), []);
});

test('--wait and --strict return the report of a long update', async t => {
  const root = await manyFiles(t);
  assert.equal(JSON.parse(run(['build', root, '--strict'], IMPATIENT).stdout).files, FILES);
  assert.equal(JSON.parse(run(['sync', root, '--wait'], IMPATIENT).stdout).update.files, FILES);
  assert.match(run(['search', root, '--query', 'x', '--wait']).stderr, /--wait requires build or sync/);
});

test('a failed update is reported by the build and by status until one succeeds', async t => {
  const root = await manyFiles(t, 1);
  await fs.writeFile(path.join(root, 'broken.docx'), 'not a zip');
  const build = run(['build', root]);
  assert.equal(build.status, 1);
  assert.match(build.stderr, /^doktimoi: broken\.docx: /);
  assert.match(run(['status', root]).stdout, /\nLast index update failed: broken\.docx: /);
  await fs.rm(path.join(root, 'broken.docx'));
  assert.equal(run(['build', root]).status, 0);
  assert.doesNotMatch(run(['status', root]).stdout, /Last index update/);
});

test('progress of a dead process, an old file or a malformed one counts as none', async t => {
  const root = await manyFiles(t, 1);
  const file = path.join(root, '.doktimoi', 'progress.json');
  await fs.mkdir(path.dirname(file));
  const state = { pid: process.pid, startedAt: Date.now() - 60000, done: 1, total: 4, leftMs: 5000 };
  await fs.writeFile(file, JSON.stringify(state));
  assert.equal((await longUpdate(root)).done, 1);
  await fs.writeFile(file, JSON.stringify({ ...state, startedAt: Date.now() }));
  assert.equal(await longUpdate(root), null, 'a short update is not worth telling');
  const dead = spawnSync(process.execPath, ['-e', '']).pid;
  for (const bad of [JSON.stringify({ ...state, pid: dead }), JSON.stringify({ ...state, done: '1' }), '{', 'null']) {
    await fs.writeFile(file, bad);
    assert.equal(await readProgress(root), null, bad);
  }
  await fs.writeFile(file, JSON.stringify(state));
  await fs.utimes(file, new Date(Date.now() - 120000), new Date(Date.now() - 120000));
  assert.equal(await readProgress(root), null);
  await noteFailure(path.dirname(file), 'first\nsecond');
  assert.deepEqual(await readProgress(root), { error: 'first second' });
  await noteStopped(path.dirname(file));
  assert.deepEqual(await readProgress(root), { stopped: true });
  assert.equal(await longUpdate(root), null);
});

// The name of the namespace's first process is what a sandbox is known by.
const boxed = command => ['--user', '--map-root-user', '--pid', '--fork', '--mount-proc', 'bash', '-c', 'exec -a bwrap bash -c "$1; true"', 'bash', command];
const canBox = process.platform === 'linux' && spawnSync('unshare', boxed('true')).status === 0;

test('a sandbox that ends the rebuild with each search says how to finish it, and no search waits twice', { skip: !canBox && 'needs unshare with user namespaces' }, async t => {
  const root = await manyFiles(t);
  run(['build', root, '--wait']);
  age(root);
  await fs.writeFile(path.join(root, 'new.md'), '# Quokka\n\nThe quokka allowance is 77 euros.\n');
  /** Runs the CLI as the only work of a sandbox. */
  const inBox = (args, waitMs) => {
    const { CLAUDE_CODE_SESSION_ID, CODEX_THREAD_ID, ...env } = process.env;
    const result = spawnSync('unshare', boxed([process.execPath, cli, ...args].map(part => `'${part}'`).join(' ')),
      { encoding: 'utf8', env: { ...env, DOKTIMOI_NO_SERVER: '1', DOKTIMOI_UPDATE_WAIT_MS: String(waitMs) }, timeout: 120000 });
    return { stdout: result.stdout, stderr: result.stderr };
  };
  const search = ['search', root, '--query', 'warranty item 77'];
  const advice = /This sandbox ends the update with each command\. .*build "/;
  const first = inBox(search, 50);
  assert.match(first.stdout, /page-77\.md/);
  assert.match(first.stderr, advice);
  assert.match(run(['status', root]).stdout, /Last index update: ended by a sandbox/);
  const second = inBox(search, 60000);
  assert.match(second.stderr, advice);
  assert.equal(converterOf(root), '{"version":1}', 'the second search started no update');
  inBox(['build', root], 50);
  const found = inBox(['search', root, '--query', 'quokka allowance'], 60000);
  assert.match(found.stdout, /77 euros/);
  assert.doesNotMatch(found.stderr, advice);
});

test('an agent sandbox with a process namespace of its own is recognised, a container is not', () => {
  assert.equal(endsWithCommand('codex-linux-sandbox\0--sandbox-policy-cwd\0/work\0'), true);
  assert.equal(endsWithCommand('/usr/bin/bwrap\0--unshare-pid\0'), true);
  for (const other of ['/usr/lib/systemd/systemd\0--system\0', 'node\0/srv/bwrap\0', 'bash\0', '']) assert.equal(endsWithCommand(other), false);
});

test('the time left follows the bytes finished lately', () => {
  assert.equal(timeLeft([{ at: 0, done: 10 }, { at: 60000, done: 40 }], 100), 120000);
  assert.equal(timeLeft([{ at: 0, done: 10 }, { at: 60000, done: 10 }], 100), undefined);
  assert.equal(timeLeft([{ at: 0, done: 0 }], undefined), undefined);
  assert.equal(timeLeft([{ at: 0, done: 0 }, { at: 60000, done: 4 }], 100), undefined, 'a few small files say too little');
  assert.equal(progressText({ done: 140, total: 1200, leftMs: 2100000 }), '140 of 1200 files, about 35 min left');
  assert.equal(progressText({ done: 140, total: 1200, pictures: 31, leftMs: 2100000 }), '140 of 1200 files, 31 pictures read, about 35 min left');
  assert.equal(progressText({ done: 9, total: 10, leftMs: 2000 }), '9 of 10 files, about a minute left');
  assert.equal(progressText({}), 'just started');
});
