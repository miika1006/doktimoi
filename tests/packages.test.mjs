import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { missingPackages, packageHome, resolvePackage } from '../plugin/skills/doktimoi/scripts/dependencies.mjs';

const skillDir = path.resolve('plugin/skills/doktimoi');
const dependencies = pathToFileURL(path.join(skillDir, 'scripts', 'dependencies.mjs')).href;

test('a plugin copy without node_modules builds and searches every format with packages from its home', async t => {
  const base = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-home-build-')));
  const copy = path.join(base, 'plugin', 'skills', 'doktimoi');
  await fs.cp(skillDir, copy, { recursive: true, filter: source => path.basename(source) !== 'node_modules' });
  const env = { ...process.env, DOKTIMOI_PACKAGES: path.join(base, 'packages'), DOKTIMOI_OCR: 'off' };
  // The checkout's own install stands in for the home: same lockfile, so the same packages.
  const home = packageHome(copy, env);
  await fs.mkdir(home, { recursive: true });
  await fs.symlink(path.join(skillDir, 'node_modules'), path.join(home, 'node_modules'), process.platform === 'win32' ? 'junction' : 'dir');
  const docs = path.join(base, 'docs');
  await fs.cp(path.resolve('examples', 'formats'), docs, { recursive: true });
  await fs.writeFile(path.join(docs, 'settings.yaml'), 'limit: 7\n');
  await fs.writeFile(path.join(docs, 'quota.csv'), 'name,value\nquota,42\n');
  const cli = (...args) => spawnSync(process.execPath, [path.join(copy, 'scripts', 'doktimoi.mjs'), ...args], { encoding: 'utf8', env, timeout: 120000, windowsHide: true });
  // The search server holds the index open, so it stops before the folder goes. Removing the
  // home unlinks the link, not the checkout's packages.
  t.after(() => { cli('stop', docs); return fs.rm(base, { recursive: true, force: true }); });

  const build = cli('build', docs);
  assert.equal(build.status, 0, build.stderr);
  const { files, warnings } = JSON.parse(build.stdout);
  assert.ok(files >= 6, build.stdout);
  assert.ok(!warnings.some(({ warning }) => /Cannot find (module|package)/.test(warning)), build.stdout);
  const found = cli('batch', docs, '--ask', 'Enterprise price', '--ask', 'quota');
  assert.equal(found.status, 0, found.stderr);
  assert.match(found.stdout, /legacy-pricing\.xls/);
  assert.match(found.stdout, /quota\.csv/);
});

