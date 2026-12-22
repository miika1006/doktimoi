/**
 * Finds the skill's npm packages. They are installed outside the plugin folder, in a per-user
 * folder keyed by the lockfile, because Codex hashes every file of an installed plugin before
 * each hook runs and a node_modules folder made that hash outlast the hook timeout. A
 * node_modules folder next to package.json (a development checkout) still comes first. No other
 * folder counts: Node's own lookup goes on through the parent folders, where an unrelated
 * ~/node_modules would replace a locked package with another version. Uses only Node built-ins, because it runs in hooks and in the CLI exactly when those packages may be
 * missing.
 */
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import module, { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

/**
 * Names the direct dependencies of a package folder (the skill, or its semantic/ package) that
 * are installed neither in its own node_modules nor in its package home. A plugin update or an
 * interrupted install can leave them absent or partial. An unreadable manifest counts as
 * missing, so callers still report a repair instead of failing.
 * @example missingPackages('/plugins/doktimoi/skills/doktimoi') // ['proper-lockfile', 'yaml'], or [] when complete
 */
export function missingPackages(packageDir, env = process.env) {
  let dependencies;
  try { ({ dependencies = {} } = readManifest(packageDir)); } catch { return ['unreadable package.json']; }
  return Object.keys(dependencies).filter(name => !packageBase(packageDir, name, env));
}

/** The folder whose node_modules holds a package for a package folder: itself or its package home; null when neither does. */
function packageBase(packageDir, name, env) {
  const holds = folder => folder !== null && isFile(path.join(folder, 'node_modules', name, 'package.json'));
  if (holds(packageDir)) return packageDir;
  const home = homeOrNull(packageDir, env);
  return holds(home) ? home : null;
}

/**
 * The package home, or null when it cannot be named (no lockfile). Kept for the process: naming it
 * parses and hashes the lockfile, and every package lookup, also in hooks, asks for it.
 */
function homeOrNull(packageDir, env) {
  const key = JSON.stringify([packageDir, packagesRoot(env)]);
  if (!homes.has(key)) {
    let home = null;
    try { home = packageHome(packageDir, env); } catch { /* no lockfile: nothing to fall back to */ }
    homes.set(key, home);
  }
  return homes.get(key);
}

/**
 * The folder that holds a package folder's installed packages outside the plugin: one per
 * package name, platform and lockfile content, so plugin copies with the same lockfile (Claude
 * Code and Codex, or two versions) share one install. Formatting and line endings do not count
 * (a Windows checkout can convert them), nor does the package's own version, which npm copies
 * into the lockfile and which every release changes. DOKTIMOI_PACKAGES overrides the parent folder.
 * @example packageHome('/plugins/doktimoi/skills/doktimoi') // '/home/me/.cache/doktimoi/packages/doktimoi-linux-x64-3f2a9c0d1e4b5a6f'
 */
export function packageHome(packageDir, env = process.env) {
  const lock = JSON.parse(fs.readFileSync(path.join(packageDir, 'package-lock.json'), 'utf8').trim());
  delete lock.version;
  delete lock.packages?.['']?.version;
  const key = createHash('sha256').update(JSON.stringify(lock)).digest('hex').slice(0, 16);
  return path.join(packagesRoot(env), `${readManifest(packageDir).name}-${process.platform}-${process.arch}-${key}`);
}

/**
 * Resolves an installed package's entry file for a package folder, from its own node_modules or
 * its package home, as require.resolve would. Throws MODULE_NOT_FOUND when neither has it.
 * @example resolvePackage(semanticDir, 'node-llama-cpp') // '/home/me/.cache/doktimoi/packages/.../node_modules/node-llama-cpp/dist/index.js'
 */
export function resolvePackage(packageDir, name, env = process.env) {
  const base = packageBase(packageDir, packageName(name), env);
  if (!base) throw Object.assign(new Error(`Cannot find module '${name}' for ${packageDir}`), { code: 'MODULE_NOT_FOUND' });
  return createRequire(path.join(base, 'package.json')).resolve(name);
}

/**
 * Loads a CommonJS package for a package folder, from its own node_modules or its package home.
 * Use it instead of require(): Node before 22.24 does not pass require() through the resolve hook.
 * @example requirePackage(skillDir, 'tiktoken').get_encoding('o200k_base')
 */
export function requirePackage(packageDir, name, env = process.env) {
  return createRequire(import.meta.url)(resolvePackage(packageDir, name, env));
}

/**
 * Lets the modules of the given package folders import their packages from their own node_modules
 * or their package home, and from nowhere else. Call it before the first import of a module that uses
 * a package. List an inner folder (semantic/) before the folder holding it. Repeated calls add
 * nothing. require() and require.resolve do not pass through this hook on every supported Node
 * version: use requirePackage and resolvePackage for them.
 */
export function registerPackageResolution(packageDirs, env = process.env) {
  if (registered || !module.registerHooks) return;
  registered = true;
  // The package folder that holds an importing module; a module inside node_modules resolves its own way.
  const ownerOf = parentURL => {
    if (!parentURL?.startsWith('file:')) return undefined;
    const parent = fileURLToPath(parentURL);
    return packageDirs.find(dir => {
      const inside = path.relative(dir, parent);
      return !inside.startsWith('..') && !path.isAbsolute(inside) && !inside.split(path.sep).includes('node_modules');
    });
  };
  module.registerHooks({
    resolve(specifier, context, nextResolve) {
      const owner = BARE.test(specifier) && !module.isBuiltin(specifier) ? ownerOf(context.parentURL) : undefined;
      if (!owner) return nextResolve(specifier, context);
      // Looked up on each import, not cached: a long-lived server or MCP process sees an install made after it started.
      const base = packageBase(owner, packageName(specifier), env);
      if (!base) throw Object.assign(new Error(`Cannot find package '${packageName(specifier)}' imported from ${fileURLToPath(context.parentURL)}`), { code: 'ERR_MODULE_NOT_FOUND' });
      return nextResolve(specifier, { ...context, parentURL: pathToFileURL(path.join(base, 'package.json')).href });
    },
  });
}

/**
 * The package a bare specifier names, without its subpath.
 * @example packageName('pdfjs-dist/legacy/build/pdf.mjs') // 'pdfjs-dist'
 * @example packageName('@napi-rs/canvas') // '@napi-rs/canvas'
 */
function packageName(specifier) { return specifier.split('/', specifier.startsWith('@') ? 2 : 1).join('/'); }

/** The parent folder of every package home. */
function packagesRoot(env) {
  return env.DOKTIMOI_PACKAGES || path.join(env.XDG_CACHE_HOME || path.join(os.homedir(), '.cache'), 'doktimoi', 'packages');
}

/** Reads a package folder's package.json. */
function readManifest(packageDir) { return JSON.parse(fs.readFileSync(path.join(packageDir, 'package.json'), 'utf8')); }

/** Tells whether the path is an existing file. */
function isFile(file) { return fs.statSync(file, { throwIfNoEntry: false })?.isFile() ?? false; }

let registered = false;
const homes = new Map();
// A package name, not a relative, absolute, internal (#name) or URL specifier (node:, file:, data:, C:\).
const BARE = /^(?![./\\#]|[A-Za-z][A-Za-z0-9+.-]*:)/;
