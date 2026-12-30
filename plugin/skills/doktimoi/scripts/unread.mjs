/**
 * The unread list: which passages fit the statements of a draft and hold lines this session was not
 * shown. A wrong answer nearly always misses something its writer never saw, and a draft tells
 * better than the first question where to look for it.
 *
 * What a session was shown is kept in .doktimoi/ as hashes of the printed lines, salted with the
 * session's ID: never as text or paths, because the folder may be shared or backed up.
 */
import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { cleanMarkup, positionalRow } from './output.mjs';
import { cutText } from './pack-retrieval.mjs';
import { formats } from './requests.mjs';
import { queryTerms, units } from './select.mjs';

const PREFIX = 'shown-';
const KEEP_MS = 2 * 24 * 60 * 60 * 1000;
const KEY_CHARS = 8;
// Shorter lines, counted in letters and digits, are alike in many places: `}`, `| 5 |`, `Note:`.
const LINE_CHARS = 8;
// A passage is unread when its lines not shown hold this many letters and digits, a short sentence.
const UNREAD_CHARS = 20;
// The text under one heading of a draft is searched in parts of about this size.
const STATEMENT_CHARS = 600;
// A longer draft joins neighbouring statements, so that one search by words stays within seconds.
// shortcut: with vectors the model reads all of the draft, which took a minute for 100 KB on a busy
// four-core machine; embed the start of each statement only when longer drafts are common.
const MAX_STATEMENTS = 100;
const TITLE_CHARS = 100;
// A place a draft cites, such as guide/pods.md:12-40 or report.pdf:page:4:extracted-lines:2-9. Tried only
// where a word starts: at each letter of a picture stored in a plan as base64 it took minutes.
const CITATION = new RegExp(`(?<![^\\s()[\\]<>"'\`,;])[^\\s()[\\]<>"'\`,;]+\\.(?:${[...formats].join('|')}):(?:[\\w-]+:)*\\d+(?:-\\d+)?`, 'gi');

/**
 * The agent session this command runs in, as its host names it, or undefined.
 * shortcut: a subagent shares its parent's ID, so what one of them read counts as read by both;
 * tell them apart when a host gives subagents an ID of their own.
 */
export const sessionId = (env = process.env) => env.CLAUDE_CODE_SESSION_ID || env.CODEX_THREAD_ID || undefined;

/**
 * Whether later calls of this session add passages it was not shown. Off without a record of what
 * was shown, and in Codex: it cuts the joint output of parallel commands, so added passages push out
 * the ones asked for, and in recorded runs most agents removed them.
 */
export const addsPassages = (env = process.env) => env.DOKTIMOI_USAGE !== '0' && !!env.CLAUDE_CODE_SESSION_ID;

const lettersOf = line => line.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
const charsOf = lines => lines.reduce((sum, { letters }) => sum + letters.length, 0);

/**
 * The letters and digits of each line of a text that has some, and their key. They are taken after the
 * display's own changes, so a line has the same key in the index and in the printed output.
 */
function* lineKeys(text, session) {
  for (const line of cleanMarkup(text).split('\n')) {
    const letters = lettersOf(positionalRow(line, true) ?? line);
    if (letters) yield { letters, key: createHash('sha256').update(`${session}\n${letters}`).digest('latin1').slice(0, KEY_CHARS) };
  }
}

/** The file in .doktimoi/ that keeps something about a session, named by the kind and a hash of the session's ID. */
export const sessionFile = (root, session, prefix = PREFIX) => path.join(root, '.doktimoi', prefix + createHash('sha256').update(session).digest('hex').slice(0, 16));

/**
 * Records the lines a command printed as shown to the session. Off with DOKTIMOI_USAGE=0, like the
 * usage log. Never throws: a failed record must not fail the search.
 */
export async function remember(root, session, output, env = process.env) {
  if (!session || env.DOKTIMOI_USAGE === '0') return;
  try {
    const file = sessionFile(root, session);
    const fresh = await fs.access(file).then(() => false, () => true);
    // One write per call, so concurrent calls of a session do not interleave.
    await fs.appendFile(file, Buffer.from([...new Set([...lineKeys(output, session)].map(line => line.key))].join(''), 'latin1'));
    if (fresh) await forgetOld(path.dirname(file));
  } catch (error) { process.stderr.write(`doktimoi: shown lines not recorded: ${error.message}\n`); }
}

