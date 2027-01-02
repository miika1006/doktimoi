// Rebuilds readable text from pdf.js text items. pdf.js returns runs of glyphs with positions in
// content-stream order, which is the order the producer drew them: columns, table cells, rotated
// pages and footnote markers come out interleaved or reversed. This module groups the runs into
// lines by baseline, orders lines geometrically (columns first when the page has prose columns),
// marks paragraphs by vertical gaps, turns bold or large lines into Markdown headings, joins words
// hyphenated at line ends and drops running headers and footers repeated across pages.

import { FONT_SHARE, codeBlock, fixedFont } from './code.mjs';

const BOLD_NAME = /bold|black|heavy|semibold|demibold|extrabold|ultrabold/i;
const HYPHEN_END = /(\p{Ll})[-­‐]$/u;
const PAGE_NUMBER = /^(?:page\s*)?[-–—]?\s*#\s*[-–—]?(?:\s*(?:of|\/)\s*#)?$/;

/** Tells whether a pdf.js font object (loaded with `fontExtraProperties`) is bold. */
export const boldFont = font => font?.bold === true || font?.black === true || BOLD_NAME.test(font?.name ?? '');

/** Tells whether a pdf.js font object is a fixed-width one, which marks code in most documents. */
export const monospaced = font => font?.isMonospace === true || fixedFont(font?.name?.replace(/^[A-Z]{6}\+/, ''));

const quarter = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const median = values => {
  if (!values.length) return undefined;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
};

/**
 * Groups one page's text items into lines in reading order.
 * @param {{ str: string, transform: number[], width: number, fontName?: string }[]} items pdf.js text items
 * @param {(fontName: string) => boolean} isBold
 * @param {(fontName: string) => boolean} isFixed whether the font has one width for all characters
 * @returns {{ text: string, perp: number, size: number, bold: boolean, chars: number, unit?: number }[]} `unit` is the character width of a line in such a font
 */
export function pageLines(items, isBold = () => false, isFixed = () => false) {
  const groups = new Map();
  items.forEach((item, order) => {
    if (typeof item.str !== 'string' || !item.str.trim() || !Array.isArray(item.transform)) return;
    const [a, b, c, d, x, y] = item.transform;
    const size = Math.hypot(c, d) || Math.hypot(a, b);
    if (!(size > 0) || ![x, y].every(Number.isFinite)) return;
    // Text direction in quarter turns: landscape pages and table headers draw rotated text.
    const turn = ((Math.round(Math.atan2(b, a) / (Math.PI / 2)) % 4) + 4) % 4;
    const [cos, sin] = quarter[turn];
    const fixed = isFixed(item.fontName) && Math.abs(item.width) > 0;
    // Runs of spaces are layout, except in code.
    const str = item.table ? item.str : fixed ? item.str.replace(/\s/g, ' ') : item.str.replace(/\s+/g, ' ');
    const width = Math.abs(item.width) || str.length * size * 0.5;
    const along = x * cos + y * sin;
    const run = { str, size, along, end: along + width, perp: -x * sin + y * cos, bold: !item.table && isBold(item.fontName), order, table: item.table, rule: item.rule, field: item.field, ...(fixed && { unit: width / item.str.length }) };
    if (!groups.has(turn)) groups.set(turn, []);
    groups.get(turn).push(run);
  });
  // The direction with the most text is the page's; text in other directions (margin notes, rotated
  // labels) follows it as its own block.
  const chars = runs => runs.reduce((sum, run) => sum + run.str.length, 0);
  return [...groups.values()].sort((a, b) => chars(b) - chars(a)).flatMap(order);
}

/** Lines of one direction's runs, in reading order. */
function order(runs) {
  const lines = baselines(runs);
  const gutters = columns(lines);
  if (!gutters.length) return lines.map(line => finish(line, 0));
  // A line crossing a gutter spans the columns (a title, a wide table); it ends the column band above it.
  const result = [], buckets = gutters.map(() => []).concat([[]]);
  const flush = () => buckets.forEach((bucket, column) => { result.push(...bucket.map(line => finish(line, column))); bucket.length = 0; });
  for (const line of lines) {
    if (line.runs.some(run => gutters.some(([from, to]) => run.along < from && run.end > to))) { flush(); result.push(finish(line, -1)); continue; }
    const pieces = buckets.map(() => []);
    for (const run of line.runs) {
      const middle = (run.along + run.end) / 2;
      let column = gutters.findIndex(([from]) => middle < from);
      if (column < 0) column = gutters.length;
      pieces[column].push(run);
    }
    pieces.forEach((piece, column) => { if (piece.length) buckets[column].push({ ...line, runs: piece }); });
  }
  flush();
  return result;
}

