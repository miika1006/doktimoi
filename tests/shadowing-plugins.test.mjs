import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { assertNoShadowingPlugin, foreignLaunchers, shadowingPlugins } from '../benchmarks/shadowing-plugins.mjs';

test('an installed doktimoi plugin elsewhere blocks measuring the checkout', async t => {
  const config = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-shadow-'));
  t.after(() => fs.rm(config, { recursive: true, force: true }));
  const repo = path.join(config, 'checkout');
  const released = path.join(config, 'plugins', 'cache', 'doktimoi', 'doktimoi', '0.20.4');

  assert.deepEqual(shadowingPlugins(repo, config), [], 'no registry means nothing installed');

  await fs.mkdir(path.join(config, 'plugins'), { recursive: true });
  const write = plugins => fs.writeFile(path.join(config, 'plugins', 'installed_plugins.json'), JSON.stringify({ version: 2, plugins }));
  await write({ 'doktimoi@doktimoi': [{ scope: 'user', installPath: released }], 'other@market': [{ installPath: path.join(config, 'x') }] });
  assert.deepEqual(shadowingPlugins(repo, config), [{ name: 'doktimoi@doktimoi', installPath: released }]);
  assert.throws(() => assertNoShadowingPlugin(repo, config, ''), /claude plugin uninstall doktimoi@doktimoi/);

  await write({ 'doktimoi@local': [{ installPath: repo.toUpperCase() }] });
  assert.doesNotThrow(() => assertNoShadowingPlugin(repo, config, ''), 'the checkout itself installed does not shadow');
});

test('a doktimoi launcher elsewhere on PATH blocks measuring the checkout', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-path-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const repo = path.join(root, 'checkout');
  const released = path.join(root, 'released', 'bin');
  for (const folder of [path.join(repo, 'bin'), released, path.join(root, 'empty')]) await fs.mkdir(folder, { recursive: true });
  await fs.writeFile(path.join(repo, 'bin', 'doktimoi'), '');
  await fs.writeFile(path.join(released, 'doktimoi'), '');
  const searchPath = [released, path.join(repo, 'bin'), path.join(root, 'empty')].join(path.delimiter);

  assert.deepEqual(foreignLaunchers(repo, searchPath), [released]);
  assert.throws(() => assertNoShadowingPlugin(repo, root, searchPath), /PATH has other doktimoi launchers/);
  assert.doesNotThrow(() => assertNoShadowingPlugin(repo, root, path.join(repo, 'bin')));
});