/** Removes the records of sessions that ended long ago; one that another program holds open stays until the next time. */
async function forgetOld(folder) {
  for (const name of await fs.readdir(folder)) {
    if (!/^(?:shown|asked)-[\da-f]{16}$/.test(name)) continue;
    const file = path.join(folder, name);
    const age = await fs.stat(file).then(stat => Date.now() - stat.mtimeMs, () => 0);
    if (age > KEEP_MS) await fs.rm(file, { force: true }).catch(() => {});
  }
}

/** Tells for a passage whether the session was not shown a part of it worth reading, or returns undefined when nothing is recorded of the session. */
export const unreadBy = async (root, session) => (await seenBy(root, session))?.isUnread;

/**
 * What a session was shown: `isUnread` tells for a passage whether a part of it worth reading was not,
 * `show` adds text that is about to be printed and `hasShown` checks whole paragraphs before trimming.
 * Undefined when nothing is recorded of the session.
 */
export async function seenBy(root, session) {
  const record = session && await fs.readFile(sessionFile(root, session), 'latin1').catch(() => null);
  if (!record) return undefined;
  const shown = new Set();
  for (let at = 0; at < record.length; at += KEY_CHARS) shown.add(record.slice(at, at + KEY_CHARS));
  const show = text => { for (const { key } of lineKeys(text, session)) shown.add(key); };
  const isUnread = ({ text, heading = '' }) => {
    // Headings do not count: a batch prints them joined on one line, and the list names them itself.
    const headings = new Set(heading.split(' > ').map(title => lettersOf(cleanMarkup(`# ${title}`))));
    const own = [...lineKeys(text, session)].filter(({ letters }) => !headings.has(letters));
    const long = own.filter(({ letters }) => letters.length >= LINE_CHARS), unshown = lines => lines.filter(({ key }) => !shown.has(key));
    // Short lines tell only together that a passage was read; one that says no more than `<hr>` is not worth a title.
    if (!long.length) return unshown(own).length > 0 && charsOf(own) >= LINE_CHARS;
    // A passage may say less than a sentence, such as "Kept for 30 days.": it is unread when nothing of it was shown.
    return charsOf(unshown(long)) >= UNREAD_CHARS || unshown(long).length === long.length;
  };
  const hasShown = text => {
    const lines = [...lineKeys(text, session)];
    return lines.length > 0 && lines.every(({ key, letters }) => letters.length >= LINE_CHARS && shown.has(key));
  };
  return { isUnread, show, hasShown };
}

/** The places a text cites, as references. */
export const citations = text => text.match(CITATION) ?? [];

/**
 * The statements of a draft: the text under each heading, in parts of about 600 characters that end
 * between paragraphs, list items or table rows. Each part comes with its heading and the list lead
 * or table header it belongs to, and is labelled with the line it starts on.
 * shortcut: a paragraph is never cut, so a very long one gets as few titles as a short one; the longest
 * in 622 recorded answers and plans has 1,043 characters. Cut at sentence ends when drafts with longer ones turn up.
 * @example statementsOf('# Rollout\n\n- Surge is 25%.') // [{ label: 'L3', text: '# Rollout\n- Surge is 25%.' }]
 */
export function statementsOf(draft) {
  const lines = draft.split(/\r\n?|\n/), groups = [];
  let size = Infinity;
  for (const unit of units(lines.join('\n'), () => 0)) {
    if (unit.kind === 'heading') size = Infinity;
    if (['heading', 'header', 'comment'].includes(unit.kind)) continue;
    const own = Array.from({ length: unit.end - unit.start + 1 }, (_, i) => unit.start + i), chars = own.reduce((sum, i) => sum + lines[i].length, 0);
    if (size + chars > STATEMENT_CHARS) groups.push({ start: unit.start, lines: [] }), size = 0;
    groups.at(-1).lines.push(...unit.ctx, ...own);
    size += chars;
  }
  const joined = Math.ceil(groups.length / MAX_STATEMENTS) || 1;
  return Array.from({ length: Math.ceil(groups.length / joined) }, (_, i) => {
    const group = groups.slice(i * joined, (i + 1) * joined), wanted = new Set(group.flatMap(part => part.lines));
    return { label: `L${group[0].start + 1}`, text: lines.filter((_, k) => wanted.has(k)).join('\n') };
  });
}

