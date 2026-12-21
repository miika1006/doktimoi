import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { missingPackages, packageHome, resolvePackage } from '../plugin/skills/doktimoi/scripts/dependencies.mjs';

const dependencies = pathToFileURL(path.resolve('plugin/skills/doktimoi/scripts/dependencies.mjs')).href;

test('a skill without node_modules imports and requires its packages from the package home', async t => {
  const base = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-packages-')));
  t.after(() => fs.rm(base, { recursive: true, force: true }));
  const skill = path.join(base, 'plugin', 'skills', 'fake');
  const env = { ...process.env, DOKTIMOI_PACKAGES: path.join(base, 'packages') };
  await fs.mkdir(path.join(skill, 'scripts'), { recursive: true });
  await fs.writeFile(path.join(skill, 'package.json'), JSON.stringify({ name: 'fake-skill', dependencies: { fakepkg: '1.0.0' } }));
  await fs.writeFile(path.join(skill, 'package-lock.json'), '{\n  "lockfileVersion": 3\n}\n');
  await fs.writeFile(path.join(skill, 'scripts', 'use.mjs'), [
    `import { createRequire } from 'node:module';`,
    `import { registerPackageResolution, resolvePackage } from '${dependencies}';`,
    `const skill = ${JSON.stringify(skill)};`,
    'registerPackageResolution([skill]);',
    `console.log((await import('fakepkg')).default, createRequire(import.meta.url)('fakepkg'), resolvePackage(skill, 'fakepkg'));`,
  ].join('\n'));
  const use = () => spawnSync(process.execPath, [path.join(skill, 'scripts', 'use.mjs')], { encoding: 'utf8', env });

  assert.deepEqual(missingPackages(skill, env), ['fakepkg']);
  assert.match(use().stderr, /ERR_MODULE_NOT_FOUND/, 'without a home the original error stays');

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
});
