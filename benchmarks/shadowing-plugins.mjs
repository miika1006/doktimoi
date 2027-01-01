/**
 * Guards measurements of this checkout as a Claude Code plugin. A session puts the bin/ of the
 * user's installed plugins on PATH, and a runner started from such a session passes that PATH on to
 * the measured sessions, ahead of the `--plugin-dir` checkout. A bare `doktimoi` command there runs
 * the installed release, and a benchmark of this checkout silently measures that release instead.
 *
 * @example
 * assertNoShadowingPlugin(repo); // throws when ~/.claude has doktimoi@... installed elsewhere
 */
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

/**
 * Prevents either host from reusing the outer agent's session or document history.
 * @example const env = benchmarkEnvironment(process.env)
 */
export function benchmarkEnvironment(parent = process.env) {
  const { CLAUDECODE, CLAUDE_CODE_SESSION_ID, CODEX_THREAD_ID, ...env } = parent;
  return env;
}

/**
 * Checks the first nonempty global instructions file, which can load even with user config disabled.
 * @throws {Error} If the active profile would add guidance to the benchmark.
 * @example assertCodexProfile()
 */
export function assertCodexProfile(home = process.env.CODEX_HOME || path.join(os.homedir(), '.codex')) {
  for (const name of ['AGENTS.override.md', 'AGENTS.md']) {
    let text;
    try { text = readFileSync(path.join(home, name), 'utf8').trim(); }
    catch (error) {
      if (error.code === 'ENOENT') continue;
      throw new Error('Cannot verify the Codex profile for this benchmark');
    }
    if (!text) continue;
    if (/^<!--\s*-->$/.test(text)) return;
    throw new Error('Use a clean Codex profile without global instructions for the entire benchmark');
  }
}

/**
 * Keeps authentication while excluding personal instructions from measured Claude runs.
 * @example const env = claudeEnvironment(process.env)
 */
export function claudeEnvironment(parent = process.env) {
  return { ...benchmarkEnvironment(parent), CLAUDE_CODE_DISABLE_CLAUDE_MDS: '1', CLAUDE_CODE_DISABLE_AUTO_MEMORY: '1' };
}

/**
 * Rejects a measurement when Claude reports extra context or a different plugin than requested.
 * @param {object[]} events Streamed events, including any hook events before initialization.
 * @param {string} [plugin] Checkout plugin directory, omitted for controls and explicit skill reads.
 * @param {string} [configDir] Claude Code's configuration folder, whose own skills must not load.
 * @param {string} [mcpServer] The measured tool's own MCP server, the only one allowed.
 * @throws {Error} If initialization is missing or contradicts the intended arm.
 * @example assertClaudeSession(events, pluginDir);
 */
export function assertClaudeSession(events, plugin, configDir = claudeConfigDir(), mcpServer = undefined) {
  const init = events.find(event => event.type === 'system' && event.subtype === 'init');
  if (!init || !Array.isArray(init.plugins) || !Array.isArray(init.skills)) throw new Error('Missing Claude init details');
  if (!mcpServer && init.mcp_servers?.length !== 0) throw new Error('Expected no MCP servers');
  if (mcpServer && !(init.mcp_servers?.length === 1 && init.mcp_servers[0].name === mcpServer && init.mcp_servers[0].status === 'connected')) throw new Error(`Expected one connected MCP server, ${mcpServer}`);
  if (init.additional_directories?.length) throw new Error('Unexpected additional directories');
  if (Object.values(init.memory_paths ?? {}).some(Boolean)) throw new Error('Unexpected Claude memory');
  const extra = init.plugins.filter(entry => entry.path !== 'builtin');
  if (plugin ? extra.length !== 1 || extra[0].name !== 'doktimoi' || path.resolve(extra[0].path) !== path.resolve(plugin) : extra.length) {
    throw new Error('Claude loaded a different plugin set than requested');
  }
  if (plugin ? !init.skills.includes('doktimoi:doktimoi') : init.skills.some(name => /^doktimoi(?::|$)/i.test(name))) {
    throw new Error('Unexpected Doktimoi skill state');
  }
  const personal = personalSkills(configDir);
  const foreign = init.skills.filter(name => name.includes(':') ? !(plugin && name.startsWith('doktimoi:')) : personal.has(name));
  if (foreign.length) throw new Error(`Unexpected skills: ${foreign.join(', ')}`);
  if ((init.output_style ?? 'default') !== 'default') throw new Error('Unexpected output style');
  if (!plugin && events.some(event => event.type === 'system' && /^hook_/.test(event.subtype))) throw new Error('Unexpected hook in a session without the plugin');
}

/**
 * Rejects failed isolation and incomplete retrieval before a run can be resumed or scored.
 * @example assertRunAudit(report.runs[0], report.retrieval)
 */
