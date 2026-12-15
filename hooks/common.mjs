/**
 * Shared path helpers for doktimoi's Claude Code hooks.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/** Walks up from a folder to the nearest one holding a `.doktimoi` index; `exact` checks only the folder itself. */
export function indexedRoot(folder, exact = false) {
  for (let current = folder; ; current = path.dirname(current)) {
    if (isDirectory(path.join(current, INDEX_DIR))) return current;
    if (exact || path.dirname(current) === current) return null;
  }
}

/**
 * Lists indexed folders up to two levels below a folder that is not indexed itself, so a
 * session started in a repository still learns about an indexed `docs/`. Hidden folders and
 * dependency trees are skipped. A home folder or filesystem root is not scanned: there the scan
 * would touch macOS privacy-protected folders (Documents, Desktop) and mounted network volumes,
 * which can prompt or hang on every prompt.
 * // shortcut: scans at most MAX_SCANNED folders and stops at depth 2, deep layouts stay unseen
 * until the user starts the session inside them; raise the limits if users report misses.
 */
export function indexedChildren(folder) {
  const found = [];
  if (path.dirname(folder) === folder || samePlace(folder, resolvePath(os.homedir()))) return found;
  let scanned = 0;
  const visit = (current, depth) => {
    let entries;
    try { entries = fs.readdirSync(current, { withFileTypes: true }); } catch { return; }
    for (const entry of entries) {
      if (!entry.isDirectory() || entry.name.startsWith('.') || SKIPPED_FOLDERS.has(entry.name)) continue;
      if (++scanned > MAX_SCANNED || found.length >= MAX_FOUND) return;
      const child = path.join(current, entry.name);
      if (isDirectory(path.join(child, INDEX_DIR))) found.push(child);
      else if (depth < 2) visit(child, depth + 1);
    }
  };
  visit(folder, 1);
  return found;
}

/**
 * Resolves a path given in Git Bash (`/c/...`) or Windows form against a working
 * directory into canonical form. The nearest existing ancestor is resolved, so a
 * not-yet-existing file under a Windows 8.3 short name (RUNNER~1) still compares
 * equal to its canonical folder.
 * @example resolvePath('/c/Users/RUNNER~1/docs/new.md', 'D:/a') // 'C:\Users\runneradmin\docs\new.md'
 */
export function resolvePath(value, cwd) {
  const native = process.platform === 'win32' ? String(value).replace(/^\/([a-zA-Z])(\/|$)/, '$1:/') : String(value);
  const resolved = path.resolve(cwd ?? process.cwd(), native);
  for (let existing = resolved; ; existing = path.dirname(existing)) {
    try { return path.join(fs.realpathSync.native(existing), path.relative(existing, resolved)); }
    catch { if (path.dirname(existing) === existing) return resolved; }
  }
}

/** Tells whether the path is inside the index's own machine data. */
export function insideIndexData(file, root) {
  const relative = path.relative(path.join(root, INDEX_DIR), file);
  return !relative.startsWith('..') && !path.isAbsolute(relative);
}

/** A plugin update or interrupted install can leave an empty or partial node_modules directory. */
export function hasDependencies(skill) {
  const manifest = path.join(skill, 'package.json');
  // An unreadable manifest counts as missing: the hook must still give its session context.
  try {
    const { dependencies = {} } = JSON.parse(fs.readFileSync(manifest, 'utf8'));
    return Object.keys(dependencies).every(name => isFile(path.join(skill, 'node_modules', name, 'package.json')));
  } catch { return false; }
}

/** When `url` is the entry script, calls `handler(input, pluginRoot)` with the hook's JSON stdin. */
export async function runHook(url, name, handler) {
  if (!process.argv[1] || resolvePath(process.argv[1]) !== resolvePath(fileURLToPath(url))) return;
  try {
    let raw = '';
    for await (const part of process.stdin) raw += part;
    await handler(JSON.parse(raw), process.env.PLUGIN_ROOT ?? process.env.CLAUDE_PLUGIN_ROOT ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'));
  } catch (error) { console.error(`${name}: ${error.message}`); process.exitCode = 1; }
}

function samePlace(a, b) { return process.platform === 'win32' ? a.toLowerCase() === b.toLowerCase() : a === b; }

export function isDirectory(p) { try { return fs.statSync(p).isDirectory(); } catch { return false; } }
export function isFile(p) { try { return fs.statSync(p).isFile(); } catch { return false; } }

const INDEX_DIR = '.doktimoi';
const SKIPPED_FOLDERS = new Set(['node_modules', 'vendor', 'dist', 'build', 'target', 'bin', 'obj', '__pycache__', 'venv']);
const MAX_SCANNED = 400;
const MAX_FOUND = 5;
