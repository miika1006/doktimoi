/**
 * Leftovers of a session: after its first `batch`, every `batch` and `read` also prints the best
 * passages the session was not shown, for all questions asked so far. Wrong answers nearly always lack
 * a place the agent never saw, mostly for a question it did not ask about again.
 *
 * Sections are cut to short passages, ranked by BM25 over words and four-letter pieces (store.mjs), and a
 * question's scores become chances to hold its answer. The passages with the most chance over all
 * questions are printed. A footnote or section that a likely passage points to takes part
 * with some of that passage's chance (references.mjs).
 *
 * What was asked is kept in .doktimoi/ as places and chances: never as text or paths, because the folder
 * may be shared or backed up.
 */
import fs from 'node:fs/promises';
import { renderRetrieval } from './pack-retrieval.mjs';
import { sessionFile } from './unread.mjs';

const PREFIX = 'asked-';
// UTF-8 bytes, which follow the token count across scripts better than characters do.
const PASSAGE = 600;
// The passages that share a question's chances, and those kept for later calls.
const RANKED = 100, KEPT = 40;
// How fast the chance falls with the score as a share of the question's best. The share, because a long question matches
// no passage in full: its low scores would otherwise look alike and leave its best passages without a chance.
const SHARPNESS = 8;
// The score of an imaginary passage that says nothing about the question. In six folders the questions they answer mostly
// have a best score over 0.5, and questions about something else one under 0.45.
const NOTHING = 0.4;
// The share of a passage's chance lent to what it points to; 0.15 to 0.35 showed the same on recorded runs.
const LENT = 0.25;
// On recorded runs 6,000 showed no more of the needed places, and 3,000 clearly fewer.
const ROOM_TOKENS = 5000;
// Claude Code shows up to 30,000 bytes of a command, the call's own answer included, and moves a longer output to a file.
// Bytes, not characters: Finnish text of 29,440 characters took 30,305 bytes.
const SHOWN_BYTES = 29500;
const size = text => Buffer.byteLength(text);
// A longer passage is one line of data that would not fit, and slow to count.
const LONGEST = 12000;
// Stands in for a warning whose full text is counted apart (onceWarning).
const WARNED = 'as above';
const LEAD = 'Not shown to you before: passages that may answer the questions asked so far.';

/**
 * Joins the text blocks of a section to passages of up to PASSAGE bytes, always whole lines, and
 * starts a new one before a block that no longer fits. A longer line is a passage of its own, and a
 * heading stays with the text below it.
 * @param {string[]} lines the section's text
 * @returns {{ first: number, last: number }[]} line indexes
 * @example passagesOf(['First block.', '', 'Second block.']) // [{ first: 0, last: 2 }]
 */
export function passagesOf(lines) {
  const passages = [], sizes = lines.map(line => line.trim() ? Buffer.byteLength(line) : 0);
  const heading = i => /^#{1,6}\s/.test(lines[i]);
  let first = -1, last = -1, size = 0;
  for (const [i, length] of sizes.entries()) {
    let block = length;
    if (!length) for (let k = i + 1; sizes[k] || (k < lines.length && heading(k - 1)); k++) block += sizes[k];
    if (first >= 0 && size + block > PASSAGE && !heading(last)) {
      passages.push({ first, last });
      first = -1;
      size = 0;
    }
    if (!length) continue;
    if (first < 0) first = i;
    last = i;
    size += length;
  }
  if (first >= 0) passages.push({ first, last });
  return passages;
}

/**
 * A question's best passages with the chance of each to hold the answer.
 * @param {Iterable<{ chunk: string, first: number, last: number, score: number }>} rows best first
 * @param {(chunk: string) => boolean} keep whether a chunk is in the question's scope
 * @returns {[chunk: string, first: number, last: number, chance: number][]}
 */
export function likely(rows, keep) {
  const ranked = [];
  for (const row of rows) if (keep(row.chunk) && ranked.push(row) === RANKED) break;
  const weights = ranked.map(({ score }) => Math.exp(SHARPNESS * (score / ranked[0].score - 1)));
  const nothing = ranked.length ? Math.exp(SHARPNESS * (NOTHING / ranked[0].score - 1)) : 0, all = weights.reduce((a, b) => a + b, nothing);
  return ranked.slice(0, KEPT).map(({ chunk, first, last }, i) => [chunk, first, last, Number((weights[i] / all).toPrecision(3))]);
}