export function assertRunAudit({ mode, pair, audit }, retrieval) {
  const name = `${pair}-${mode}`;
  assert.equal(audit?.passed, true, `Failed audit in ${name}. Review its recorded commands.`);
  if (!['doktimoi', 'plugin', 'subagent'].includes(mode)) return;
  // Older summaries counted all operations together, so subtract every error for a lower bound.
  const successful = audit.successfulDoktimoiCommands ?? audit.doktimoiCommands - audit.operationErrors?.length;
  assert.ok(Number.isSafeInteger(successful) && successful > 0 && successful <= audit.doktimoiCommands,
    `${name} has no verified successful retrieval`);
  if (retrieval === 'hybrid') {
    assert.ok(Number.isSafeInteger(audit.successfulHybridCommands) && audit.successfulHybridCommands > 0,
      `${name} has no successful hybrid command`);
  }
  if (retrieval === 'auto') {
    assert.equal(audit.autoOutcomes?.failed, 0, `${name} has failed or unverified semantic fallback`);
  }
}

/**
 * Throws when an installed doktimoi plugin other than `repo` would run in place of it.
 * @param {string} repo path of the checkout loaded with --plugin-dir
 * @param {string} [configDir] Claude Code's configuration folder
 * @throws {Error} naming each shadowing copy and how to remove it
 */
export function assertNoShadowingPlugin(repo, configDir = claudeConfigDir(), searchPath = process.env.PATH ?? '') {
  const shadowing = shadowingPlugins(repo, configDir);
  if (shadowing.length) {
    throw new Error(`Installed doktimoi plugin(s) could run instead of ${repo}: `
      + `${shadowing.map(plugin => `${plugin.name} at ${plugin.installPath}`).join('; ')}. `
      + `Uninstall them (claude plugin uninstall ${shadowing[0].name}) before measuring this checkout, and reinstall afterwards.`);
  }
  const launchers = foreignLaunchers(repo, searchPath);
  if (launchers.length) {
    throw new Error(`PATH has other doktimoi launchers that measured sessions would inherit ahead of ${repo}: ${launchers.join('; ')}. `
      + 'Start the runner from a shell whose PATH leaves them out, such as a new terminal after uninstalling the plugin.');
  }
}

/**
 * Lists PATH folders holding a `doktimoi` launcher other than this checkout's bin/.
 * @example foreignLaunchers('C:\\src\\doktimoi', 'C:\\Users\\me\\.claude\\plugins\\cache\\doktimoi\\doktimoi\\0.20.4\\bin') // ['C:\\Users\\me\\...\\0.20.4\\bin']
 */
export function foreignLaunchers(repo, searchPath) {
  const own = path.resolve(repo, 'bin').toLowerCase();
  return searchPath.split(path.delimiter).filter(Boolean)
    .filter(folder => path.resolve(folder).toLowerCase() !== own && existsSync(path.join(folder, 'doktimoi')));
}

/**
 * Lists installed doktimoi plugins whose install path is not `repo`, from Claude Code's registry.
 * A missing registry means no installed plugins.
 * @returns {{ name: string, installPath: string }[]}
 * @example shadowingPlugins('C:\\src\\doktimoi') // [{ name: 'doktimoi@doktimoi', installPath: 'C:\\Users\\me\\.claude\\plugins\\cache\\doktimoi\\doktimoi\\0.20.4' }]
 */
export function shadowingPlugins(repo, configDir = claudeConfigDir()) {
  const registry = readRegistry(path.join(configDir, 'plugins', 'installed_plugins.json'));
  const own = path.resolve(repo).toLowerCase();
  return Object.entries(registry?.plugins ?? {})
    .filter(([name]) => name.split('@')[0] === 'doktimoi')
    .flatMap(([name, installs]) => (Array.isArray(installs) ? installs : []).map(install => ({ name, installPath: install?.installPath })))
    .filter(plugin => typeof plugin.installPath === 'string' && path.resolve(plugin.installPath).toLowerCase() !== own);
}

/** Names of the skills the user keeps in the configuration folder, which every isolated session must leave out. */
function personalSkills(configDir) {
  const folder = path.join(configDir, 'skills');
  if (!existsSync(folder)) return new Set();
  return new Set(readdirSync(folder).filter(name => existsSync(path.join(folder, name, 'SKILL.md'))));
}

/** Claude Code's configuration folder: CLAUDE_CONFIG_DIR, else ~/.claude. */
function claudeConfigDir() {
  return process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude');
}

/** Parses the plugin registry, or returns null when it does not exist. */
function readRegistry(file) {
  let text;
  try { text = readFileSync(file, 'utf8'); } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
  return JSON.parse(text);
}