/**
 * Clusters runs on one baseline into lines, top to bottom. Superscripts and subscripts (smaller
 * runs just above or below a baseline, such as footnote markers) join the line they mark.
 */
function baselines(runs) {
  const sorted = [...runs].sort((a, b) => b.perp - a.perp || a.along - b.along);
  const lines = [];
  for (const run of sorted) {
    const line = lines.at(-1);
    if (line && line.perp - run.perp <= 0.4 * Math.min(line.size, run.size)) {
      line.runs.push(run);
      line.size = Math.max(line.size, run.size);
    } else lines.push({ perp: run.perp, size: run.size, runs: [run] });
  }
  // A line of small runs within the height of the line next to it is a raised or lowered mark.
  for (let k = 0; k < lines.length; k++) {
    const line = lines[k];
    const small = Math.max(...line.runs.map(run => run.size));
    for (const other of [lines[k + 1], lines[k - 1]]) {
      // The size of a form field is made up, so only the printed text beside it tells how high the line is.
      const size = Math.max(0, ...(other?.runs ?? []).filter(run => !run.field).map(run => run.size));
      if (small > 0.85 * size) continue;
      const offset = line.perp - other.perp;
      const near = line.runs.every(run => other.runs.some(base => run.along <= base.end + base.size && run.end >= base.along - base.size));
      if (offset < 0.8 * size && offset > -0.45 * size && near) {
        other.runs.push(...line.runs);
        lines.splice(k, 1);
        k--;
        break;
      }
    }
  }
  for (const line of lines) {
    line.runs.sort((a, b) => a.along - b.along);
    // Some producers draw text twice for a bold effect; the second copy adds nothing.
    line.runs = line.runs.filter((run, k, all) => !all.slice(0, k).some(prior => prior.str === run.str && Math.abs(prior.along - run.along) < 0.3 * run.size));
  }
  return lines;
}

/**
 * Finds the gutters of prose columns: bands no line crosses (beyond a few spanning lines) with
 * prose on both sides. Gaps between table columns hold short cells and are not gutters, so table
 * rows stay one line.
 * @returns {[number, number][]} along-axis bands, left to right
 */
function columns(lines) {
  if (lines.length < 8) return [];
  const runs = lines.flatMap(line => line.runs);
  const from = Math.min(...runs.map(run => run.along)), to = Math.max(...runs.map(run => run.end));
  const width = Math.ceil(to - from);
  if (!(width > 0) || width > 20000) return [];
  const cover = new Uint16Array(width + 1);
  for (const line of lines) {
    const marked = new Uint8Array(width + 1);
    for (const run of line.runs) {
      const pad = 0.15 * run.size;
      for (let x = Math.max(0, Math.floor(run.along - pad - from)); x <= Math.min(width, Math.ceil(run.end + pad - from)); x++) marked[x] = 1;
    }
    for (let x = 0; x <= width; x++) cover[x] += marked[x];
  }
  const allowed = Math.max(1, Math.floor(0.08 * lines.length));
  const size = median(runs.map(run => run.size));
  let gutters = [];
  for (let x = 0; x <= width;) {
    if (cover[x] > allowed) { x++; continue; }
    let end = x;
    while (end + 1 <= width && cover[end + 1] <= allowed) end++;
    if (end - x + 1 >= 0.4 * size && x > 0.15 * width && end < 0.85 * width) gutters.push([from + x, from + end + 1]);
    x = end + 1;
  }
  // Every column must hold prose: several lines with a fair number of characters each.
  for (;;) {
    if (!gutters.length || gutters.length > 3) return [];
    const stats = gutters.map(() => ({ lines: 0, chars: 0 })).concat([{ lines: 0, chars: 0 }]);
    for (const line of lines) {
      const seen = new Set();
      for (const run of line.runs) {
        const index = gutters.filter(([start]) => (run.along + run.end) / 2 >= start).length;
        stats[index].chars += run.str.length;
        seen.add(index);
      }
      for (const index of seen) stats[index].lines++;
    }
    const weak = stats.map((stat, index) => ({ index, ok: stat.lines >= 4 && stat.chars / Math.max(1, stat.lines) >= 20, chars: stat.chars }));
    if (weak.every(column => column.ok)) return gutters;
    // Drop the gutter beside the weakest column and check again.
    const worst = weak.filter(column => !column.ok).sort((a, b) => a.chars - b.chars)[0].index;
    gutters = gutters.filter((_, k) => k !== Math.min(worst, gutters.length - 1));
  }
}