/**
 * Linked passages borrow a share of the referring passage's score. A list's other definitions
 * answer the same question as the list itself and keep its score.
 * @param {[chunk: string, first: number, last: number, chance: number][]} passages of one question (likely)
 * @param {(passage: [string, number, number, number]) => { chunk: string, first: number, last: number, sibling?: boolean }[]} pointedTo
 * @param {(chunk: string) => boolean} keep whether a chunk is in the question's scope
 * @returns {[chunk: string, first: number, last: number, chance: number][]}
 */
export function followed(passages, pointedTo, keep) {
  const found = new Map();
  for (const entry of passages) for (const { chunk, first, last, sibling } of pointedTo(entry)) {
    const key = `${chunk}:${first}`, chance = sibling ? entry[3] : Number((entry[3] * LENT).toPrecision(3));
    if (chance > (found.get(key)?.[3] ?? -1) && keep(chunk)) found.set(key, [chunk, first, last, chance]);
  }
  return [...found.values()];
}

/** The passages of every question the session asked in earlier calls, or undefined when it asked none. */
export async function askedBefore(root, session) {
  const text = await fs.readFile(sessionFile(root, session, PREFIX), 'utf8').catch(() => '');
  // A line cut off by a full disk or a stopped process loses its own questions only.
  const calls = text.split('\n').filter(Boolean).flatMap(line => { try { return [JSON.parse(line)]; } catch { return []; } });
  return calls.length ? calls.flat() : undefined;
}

// The numbers of rows and cells change when a row is added above.
const lettersOf = line => line.replace(/^row \d+: /, '').replace(/(^|\| )[A-Z]{1,3}\d+=/g, '$1').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
/** A short mark for each line of a passage, by which it is found again after an edit; its spaces, signs and line end do not count. */
export const lineMarks = (lines, mark) => [...new Set(lines.map(lettersOf).filter(Boolean))].map(letters => mark(letters).slice(0, 6));

/**
 * Gives passages their place again when an edit of their file renamed its sections: the passage of the same source that
 * now holds the most of their lines, and more than half. No single line can tell, because the same one can stand in many sections.
 * Entries keep the chunk, first and last line, chance, source and line hashes, plus a metadata hash for filtered matches.
 * Older entries without line hashes keep their original positions.
 * shortcut: a renamed file counts as another source; look for the lines in all new files when renaming is common.
 * @param {(string | number | string[])[][][]} questions
 * @param {{ has: (chunk: string) => boolean, chunksOf: (sources: Set<string>) => Iterable<{ id: string, source: string, lines: string[] }>, mark: (text: string) => string }} folder
 */
export function foundAgain(questions, { has, chunksOf, mark }) {
  const gone = questions.flat().filter(([chunk, , , , , marks]) => Array.isArray(marks) && !has(chunk));
  if (!gone.length) return questions;
  const holders = new Map(gone.flatMap(([, , , , source, marks]) => marks.map(line => [source + line, []]))), places = new Map();
  for (const { id, source, lines } of chunksOf(new Set(gone.map(entry => entry[4])))) for (const { first, last } of passagesOf(lines)) {
    const place = [id, first, last];
    for (const line of lineMarks(lines.slice(first, last + 1), mark)) holders.get(source + line)?.push(place);
  }
  for (const [, , , , source, marks] of gone) {
    const key = source + marks, shared = new Map();
    if (places.has(key)) continue;
    for (const line of marks) for (const place of holders.get(source + line)) shared.set(place, (shared.get(place) ?? 0) + 1);
    const [place, count] = [...shared].reduce((best, next) => next[1] > best[1] ? next : best, [undefined, 0]);
    places.set(key, 2 * count > marks.length ? place : undefined);
  }
  return questions.map(list => list.map(entry => {
    const place = !has(entry[0]) && places.get(entry[4] + entry[5]);
    return place ? [...place, ...entry.slice(3)] : entry;
  }));
}

/**
 * Records the passages of a call's questions, in one write so that concurrent calls do not interleave. The line break
 * before them keeps them apart from a line that was cut off.
 */
export const noteAsked = (root, session, questions) => fs.appendFile(sessionFile(root, session, PREFIX), `\n${JSON.stringify(questions)}\n`);

