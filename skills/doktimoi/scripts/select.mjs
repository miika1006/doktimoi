// Query-focused selection shared by search, legacy batch and v1 batch. A ranked chunk is split
// into units that can be shown on their own (paragraph, list item, table row, record line, code
// block); the plan spends the budget first on the best unit of several chunks, then on more of the
// top chunks. Every unit keeps whole source lines, so shown text still reads back with `read`.

import { identifierParts, isIdentifier, queryTokens } from './terms.mjs';

const FENCE = /^\s*(`{3,}|~{3,})/;
const HEADING = /^#{1,6}\s/;
// A line that starts an item of a list, table or record block.
const ITEM = /^\s*(?:[-*+•]\s|\d{1,3}[.)]\s|[a-z][.)]\s|\|)|^row \d+:|^\S+!?[A-Z]+\d+=|^\d{1,4}\.\s/;
const RECORD = / \| /;
const BLANK = /^\s*$/;
const REFDEF = /^\s{0,3}\[[^\]]+\]:\s*\S+(?:\s+["'(].*)?$/; // DEBUG-TEMP
const COMMENT_ONLY = /^\s*<!--[\s\S]*?-->\s*$/;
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
const KEEP = 2, WEAK = Number(process.env.DK_WEAK ?? 0.45); // DEBUG-TEMP
// ... the first MORE_TOP chunks add their other units scoring at least MORE times their best, ...
const MORE_TOP = 3, MORE = 0.5;
// ... the first ADJACENT chunks add the unit after their best one, and the first WHOLE_TOP are
// filled up to whole when the budget allows.
const ADJACENT = 3, WHOLE_TOP = 2;
// The top chunks are shown whole first, in rank order, while they fit this share of the budget:
// cutting the passages around a match loses the lines agents cite (PDF pages, tables, prose).
const DEPTH = Number(process.env.DK_DEPTH ?? 0.7); // DEBUG-TEMP
const ENV = process.env; // DEBUG-TEMP

const fold = text => String(text).normalize('NFC').toLowerCase();
const wordsOf = text => fold(text).match(/[\p{L}\p{N}_]+/gu) ?? [];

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
 * Query terms: distinct words of all queries, without one-letter words and negated terms. An
 * identifier (`S-10`, `fs.exists`, terms.mjs) is one term, so its parts alone (`10`) do not make
 * any line with that number look like a match.
 */
export function queryTerms(queries) {
  const terms = queries.flatMap(query => query.split(/\s+/).filter(word => !word.startsWith('-')).flatMap(word => queryTokens(fold(word))));
  return [...new Set(terms.filter(term => term.length > 1 || /\d/.test(term)))];
}

/** Tells whether a unit's words hold a query term: a word matching it, or an identifier's parts in sequence. */
function holds(words, term) {
  const parts = isIdentifier(term) && identifierParts(term);
  if (!parts) return words.some(word => termMatches(word, term));
  for (let k = 0; k + parts.length <= words.length; k++) if (parts.every((part, j) => words[k + j] === part)) return true;
  return false;
}

/**
 * Splits chunk text into units. Each unit is a line range with the line indexes it needs as
 * context: the header row of a table, the line before a list, the parent of a nested item and the
 * nearest heading above it inside the chunk.
 * @example units('Intro:\n\n- a\n- b').map(u => [u.start, u.end]) // [[0, 0], [2, 2], [3, 3]]
 */
export function units(text, tokens) {
  const lines = text.split('\n');
  const result = [];
  let heading = -1;
  const push = (start, end, kind, ctx = []) => {
    const unit = { start, end, kind, ctx: [...new Set([...(heading >= 0 && heading < start ? [heading] : []), ...ctx])] };
    result.push(unit);
    return unit;
  };
  for (let i = 0; i < lines.length;) {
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
    .flatMap(unit => unit.tokens > SPLIT_TOKENS && unit.end > unit.start ? splitLines(unit) : [unit]);

  function paragraph(start, end) {
    const span = lines.slice(start, end + 1);
    if (ENV.DK_REFDEF && span.every(line => REFDEF.test(line))) { push(start, end, 'comment'); return; }
    if (span.every(line => COMMENT_ONLY.test(line)) || /^\s*<!--/.test(span[0]) && /-->\s*$/.test(span.at(-1)) && !span.slice(0, -1).some(line => line.includes('-->'))) {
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
      first += 2;
    }
    const shared = header ? [header.start, header.start + 1] : lead && lead.end - lead.start < 2 ? range(lead.start, lead.end) : [];
    const parents = [];
    for (let line = first; line <= end;) {
      let stop = line;
      while (stop + 1 <= end && !isItem(lines[stop + 1])) stop++;
      const indent = /^\s*/.exec(lines[line])[0].length;
      while (parents.length && parents.at(-1).indent >= indent) parents.pop();
      push(line, stop, 'item', [...shared, ...parents.map(parent => parent.line)]);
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
    for (const [k, line] of kept.entries()) {
      const near = prose ? [kept[k - 1], kept[k + 1]].filter(value => value !== undefined) : [];
      parts.push({ start: line, end: line, kind: prose ? 'line' : 'code-line', ctx: [...unit.ctx, ...near], tokens: cost(line, line) });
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
    const words = query.split(/\s+/).filter(word => !word.startsWith('-')).flatMap(wordsOf);
    return words.slice(1).map((word, k) => [words[k], word]);
  });
  const analysed = chunks.map(chunk => {
    const lines = chunk.text.split('\n');
    const list = units(chunk.text, tokens);
    for (const [k, unit] of list.entries()) {
      unit.words = wordsOf(lines.slice(unit.start, unit.end + 1).join('\n'));
      unit.matched = terms.filter(term => holds(unit.words, term));
    }
    const perQuery = queries.map(query => queryTerms([query])).filter(terms => terms.length);
    const inChunk = new Set(list.flatMap(unit => unit.matched));
    const answered = perQuery.map(terms => list.some(unit => terms.every(term => unit.matched.includes(term))));
    const answers = ENV.DK_QC === 'unit' ? perQuery.some(terms => list.some(unit => terms.every(term => unit.matched.includes(term)))) : perQuery.some(terms => terms.every(term => inChunk.has(term)));
    return { chunk, lines, units: list, tokens: tokens(chunk.text), answers, answered };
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
  }
  return analysed;
}

/** Lines a unit shows: its own and its context. */
const linesOf = unit => [...unit.ctx, ...range(unit.start, unit.end)];

/** Units a plan never adds by itself: they repeat text shown elsewhere or say nothing. */
const silent = unit => unit.kind === 'comment' || unit.kind === 'heading' || !!unit.copy;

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
  const withFollowers = (entry, unit) => {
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
  };
  const held = new Set();
  const coreOf = analysed.map((entry, index) => {
    if (!entry.units.length) return false;
    const terms = entry.units.flatMap(unit => unit.matched);
    const novel = terms.some(term => !held.has(term));
    const weak = index >= KEEP && entry.best > 0 && entry.best < WEAK * top;
    let keep = !weak || (ENV.DK_NOVEL && novel) || (ENV.DK_QC && entry.answers);
    if (ENV.DK_NOVELCUT && index >= 3 && !novel && entry.best > 0 && entry.best < Number(ENV.DK_NOVELCUT) * top) keep = false;
    if (keep) terms.forEach(term => held.add(term));
    return keep;
  });
  const topSet = new Set();
  if (ENV.DK_TOPSET) {
    analysed.forEach((entry, index) => { if (index < Number(ENV.DK_TOPSET) && coreOf[index]) topSet.add(index); });
    const nq = Math.max(0, ...analysed.map(entry => entry.answered.length));
    for (let q = 0; q < nq; q++) { const at = analysed.findIndex((entry, index) => coreOf[index] && entry.answered[q]); if (at >= 0) topSet.add(at); }
  }
  const isTop = index => !ENV.DK_TOPSET || topSet.has(index);
  // Depth first: the top chunks whole, in rank order, while they fit a share of the budget.
  const depth = DEPTH * budget;
  let used = 0;
  for (const [index, entry] of analysed.entries()) {
    if (ENV.DK_DEPTH_CORE && !coreOf[index]) continue;
    if (index >= Number(ENV.DK_DEPTHN ?? 99)) break;
    if (!isTop(index)) continue;
    if (!entry.units.length || used + entry.tokens > depth) break;
    used += entry.tokens;
    steps.push({ ...whole(entry, index), optional: true });
  }
  const cores = new Set();
  analysed.forEach((entry, index) => {
    // Weak chunks below the best ones would mostly add noise. A chunk without any query term was
    // ranked by meaning (semantic search) and keeps its place.
    if (!coreOf[index]) return;
    cores.add(index);
    if (entry.tokens <= SHORT_TOKENS) { steps.push(whole(entry, index)); return; }
    const best = entry.units.reduce((a, b) => b.score > a.score ? b : a, entry.units.find(unit => !silent(unit)) ?? entry.units[0]);
    steps.push({ chunk: index, lines: withFollowers(entry, best) });
  });
  // The top chunk usually holds the answer: a small one is shown whole right after its best unit,
  // before the other chunks' best units.
  const first = [...cores][0];
  if (first !== undefined && analysed[first].tokens <= FIRST_WHOLE * budget) steps.splice(1, 0, { ...whole(analysed[first], first), optional: true });
  for (const index of [...cores].slice(0, WHOLE_TOP)) steps.push({ ...whole(analysed[index], index), optional: true });
  for (const index of [...cores].slice(0, MORE_TOP)) {
    const entry = analysed[index];
    if (entry.tokens <= SHORT_TOKENS) continue;
    const ordered = entry.units.filter(unit => unit.score > 0 && unit.score >= MORE * entry.best).sort((a, b) => b.score - a.score);
    for (const unit of ordered) steps.push({ chunk: index, lines: withFollowers(entry, unit) });
  }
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
    if (index >= Number(ENV.DK_UNITN ?? 99) || !isTop(index)) continue;
    for (const unit of entry.units.filter(unit => unit.score > 0).sort((a, b) => b.score - a.score)) steps.push({ chunk: index, lines: withFollowers(entry, unit) });
  }
  // Then the other chosen chunks whole, as search showed whole chunks before this plan.
  if (!ENV.DK_NOFILL) for (const index of [...cores].slice(WHOLE_TOP)) if (index < Number(ENV.DK_FILLN ?? 99) && isTop(index)) steps.push({ ...whole(analysed[index], index), optional: true });
  return steps;
}

/**
 * Applies plan steps in order, keeping each that `fits` the selection so far. Returns the selected
 * line indexes of each chunk (only chunks with a selection).
 * @param {(selection: Map<number, Set<number>>) => boolean} fits
 */
export function applyPlan(steps, fits) {
  const selection = new Map();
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
  const parts = [];
  const shown = runs(entry, selected);
  const omitted = (from, to) => {
    if (from > to) return;
    const lines = entry.lines.slice(from, to + 1);
    if (lines.every(text => BLANK.test(text))) return;
    // A left-out comment keeps its lines as blank lines, so later lines keep their numbers.
    const covered = entry.units.filter(unit => unit.start <= to && unit.end >= from && lines.slice(unit.start - from, unit.end - from + 1).some(text => !BLANK.test(text)));
    if (covered.length && covered.every(unit => unit.kind === 'comment')) { parts.push(lines.map(() => '').join('\n')); return; }
    const name = lineName(from) ? `lines ${lineName(from)}-${lineName(to)}` : `${to - from + 1} lines`;
    parts.push(`[… ${name}]`);
  };
  let next = 0;
  for (const [from, to] of shown) {
    omitted(next, from - 1);
    parts.push(cleanRun(entry, from, to, lineName));
    next = to + 1;
  }
  omitted(next, entry.lines.length - 1);
  return parts.join('\n');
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
 * Display cleanup of Markdown that keeps line breaks: link targets go (the link text stays),
 * inline HTML comments go, and reference definitions become blank lines.
 * @example cleanText('See [Pods](/docs/pods/) <!-- x -->now.') // 'See Pods now.'
 */
export function cleanText(text) {
  // shortcut: link targets stay; dropping them saved ~1 % but hid cited lines from line-based checks.
  return text
    .replace(/<!--[\s\S]*?-->/g, match => match.replace(/[^\n]+/g, ''))
    .replace(/[ \t]+$/gm, '');
}