/** Joins a line's runs with spaces where the glyphs have a gap. */
function finish(line, column) {
  let text = '', end;
  let chars = 0, bold = 0, cells = 1;
  const unit = line.runs.every(run => run.unit) ? median(line.runs.map(run => run.unit)) : undefined;
  const sizes = new Map();
  for (const run of line.runs) {
    if (unit && end !== undefined) text += ' '.repeat(Math.min(200, Math.max(0, Math.round((run.along - end) / unit))));
    else if (end !== undefined && run.along - end > 0.15 * run.size && !text.endsWith(' ') && !run.str.startsWith(' ')) text += ' ';
    if (end !== undefined && run.along - end > run.size) cells++;
    text += run.str;
    end = Math.max(end ?? -Infinity, run.end);
    const count = run.str.replace(/\s/g, '').length;
    chars += count;
    if (run.bold) bold += count;
    const key = Math.round(run.size * 2) / 2;
    sizes.set(key, (sizes.get(key) ?? 0) + count);
  }
  const size = [...sizes].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0]?.[0] ?? line.size;
  // Spaces at the start of a line of code are drawn text in some files and an offset in others.
  const left = line.runs[0].along + (unit ? unit * (text.length - text.trimStart().length) : 0);
  const table = line.runs.find(run => run.table)?.table;
  // With something else on the line, such as a second table, the line under the headings would not fit them.
  return { text: text.trim() + (line.runs.length === 1 && line.runs[0].rule || ''), perp: line.perp, size, bold: chars > 0 && bold === chars, chars, cells, left, column, unit: table ? undefined : unit, table };
}

const normalize = text => text.toLowerCase().replace(/\d+/g, '#').replace(/\s+/g, ' ').trim();

/**
 * Turns the lines of every page into Markdown text per page: paragraphs, headings, words joined
 * across hyphenated line ends, and running headers and footers kept only on the first page that
 * has them (page numbers on none).
 * @param {ReturnType<typeof pageLines>[]} pages
 * @returns {string[]} page texts
 */
