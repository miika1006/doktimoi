import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { assertClaudeSession, assertCodexProfile, assertNoShadowingPlugin, benchmarkEnvironment, claudeEnvironment, foreignLaunchers, shadowingPlugins } from '../benchmarks/shadowing-plugins.mjs';

test('a fresh Claude process disables instruction files and memory and cannot inherit an active session', () => {
  const parent = { PATH: 'bin', CLAUDE_CODE_SESSION_ID: 'outer', CODEX_THREAD_ID: 'outer', CLAUDECODE: '1', CLAUDE_CODE_DISABLE_CLAUDE_MDS: '0' };
  assert.deepEqual(benchmarkEnvironment(parent), { PATH: 'bin', CLAUDE_CODE_DISABLE_CLAUDE_MDS: '0' });
  assert.deepEqual(claudeEnvironment(parent), { PATH: 'bin', CLAUDE_CODE_DISABLE_CLAUDE_MDS: '1', CLAUDE_CODE_DISABLE_AUTO_MEMORY: '1' });
  assert.equal(parent.CLAUDE_CODE_SESSION_ID, 'outer');
});

test('Codex rejects personal guidance in the effective profile without exposing it', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'codex-profile-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const check = () => assertCodexProfile(root);
  const override = path.join(root, 'AGENTS.override.md');
  assert.doesNotThrow(check);
  await fs.writeFile(path.join(root, 'AGENTS.md'), 'Private instructions');
  assert.throws(check, error => /Codex profile/.test(error.message) && !error.message.includes('Private'));
  await fs.writeFile(override, '  \n');
  assert.throws(check, /Codex profile/);
  await fs.writeFile(override, '<!-- -->\n');
  assert.doesNotThrow(check);
  await fs.writeFile(override, '<!-- extra rules -->\n');
  assert.throws(check, /Codex profile/);
  await fs.writeFile(override, '<!-- -->\nMore instructions');
  assert.throws(check, /Codex profile/);
  await fs.unlink(override);
  assert.throws(check, /Codex profile/, 'the profile can change after startup');
  await fs.mkdir(override);
  assert.throws(check, error => /Codex profile/.test(error.message) && !error.message.includes(root));
});

test('measured sessions require a clean init and only the intended checkout in the plugin arm', () => {
  const base = { type: 'system', subtype: 'init', mcp_servers: [], plugins: [{ name: 'core', path: 'builtin' }], skills: ['help'] };
  const repo = path.resolve('plugin');
  const plugin = { ...base, plugins: [...base.plugins, { name: 'doktimoi', path: repo }], skills: ['doktimoi:doktimoi'] };
  assert.doesNotThrow(() => assertClaudeSession([base]));
  assert.doesNotThrow(() => assertClaudeSession([{ type: 'hook' }, plugin], repo));
  assert.throws(() => assertClaudeSession([]), /init/);
  assert.throws(() => assertClaudeSession([base], repo), /plugin/);
  assert.throws(() => assertClaudeSession([plugin]), /plugin/);
  assert.throws(() => assertClaudeSession([plugin], path.resolve('elsewhere')), /plugin/);
  assert.throws(() => assertClaudeSession([{ ...base, skills: ['doktimoi'] }]), /skill/);
  assert.throws(() => assertClaudeSession([{ ...base, memory_paths: { auto: 'memory' } }]), /memory/);
  assert.throws(() => assertClaudeSession([{ ...base, additional_directories: ['elsewhere'] }]), /directories/);
  assert.throws(() => assertClaudeSession([{ ...base, mcp_servers: [{}] }]), /MCP/);
  const served = (...servers) => () => assertClaudeSession([{ ...base, mcp_servers: servers }], undefined, undefined, 'gno');
  assert.doesNotThrow(served({ name: 'gno', status: 'connected' }));
  for (const servers of [[], [{ name: 'gno', status: 'failed' }], [{ name: 'other', status: 'connected' }], [{ name: 'gno', status: 'connected' }, { name: 'other', status: 'connected' }]]) assert.throws(served(...servers), /MCP/);
});

test('measured sessions refuse the skills, output style and hooks of the user', async t => {
  const config = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-skills-'));
  t.after(() => fs.rm(config, { recursive: true, force: true }));
  await fs.mkdir(path.join(config, 'skills', 'my-notes'), { recursive: true });
  await fs.writeFile(path.join(config, 'skills', 'my-notes', 'SKILL.md'), '');
  const repo = path.resolve('plugin');
  const init = { type: 'system', subtype: 'init', mcp_servers: [], plugins: [], skills: ['debug'], output_style: 'default' };
  const plugin = { ...init, plugins: [{ name: 'doktimoi', path: repo }], skills: ['debug', 'doktimoi:doktimoi', 'doktimoi:search'] };
  const hook = { type: 'system', subtype: 'hook_started' };
  assert.doesNotThrow(() => assertClaudeSession([init], undefined, config));
  assert.doesNotThrow(() => assertClaudeSession([hook, plugin], repo, config));
  assert.throws(() => assertClaudeSession([{ ...init, skills: ['my-notes'] }], undefined, config), /my-notes/);
  assert.throws(() => assertClaudeSession([{ ...plugin, skills: [...plugin.skills, 'other:docs'] }], repo, config), /other:docs/);
  assert.throws(() => assertClaudeSession([{ ...init, output_style: 'Terse' }], undefined, config), /style/);
  assert.throws(() => assertClaudeSession([hook, init], undefined, config), /hook/);
});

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
