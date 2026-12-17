// Front-matter fields of Markdown-family sources, kept in the manifest so --where key=value can
// limit a search to the sources that carry them (status: accepted, tags: billing).
import { FRONT_MATTER } from './source-records.mjs';

export const FRONT_MATTER_SOURCE = /\.(?:md|markdown|mdx|qmd|rmd)$/i;
const MAX_KEYS = 64;
const MAX_VALUE = 128;
export const WHERE = /^([\p{L}\p{N}_.-]{1,64})=([^\u0000-\u001f]{1,128})$/u;

/**
 * The flat fields of a text's YAML front matter as { key: [values] }: scalars as strings, a list
 * of scalars as several values, nested objects skipped. Keys are lower-cased; at most 64 keys and
 * 128 characters per value. undefined without front matter or with invalid YAML.
 * @example frontMatterFields('---\nstatus: Accepted\ntags: [a, b]\n---\n# T', parse) // { status: ['Accepted'], tags: ['a', 'b'] }
 */
export function frontMatterFields(text, parse) {
  const block = FRONT_MATTER.exec(text)?.[0];
  if (!block) return undefined;
  let data;
  // The yaml package's core schema keeps dates as strings, as the file writes them.
  try { data = parse(block.replace(/^---[ \t]*\r?\n/, '').replace(/\r?\n(?:---|\.\.\.)[ \t]*$/, '')); } catch { return undefined; }
  if (!data || typeof data !== 'object' || Array.isArray(data)) return undefined;
  const fields = {};
  for (const [key, value] of Object.entries(data)) {
    if (Object.keys(fields).length === MAX_KEYS) break;
    const scalar = item => ['string', 'number', 'boolean'].includes(typeof item) ? String(item).trim().slice(0, MAX_VALUE) : undefined;
    const values = (Array.isArray(value) ? value : [value]).map(scalar).filter(item => item);
    if (values.length && WHERE.test(`${key}=x`)) fields[key.toLowerCase()] = [...new Set(values)];
  }
  return Object.keys(fields).length ? fields : undefined;
}

/**
 * Parses --where options into { key: [values] }: AND across keys, OR within one key. Keys match
 * case-insensitively, values ignoring case. Throws on a malformed option.
 */
export function parseWhere(options) {
  const where = {};
  for (const option of options) {
    const match = WHERE.exec(option);
    if (!match) throw new Error(`--where takes key=value (a key of letters, digits, _ . -; a value of 1-128 characters): ${JSON.stringify(option)}`);
    (where[match[1].toLowerCase()] ??= []).push(match[2].trim().toLowerCase());
  }
  return where;
}

/** Tells whether a source's fields satisfy every key of `where`. */
export function matchesWhere(fields, where) {
  return Object.entries(where).every(([key, values]) => (fields?.[key] ?? []).some(value => values.includes(value.toLowerCase())));
}

/**
 * The front-matter keys of the listed manifest files with their most common values, for files to
 * print so an agent can write --where without trial searches; '' when no source has any.
 */
export function whereListing(files, { keys = 20, values = 10 } = {}) {
  const counts = new Map();
  for (const file of files) for (const [key, list] of Object.entries(file.meta ?? {})) {
    const byValue = counts.get(key) ?? new Map();
    for (const value of list) byValue.set(value, (byValue.get(value) ?? 0) + 1);
    counts.set(key, byValue);
  }
  if (!counts.size) return '';
  const total = map => [...map.values()].reduce((sum, count) => sum + count, 0);
  const lines = [...counts].sort((a, b) => total(b[1]) - total(a[1]) || a[0].localeCompare(b[0])).slice(0, keys).map(([key, byValue]) => {
    const top = [...byValue].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    const shown = top.slice(0, values).map(([value, count]) => `${JSON.stringify(value)} ${count}`).join(', ');
    return `  ${key}: ${shown}${top.length > values ? `, +${top.length - values} more` : ''}`;
  });
  return ['Front-matter fields (search or batch --where key=value):', ...lines].join('\n');
}
