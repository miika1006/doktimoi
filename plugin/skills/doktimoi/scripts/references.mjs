/**
 * What a text points to: its footnotes, and the sections of the folder it links to. An answer is often
 * finished there ("only in July [2]"), in words the question lacks, so a search by words cannot find it.
 *
 * Read from the converted text: Markdown `[^2]`, reStructuredText `[2]_` and Word notes, and Markdown
 * links, which HTML pages are converted to.
 * shortcut: notes of HTML pages are not found, because the conversion drops the ids they are linked by;
 * keep those ids when folders of HTML with notes are common.
 */
import path from 'node:path';
import { folded } from './records.mjs';

// The start of a note: `.. [2] text`, `[^2]: text`.
const NOTE = /^\s*(?:\.\. \[([^\]\s]+)\]\s|\[(\^[^\]\s]+)\]:)\s*/;
// Where a note ends: at the next one, or at a link's address.
const NEXT = /^\s*(?:\.\. |\[[^\]]+\]:)/;
const NOTE_REFERENCE = /\[([^\]\s]{1,80})\]_|\[(\^[^\]\s]{1,80})\](?!:)/g;
// Word notes: a number in escaped brackets, and a numbered list after the last paragraph.
const WORD_REFERENCE = /\\\[(\d{1,3})\\\]/g, WORD_NOTE = /^(\d{1,3})\.\s+/;
const LINK = /\]\(<?([^)\s>]+)>?(?:\s[^)]*)?\)/g;
// A passage with more links than this is a list of contents, which says nothing about any one of them.
const MOST_LINKS = 10;
// A note with fewer words is only an address.
const NOTE_WORDS = 3;
// A longer passage is one line of data: it is never shown, and slow to look through.
const LONGEST = 12000;

const slug = heading => folded(heading).replace(/[^\p{L}\p{N}\s_-]/gu, '').trim().replace(/\s+/g, '-');

/**
 * The name GitHub gives a heading: every space becomes a hyphen, also beside a sign it leaves out.
 * @example githubSlug('Boats & Oars') // 'boats--oars'
 */
const githubSlug = heading => folded(heading).replace(/[^\p{L}\p{M}\p{N}\s_-]/gu, '').replace(/\s/g, '-');

/** A link's fragment without percent-encoding; one that cannot be decoded stays as typed. */
function decoded(fragment) {
  try { return decodeURIComponent(fragment); } catch { return fragment; }
}

/** The names a heading can be linked by: its own id, and the one made of its words. */
function anchors(heading) {
  const own = /\s*\{#([^}\s]+)[^}]*\}\s*$/.exec(heading);
  return [...own ? [folded(own[1])] : [], slug(own ? heading.slice(0, own.index) : heading)];
}

/**
 * The notes in a section's lines.
 * @example notesIn(['[^a]: Only in July.', '    Not on Sundays.', '', 'Text']) // [{ label: '^a', first: 0, last: 1 }]
 */
export function notesIn(lines, word = false) {
  const notes = [];
  for (const [first, line] of lines.entries()) {
    const found = (word ? WORD_NOTE : NOTE).exec(line);
    if (!found) continue;
    let last = first;
    while (lines[last + 1]?.trim() && !NEXT.test(lines[last + 1]) && !(word && WORD_NOTE.test(lines[last + 1]))) last++;
    const text = [line.slice(found[0].length), ...lines.slice(first + 1, last + 1)].join(' ').replace(/https?:\/\/\S+/g, '');
    if ((text.match(/[\p{L}\p{N}]+/gu) ?? []).length >= NOTE_WORDS) notes.push({ label: found[1] ?? found[2], first, last });
  }
  return notes;
}

/**
 * The source a link leads to, or undefined when it is not in the folder. Sources use forward slashes on every system.
 * @example linkedSource('guide/fees.md', '../rent', source => source === 'rent.md') // 'rent.md'
 */
export function linkedSource(from, link, has) {
  if (/^[a-z][a-z0-9+.-]*:|^\/\//i.test(link)) return undefined;
  let target;
  try { target = decodeURIComponent(link); } catch { return undefined; }
  target = target.replace(/\?.*$/, '');
  if (!target) return from;
  const ways = [path.posix.join(path.posix.dirname(from), target)];
  // A site's own address starts at its root, which can lie above or below the indexed folder.
  if (target.startsWith('/')) for (let rest = target.replace(/^\/+/, ''); rest; rest = rest.includes('/') ? rest.slice(rest.indexOf('/') + 1) : '') ways.push(rest);
  for (const way of ways) {
    const plain = way.replace(/\/+$/, ''), bare = plain.replace(/\.html?$/i, '');
    const found = [plain, ...['.md', '.rst', '.html', '/_index.md', '/index.md', '/README.md', '/index.html'].map(end => bare + end)].find(has);
    if (found) return found;
  }
  return undefined;
}

/**
 * Finds what passages point to. One finder serves one call: it remembers the notes and headings it has read.
 * @param {{ chunksOf: (source: string) => undefined | { id: string, heading?: string }[], linesOf: (chunk: string) => string[], opening: (lines: string[]) => undefined | { first: number, last: number } }} folder
 *   `opening` gives the part of a section to show for a link to it
 * @returns {(source: string, chunk: string, text: string) => { chunk: string, first: number, last: number }[]}
 */
export function referenceFinder({ chunksOf, linesOf, opening }) {
  const notes = new Map(), headings = new Map(), remembered = (map, key, make) => map.get(key) ?? map.set(key, make()).get(key);
  const isWord = source => /\.(?:do[ct][xm]?|rtf)$/i.test(source);
  // Of a label used twice the first note counts; a Word file's notes are its last numbered list.
  const notesOf = source => remembered(notes, source, () => {
    const all = (chunksOf(source) ?? []).flatMap(({ id }) => notesIn(linesOf(id), isWord(source)).map(({ label, ...lines }) => [label, { chunk: id, ...lines }]));
    return new Map(isWord(source) ? all : all.reverse());
  });
  // The first heading of a name counts, and GitHub's names only where no heading has the name otherwise.
  const headingsOf = source => remembered(headings, source, () => new Map([anchors, heading => [githubSlug(heading)]].flatMap(names =>
    (chunksOf(source) ?? []).flatMap(({ id, heading }) => heading ? names(heading.split(' > ').at(-1)).map(name => [name, id]) : [])).reverse()));
  return (source, chunk, text) => {
    if (text.length > LONGEST) return [];
    const found = new Map(), add = place => { if (place) found.set(`${place.chunk}:${place.first}`, place); };
    for (const [, rst, markdown] of text.matchAll(isWord(source) ? WORD_REFERENCE : NOTE_REFERENCE)) add(notesOf(source).get(rst ?? markdown));
    const linked = new Set();
    for (const [, link] of text.matchAll(LINK)) {
      const at = link.indexOf('#'), target = linkedSource(source, at < 0 ? link : link.slice(0, at), name => !!chunksOf(name));
      const id = target && (at < 0 || at === link.length - 1 ? chunksOf(target)[0]?.id : headingsOf(target).get(folded(decoded(link.slice(at + 1)))));
      if (id && id !== chunk) linked.add(id);
    }
    if (linked.size <= MOST_LINKS) for (const id of linked) {
      const lines = opening(linesOf(id));
      if (lines) add({ chunk: id, ...lines });
    }
    return [...found.values()];
  };
}