/** What a statement is searched with: the text without the places it cites, and its words. */
export function searchText(statement) {
  const text = statement.replace(CITATION, ' ').replace(/\s+/g, ' ').trim();
  return { text, terms: queryTerms([text]).filter(term => term.length > 2 || /\d/.test(term)) };
}

/**
 * Joins ranked lists of IDs: high in one list is good, high in both is better. An ID repeated in a
 * list, as a passage with several near pieces is, counts at its best rank.
 * @example joinRanks([['a', 'b'], ['c', 'c', 'b']]) // ['b', 'a', 'c']
 */
export function joinRanks(lists) {
  const scores = new Map();
  for (const ids of lists) for (const [rank, id] of [...new Set(ids)].entries()) scores.set(id, (scores.get(id) ?? 0) + 1 / (5 + rank));
  return [...scores].sort((a, b) => b[1] - a[1]).map(([id]) => id);
}

/**
 * Chooses the titles to list in turns, first the best one of every statement, until each has
 * `limit` or the budget is used, and prints them by file.
 * @param {{ label: string, ranked: string[] }[]} statements `ranked`: IDs of unread passages, best first
 * @param {(id: string) => { source: string, location: string, heading?: string, text: string }} item
 * @returns {{ titles: { ref: string, labels: string[] }[], output: string }}
 */
export function renderUnread(statements, item, { limit, budget, tokens, notes }) {
  const chosen = new Map();
  const lead = ref => `Unread passages that fit the statements in brackets. Read those that could change them, e.g. "${ref}".`;
  const more = unlisted => `[Output cap reached${unlisted.length ? `: nothing is listed for ${unlisted.length} statements, the first is ${unlisted[0].label}. Raise --budget` : '; more passages fit'}.]`;
  let used = tokens([lead(''), more(statements), ...notes].join('\n')), cut = false;
  for (let turn = 0; turn < limit; turn++) {
    for (const { label, ranked } of statements) {
      const id = ranked[turn];
      if (id === undefined) continue;
      let title = chosen.get(id), cost = tokens(` ${label}`);
      if (!title) {
        const { source, location, heading, text } = item(id);
        const place = location.replace(/^lines:/, '');
        const name = heading ? heading.split(' > ').slice(-2).join(' > ') : text.trim().replace(/\s+/g, ' ');
        title = { source, place, line: `${place} — ${name.length > TITLE_CHARS ? `${cutText(name, TITLE_CHARS)}…` : name}`, labels: [] };
        cost = tokens(`${title.line} [${label}]\n`) + ([...chosen.values()].some(other => other.source === source) ? 0 : tokens(`${source}\n`));
        // The example in the lead names the first title once more.
        if (!chosen.size) cost += tokens(`${source}:${place}`);
      }
      if (used + cost > budget) { cut = true; continue; }
      used += cost;
      title.labels.push(label);
      chosen.set(id, title);
    }
  }
  const titles = [...chosen.values()].map(title => ({ ...title, ref: `${title.source}:${title.place}` }));
  const lines = titles.length ? [lead(titles[0].ref)] : cut ? [] : ['Nothing unread fits the statements.'];
  for (const [source, own] of Map.groupBy(titles, title => title.source)) lines.push(source, ...own.map(title => `${title.line} [${title.labels.join(' ')}]`));
  if (cut) lines.push(more(statements.filter(({ label, ranked }) => ranked.length && !titles.some(title => title.labels.includes(label)))));
  return { titles: titles.map(({ ref, labels }) => ({ ref, labels })), output: [...lines, ...notes].join('\n') };
}
