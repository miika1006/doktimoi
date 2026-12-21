#!/usr/bin/env node
/**
 * Lists the words a stemmer change newly joins under one key. A key change that unites the forms
 * of one word (vuosi, vuoden, vuotta) is the point; one that also unites unrelated words adds noise
 * to every search for them, so every new group is reviewed by hand before a stemming change ships.
 *
 *   node benchmarks/stem-collisions.mjs [--base REV] [--lang fi] <folder>...
 *
 * Compares plugin/skills/doktimoi/scripts/stem.mjs in the working tree with the same file at REV
 * (default HEAD) on every word of the Markdown and text files under the folders. Prints each new
 * key with its words grouped by their old key, most frequent words first.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { parseArgs } from 'node:util';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const STEM = 'plugin/skills/doktimoi/scripts/stem.mjs';
const TEXT = /\.(md|mdx|txt|rst|adoc|org)$/i;

/** Counts the words of every text file under `folder`. */
function countWords(folder, words, pattern) {
  for (const entry of fs.readdirSync(folder, { withFileTypes: true })) {
    const full = path.join(folder, entry.name);
    if (entry.isDirectory()) { if (entry.name !== '.doktimoi' && entry.name !== 'node_modules') countWords(full, words, pattern); continue; }
    if (!TEXT.test(entry.name)) continue;
    for (const word of fs.readFileSync(full, 'utf8').matchAll(pattern)) {
      const lower = word[0].normalize('NFC').toLowerCase();
      words.set(lower, (words.get(lower) ?? 0) + 1);
    }
  }
  return words;
}

/**
 * Groups words whose new key is shared by words with different old keys.
 * @example newMerges(new Map([['a', 1], ['b', 1]]), w => w, () => 'k') // [{ key: 'k', groups: [...] }]
 */
export function newMerges(words, oldKey, newKey) {
  const byNew = new Map();
  for (const [word, count] of words) {
    const key = newKey(word);
    if (!byNew.has(key)) byNew.set(key, new Map());
    const old = oldKey(word);
    const groups = byNew.get(key);
    if (!groups.has(old)) groups.set(old, []);
    groups.get(old).push([word, count]);
  }
  const merges = [];
  for (const [key, groups] of byNew) {
    if (groups.size < 2) continue;
    const list = [...groups].map(([old, members]) => ({ old, words: members.sort((a, b) => b[1] - a[1]) }));
    merges.push({ key, groups: list, count: list.reduce((sum, group) => sum + group.words.reduce((s, [, c]) => s + c, 0), 0) });
  }
  return merges.sort((a, b) => b.count - a.count);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: { base: { type: 'string', default: 'HEAD' }, lang: { type: 'string', default: 'fi' } } });
  if (!positionals.length) {
    console.error('usage: node benchmarks/stem-collisions.mjs [--base REV] [--lang fi] <folder>...');
    process.exit(2);
  }
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'doktimoi-stem-'));
  try {
    const basePath = path.join(temp, 'stem.mjs');
    fs.writeFileSync(basePath, execFileSync('git', ['show', `${values.base}:${STEM}`], { cwd: root }));
    const base = await import(pathToFileURL(basePath).href);
    const current = await import(pathToFileURL(path.join(root, STEM)).href);
    const words = new Map();
    for (const folder of positionals) countWords(folder, words, current.WORD);
    const merges = newMerges(words, base.keyFunction(values.lang), current.keyFunction(values.lang));
    console.log(`${words.size} distinct words, ${merges.length} keys newly join words with different old keys`);
    for (const { key, groups } of merges) {
      console.log(`${key}: ${groups.map(({ old, words: list }) => `[${old}] ${list.slice(0, 6).map(([w, c]) => `${w}×${c}`).join(' ')}${list.length > 6 ? ` (+${list.length - 6})` : ''}`).join(' | ')}`);
    }
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }
}