export function documentText(pages) {
  const all = pages.flat();
  const total = all.reduce((sum, line) => sum + line.chars, 0);
  // In a document typed in a fixed-width font throughout the font does not mark code.
  const fixedIsCode = all.reduce((sum, line) => sum + (line.unit ? line.chars : 0), 0) <= FONT_SHARE * total;
  const sizes = new Map();
  let boldChars = 0;
  for (const line of all) {
    if (fixedIsCode && line.unit) continue;
    sizes.set(line.size, (sizes.get(line.size) ?? 0) + line.chars);
    if (line.bold) boldChars += line.chars;
  }
  const body = [...sizes].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 10;
  // Bold lines are headings only where most text is not bold.
  const boldHeadings = boldChars < 0.5 * [...sizes.values()].reduce((sum, chars) => sum + chars, 0);
  const isHeading = line => {
    if (line.table) return false;
    if (fixedIsCode && line.unit) return false;
    const letters = (line.text.match(/\p{L}/gu) ?? []).length;
    if (line.text.length > 150 || letters < 3 || letters < 0.5 * line.text.replace(/\s/g, '').length || /[,;]$/.test(line.text)) return false;
    return line.size >= 1.2 * body || boldHeadings && line.bold && line.size >= 0.95 * body;
  };
  const large = [...new Set(all.filter(line => isHeading(line) && line.size >= 1.2 * body).map(line => line.size))].sort((a, b) => b - a);
  const level = line => line.size >= 1.2 * body ? Math.min(3, large.indexOf(line.size) + 1) : Math.min(4, Math.min(3, large.length) + 1);

  // Paragraphs: a gap clearly larger than the page's usual line spacing, a move back up the page
  // (the next column), or a change of size or heading style starts one.
  const blocks = pages.map(lines => {
    const gaps = [];
    for (let k = 1; k < lines.length; k++) {
      const gap = lines[k - 1].perp - lines[k].perp;
      if (gap > 0 && gap < 3 * lines[k].size && Math.abs(lines[k - 1].size - lines[k].size) < 1) gaps.push(gap);
    }
    const lead = median(gaps) ?? 1.2 * body;
    const gapAt = k => k > 0 && k < lines.length && lines[k].column === lines[k - 1].column ? lines[k - 1].perp - lines[k].perp : undefined;
    // The usual left edge of each column; a first line indented from it starts a paragraph.
    const margins = new Map();
    for (const line of lines) {
      const key = `${line.column}:${Math.round(line.left)}`;
      margins.set(key, (margins.get(key) ?? 0) + 1);
    }
    const margin = column => Number([...margins].filter(([key]) => key.startsWith(`${column}:`)).sort((a, b) => b[1] - a[1])[0]?.[0].split(':')[1]);
    const result = [];
    const codeGaps = lines.map((line, k) => line.unit && lines[k - 1]?.unit ? lines[k - 1].perp - line.perp : 0).filter(gap => gap > 0);
    const codeLead = codeGaps.length ? Math.max(median(codeGaps) * 0.5, Math.min(...codeGaps)) : lead;
    for (const [k, line] of lines.entries()) {
      const prior = lines[k - 1];
      if (fixedIsCode && line.unit) {
        const drop = prior ? prior.perp - line.perp : 0, blank = Math.round(drop / codeLead) - 1, open = result.at(-1);
        // Two blank lines may separate parts of one script; more is another block.
        if (!open?.code || drop <= 0 || blank > 2 || prior.column !== line.column) result.push({ code: [], lines: [] });
        else for (let i = 0; i < blank; i++) result.at(-1).code.push(null);
        result.at(-1).code.push(line);
        continue;
      }
      const heading = isHeading(line);
      const gap = prior ? prior.perp - line.perp : 0;
      // Some layouts justify columns vertically, so line gaps vary; a gap only counts when the
      // gaps around it are regular, not one wide gap next to a narrow one.
      const regular = [gapAt(k - 1), gapAt(k + 1)].every(other => other === undefined || other >= 0.8 * lead);
      // Rows of one table (cells apart on both lines) stay together across a wider gap, such as
      // the space before a totals row.
      const rows = prior && prior.cells >= 3 && line.cells >= 3;
      const wide = gap > 1.3 * lead && regular && !rows;
      // The next column continues the sentence the last one ended in.
      const continues = prior && gap <= 0 && !/[.!?:;]$/.test(prior.text) && /^\p{Ll}/u.test(line.text);
      const indent = prior && line.column === prior.column ? line.left - margin(line.column) : 0;
      const indented = !rows && indent > 0.7 * line.size && indent < 5 * line.size && prior.left - margin(prior.column) < 0.3 * prior.size;
      const breaks = prior?.table !== line.table ? true : line.table ? false : !prior || result.at(-1).code || (gap <= 0 && !continues) || wide || indented || Math.abs(prior.size - line.size) > 0.15 * body
        || heading !== result.at(-1).heading || heading && level(line) !== level(prior);
      if (breaks) result.push({ heading, level: heading ? level(line) : 0, lines: [], table: line.table });
      result.at(-1).lines.push(line.text);
    }
    for (const block of result) {
      if (!block.code) continue;
      const edge = Math.min(...block.code.filter(Boolean).map(line => line.left));
      block.lines = block.code.map(line => line ? ' '.repeat(Math.min(200, Math.round((line.left - edge) / line.unit))) + line.text : '');
    }
    return result;
  });

  // Running headers and footers: a block of up to three lines first or last on a page, the same
  // (digits aside) on many pages.
  const counts = new Map();
  const edges = page => [page[0], page.at(-1)].filter((block, k, list) => block && !block.table && block.lines.length <= 3 && list.indexOf(block) === k);
  if (pages.length >= 3) {
    blocks.forEach(page => {
      const keys = new Set(edges(page).flatMap(block => block.lines.map(normalize)));
      for (const key of keys) counts.set(key, (counts.get(key) ?? 0) + 1);
    });
  }
  const threshold = Math.max(3, Math.ceil(0.4 * pages.length));
  const kept = new Set();
  for (const page of blocks) {
    for (const block of edges(page)) {
      block.lines = block.lines.filter(line => {
        const key = normalize(line);
        if (!key || (counts.get(key) ?? 0) < threshold) return true;
        if (PAGE_NUMBER.test(key) || kept.has(key)) return false;
        kept.add(key);
        return true;
      });
    }
  }

  // Words hyphenated at a line end: joined, unless the document writes them with a hyphen elsewhere.
  const words = new Set(all.flatMap(line => line.text.toLowerCase().match(/[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*/gu) ?? []));
  const keepsHyphen = (left, mark, next) => mark !== '\u00ad'
    // No word is broken between two of the same vowel: Finnish compounds have a hyphen there ("linja-auto").
    && (/^[aeiouyäöå]$/iu.test(next[0]) && left.at(-1).toLowerCase() === next[0]
      || words.has(`${left}-${next}`.toLowerCase()) && !words.has(`${left}${next}`.toLowerCase()));
  for (const page of blocks) {
    for (const block of page) {
      if (block.code) continue;
      if (block.heading) { block.lines = [block.lines.join(' ')]; continue; }
      if (block.table) {
        block.lines = block.lines.map(line => line.replace(/([\p{L}\p{N}]*\p{Ll})([-\u00ad\u2010])\v(\p{Ll}[\p{L}\p{N}]*)/gu, (_, left, mark, next) =>
          left + (keepsHyphen(left, mark, next) ? '-' : '') + next).replaceAll('\v', ' '));
        continue;
      }
      for (let k = 0; k + 1 < block.lines.length; k++) {
        const end = HYPHEN_END.exec(block.lines[k]);
        const next = /^(\p{Ll}[\p{L}\p{N}]*)(\S*)\s*(.*)$/u.exec(block.lines[k + 1]);
        if (!end || !next) continue;
        const left = /[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*(?=[-­‐]$)/u.exec(block.lines[k])[0];
        const hyphenated = keepsHyphen(left, block.lines[k].at(-1), next[1]);
        block.lines[k] = block.lines[k].slice(0, -1) + (hyphenated ? '-' : '') + next[1] + next[2];
        block.lines[k + 1] = next[3];
        if (!next[3]) { block.lines.splice(k + 1, 1); k--; }
      }
    }
  }
  return blocks.map(page => page.filter(block => block.lines.length)
    .map(block => block.code ? codeBlock(block.lines.join('\n')).trim() : block.heading ? `${'#'.repeat(block.level)} ${block.lines.join(' ')}` : block.lines.join('\n')).join('\n\n'));
}

/**
 * Rows of tagged tables as one item each, so that a row stays one line however its cells wrap.
 * @param items text items with marked content @param tree the page's structure tree
 */
export function tableItems(items, tree) {
  const open = [], parts = new Map(), plain = [];
  for (const item of items) {
    if (item.type?.startsWith('beginMarkedContent')) open.push(item.id);
    else if (item.type === 'endMarkedContent') open.pop();
    else { const id = open.findLast(Boolean); plain.push(item); if (id) parts.has(id) ? parts.get(id).push(item) : parts.set(id, [item]); }
  }
  const all = (node, role) => node.role === role ? [node] : (node.children ?? []).flatMap(child => all(child, role));
  const itemsOf = node => node.type === 'content' ? parts.get(node.id) ?? [] : (node.children ?? []).flatMap(itemsOf);
  const gone = new Map();
  // pdf.js gives no space between texts that the file draws apart.
  const apart = ({ transform: a, width, height }, next) => next && (Math.abs(next.transform[5] - a[5]) > height / 2 || Math.abs(next.transform[4] - a[4] - width) > height / 5);
  for (const table of tree ? all(tree, 'Table') : []) {
    const reach = [], lines = all(table, 'TR');
    // A damaged file can claim a cell over millions of columns.
    if (lines.some(row => row.children.some(cell => cell.colSpan > 1000))) continue;
    const rows = lines.map(row => {
      const cells = [];
      // A merged cell leaves an empty one at every further place that it covers.
      const covered = () => { while (reach[cells.length] > 0) { reach[cells.length]--; cells.push({ head: false, items: [] }); } };
      for (const cell of row.children.filter(child => /^T[HD]$/.test(child.role))) {
        covered();
        for (let k = 0; k < (cell.colSpan ?? 1); k++) { reach[cells.length] = (cell.rowSpan ?? 1) - 1; cells.push({ head: cell.role === 'TH', items: k ? [] : itemsOf(cell) }); }
      }
      covered();
      return cells;
    });
    for (const row of rows) for (const cell of row) cell.text = cell.items.map((item, k) => item.str + (item.hasEOL ? '\v' : apart(item, cell.items[k + 1]) ? ' ' : '')).join('').replace(/[^\S\v]+/g, ' ').replace(/ ?\v[\v ]*/g, '\v').trim().replaceAll('|', '\\|');
    // A single row or column needs no table, and a cell with a whole table's text in it is a fault of the program that wrote the tags.
    if (rows.length < 2 || Math.max(...rows.map(row => row.length)) < 2 || rows.some(row => row.some(cell => cell.text.length > 500))) continue;
    // Rows wider than most come from wrong tags or a page laid out as a table: its values would stand under the wrong headings, so it stays as lines.
    const widths = [...Map.groupBy(rows.filter(row => row.length), row => row.length)].sort((a, b) => b[1].length - a[1].length);
    if (widths.some(([width]) => width > widths[0][0])) continue;
    // The fields of a form have no place in the tags, so a table with some in it stays as lines, where each stands beside its words.
    const corner = (pick, at) => rows.flat().flatMap(cell => cell.items).reduce((best, item) => pick(best, item.transform[at]), pick(...[]));
    const [left, low, right, high] = [corner(Math.min, 4), corner(Math.min, 5), corner(Math.max, 4), corner(Math.max, 5)];
    if (plain.some(({ field, transform: [, , , , x, y] = [] }) => field && x > left - 20 && x < right + 20 && y > low - 20 && y < high + 20)) continue;
    for (const [k, row] of rows.entries()) {
      const own = row.flatMap(cell => cell.items).filter(item => item.str.trim());
      if (!own.length) continue;
      const from = Math.min(...own.map(item => item.transform[4])), to = Math.max(...own.map(item => item.transform[4] + item.width)), top = own.reduce((a, b) => b.transform[5] > a.transform[5] ? b : a);
      // Rows of another width than the headings would stand under the wrong ones.
      const head = k === 0 && row.every(cell => cell.head || !cell.text) && rows.every(other => other.length === row.length);
      const str = `| ${row.map(cell => cell.text).join(' | ')} |`;
      for (const item of own) gone.set(item, null);
      gone.set(own[0], { str, transform: [...top.transform.slice(0, 4), from, top.transform[5]], width: to - from, fontName: own[0].fontName, table, rule: head ? `\n|${' --- |'.repeat(row.length)}` : '' });
    }
  }
  return plain.flatMap(item => gone.has(item) ? gone.get(item) ?? [] : item);
}

/**
 * Puts back the soft hyphens that pdf.js leaves out of the text. Some programs write every hyphen and minus sign as one, so "-419" came out as
 * "419" and "60-64" as "6064". The glyphs of the operator list still have them.
 * @param items text items @param operations the page's operator list @param showText pdf.js' number for drawing text
 */
export function withHyphens(items, operations, showText) {
  const clean = letter => letter.normalize('NFKC').replace(/[\s\u00ad]+/g, '');
  const signs = new Map();
  let drawn = '', text = '';
  for (const [k, args] of operations.argsArray.entries()) {
    if (operations.fnArray[k] !== showText) continue;
    const letters = [...args[0].map(glyph => glyph?.width > 0 ? glyph.unicode ?? '' : '').join('')];
    for (const [n, letter] of letters.entries()) {
      drawn += clean(letter);
      if (letter !== '\u00ad') continue;
      const [before, after] = [letters[n - 1], letters[n + 1]];
      const apart = (!before || /\s/.test(before)) && /^\s?$/.test(after ?? '') && letters.join('').trim().length > 1;
      // A sign or a dash belongs to what follows, a hyphen to what it follows. The items around it can be on two lines.
      signs.set(drawn.length, apart ? '- ' : after && !/[\p{L}\p{N}]/u.test(before ?? '') ? '-' : '');
    }
  }
  if (!signs.size) return items;
  const letters = items.map(item => [...item.str ?? '']), places = [];
  for (const [k, list] of letters.entries()) for (const [at, letter] of list.entries()) { for (const _ of clean(letter).split('')) places.push([k, at]); text += clean(letter); }
  // shortcut: a page whose items do not have the drawn text in the drawn order stays as it is, upgrade when a real file has one (none of 267 pages did)
  if (!drawn.startsWith(text)) return items;
  for (const [n, sign] of signs) {
    const before = sign && n < places.length, [k, at] = places[before ? n : n - 1] ?? [];
    if (at !== undefined) letters[k][at] = before ? sign + letters[k][at] : letters[k][at] + '-';
  }
  return items.map((item, k) => item.str ? { ...item, str: letters[k].join('') } : item);
}