test('plugin scripts load CommonJS packages through requirePackage and resolvePackage, which Node 22 and 24 need', async () => {
  // Node 22.16 does not pass require() through module.registerHooks, and Node before 26 not require.resolve.
  const files = (await fs.readdir(path.join(skillDir, 'scripts'))).map(name => path.join(skillDir, 'scripts', name))
    .concat(path.join(skillDir, 'semantic', 'index.mjs')).filter(file => file.endsWith('.mjs'));
  for (const file of files) assert.doesNotMatch(await fs.readFile(file, 'utf8'), /\brequire\.resolve\(|\brequire\(\s*['"](?!node:)|createRequire\([^)]*\)\(\s*['"](?!node:)/, file);
});

test('a skill without node_modules imports and requires its packages from the package home', async t => {
  const base = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-packages-')));
  t.after(() => fs.rm(base, { recursive: true, force: true }));
  const skill = path.join(base, 'plugin', 'skills', 'fake');
  const env = { ...process.env, DOKTIMOI_PACKAGES: path.join(base, 'packages') };
  await fs.mkdir(path.join(skill, 'scripts'), { recursive: true });
  await fs.writeFile(path.join(skill, 'package.json'), JSON.stringify({ name: 'fake-skill', dependencies: { fakepkg: '1.0.0' } }));
  await fs.writeFile(path.join(skill, 'package-lock.json'), '{\n  "lockfileVersion": 3\n}\n');
  await fs.writeFile(path.join(skill, 'scripts', 'use.mjs'), [
    `import { registerPackageResolution, requirePackage, resolvePackage } from '${dependencies}';`,
    `const skill = ${JSON.stringify(skill)};`,
    'registerPackageResolution([skill]);',
    `console.log((await import('fakepkg')).default, requirePackage(skill, 'fakepkg'), resolvePackage(skill, 'fakepkg'));`,
  ].join('\n'));
  const use = () => spawnSync(process.execPath, [path.join(skill, 'scripts', 'use.mjs')], { encoding: 'utf8', env });

  assert.deepEqual(missingPackages(skill, env), ['fakepkg']);
  assert.match(use().stderr, /ERR_MODULE_NOT_FOUND/, 'without a home the original error stays');

  // A long-lived process (the search server, MCP) finds packages installed after its first miss.
  const source = path.join(base, 'fakepkg-source');
  await fs.mkdir(source);
  await fs.writeFile(path.join(source, 'package.json'), JSON.stringify({ name: 'fakepkg', exports: { '.': { import: './index.mjs', require: './index.js' } } }));
  await fs.writeFile(path.join(source, 'index.mjs'), 'export default "esm";\n');
  await fs.writeFile(path.join(source, 'index.js'), 'module.exports = "cjs";\n');
  await fs.writeFile(path.join(skill, 'scripts', 'late.mjs'), [
    `import { cpSync } from 'node:fs';`,
    `import { join } from 'node:path';`,
    `import { packageHome, registerPackageResolution } from '${dependencies}';`,
    `const skill = ${JSON.stringify(skill)};`,
    'registerPackageResolution([skill]);',
    `const first = await import('fakepkg').then(() => 'found', error => error.code);`,
    `cpSync(${JSON.stringify(source)}, join(packageHome(skill), 'node_modules', 'fakepkg'), { recursive: true });`,
    `console.log(first, (await import('fakepkg')).default);`,
  ].join('\n'));
  const late = spawnSync(process.execPath, [path.join(skill, 'scripts', 'late.mjs')], { encoding: 'utf8', env });
  assert.equal(late.stdout.trim(), 'ERR_MODULE_NOT_FOUND esm', late.stderr);

  const home = packageHome(skill, env);
  assert.equal(path.dirname(home), env.DOKTIMOI_PACKAGES);
  assert.ok(path.relative(path.join(base, 'plugin'), home).startsWith('..'), 'the home is outside the plugin');
  const fake = path.join(home, 'node_modules', 'fakepkg');
  await fs.mkdir(fake, { recursive: true });
  await fs.writeFile(path.join(fake, 'package.json'), JSON.stringify({ name: 'fakepkg', exports: { '.': { import: './index.mjs', require: './index.js' } } }));
  await fs.writeFile(path.join(fake, 'index.mjs'), 'export default "esm";\n');
  await fs.writeFile(path.join(fake, 'index.js'), 'module.exports = "cjs";\n');

  assert.deepEqual(missingPackages(skill, env), []);
  const run = use();
  assert.equal(run.status, 0, run.stderr);
  assert.equal(run.stdout.trim(), `esm cjs ${path.join(fake, 'index.js')}`);
  assert.equal(resolvePackage(skill, 'fakepkg', env), path.join(fake, 'index.js'));

  // A checkout that converted the lockfile's line endings shares the same home.
  await fs.writeFile(path.join(skill, 'package-lock.json'), '{\r\n  "lockfileVersion": 3\r\n}\r\n');
  assert.equal(packageHome(skill, env), home);

  // A release bump changes the package's own version in the lockfile, not the packages.
  const lock = version => JSON.stringify({ name: 'fake-skill', version, lockfileVersion: 3, packages: { '': { name: 'fake-skill', version, dependencies: { fakepkg: '1.0.0' } } } }, null, 2);
  await fs.writeFile(path.join(skill, 'package-lock.json'), lock('1.0.0'));
  const first = packageHome(skill, env);
  await fs.writeFile(path.join(skill, 'package-lock.json'), lock('1.0.1'));
  assert.equal(packageHome(skill, env), first);
  await fs.writeFile(path.join(skill, 'package-lock.json'), lock('1.0.1').replace('1.0.0', '1.0.2'));
  assert.notEqual(packageHome(skill, env), first, 'another dependency version is another home');
});

test('a same-named package in a parent folder of the plugin never replaces or stands in for the installed one', async t => {
  const base = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-stray-')));
  t.after(() => fs.rm(base, { recursive: true, force: true }));
  const skill = path.join(base, 'plugin', 'skills', 'fake');
  const env = { ...process.env, DOKTIMOI_PACKAGES: path.join(base, 'packages') };
  const addPackage = async (folder, label) => {
    const target = path.join(folder, 'node_modules', '@scope', 'fakepkg');
    await fs.mkdir(target, { recursive: true });
    await fs.writeFile(path.join(target, 'package.json'), JSON.stringify({ name: '@scope/fakepkg', exports: { './sub': { import: './index.mjs', require: './index.js' } } }));
    await fs.writeFile(path.join(target, 'index.mjs'), `export default "${label} esm";\n`);
    await fs.writeFile(path.join(target, 'index.js'), `module.exports = "${label} cjs";\n`);
  };
  await fs.mkdir(path.join(skill, 'scripts'), { recursive: true });
  await fs.writeFile(path.join(skill, 'package.json'), JSON.stringify({ name: 'fake-skill', dependencies: { '@scope/fakepkg': '1.0.0' } }));
  await fs.writeFile(path.join(skill, 'package-lock.json'), '{ "lockfileVersion": 3 }\n');
  await fs.writeFile(path.join(skill, 'scripts', 'use.mjs'), [
    "import 'fs';",
    `import { registerPackageResolution, requirePackage } from '${dependencies}';`,
    `const skill = ${JSON.stringify(skill)};`,
    'registerPackageResolution([skill]);',
    "const attempt = async load => { try { return await load(); } catch (error) { return error.code; } };",
    "console.log(await attempt(async () => (await import('@scope/fakepkg/sub')).default) + ', ' + await attempt(() => requirePackage(skill, '@scope/fakepkg/sub')));",
  ].join('\n'));
  const use = () => {
    const run = spawnSync(process.execPath, [path.join(skill, 'scripts', 'use.mjs')], { encoding: 'utf8', env });
    assert.equal(run.status, 0, run.stderr);
    return run.stdout.trim();
  };

  await addPackage(base, 'stray');
  assert.deepEqual(missingPackages(skill, env), ['@scope/fakepkg']);
  assert.equal(use(), 'ERR_MODULE_NOT_FOUND, MODULE_NOT_FOUND', 'a stray package does not hide a missing install');
  await addPackage(packageHome(skill, env), 'home');
  assert.equal(use(), 'home esm, home cjs');
  await addPackage(skill, 'own');
  assert.equal(use(), 'own esm, own cjs', 'a development checkout comes first');
});
