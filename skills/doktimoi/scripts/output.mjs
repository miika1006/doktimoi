// The output pass of search and read: steps that run after selection and the caps, on the text
// that will be printed, and only ever delete or shorten. Selection and every budget check use the
// text before this pass, so the pass never changes which evidence a call shows; it changes how
// that evidence is spelled and drops what the same call already printed.

import { holdsAny, queryTerms } from './select.mjs';

const FENCE = /^\s*(`{3,}|~{3,})/;
const SHORTCODE = /\{\{([<%])\s*(\/?)([\w-]+)((?:[^>%]|>(?!\}\})|%(?!\}\}))*?)\s*[>%]\}\}/g;
const SHORTCODE_ARGUMENT = /(?:([\w-]+)=)?(?:"([^"]*)"|'([^']*)'|([^\s"'=]+))/g;
const HEADING_ID = /^(\s*#{1,6}\s.*?)\s*\{#([\w.:-]+)\}\s*$/;
const EMPTY_ANCHOR = /<a\s+(?:id|name)="[^"]*"\s*(?:\/>|><\/a>)/g;
// Tables up to this many columns print their cells by position under one `columns:` line.
const POSITIONAL_COLUMNS = 5;
// A repeated run is replaced only when it holds at least this many lines with this much text.
const REPEAT_LINES = 3, LONG_LINE = 12;
const ROW = /^row (\d+): (.*)$/;
const CELL = /(\d+)=("(?:[^"\\]|\\.)*")(?: \| |$)/y;

/**
 * Display cleanup of Hugo and HTML markup that keeps every line and every value: heading `{#id}`
 * anchors and empty `<a id>` anchors go, a glossary tooltip shows its text, and other shortcodes
 * keep their name and every argument in brackets. Fenced code stays as it is.
 * @example cleanMarkup('## Setup {#setup}\n{{< feature-state for_k8s_version="v1.32" state="beta" >}}') // '## Setup\n[feature-state for_k8s_version=v1.32 state=beta]'
 */
export function cleanMarkup(text) {
  let fence = null;
  return text.split('\n').map(line => {
    const marker = FENCE.exec(line);
    if (fence) { if (marker && line.trim().startsWith(fence)) fence = null; return line; }
    if (marker) { fence = marker[1]; return line; }
    let clean = outsideLinksAndCode(line.replace(HEADING_ID, '$1'), part => part.replace(SHORTCODE, shortcode));
    const anchors = clean.replace(EMPTY_ANCHOR, '');
    if (anchors !== clean) clean = anchors.trim() ? anchors.replace(/[ \t]+$/, '') : '';
    return clean;
  }).join('\n');
}

/**
 * Reads the explicit Markdown heading ID, keeping its spelling for exact link resolution.
 * @example headingId('## Delivery {#lead-time}') // 'lead-time'
 */
export function headingId(line) {
  return HEADING_ID.exec(line)?.[2];
}

// Inline code spans and Markdown link targets, which keep their shortcodes as written.
const KEPT = /(`+)[^`]*?\1|\]\((?:[^()\n]|\([^()\n]*\))*\)/g;

/** Applies `change` to the parts of a line outside inline code and link targets. */
function outsideLinksAndCode(line, change) {
  let out = '', at = 0;
  for (const match of line.matchAll(KEPT)) {
    out += change(line.slice(at, match.index)) + match[0];
    at = match.index + match[0].length;
  }
  return out + change(line.slice(at));
}

function shortcode(all, kind, close, name, rest) {
  // A ref shortcode is a link target the reader may need to follow; it stays as written.
  if (/^(?:ref|relref)$/.test(name)) return all;
  if (close) return `[/${name}]`;
  if (name === 'glossary_tooltip') return /\btext="([^"]*)"/.exec(rest)?.[1] ?? /\bterm_id="([^"]*)"/.exec(rest)?.[1] ?? all;
  const parts = [...rest.trim().matchAll(SHORTCODE_ARGUMENT)].map(match => {
    const value = match[2] ?? match[3] ?? match[4];
    return value === undefined || value === '' ? '' : match[1] ? `${match[1]}=${value}` : value;
  }).filter(Boolean);
  return parts.length ? `[${name} ${parts.join(' ')}]` : `[${name}]`;
}

/**
 * The cell values of a CSV row or `columns:` line (`1="a" | 2="b"`), as JSON strings, or null
 * when the text is cut or not in that form.
 * @example cells('1="a" | 2="b, c"') // ['"a"', '"b, c"']
 */
export function cells(text) {
  const values = [];
  CELL.lastIndex = 0;
  while (CELL.lastIndex < text.length) {
    const at = CELL.lastIndex;
    const match = CELL.exec(text);
    if (!match || match.index !== at || Number(match[1]) !== values.length + 1) return null;
    try { JSON.parse(match[2]); } catch { return null; }
    values.push(match[2]);
  }
  return values.length ? values : null;
}

/** The decoded, trimmed, lowercased cell values of a CSV row line, or null. */
export function cellValues(line) {
  const row = ROW.exec(line);
  const values = row && cells(row[2]);
  return values && values.map(value => JSON.parse(value).trim().toLowerCase());
}

/** Prints a row or `columns:` line by position when its table has at most POSITIONAL_COLUMNS columns. */
function positional(prefix, body) {
  const values = cells(body);
  return values && values.length <= POSITIONAL_COLUMNS ? `${prefix}${values.join(' | ')}` : null;
}

/** Prints up to five complete CSV cells by position, or returns null for wider or incomplete lines.
 * Include column labels only after row selection so header savings cannot displace a matching record.
 * @example positionalRow('row 2: 1="A" | 2="B"') // 'row 2: "A" | "B"'
 */
export function positionalRow(line, includeColumns = false) {
  if (includeColumns && line.startsWith('columns: ')) return positional('columns: ', line.slice('columns: '.length));
  const row = ROW.exec(line);
  return row && positional(`row ${row[1]}: `, row[2]);
}

/**
 * Creates the state of one call's output pass. `repeats` replaces runs an earlier question of the
 * call printed (multi-question search only).
 */
export function createPass({ repeats = false } = {}) {
  return { repeats, question: 1, terms: [], columns: new Set(), printed: new Map() };
}

/**
 * Sets the question whose output follows: its number for repeat markers, and the query terms of a
 * ranked search, which hide CSV rows holding none of them (null for reads and exact listings).
 */
export function nextQuestion(pass, question, queries) {
  pass.question = question;
  pass.terms = queries ? queryTerms(queries) : [];
}

const isCsv = item => /^csv-lines:/.test(item.location ?? '') && /\.(?:csv|tsv)$/i.test(item.source ?? '');

/**
 * Applies the output pass to one rendered item: `heading` is its breadcrumb line or '', `text`
 * its displayed text (already guarded and compacted), `numbers` the source line of each text line
 * (null where unknown). Returns the heading and text to print.
 */
export function passItem(pass, item, heading, text, numbers) {
  let lines = text.split('\n').map((line, k) => ({ text: line, key: numbers?.[k] != null ? `${item.source}\0${numbers[k]}` : null, name: numbers?.[k] }));
  if (isCsv(item)) ({ heading, lines } = tabular(pass, item, heading, lines));
  if (pass.repeats) lines = repeated(pass, lines, isCsv(item) ? 'rows' : 'lines');
  for (const line of lines) if (line.key && !pass.printed.has(line.key)) pass.printed.set(line.key, pass.question);
  return { heading, text: lines.map(line => line.text).join('\n') };
}

/**
 * CSV display: the `columns:` line (or the file's header row) and the CSV breadcrumb once per
 * file per call, cells by position in tables of at most five columns, and in ranked search the
 * rows without a query term behind a marker naming them, unless a query term names a column or
 * no shown row holds one.
 */
function tabular(pass, item, heading, lines) {
  const seen = pass.columns.has(item.source);
  if (seen) heading = heading.replace(/^(?:CSV|TSV)$/, '');
  const out = [];
  let header = null;
  for (const line of lines) {
    const columns = /^columns: (.*)$/.exec(line.text);
    const row = ROW.exec(line.text);
    if (columns) {
      header = columns[1];
      if (seen) continue;
      out.push({ text: positional('columns: ', columns[1]) ?? line.text });
      continue;
    }
    if (row) {
      if (row[1] === '1') header = row[2];
      out.push({ text: positional(`row ${row[1]}: `, row[2]) ?? line.text, key: `${item.source}\0row ${row[1]}`, row: Number(row[1]) });
      continue;
    }
    out.push({ text: line.text });
  }
  if (header !== null) pass.columns.add(item.source);
  if (!pass.terms.length) return { heading, lines: out };
  const named = header && holdsAny(header.replace(/(?:^|\| )\d+=/g, ' '), pass.terms);
  const holds = line => line.row !== undefined && line.row !== 1 && holdsAny(line.text.replace(/^row \d+: /, '').replace(/(?:^|\| )\d+=/g, ' '), pass.terms);
  const rows = out.filter(line => line.row !== undefined && line.row !== 1);
  if (named || !rows.some(holds)) return { heading, lines: out };
  const kept = [];
  let hidden = [];
  const flush = () => {
    if (!hidden.length) return;
    kept.push({ text: `[… ${hidden.length === 1 ? `row ${hidden[0]}` : `rows ${hidden[0]}-${hidden.at(-1)}`}: no query term]` });
    hidden = [];
  };
  for (const line of out) {
    if (line.row === undefined || line.row === 1 || holds(line)) { flush(); kept.push(line); continue; }
    if (hidden.length && line.row !== hidden.at(-1) + 1) flush();
    hidden.push(line.row);
  }
  flush();
  return { heading, lines: kept };
}

/**
 * Replaces each run of lines that one earlier question of this call already printed, at least
 * REPEAT_LINES of them with text, by a marker naming the source lines or rows and that question.
 * Only source lines join a run: `columns:` lines, markers and notes are always printed.
 */
function repeated(pass, lines, unit) {
  const out = [];
  let run = [];
  const close = () => {
    const long = run.filter(line => line.text.replace(/\s/g, '').length >= LONG_LINE).length;
    if (long >= REPEAT_LINES) {
      const names = run.map(line => line.row ?? line.name);
      const span = names[0] === names.at(-1) ? `${names[0]}` : `${names[0]}-${names.at(-1)}`;
      out.push({ text: `[… ${unit} ${span}: see Q${pass.printed.get(run[0].key)}]` });
    } else out.push(...run);
    run = [];
  };
  for (const line of lines) {
    const earlier = line.key && pass.printed.get(line.key);
    if (earlier && earlier !== pass.question && (!run.length || pass.printed.get(run[0].key) === earlier)) { run.push(line); continue; }
    close();
    if (earlier && earlier !== pass.question) run.push(line);
    else out.push(line);
  }
  close();
  return out;
}
