import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'plugin');
const commands = path.join(root, 'commands');
const script = '"${CLAUDE_PLUGIN_ROOT}/skills/doktimoi/scripts/doktimoi.mjs"';

test('every Claude Code slash command is user-only and names a real CLI command', async () => {
  const usage = (await fs.readFile(path.join(root, 'skills', 'doktimoi', 'scripts', 'doktimoi.mjs'), 'utf8'));
  const files = (await fs.readdir(commands)).filter(file => file.endsWith('.md'));
  assert.deepEqual(files.map(file => path.basename(file, '.md')).sort(),
    ['build', 'disable-semantic', 'embed', 'files', 'read', 'search', 'status', 'stop', 'sync']);
  for (const file of files) {
    // A Windows checkout may convert the files to CRLF.
    const text = (await fs.readFile(path.join(commands, file), 'utf8')).replace(/\r\n/g, '\n');
    const [, front, body] = text.match(/^---\n([\s\S]*?)\n---\n([\s\S]+)$/) ?? [];
    assert.ok(front, `${file} has frontmatter`);
    assert.match(front, /^description: \S.{10,}$/m, file);
    assert.match(front, /^argument-hint: ".+"$/m, file);
    // Shortcuts the user types cost no model context in other sessions.
    assert.match(front, /^disable-model-invocation: true$/m, file);
    const name = path.basename(file, '.md');
    if (name === 'search') { assert.match(body, /load the doktimoi skill/i); continue; }
    assert.ok(body.includes(`\ndoktimoi ${name} "<folder>"`), `${file} runs ${name} through the plugin's bin/`);
    // PowerShell and older Claude Code versions do not get the plugin's bin/ on PATH.
    assert.ok(body.includes(`\`node ${script} ${name} "<folder>"`), `${file} names the full command as a fallback`);
    assert.ok(usage.includes(`  ${name} ROOT`), `${name} is a CLI command`);
  }
});

test('install runs npm ci for this skill copy and reports the result, or says npm is missing', async t => {
  const { spawnSync } = await import('node:child_process');
  const os = await import('node:os');
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-npm-'));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  const cli = path.join(root, 'skills', 'doktimoi', 'scripts', 'doktimoi.mjs');
  const fake = async status => {
    const bin = path.join(dir, String(status));
    await fs.mkdir(bin, { recursive: true });
    // Records its arguments so the test sees what install passed; changes nothing.
    await fs.writeFile(path.join(bin, 'npm'), `#!/bin/sh\necho "fake npm $*"\nexit ${status}\n`, { mode: 0o755 });
    await fs.writeFile(path.join(bin, 'npm.cmd'), `@echo fake npm %*\r\n@exit /b ${status}\r\n`);
    return bin;
  };
  // Windows keeps the variable as Path; one entry, whatever its case, so the fake npm is the only one.
  const env = PATH => ({ ...Object.fromEntries(Object.entries(process.env).filter(([key]) => key.toUpperCase() !== 'PATH')), PATH });
  // A checkout whose own node_modules is complete needs no install and runs no npm.
  const ready = spawnSync(process.execPath, [cli, 'install'], { encoding: 'utf8', env: env(await fake(3)) });
  assert.equal(ready.status, 0, ready.stderr);
  assert.match(ready.stdout, /Doktimoi is ready/);
  assert.doesNotMatch(ready.stdout, /fake npm/);
  assert.match(spawnSync(process.execPath, [cli, 'install', dir], { encoding: 'utf8' }).stderr, /without a folder or options/);
  // A plugin copy under a profile path with a space (C:\Users\First Last) and before its packages
  // are installed, as after every update: the CLI must start and pass the whole staging folder,
  // inside the package home's parent and outside the plugin, to npm.
  await fs.mkdir(path.join(dir, 'First Last'));
  // The CLI names its realpath: macOS's /var is /private/var.
  const base = await fs.realpath(path.join(dir, 'First Last'));
  const copy = path.join(base, 'skills', 'doktimoi');
  await fs.cp(path.join(root, 'skills', 'doktimoi'), copy, { recursive: true, filter: source => path.basename(source) !== 'node_modules' });
  const packages = path.join(base, 'packages');
  const run = PATH => spawnSync(process.execPath, [path.join(copy, 'scripts', 'doktimoi.mjs'), 'install'], { encoding: 'utf8', env: { ...env(PATH), DOKTIMOI_PACKAGES: packages } });
  const spaced = run(await fake(0));
  assert.equal(spaced.status, 1, spaced.stderr);
  const quoted = packages.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&');
  assert.match(spaced.stdout, new RegExp(`fake npm ci --prefix "?${quoted}[\\\\/]doktimoi-${process.platform}-${process.arch}-[0-9a-f]{16}\\.partial-\\d+"? --no-audit`));
  // The fake npm installs nothing, so install names the packages still missing and leaves no staging folder.
  assert.match(spaced.stderr, /still missing/);
  assert.deepEqual(await fs.readdir(packages), []);
  const failed = run(await fake(3));
  assert.equal(failed.status, 1);
  assert.match(failed.stderr, /Install failed.*\. See the npm output above, then run install again\./);
  const missing = run(path.join(dir, 'empty'));
  assert.equal(missing.status, 1);
  assert.match(missing.stderr, /npm was not found/);
});

test('the SheetJS dependency resolves from the vendored tarball, not its CDN', async () => {
  const skill = path.join(root, 'skills', 'doktimoi');
  const pkg = JSON.parse(await fs.readFile(path.join(skill, 'package.json'), 'utf8'));
  assert.equal(pkg.dependencies.xlsx, 'file:vendor/xlsx-0.20.3.tgz');
  const lock = await fs.readFile(path.join(skill, 'package-lock.json'), 'utf8');
  assert.ok(!lock.includes('cdn.sheetjs.com'), 'the lockfile names no CDN URL');
  const { createHash } = await import('node:crypto');
  const digest = createHash('sha256').update(await fs.readFile(path.join(skill, 'vendor', 'xlsx-0.20.3.tgz'))).digest('hex');
  assert.ok((await fs.readFile(path.join(skill, 'vendor', 'README.md'), 'utf8')).includes(digest), 'vendor/README.md records the SHA-256');
});
