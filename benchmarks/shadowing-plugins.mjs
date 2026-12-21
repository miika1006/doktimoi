/**
 * Guards measurements of this checkout as a Claude Code plugin. Claude Code puts the bin/ of every
 * installed plugin on the Bash tool's PATH, ahead of a `--plugin-dir` plugin and also when
 * `--setting-sources project` keeps the user's settings out. An installed doktimoi plugin therefore
 * answers a bare `doktimoi` command with its own copy, and a benchmark of this checkout silently
 * measures that release instead.
 *
 * @example
 * assertNoShadowingPlugin(repo); // throws when ~/.claude has doktimoi@... installed elsewhere
 */
import { readFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

/**
 * Throws when an installed doktimoi plugin other than `repo` would run in place of it.
 * @param {string} repo path of the checkout loaded with --plugin-dir
 * @param {string} [configDir] Claude Code's configuration folder
 * @throws {Error} naming each shadowing copy and how to remove it
 */
export function assertNoShadowingPlugin(repo, configDir = claudeConfigDir()) {
  const shadowing = shadowingPlugins(repo, configDir);
  if (!shadowing.length) return;
  throw new Error(`Installed doktimoi plugin(s) would run instead of ${repo}, because Claude Code puts their bin/ first on PATH: `
    + `${shadowing.map(plugin => `${plugin.name} at ${plugin.installPath}`).join('; ')}. `
    + `Uninstall them (claude plugin uninstall ${shadowing[0].name}) before measuring this checkout, and reinstall afterwards.`);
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
