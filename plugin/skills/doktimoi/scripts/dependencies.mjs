/**
 * Checks whether the skill's npm packages are installed. Uses only Node built-ins, because it
 * runs in hooks and in the CLI exactly when those packages may be missing.
 */
import fs from 'node:fs';
import path from 'node:path';

/**
 * Names the direct dependencies without an installed package. A plugin update or an interrupted
 * install can leave `node_modules` absent, empty or partial. An unreadable manifest counts as
 * missing, so callers still report a repair instead of failing.
 * @example missingPackages('/plugins/doktimoi/skills/doktimoi') // ['proper-lockfile', 'yaml'], or [] when complete
 */
export function missingPackages(skill) {
  try {
    const { dependencies = {} } = JSON.parse(fs.readFileSync(path.join(skill, 'package.json'), 'utf8'));
    return Object.keys(dependencies).filter(name => !isFile(path.join(skill, 'node_modules', name, 'package.json')));
  } catch { return ['unreadable package.json']; }
}

/** Tells whether the path is an existing file. */
function isFile(file) { return fs.statSync(file, { throwIfNoEntry: false })?.isFile() ?? false; }