/**
 * Chooses and prints unread passages. A paragraph setting out several cases can hold an exception
 * missing from the best match. Give one such paragraph per question the same boost as a footnote.
 * shortcut: batches sent at the same time do not know what the others print, so they can repeat each
 * other; claim the passages in one file when agents often send later batches in parallel.
 * @param {[chunk: string, first: number, last: number, chance: number][][]} questions
 * @param {(chunk: string) => undefined | { source: string, text: string, heading?: string }} section undefined when it is gone
 * @param {{ isUnread: Function, show: (text: string) => void, hasShown?: Function }} seen the session's record
 * @param {{ printed: string, tokens: (text: string) => number, breadcrumb: Function, contextOf?: (sources: string[]) => string[] }} options
 *   `printed` is the call's own answer, `contextOf` gives the lines that describe the folders of sources
 */
export function renderLeftovers(questions, section, seen, { printed, tokens, breadcrumb, contextOf = () => [] }) {
  const items = rankUnread(questions, section, seen);
  let room = ROOM_TOKENS - tokens(LEAD) - 2, bytes = SHOWN_BYTES - size(printed) - size(LEAD) - 4;
  const chosen = [], warned = new Set();
  for (const { from, blocks, choice } of items) {
    const kept = choice && seen.isUnread(choice) ? [choice] : blocks;
    while (kept.length > 1 && seen.hasShown?.(kept[0].text)) kept.shift();
    while (kept.length > 1 && seen.hasShown?.(kept.at(-1).text)) kept.pop();
    const item = passage(from, kept[0].first, kept.at(-1).last, breadcrumb);
    if (!seen.isUnread(item)) continue;
    const evidence = { id: 'U1', ref: item.ref, labels: item.labels, text: item.text, warnings: item.warnings, visual: item.visual };
    const text = renderRetrieval({ questions: [], evidence: [{ ...evidence, warnings: item.warnings.map(() => WARNED) }] });
    // A warning is printed in full once and in short after that, the description of a folder once.
    const notes = [...item.warnings, ...contextOf([item.source]).map(line => `\n${line}`)].filter(note => !warned.has(note)), warnings = notes.join('\n');
    const cost = tokens(text) + 1 + tokens(warnings), length = size(text) + 2 + size(warnings);
    if (cost > room || length > bytes) continue;
    room -= cost;
    bytes -= length;
    for (const note of notes) warned.add(note);
    chosen.push({ item, evidence });
    seen.show(item.text);
  }
  if (!chosen.length) return '';
  // By place, so that neighbouring passages read on.
  chosen.sort(({ item: a }, { item: b }) => a.source < b.source ? -1 : a.source > b.source ? 1 : a.line - b.line);
  const text = renderRetrieval({ questions: [], evidence: chosen.map(({ evidence }, i) => ({ ...evidence, id: `U${i + 1}` })) }).trimStart();
  return [LEAD, text, ...contextOf(chosen.map(({ item }) => item.source))].join('\n');
}

/** Favors the longest sequence of alternatives, breaking ties in the question's original order. */
function rankUnread(questions, section, seen) {
  const pool = new Map();
  for (const question of questions) {
    let best;
    for (const [chunk, first, last, chance] of question) {
      const key = `${chunk}:${first}-${last}`;
      if (!pool.has(key)) pool.set(key, unreadPassage(section(chunk), first, last, seen));
      const entry = pool.get(key);
      if (!entry) continue;
      entry.worth += chance;
      if (entry.cases && (!best || entry.cases.count > best.cases.count)) best = entry;
    }
    if (best) {
      best.worth += question[0][3] * LENT;
      best.choice = best.cases;
    }
  }
  return [...pool.values()].filter(Boolean).sort((a, b) => b.worth - a.worth);
}

/** Keeps unread paragraphs tied to their source lines so a shorter excerpt can still be read back. */
function unreadPassage(from, first, last, seen) {
  if (!from) return;
  const all = from.text.split('\n'), lines = all.slice(first, last + 1), text = lines.join('\n');
  if (!text || text.length > LONGEST || !seen.isUnread({ text, heading: from.heading })) return;
  const blocks = [];
  for (let i = 0; i < lines.length; i++) {
    if (!lines[i].trim()) continue;
    const start = i;
    while (lines[i + 1]?.trim()) i++;
    blocks.push({ first: first + start, last: first + i, text: lines.slice(start, i + 1).join('\n') });
  }
  if (!blocks.length) return;
  const match = blocks.find(block => parallelCases(block.text) >= 2 && seen.isUnread(block));
  const cases = match && completeCases(from.location, all, match);
  return { from, blocks, cases, worth: 0 };
}

