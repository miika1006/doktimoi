// Query-focused selection shared by search, legacy batch and v1 batch. A ranked chunk is split
// into units that can be shown on their own (paragraph, list item, table row, record line, code
// block); the plan spends the budget first on the best unit of several chunks, then on more of the
// top chunks. Every unit keeps whole source lines, so shown text still reads back with `read`.

import { isContinued } from './code.mjs';
import { FRONT_MATTER } from './source-records.mjs';
import { identifierParts, isIdentifier, queryTokens } from './terms.mjs';

const FENCE = /^\s*(`{3,}|~{3,})/;
const HEADING = /^#{1,6}\s/;
// A line that starts an item of a list, table or record block.
const ITEM = /^\s*(?:[-*+•]\s|\d{1,3}[.)]\s|[a-z][.)]\s|\|)|^row \d+:|^\S+!?[A-Z]+\d+=|^\d{1,4}\.\s/;
const RECORD = / \| /;
const BLANK = /^\s*$/;
const COMMENT_ONLY = /^\s*<!--[\s\S]*?-->\s*$/;
// A Markdown link reference definition holds only a link target; the paragraphs show the link text.
const REFERENCE = /^ {0,3}\[[^\]]+\]:\s*\S+(?:\s+["'(].*)?$/;
// Explicit note blocks. shortcut: a few languages' words; adjacency covers the others.
const NOTE = /^\s*(?:>|:::|\*\*(?:note|warning|caution|important)\b|(?:note|warning|caution|important|huom(?:io|aa)?|varoitus|tärkeää|obs|hinweis|achtung|nota|attention|remarque)\b\s*[:!])/iu;
// Sentences that limit the one before. shortcut: English and Finnish words; the plan's adjacency
// phase adds the next unit for every other language.
const QUALIFIER = /^\s*(?:[-*]\s+)?(?:except\b|exceptions?\b|unless\b|only (?:if|when)\b|however\b|but\b|provided that\b|note that\b|if\b[^.]{0,80}\b(?:not|cannot)\b|poikkeu|edellytyksenä\b|kuitenkin\b|jos\b|paitsi\b|lukuun ottamatta\b|ei kuitenkaan\b)/iu;
// Units larger than this are split into lines, so one long block cannot take the whole budget.
const SPLIT_TOKENS = 320;
// Chunks this small are shown whole: cutting them saves little and loses conditions.
const SHORT_TOKENS = 200;
// A core passage may pull in the items its lead line introduces up to this size.
const FOLLOW_TOKENS = 250;
// Plan settings, tuned on the dev corpora only (kubernetes, finnish-dispatch, node-api, fi-law,
// open-records): the top chunk is shown whole up to this share of the budget, ...
const FIRST_WHOLE = 0.4;
// ... chunks below the first KEEP need a best unit of at least WEAK times the best chunk's, ...
const KEEP = 2, WEAK = 0.45;
// ... the first MORE_TOP chunks add their other units scoring at least MORE times their best, ...
const MORE_TOP = 3, MORE = 0.5;
// ... the first ADJACENT chunks add the unit after their best one, and the first WHOLE_TOP are
// filled up to whole when the budget allows.
const ADJACENT = 3, WHOLE_TOP = 2;
// The top chunks are shown whole first, in rank order, while they fit this share of the budget:
// cutting the passages around a match loses the lines agents cite (PDF pages, tables, prose).
const DEPTH = 0.7;
// Only the first TOP chunks are filled up to whole; lower chunks show their matching units (short
// ones stay whole). Whole, they filled the budget with text around the match (offline metric, t11).
const TOP = 3;

const fold = text => String(text).normalize('NFC').toLowerCase();
// Code keeps its names whole: their parts (`callback_api_version`) would match everyday query words.
const wordsOf = (text, parts = true) => (fold(text).match(/[\p{L}\p{N}_]+/gu) ?? []).flatMap(word => parts ? withParts(word) : [word]);

/**
 * A word, followed by its letter and digit runs when it is a snake_case or SCREAMING_CASE name, so
 * the query words `size limit 2` count for a row naming `SIZE_LIMIT2` as the index's tokens do.
 * @example withParts('size_limit2') // ['size_limit2', 'size', 'limit', '2']
 */
function withParts(word) {
  return word.includes('_') ? [word, ...word.match(/\p{L}+|\p{N}+/gu) ?? []] : [word];
}

/**
 * Tells whether a word of the text matches a query term: equal, or sharing a prefix of all but
 * the last three letters (at least four), which catches plurals and most inflected forms in
 * languages that inflect by suffix without a stemmer per language.
 * @example termMatches('throttled', 'throttling') // true
 */
export function termMatches(word, term) {
  if (word === term) return true;
  if (term.length < 4 || /^\d+$/.test(term)) return false;
  const need = Math.max(4, term.length - 3);
  return word.length >= need && word.slice(0, need) === term.slice(0, need);
}

/**
 * Query terms: distinct words of all queries, without one-letter words. An
 * identifier (`S-10`, `fs.exists`, terms.mjs) is one term, so its parts alone (`10`) do not make
 * any line with that number look like a match.
 */
export function queryTerms(queries) {
  const terms = queries.flatMap(query => query.split(/\s+/).flatMap(word => queryTokens(fold(word))));
  return [...new Set(terms.filter(term => term.length > 1 || /\d/.test(term)))];
}

/** Tells whether text holds any of the query terms (queryTerms), as a ranked unit would. */
export const holdsAny = (text, terms) => { const words = wordsOf(text); return terms.some(term => holds(words, term)); };

/** Tells whether a unit's words hold a query term: a word matching it, or an identifier's parts in sequence. */
function holds(words, term) {
  const parts = isIdentifier(term) && identifierParts(term);
  if (!parts) return words.some(word => termMatches(word, term));
  // Code keeps its names whole, elsewhere wordsOf puts the parts of a snake_case name after it.
  return [parts, parts.flatMap(withParts)].some(run => words.some((_, k) => run.every((part, j) => words[k + j] === part)));
}

/**
 * Splits chunk text into units. Each unit is a line range with the line indexes it needs as
 * context: the header row of a table, the line before a list, the parent of a nested item and the
 * nearest heading above it inside the chunk.
 * `inCode` tells that the text starts in the middle of a code block.
 * @example units('Intro:\n\n- a\n- b').map(u => [u.start, u.end]) // [[0, 0], [2, 2], [3, 3]]
 */
export function units(text, tokens, inCode = false) {
  const lines = text.split('\n');
  const result = [];
  let heading = -1;
  const push = (start, end, kind, ctx = []) => {
    const unit = { start, end, kind, ctx: [...new Set([...(heading >= 0 && heading < start ? [heading] : []), ...ctx])] };
    result.push(unit);
    return unit;
  };
  let i = 0;
  if (inCode) {
    const close = lines.findIndex(line => FENCE.test(line));
    push(0, close < 0 ? lines.length - 1 : close, 'code');
    i = result[0].end + 1;
  }
  while (i < lines.length) {
    if (BLANK.test(lines[i])) { i++; continue; }
    const fence = FENCE.exec(lines[i]);
    if (fence) {
      let end = i + 1;
      while (end < lines.length && !lines[end].trimStart().startsWith(fence[1])) end++;
      end = Math.min(end, lines.length - 1);
      push(i, end, 'code');
      i = end + 1;
      continue;
    }
    if (HEADING.test(lines[i])) {
      push(i, i, 'heading');
      heading = i;
      i++;
      continue;
    }
    let end = i;
    while (end + 1 < lines.length && !BLANK.test(lines[end + 1]) && !FENCE.test(lines[end + 1]) && !HEADING.test(lines[end + 1])) end++;
    paragraph(i, end);
    i = end + 1;
  }
  // Table padding is not shown (compactTables), so it does not count.
  const cost = (from, to) => tokens(lines.slice(from, to + 1).map(line => /^\s*\|/.test(line) ? line.trim().replace(/-{4,}/g, '---').replace(/[ \t]{2,}/g, ' ') : line).join('\n'));
  return result.map(unit => ({ ...unit, tokens: cost(unit.start, unit.end) }))
    // A comment stays one unit: split into lines it would be shown as text.
    .flatMap(unit => unit.tokens > SPLIT_TOKENS && unit.end > unit.start && unit.kind !== 'comment' ? splitLines(unit) : [unit]);

  function paragraph(start, end) {
    const span = lines.slice(start, end + 1);
    if (span.every(line => COMMENT_ONLY.test(line) || REFERENCE.test(line)) || /^\s*<!--/.test(span[0]) && /--!?>\s*$/.test(span.at(-1)) && !span.slice(0, -1).some(line => /--!?>/.test(line))) {
      push(start, end, 'comment');
      return;
    }
    const marked = span.filter(line => ITEM.test(line)).length;
    const records = span.filter(line => RECORD.test(line) && !/^\s/.test(line)).length;
    if (span.length < 2 || Math.max(marked, records) < 2) { push(start, end, NOTE.test(span[0]) ? 'note' : 'text'); return; }
    // Items start at a marker line, or at every record line when no line has a marker; other lines
    // continue the item above. A first line unlike the items (a column list) leads them.
    const isItem = marked >= 2 ? line => ITEM.test(line) : line => RECORD.test(line) && !/^\s/.test(line);
    let first = start;
    while (first <= end && !isItem(lines[first])) first++;
    const lead = first > start ? push(start, first - 1, 'lead') : null;
    const table = /^\s*\|/.test(lines[first] ?? '');
    let header = null;
    if (table && first + 1 <= end && /^\s*\|?[\s:|-]+\|[\s:|-]*$/.test(lines[first + 1])) {
      header = push(first, first + 1, 'header', lead ? [lead.start, lead.end].filter((v, k, a) => a.indexOf(v) === k) : []);
      header.table = header.start;
      first += 2;
    }
    const shared = header ? [header.start, header.start + 1] : lead && lead.end - lead.start < 2 ? range(lead.start, lead.end) : [];
    const parents = [];
    for (let line = first; line <= end;) {
      let stop = line;
      while (stop + 1 <= end && !isItem(lines[stop + 1])) stop++;
      const indent = /^\s*/.exec(lines[line])[0].length;
      while (parents.length && parents.at(-1).indent >= indent) parents.pop();
      const item = push(line, stop, 'item', [...shared, ...parents.map(parent => parent.line)]);
      if (header) item.table = header.start;
      parents.push({ indent, line });
      line = stop + 1;
    }
  }

  function splitLines(unit) {
    const parts = [];
    const kept = range(unit.start, unit.end).filter(line => !BLANK.test(lines[line]));
    // A split paragraph (PDF text, wrapped prose, a table without markers) breaks sentences and
    // rows across lines; each line brings its neighbours so a match is not cut mid-sentence.
    const prose = unit.kind !== 'code';
    const paragraph = unit.kind === 'text' && kept.every(k =>
      !ITEM.test(lines[k]) && !/^\s|^[-+*>#]|[\x60<>|\[\]{}"«»“”\t]| {3}/.test(lines[k])) ? unit : null;
    for (const [k, line] of kept.entries()) {
      const near = prose ? [kept[k - 1], kept[k + 1]].filter(value => value !== undefined) : [];
      parts.push({ start: line, end: line, paragraph, kind: prose ? 'line' : 'code-line', ctx: [...unit.ctx, ...near], tokens: cost(line, line) });
    }
    return parts;
  }
}

const range = (from, to) => Array.from({ length: to - from + 1 }, (_, k) => from + k);

/**
 * Prepares chunks for planning: units and the score of each unit for the query terms.
 */
export function analyse(chunks, queries, tokens) {
  const terms = queryTerms(queries);
  const pairs = queries.flatMap(query => {
    const words = query.split(/\s+/).flatMap(wordsOf);
    return words.slice(1).map((word, k) => [words[k], word]);
  });
  const analysed = chunks.map(chunk => {
    const lines = chunk.text.split('\n');
    const list = units(chunk.text, tokens, isContinued(chunk.heading));
    for (const [k, unit] of list.entries()) {
      unit.words = wordsOf(lines.slice(unit.start, unit.end + 1).join('\n'), unit.kind !== 'code' && unit.kind !== 'code-line');
      unit.matched = terms.filter(term => holds(unit.words, term));
    }
    return { chunk, lines, units: list, tokens: tokens(chunk.text), count: tokens };
  });
  // The same passage in several chunks (copies, or a field listed for several objects) is worth
  // showing once: later copies are left out.
  const seen = new Set();
  for (const entry of analysed) {
    for (const unit of entry.units) {
      const key = entry.lines.slice(unit.start, unit.end + 1).join(' ').replace(/\s+/g, ' ').trim();
      if (key.length < 40 || unit.kind === 'heading') continue;
      if (seen.has(key)) unit.copy = true;
    }
    for (const unit of entry.units) seen.add(entry.lines.slice(unit.start, unit.end + 1).join(' ').replace(/\s+/g, ' ').trim());
  }
  // Terms in few of the candidate chunks decide more than terms all of them share. Counting chunks,
  // not units, keeps a name repeated on every row of one table from looking common.
  const weight = new Map(terms.map(term => {
    const df = analysed.filter(entry => entry.units.some(unit => unit.matched.includes(term))).length;
    return [term, df ? Math.log(1 + analysed.length / df) : 0];
  }));
  for (const entry of analysed) {
    for (const unit of entry.units) {
      let score = unit.matched.reduce((sum, term) => sum + weight.get(term), 0);
      for (const [a, b] of pairs) {
        const at = unit.words.findIndex((word, k) => termMatches(word, a) && unit.words.slice(k + 1, k + 4).some(next => termMatches(next, b)));
        if (at >= 0) score += 0.5 * Math.min(weight.get(a) ?? 0, weight.get(b) ?? 0);
      }
      // Long units match more terms by chance.
      unit.score = unit.kind === 'heading' || unit.kind === 'comment' || unit.copy ? 0 : score / (1 + 0.3 * Math.log(Math.max(1, unit.tokens / 40)));
    }
    entry.best = Math.max(0, ...entry.units.map(unit => unit.score));
    entry.weight = weight;
  }
  return analysed;
}

/** Lines a unit shows: its own and its context. */
const linesOf = unit => [...unit.ctx, ...range(unit.start, unit.end)];

/** Units a plan never adds by itself: they repeat text shown elsewhere or say nothing. */
const silent = unit => unit.kind === 'comment' || unit.kind === 'heading' || !!unit.copy;

// A prerequisite or limit stated elsewhere in the section of a shown match: the feature gate
// that must be enabled, an unsupported or deprecated case. Excerpts cut such lines when they do
// not hold a query term (a StatefulSet answer missed its feature gate this way).
// shortcut: English and two Finnish phrases; `only if/when`, `must`, `default` and Finnish
// `edellyt*`/`kumot*` hid cited lines in replays of recorded runs, add a word only with such a replay.
const CONDITION = /\b(?:feature gate|must (?:be )?enabled?|must enable|requires? (?:the |a |an )?[\w.-]+ (?:feature|flag|gate|to be enabled)|not supported|unsupported|deprecated|(?:alpha|beta) feature|prerequisites?)\b|\bvain jos\b|\bei sovelleta\b/iu;
// Conditions are looked for in the first CONDITION_CHUNKS core chunks, at most CONDITION_LINES
// lines and CONDITION_TOKENS tokens each.
const CONDITION_CHUNKS = 4, CONDITION_LINES = 4, CONDITION_TOKENS = 80;
// A wider list (unless, except, only if/when, requires, since, ellei, edellyttää, on oltava,
// lukien, enintään, vähintään, paitsi) in twice as many chunks was tried in paired runs on four
// corpora (benchmarks/claude/w2-*-2026-12-18-linux) and raised tokens on three. `default` must
// stay out: as a query term it marks nearly every unit and displaced a cited go-docs note.

/**
 * The lines of the nearest unit in the same section as `best` (no heading between them) that
 * states a condition the shown lines lack: the matching lines with one neighbour each, within the
 * unit and the caps, plus the unit's heading context. Null when there is none.
 */
function condition(entry, best) {
  const at = entry.units.indexOf(best);
  const shown = new Set(linesOf(best));
  for (let distance = 1; distance < entry.units.length; distance++) {
    for (const j of [at - distance, at + distance]) {
      const unit = entry.units[j];
      if (!unit) continue;
      const [low, high] = j < at ? [j, at] : [at, j + 1];
      if (entry.units.slice(low + 1, high).some(other => other.kind === 'heading')) continue;
      if (silent(unit) || unit.kind === 'code' || unit.kind === 'code-line') continue;
      const hits = range(unit.start, unit.end).filter(k => CONDITION.test(entry.lines[k] ?? ''));
      if (!hits.length || hits.every(k => shown.has(k))) continue;
      let lines = range(Math.max(unit.start, hits[0] - 1), Math.min(unit.end, hits.at(-1) + 1)).slice(0, CONDITION_LINES);
      const cost = list => entry.count?.(list.map(k => entry.lines[k]).join('\n')) ?? 0;
      while (lines.length > 1 && cost(lines) > CONDITION_TOKENS) lines = lines.includes(hits[0]) && lines.at(-1) !== hits[0] ? lines.slice(0, -1) : lines.slice(1);
      if (cost(lines) > CONDITION_TOKENS || !lines.some(k => CONDITION.test(entry.lines[k] ?? ''))) continue;
      return [...unit.ctx.filter(k => k < unit.start), ...lines];
    }
  }
  return null;
}

// The text a section or a document starts with is shown beside a match below it up to this size.
const OPENING_TOKENS = 160;
// Only the first OPENED chunks show it: lower ones are cut first and need their room for the match.
const OPENED = 2;

/**
 * The unit that introduces the match `best`: the first text under the nearest heading above it,
 * which usually states what the section is about and its default, or for a match in YAML front
 * matter the first text of the document. Undefined when the match is that text itself, no heading
 * precedes it in the chunk, the section's text holds no query term, or it starts with a list or
 * its lead-in, a table, code or a long passage.
 */
export function openingUnit(entry, best) {
  const front = /^lines:1-/.test(entry.chunk.location) ? FRONT_MATTER.exec(entry.chunk.text)?.[0] : undefined;
  const close = front ? front.trimEnd().split('\n').length - 1 : -1;
  const inFront = best.start <= close;
  const from = inFront ? close : entry.units.findLast(unit => unit.kind === 'heading' && unit.start < best.start)?.end;
  if (from === undefined) return undefined;
  const unit = entry.units.find(unit => unit.start > from && !silent(unit));
  if (!unit || !inFront && (unit.start >= best.start || !unit.score)) return undefined;
  // A line ending in a colon introduces the list or code after it, not the section.
  const introduces = /:\s*$/.test(entry.lines[unit.end]);
  return ['text', 'note'].includes(unit.kind) && !introduces && unit.tokens <= OPENING_TOKENS ? unit : undefined;
}

// A table up to this size is shown whole: its rows are read against each other, and cutting them saves little.
const TABLE_TOKENS = 250;

/**
 * A step with the tables it touches completed: first an optional form with its small tables whole,
 * then the step itself for a budget that cannot take them, where a bare table header brings its best row.
 */
function withTables(entry, step) {
  const shown = new Set(step.lines), whole = [], needed = [];
  for (const header of entry.units.filter(unit => unit.kind === 'header')) {
    const table = entry.units.filter(unit => unit.table === header.table), rows = table.slice(1);
    if (!rows.length || !table.some(unit => shown.has(unit.start))) continue;
    if (table.reduce((sum, unit) => sum + unit.tokens, 0) <= TABLE_TOKENS) whole.push(...table.flatMap(linesOf));
    if (!rows.some(row => shown.has(row.start))) needed.push(...linesOf(rows.reduce((a, b) => (b.score > a.score ? b : a))));
  }
  const base = needed.length ? { ...step, lines: [...step.lines, ...needed] } : step;
  return whole.some(line => !shown.has(line)) ? [{ ...step, lines: [...step.lines, ...whole], optional: true }, base] : [base];
}

/**
 * How much a text adds to what is already shown: the weight of the query terms only it holds,
 * then of all query terms it holds.
 * @example gain(new Map([['fee', 2], ['ferry', 1]]), 'Ferry fee 5', 'The ferry') // [2, 3]
 */
export function gain(weight, text, shown) {
  const words = wordsOf(text), known = wordsOf(shown);
  let added = 0, held = 0;
  for (const [term, value] of weight) {
    if (!holds(words, term)) continue;
    held += value;
    if (!holds(known, term)) added += value;
  }
  return [added, held];
}

/** Finds the narrowest window containing all literal query words, in any order. */
function matchWidth(words, terms) {
  const last = new Map();
  let width = Infinity;
  for (const [index, word] of words.entries()) {
    if (!terms.includes(word)) continue;
    last.set(word, index);
    if (last.size === terms.length) width = Math.min(width, index - Math.min(...last.values()) + 1);
  }
  return width;
}

/**
 * Offers the closest literal match first, then the two highest ranked chunks with matches.
 * Returns no steps for non-line sources or when no unit includes every term.
 * @example focusedSteps(analysed, queryTerms(['shipping cost limit']))
 */
export function focusedSteps(analysed, terms) {
  const best = [];
  for (const [chunk, entry] of analysed.entries()) {
    if (!entry.chunk.location.startsWith('lines:')) return [];
    let winner;
    for (const unit of entry.units) {
      if (!unit.score || unit.matched.length !== terms.length) continue;
      const width = matchWidth(unit.words, terms);
      if (!Number.isFinite(width) || winner && width > winner.width) continue;
      if (winner && width === winner.width && unit.score <= winner.score) continue;
      const lines = withFollowers(entry, unit);
      const previous = entry.units[entry.units.indexOf(unit) - 1];
      if (previous && !silent(previous) && (previous.kind === 'note' || QUALIFIER.test(entry.lines[previous.start]))) {
        lines.push(...linesOf(previous));
      }
      lines.push(...condition(entry, unit) ?? []);
      winner = { chunk, width, score: unit.score, lines };
    }
    if (winner) best.push({ ...winner, termCount: terms.length });
  }
  const ranked = best.filter(step => step.chunk < 2);
  best.sort((a, b) => a.width - b.width || b.score - a.score);
  return best.length ? [...new Set([best[0], ...ranked, ...best])] : [];
}

/**
 * Restores the heading above a converted passage or completes a short prose excerpt.
 * Returns inclusive zero-based offsets for the packer to use when space permits.
 * @example const span = proseSpan(entry, 4, 6)
 */
export function proseSpan({ chunk, lines, units, count }, from, to) {
  if (/(?:^|:)(?:extracted|ocr)-lines:\d+-\d+$/.test(chunk.location) && units[0]?.kind === 'heading' &&
      units.find(unit => unit.kind !== 'heading')?.start === from) return [units[0].start, to];
  if (!chunk.location?.startsWith('lines:') || !/\.(?:md|txt|markdown)$/i.test(chunk.source) || to - from >= 7) return;
  const at = units.findIndex(unit => unit.start === from && unit.paragraph);
  if (at < 0) return;
  const { start, end } = units[at].paragraph;
  if (end < to) return;
  const terms = new Set(units.slice(at, at + to - from + 1).flatMap(unit => unit.matched));
  if (!terms.size) return;
  const ends = k => /[.!?]\s*$/.test(lines[k]);
  let left = from, right = to;
  for (let k = Math.max(start, from - 2); k <= Math.min(end, to + 2); k++) {
    if (k >= from && k <= to) continue;
    if (QUALIFIER.test(lines[k]) || /\b(?:no|not|cannot|never|ei|eivät|ilman)\b/iu.test(lines[k]) ||
        units[at + k - from].matched.some(term => !terms.has(term))) {
      left = Math.min(left, k);
      right = Math.max(right, k);
    }
  }
  while (left > start && !ends(left - 1) && right - left < 7) left--;
  while (right < end && !ends(right) && right - left < 7) right++;
  if (left === from && right === to || right - left > 7 || left > start && !ends(left - 1) || !ends(right)) return;
  if (count(lines.slice(left, right + 1).join('\n')) <= 140) return [left, right];
}

/** Includes the list introduced by a match or the adjacent note qualifying it. */
function withFollowers(entry, unit) {
  const lines = linesOf(unit);
  const at = entry.units.indexOf(unit);
  const next = entry.units[at + 1];
  const text = k => entry.lines[k] ?? '';
  // A table header, a column list or a line ending in a colon introduces the items after it.
  const introduces = unit.kind === 'header' || unit.kind === 'lead' || /:\s*$/.test(text(unit.end));
  if (introduces) {
    let size = unit.tokens;
    for (const later of entry.units.slice(at + 1)) {
      if (later.kind === 'heading' || size + later.tokens > FOLLOW_TOKENS && size > unit.tokens) break;
      if (silent(later)) continue;
      if (later.kind !== 'item' && later.kind !== 'line' && size > unit.tokens) break;
      lines.push(...linesOf(later));
      size += later.tokens;
    }
    return lines;
  }
  // The note or exception after a passage limits it.
  if (next && !silent(next) && (next.kind === 'note' || QUALIFIER.test(text(next.start)))) lines.push(...linesOf(next));
  return lines;
}

/**
 * Orders what to show as additive steps; each step adds lines of one chunk. A caller applies the
 * steps in order and skips a step that does not fit its budget. Steps marked `optional` only fill
 * in the rest of a chunk; leaving out any other step means matching evidence was cut.
 * @param {ReturnType<typeof analyse>} analysed chunks in rank order
 * @returns {{ chunk: number, lines: number[] }[]}
 */
export function plan(analysed, budget = 1600) {
  const steps = [];
  const top = Math.max(0, ...analysed.map(entry => entry.best));
  const whole = (entry, index) => ({ chunk: index, lines: entry.units.filter(unit => !silent(unit) || unit.kind === 'heading').flatMap(linesOf) });
  // Depth first: the top chunks whole, in rank order, while they fit a share of the budget.
  const depth = DEPTH * budget;
  let used = 0;
  for (const [index, entry] of analysed.slice(0, TOP).entries()) {
    if (!entry.units.length || used + entry.tokens > depth) break;
    used += entry.tokens;
    steps.push({ ...whole(entry, index), optional: true });
  }
  const cores = new Set(), openings = [];
  analysed.forEach((entry, index) => {
    // Weak chunks below the best ones would mostly add noise. A chunk without any query term was
    // ranked by meaning (semantic search) and keeps its place.
    if (index >= KEEP && entry.best > 0 && entry.best < WEAK * top) return;
    // A chunk of only comments, link definitions and headings has nothing to show.
    if (!entry.units.some(unit => !silent(unit))) return;
    cores.add(index);
    if (entry.tokens <= SHORT_TOKENS) { steps.push(whole(entry, index)); return; }
    const best = entry.units.reduce((a, b) => b.score > a.score ? b : a, entry.units.find(unit => !silent(unit)) ?? entry.units[0]);
    const opening = cores.size <= OPENED && openingUnit(entry, best);
    if (opening) {
      const introduced = { chunk: index, lines: [...linesOf(best), ...linesOf(opening)], optional: true };
      // Front matter says little without the body, and a code example less than the opening text.
      // Any other opening waits until the chunks have offered their strong matches.
      const early = opening.start > best.start || entry.units[entry.units.indexOf(best) + 1]?.kind === 'code';
      (early ? steps : openings).push(introduced);
    }
    steps.push({ chunk: index, lines: withFollowers(entry, best) });
    const stated = cores.size <= CONDITION_CHUNKS && condition(entry, best);
    if (stated) steps.push({ chunk: index, lines: stated });
  });
  // The top chunk usually holds the answer: a small one is shown whole right after its best unit,
  // before the other chunks' best units.
  const first = [...cores][0];
  if (first !== undefined && analysed[first].tokens <= FIRST_WHOLE * budget) steps.splice(1, 0, { ...whole(analysed[first], first), optional: true });
  const tops = [...cores].filter(index => index < TOP);
  for (const index of tops.slice(0, WHOLE_TOP)) steps.push({ ...whole(analysed[index], index), optional: true });
  for (const index of [...cores].slice(0, MORE_TOP)) {
    const entry = analysed[index];
    if (entry.tokens <= SHORT_TOKENS) continue;
    const ordered = entry.units.filter(unit => unit.score > 0 && unit.score >= MORE * entry.best).sort((a, b) => b.score - a.score);
    for (const unit of ordered) steps.push({ chunk: index, lines: withFollowers(entry, unit) });
  }
  steps.push(...openings);
  // The unit after the best one often carries its condition. The qualifier words above know only
  // a few languages; this adds the next unit in any language.
  for (const index of [...cores].slice(0, ADJACENT)) {
    const entry = analysed[index];
    const best = entry.units.reduce((a, b) => b.score > a.score ? b : a);
    const next = entry.units[entry.units.indexOf(best) + 1];
    if (best.score > 0 && next && !silent(next)) steps.push({ chunk: index, lines: linesOf(next) });
  }
  // Budget left over goes to every other matching unit of the chosen chunks, best chunks first.
  for (const index of cores) {
    const entry = analysed[index];
    for (const unit of entry.units.filter(unit => unit.score > 0).sort((a, b) => b.score - a.score)) steps.push({ chunk: index, lines: withFollowers(entry, unit) });
  }
  // Then the other top chunks whole.
  for (const index of tops.slice(WHOLE_TOP)) steps.push({ ...whole(analysed[index], index), optional: true });
  return steps.flatMap(step => withTables(analysed[step.chunk], step));
}

/**
 * Applies plan steps in order, keeping each that `fits` the selection so far. Returns the selected
 * line indexes of each chunk (only chunks with a selection).
 * @param {(selection: Map<number, Set<number>>) => boolean} fits
 * @param {Map<number, Set<number>>} selection Existing lines to retain while adding more context.
 */
export function applyPlan(steps, fits, selection = new Map()) {
  for (const step of steps) {
    const before = selection.get(step.chunk);
    const after = new Set(before ?? []);
    let added = false;
    for (const line of step.lines) if (!after.has(line)) { after.add(line); added = true; }
    if (!added) continue;
    selection.set(step.chunk, after);
    if (!fits(selection)) {
      if (before) selection.set(step.chunk, before); else selection.delete(step.chunk);
    }
  }
  return selection;
}

/**
 * Runs of selected lines. Blank lines between selected lines join their runs, and so do gaps of
 * one or two lines, whose marker would cost as much as the lines.
 * @returns {[number, number][]} inclusive line index ranges
 */
export function runs(entry, selected) {
  const sorted = [...selected].sort((a, b) => a - b);
  const result = [];
  for (const line of sorted) {
    const last = result.at(-1);
    const gap = last ? entry.lines.slice(last[1] + 1, line) : [];
    if (last && (gap.every(text => BLANK.test(text)) || gap.length <= 2 && gap.join('').length <= 120)) last[1] = line;
    else result.push([line, line]);
  }
  return result;
}

/** Tells whether the selection shows every unit of the chunk that says something. */
export function complete(entry, selected) {
  return entry.units.every(unit => silent(unit) && unit.kind !== 'heading' || range(unit.start, unit.end).every(line => selected.has(line)));
}

/**
 * Renders the selected lines of a chunk for search output: runs in source order, an omission
 * marker between runs that names the source lines left out (or their count for converted text),
 * and display cleanup that keeps every shown line on its own line number.
 * @param {(index: number) => string} lineName the source line number of a line index, or '' when lines have none
 */
export function display(entry, selected, lineName) {
  return displayLines(entry, selected, lineName).text;
}

/**
 * display() with the chunk line index of every printed line (null for an omission marker), so
 * later output steps can tell which source line a printed line is.
 * @returns {{ text: string, indexes: (number|null)[] }}
 */
export function displayLines(entry, selected, lineName) {
  const parts = [], indexes = [];
  const shown = runs(entry, selected);
  const omitted = (from, to) => {
    if (from > to) return;
    const lines = entry.lines.slice(from, to + 1);
    if (lines.every(text => BLANK.test(text))) return;
    // A left-out comment keeps its lines as blank lines, so later lines keep their numbers.
    const covered = entry.units.filter(unit => unit.start <= to && unit.end >= from && lines.slice(unit.start - from, unit.end - from + 1).some(text => !BLANK.test(text)));
    if (covered.length && covered.every(unit => unit.kind === 'comment')) { parts.push(lines.map(() => '').join('\n')); indexes.push(...range(from, to)); return; }
    const name = lineName(from) ? `lines ${lineName(from)}-${lineName(to)}` : `${to - from + 1} lines`;
    parts.push(`[… ${name}]`);
    indexes.push(null);
  };
  let next = 0;
  for (const [from, to] of shown) {
    omitted(next, from - 1);
    parts.push(cleanRun(entry, from, to, lineName));
    indexes.push(...range(from, to));
    next = to + 1;
  }
  omitted(next, entry.lines.length - 1);
  return { text: parts.join('\n'), indexes };
}

/** Display text of lines from..to, with T8 cleanup that never moves a line. */
export function cleanRun(entry, from, to, lineName) {
  const lines = entry.lines.slice(from, to + 1);
  for (const unit of entry.units) {
    if (unit.start < from || unit.end > to) continue;
    if (unit.kind === 'comment') for (let k = unit.start; k <= unit.end; k++) lines[k - from] = '';
  }
  return cleanText(lines.join('\n'));
}

/**
 * Display cleanup of Markdown that keeps line breaks: HTML comments and trailing spaces go, links stay.
 * @example cleanText('See [Pods](/docs/pods/) <!-- x -->now.') // 'See [Pods](/docs/pods/) now.'
 */
export function cleanText(text) {
  // shortcut: link targets stay; dropping them saved ~1 % but hid cited lines from line-based checks.
  return text
    .replace(/<!--[\s\S]*?-->/g, match => match.replace(/[^\n]+/g, ''))
    .replace(/[ \t]+$/gm, '');
}
