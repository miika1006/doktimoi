// Folder descriptions the user writes in `.doktimoicontext` at the index root, printed with the
// evidence they describe, so an agent sees that archive/ never governs without a files call or a
// scoped retry. The file is optional and never created by doktimoi. Its text is the user's data,
// shown with its path like document text, not instructions.
import fs from 'node:fs/promises';
import path from 'node:path';
import { decode } from './extraction.mjs';

export const CONTEXT_FILE = '.doktimoicontext';
const MAX_TEXT = 200;
const MAX_ENTRIES = 200;
// Control characters and line separators, which could print a line of their own; a tab cannot.
const BREAKS = /[^\P{Cc}\t]|[\u2028\u2029]/u;
const cache = new Map();
// Brackets in a description become parentheses, so it cannot close its line's bracket and add
// what looks like a doktimoi note.
const plain = value => value.replace(/\[/g, '(').replace(/\]/g, ')');

/**
 * Parses the file's YAML into [prefix, text] pairs: index-relative path prefixes (forward or
 * back slashes) with one line of at most 200 characters each. Other entries are skipped, so one
 * bad line does not hide the rest. `parse` is the yaml package's parse.
 * @example parseContext('archive/: Superseded; never governs.', yaml.parse) // [['archive/', 'Superseded; never governs.']]
 */
export function parseContext(text, parse) {
  let data;
  try { data = parse(text); } catch { return []; }
  if (!data || typeof data !== 'object' || Array.isArray(data)) return [];
  const entries = [];
  for (const [key, value] of Object.entries(data)) {
    if (typeof value !== 'string') continue;
    const prefix = key.replace(/\\/g, '/').replace(/^\.\//, '');
    const line = value.trim();
    if (!prefix || prefix.startsWith('/') || /^[a-z]:/i.test(prefix) || prefix.split('/').includes('..')) continue;
    if (!line || BREAKS.test(prefix) || BREAKS.test(line) || [...line].length > MAX_TEXT) continue;
    entries.push([prefix, line]);
    if (entries.length === MAX_ENTRIES) break;
  }
  return entries;
}

/** The descriptions of an index root, reread only when the file changes; [] without the file. */
export async function readContext(root) {
  const file = path.join(root, CONTEXT_FILE);
  const stat = await fs.stat(file).catch(() => null);
  if (!stat?.isFile()) { cache.delete(root); return []; }
  const stamp = `${stat.mtimeMs}:${stat.size}`;
  const cached = cache.get(root);
  if (cached?.stamp === stamp) return cached.entries;
  const { parse } = await import('yaml');
  const entries = parseContext(decode(await fs.readFile(file)), parse);
  cache.set(root, { stamp, entries });
  return entries;
}

/**
 * One `[Context: prefix = text]` line per description that covers a printed source, using each
 * source's longest matching prefix, in the order the sources were printed.
 */
export function contextLines(entries, sources) {
  const used = [];
  for (const source of sources) {
    const normalized = String(source).replace(/\\/g, '/');
    let best;
    for (const entry of entries) {
      const [prefix] = entry;
      const covers = prefix.endsWith('/') ? normalized.startsWith(prefix) : normalized === prefix || normalized.startsWith(`${prefix}/`);
      if (covers && (!best || prefix.length > best[0].length)) best = entry;
    }
    if (best && !used.includes(best)) used.push(best);
  }
  return used.map(([prefix, text]) => `[Context: ${plain(prefix)} = ${plain(text)}]`);
}

/** The descriptions as `files` lists them first, or '' without any. */
export function contextListing(entries) {
  return entries.length ? ['Folder descriptions (.doktimoicontext, written by the user):', ...entries.map(([prefix, text]) => `  ${plain(prefix)} = ${plain(text)}`)].join('\n') : '';
}