/** Completes a short paragraph that crosses a passage boundary, keeping only the confirmed pair for other formats. */
function completeCases(location, lines, block) {
  const pair = { ...block, count: 2 };
  if (!location?.startsWith('lines:')) return pair;
  let { first, last } = block;
  let bytes = size(block.text);
  while (lines[first - 1]?.trim() && bytes <= 2 * PASSAGE) bytes += size(lines[--first]) + 1;
  while (lines[last + 1]?.trim() && bytes <= 2 * PASSAGE) bytes += size(lines[++last]) + 1;
  if (bytes > 2 * PASSAGE) return pair;
  const text = lines.slice(first, last + 1).join('\n');
  if (/^(?:\s{4}|\s*(?:[#>|*]|[-+] |\d+[.)] |~{3}|\x60{3}))/m.test(text)) return pair;
  const count = parallelCases(text);
  if (count >= 2) return { first, last, text, count };
}

/** Counts the longest run of sentences with both a condition and a consequence. */
function parallelCases(text) {
  let consecutive = 0, longest = 0;
  for (const sentence of text.trim().split(/[.!?]\s+/)) {
    const condition = /^(?:if|when|unless|jos|kun|ellei)\s+[^,]+,\s+\S/iu.test(sentence);
    consecutive = condition ? consecutive + 1 : 0;
    longest = Math.max(longest, consecutive);
  }
  return longest;
}

/**
 * One passage as evidence: its lines with their reference, under the section's headings and the
 * header row of a table that starts above it, or the first row of a sheet, which can be its title.
 * @example passage({ source: 'a.md', location: 'lines:8-10', heading: 'Fees', text: '| Zone | Fee |\n| --- | --- |\n| A | 5 |' }, 2, 2, item => item.heading)
 *   // { source: 'a.md', ref: 'a.md:10-10', line: 10, heading: 'Fees', labels: ['[Section: Fees]', '[Table header: | Zone | Fee |]'], text: '| A | 5 |', warnings: [], visual: undefined }
 */
export function passage({ source, location, heading, text, warning, visual }, first, last, breadcrumb) {
  const lines = text.split('\n'), shown = lines.slice(first, last + 1).join('\n');
  const [, kind, start, end] = /^(.*(?:lines|!rows):)(\d+)-(\d+)$/.exec(location) ?? [];
  const csv = /csv-lines:$/.test(kind), sheet = /!rows:$/.test(kind);
  const numbers = csv || sheet ? lines.slice(first, last + 1).map(line => /^(?:row |[A-Z]+)(\d+)[:=]/.exec(line)?.[1]).filter(Boolean) : [Number(start) + first, Number(start) + last];
  // Rows and lines of a CSV file differ after a field with a line break or a first line "sep=;". Its whole section is
  // cited then, which `read` finds.
  const names = csv && lines[0].startsWith('columns: ') ? 1 : 0;
  if (csv && !(lines.length - names === end - start + 1 && lines[names].startsWith(`row ${start}: `))) numbers.length = 0;
  const ref = `${source}:${kind && numbers.length ? `${kind.replace(/^lines:$/, '')}${numbers[0]}-${numbers.at(-1)}` : location}`;
  const header = !csv && !sheet ? tableHeader(lines, first) : first > 0 ? lines[0].replace(/^(?:columns|context|row \d+): /, '') : undefined;
  const label = (name, value) => value && !ref.toLowerCase().includes(value.toLowerCase()) ? [`[${name}: ${value.replace(/\s+/g, ' ').trim()}]`] : [];
  return { source, ref, line: Number(start ?? 0) + first, heading, labels: [...label('Section', breadcrumb({ heading, text: shown.replaceAll('\r', '') })), ...label(sheet ? 'First row' : 'Table header', header)],
    text: shown, warnings: warning ? [warning.replace(/^Extraction: /, '')] : [], visual };
}

/**
 * The header row of the table that line `first` continues, if any.
 * @example tableHeader(['| Zone | Fee |', '| --- | --- |', '| A | 5 |'], 2) // '| Zone | Fee |'
 */
function tableHeader(lines, first) {
  let top = first;
  while (top > 0 && lines[top].includes('|') && lines[top - 1].includes('|')) top--;
  return top < first && /^(?=.*-)[\s|:-]+$/.test(lines[top + 1]) ? lines[top] : undefined;
}
