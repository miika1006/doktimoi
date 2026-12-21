/**
 * Guards measurements of this checkout as a Claude Code plugin. A session puts the bin/ of the
 * user's installed plugins on PATH, and a runner started from such a session passes that PATH on to
 * the measured sessions, ahead of the `--plugin-dir` checkout. A bare `doktimoi` command there runs
 * the installed release, and a benchmark of this checkout silently measures that release instead.
 *
 * @example
 * assertNoShadowingPlugin(repo); // throws when ~/.claude has doktimoi@... installed elsewhere
 */
import { existsSync, readFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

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
