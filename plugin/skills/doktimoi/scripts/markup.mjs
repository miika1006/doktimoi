import { OVERSIZED, cutCode } from './code.mjs';
import { utf8 } from './extraction.mjs';

// Line markup is indexed as its own source text: every chunk is an exact slice of the source cut
// at the format's section titles, so `lines:` citations and reads return the original lines.
const LIMIT = 2400;

/**
 * Groups line blocks into chunks of about 2400 characters and flushes before each section title,
 * as chunkMarkdown does; a title directly followed by another title stays with it.
 * @param {string} text the source text the line numbers refer to
 * @param {string} source the source path
 * @param {Array<{ start: number, end: number, depth?: number, title?: string }>} blocks ascending,
 *   1-based inclusive line ranges; a block with `depth` is a section title (1 = top level)
 * @param {{ location?: string, heading?: string | ((blocks: object[]) => string), split?: boolean, titles?: string[] }} [options]
 *   `heading` replaces the title path (a function receives the chunk's blocks); `split` cuts blocks
 *   longer than the limit between lines, for text without paragraph breaks such as quoted mail;
 *   `titles` is the open title path, updated in place, for text that continues a section
 * @example chunkBlocks('Title\n=====\n\nText', 'a.rst', [{ start: 1, end: 2, depth: 1, title: 'Title' }, { start: 4, end: 4 }])
 *   // [{ source: 'a.rst', location: 'lines:1-4', heading: 'Title', text: 'Title\n=====\n\nText' }]
 */
export function chunkBlocks(text, source, blocks, { location = 'lines', heading, split = false, titles = [] } = {}) {
  const starts = [0];
  for (let i = text.indexOf('\n'); i !== -1; i = text.indexOf('\n', i + 1)) starts.push(i + 1);
  const from = line => starts[line - 1];
  const to = line => {
    const end = line < starts.length ? starts[line] - 1 : text.length;
    return text[end - 1] === '\r' ? end - 1 : end;
  };
  const sizeOf = block => to(block.end) - from(block.start);
  const pieces = [];
  for (const block of blocks) {
    if (!split && !block.depth && sizeOf(block) > OVERSIZED) {
      const lines = text.slice(from(block.start), to(block.end)).split('\n');
      pieces.push(...cutCode(lines).map(({ start, end }) => ({ start: block.start + start, end: block.start + end })));
      continue;
    }
    if (!split || block.depth || sizeOf(block) <= LIMIT) { pieces.push(block); continue; }
    let start = block.start;
    for (let line = block.start; line <= block.end; line++) {
      if (line > start && to(line) - from(start) > LIMIT) { pieces.push({ start, end: line - 1 }); start = line; }
    }
    pieces.push({ start, end: block.end });
  }
  const chunks = [];
  let pending = [], length = 0;
  function flush() {
    if (!pending.length) return;
    const first = pending[0].start, last = pending.at(-1).end;
    chunks.push({ source, location: `${location}:${first}-${last}`,
      heading: typeof heading === 'function' ? heading(pending) : heading ?? titles.filter(Boolean).join(' > '),
      text: text.slice(from(first), to(last)) });
    pending = [];
    length = 0;
  }
  for (const block of pieces) {
    if (block.depth) {
      if (pending.some(item => !item.depth)) flush();
      titles.length = block.depth;
      titles[block.depth - 1] = block.title;
    }
    const size = sizeOf(block);
    if (length + size > LIMIT && pending.some(item => !item.depth)) flush();
    pending.push(block);
    length += size;
  }
  flush();
  return chunks;
}

/** Splits lines into blocks: runs of non-blank lines, delimited blocks spanning blank lines, and section titles. */
export function scanBlocks(lines, { title = () => null, fence = () => -1, attached = () => false } = {}) {
  const blocks = [];
  let open = -1, blockStart = true;
  const close = end => { if (open >= 0) blocks.push({ start: open + 1, end }); open = -1; };
  for (let i = 0; i < lines.length;) {
    if (!lines[i].trim()) { close(i); blockStart = true; i++; continue; }
    // Block attributes and anchors directly above a title belong to that title's chunk.
    const lead = open >= 0 && attached(lines.slice(open, i));
    const found = title(i, blockStart || lead);
    if (found) {
      const start = lead ? open : i;
      if (lead) open = -1; else close(i);
      blocks.push({ start: start + 1, end: i + found.lines, depth: found.depth, title: found.title });
      i += found.lines;
      blockStart = true;
      continue;
    }
    if (open < 0) open = i;
    const end = fence(i);
    i = end >= 0 ? end + 1 : i + 1;
    blockStart = false;
  }
  close(lines.length);
  return blocks;
}

// reStructuredText adornments are any repeated 7-bit punctuation character.
const ADORNMENT = /^([!-/:-@[-`{-~])\1*[ \t]*$/;
// docutils reads these line starts as lists, fields, options, doctests, line blocks, tables or markup, never as titles.
const RST_CONSTRUCT = /^(?:[-+*•‣⁃](?:[ \t]|$)|:[^:\s][^:]*:(?:[ \t]|$)|--?\w|>>>(?:[ \t]|$)|\|(?:[ \t]|$)|\+-[-+]+-\+|\.\.(?:[ \t]|$)|__(?:[ \t]|$))/;
const WIDE = /[ᄀ-ᅟ⺀-〾ぁ-㏿㐀-䶿一-鿿ꀀ-꓏가-힣豈-﫿︰-﹏＀-｠￠-￦\u{20000}-\u{3FFFD}]/u;
const width = text => [...text].reduce((sum, char) => sum + (/\p{Mn}/u.test(char) ? 0 : WIDE.test(char) ? 2 : 1), 0);
const indent = line => /^[ \t]*/.exec(line)[0].replace(/\t/g, '        ').length;

/**
 * Section titles as docutils reads them: a column-0 text line with an underline, or a possibly
 * inset title between an identical overline and underline, starting a paragraph. A short
 * adornment (under 4 characters) only counts when it covers the title. Levels follow the order
 * in which adornment styles first appear, an overlined style differing from the plain one.
 */
function rst(lines) {
  const styles = [];
  const depth = style => (styles.includes(style) ? styles : styles.push(style) && styles).indexOf(style) + 1;
  return {
    title(i, blockStart) {
      if (!blockStart) return null;
      const line = lines[i].trimEnd(), next = lines[i + 1]?.trimEnd() ?? '';
      if (ADORNMENT.test(line) && line !== '::') {
        const under = lines[i + 2]?.trimEnd() ?? '';
        if (!next.trim() || ADORNMENT.test(next) || under !== line) return null;
        if (width(next) > line.length && line.length < 4) return null;
        return { lines: 3, depth: depth(line[0] + line[0]), title: next.trim() };
      }
      if (/^\s/.test(line) || RST_CONSTRUCT.test(line) || !ADORNMENT.test(next) || next === '::') return null;
      if (width(line) > next.length && next.length < 4) return null;
      return { lines: 2, depth: depth(next[0]), title: line };
    },
    // A paragraph or directive ending in `::` owns the indented block after it, blank lines included.
    fence(i) {
      if (!/::[ \t]*$/.test(lines[i])) return -1;
      const base = indent(lines[i]);
      let last = -1;
      for (let j = i + 1; j < lines.length; j++) {
        if (!lines[j].trim()) continue;
        if (indent(lines[j]) <= base) break;
        last = j;
      }
      return last;
    },
    include: /^[ \t]*\.\.[ \t]+include::[ \t]*([^\r\n]+)/gm,
    warning: 'RST/AsciiDoc: indexed as source text; includes, substitutions and directives are not evaluated.',
  };
}

const ADOC_ATX = /^(={1,6}|#{1,6})[ \t]+(\S.*)$/;
const ADOC_SETEXT = { '=': 1, '-': 2, '~': 3, '^': 4, '+': 5 };
const ADOC_FENCE = /^(?:-{4,}|\.{4,}|={4,}|\*{4,}|_{4,}|\+{4,}|\/{4,}|--|`{3}.*|[|,:!]={3,})[ \t]*$/;

/** Drops spaces and tabs from the end in linear time, which a pattern ending in `[ \t]*$` does not. */
function trimBlanks(text) {
  let end = text.length;
  while (end && (text[end - 1] === ' ' || text[end - 1] === '\t')) end--;
  return text.slice(0, end);
}

/**
 * Drops a repeated title marker after a blank, as in the symmetric `== Title ==`.
 * @example withoutClosingMarker('Title ==', '==') // 'Title'
 */
function withoutClosingMarker(title, marker) {
  const rest = title.endsWith(marker) ? title.slice(0, -marker.length) : '';
  return trimBlanks(rest) === rest ? title : trimBlanks(rest);
}

/**
 * AsciiDoc titles as Asciidoctor reads them: `=`/`#` markers (one marker is the document title)
 * or a two-line title whose underline of = - ~ ^ + is within one character of its length, at the
 * start of a block. Delimited blocks run to the identical closing line and may hold blank lines.
 */
function adoc(lines) {
  return {
    title(i, blockStart) {
      if (!blockStart) return null;
      const atx = ADOC_ATX.exec(lines[i]);
      if (atx) return { lines: 1, depth: atx[1].length, title: withoutClosingMarker(trimBlanks(atx[2]), atx[1]) };
      const line = lines[i].trimEnd(), next = lines[i + 1]?.trimEnd() ?? '';
      const level = ADOC_SETEXT[next[0]];
      if (!level || next.length < 2 || [...next].some(char => char !== next[0]) || !/[\p{L}\p{N}]/u.test(line) ||
        /^[.[/|:*\-+=<>#\s]/.test(line) || Math.abs([...line].length - next.length) > 1) return null;
      return { lines: 2, depth: level, title: line };
    },
    fence(i) {
      const line = lines[i].trimEnd();
      if (!ADOC_FENCE.test(line)) return -1;
      const close = line.startsWith('```') ? '```' : line;
      for (let j = i + 1; j < lines.length; j++) if (lines[j].trimEnd() === close) return j;
      return -1;
    },
    attached: above => above.every(line => /^\[.*\][ \t]*$/.test(line) || /^\/\/(?!\/)/.test(line)),
    include: /^include::([^\r\n[]+)/gm,
    warning: 'RST/AsciiDoc: indexed as source text; includes, substitutions and directives are not evaluated.',
  };
}

const TEX_DEPTH = { title: 1, part: 2, chapter: 3, section: 4, subsection: 5, subsubsection: 6, paragraph: 7, subparagraph: 8 };
const TEX_TITLE = /^[ \t]*\\(title|part|chapter|section|subsection|subsubsection|paragraph|subparagraph)\*?[ \t]*(?:\[[^\]\n]*\][ \t]*)?\{/;
const TEX_BLOCK = /^[ \t]*\\begin\{((?:verbatim|Verbatim|lstlisting|minted|comment|alltt|tabular|tabularx|longtable|table|figure|equation|align|alignat|gather|multline|eqnarray|displaymath|tikzpicture|algorithm|algorithmic)\*?)\}/;
const texText = text => text.replace(/\\(?:[a-zA-Z@]+\*?|.)/g, command => /^\\[a-zA-Z@]/.test(command)
  ? ({ '\\LaTeX': 'LaTeX', '\\TeX': 'TeX' }[command] ?? '') : command === '\\\\' ? ' ' : command.slice(1))
  .replace(/[{}]/g, '').replace(/~/g, ' ').replace(/\s+/g, ' ').trim();

/**
 * LaTeX sectioning commands (`\title` above `\part` down to `\subparagraph`) at a line start, the
 * braced title possibly continuing over a few lines. Verbatim, table, figure and math
 * environments stay whole and hide the commands inside them.
 */
function tex(lines) {
  return {
    title(i) {
      const match = TEX_TITLE.exec(lines[i]);
      if (!match) return null;
      let depth = 1, title = '';
      for (let j = i, k = match[0].length; j < lines.length && j < i + 8; j++, k = 0) {
        for (; k < lines[j].length; k++) {
          const char = lines[j][k];
          if (char === '\\') { title += char + (lines[j][k + 1] ?? ''); k++; continue; }
          if (char === '{') depth++;
          else if (char === '}' && --depth === 0) return { lines: j - i + 1, depth: TEX_DEPTH[match[1]], title: texText(title) };
          title += char;
        }
        title += ' ';
      }
      // An unbalanced title keeps the rest of its first line.
      return { lines: 1, depth: TEX_DEPTH[match[1]], title: texText(lines[i].slice(match[0].length)) };
    },
    fence(i) {
      const match = TEX_BLOCK.exec(lines[i]);
      const end = match && `\\end{${match[1]}}`;
      if (!match || lines[i].includes(end)) return -1;
      for (let j = i + 1; j < lines.length; j++) if (lines[j].includes(end)) return j;
      return -1;
    },
    include: /^[^%\n]*?\\(?:input|include|subfile)(?![a-zA-Z])[ \t]*\{([^}\n]+)\}|^[^%\n]*?\\(?:sub)?import\*?[ \t]*\{([^}\n]*)\}[ \t]*\{([^}\n]+)\}/gm,
    warning: 'LaTeX: indexed as source text; macros, includes, math and figures are not evaluated.',
  };
}

/**
 * Org headlines are stars at column 0 followed by a space, recognized everywhere (Org escapes
 * them inside blocks with a comma); `#+TITLE` heads the document. Trailing tags are dropped from
 * titles. `#+BEGIN_x` blocks run to `#+END_x` unless a headline comes first.
 */
function org(lines) {
  return {
    title(i) {
      const headline = /^(\*+)[ \t]+(.*)$/.exec(lines[i]);
      if (headline) return { lines: 1, depth: headline[1].length + 1, title: trimBlanks(headline[2]).replace(/(?:^|(?<![ \t])[ \t]+):[\w@#%:]+:$/, '') };
      const title = trimBlanks(/^[ \t]*#\+title:[ \t]*(.*)$/i.exec(lines[i])?.[1] ?? '');
      return title ? { lines: 1, depth: 1, title } : null;
    },
    fence(i) {
      const name = /^[ \t]*#\+begin_(\S+)/i.exec(lines[i])?.[1].toLowerCase();
      if (!name) return -1;
      for (let j = i + 1; j < lines.length; j++) {
        if (/^\*+[ \t]/.test(lines[j])) return -1;
        if (lines[j].trim().toLowerCase().startsWith(`#+end_${name}`)) return j;
      }
      return -1;
    },
    include: /^[ \t]*#\+include:[ \t]*([^\r\n]+)/gim,
    warning: 'Org: indexed as source text; includes, macros and code blocks are not evaluated.',
  };
}

/** MediaWiki headings `== Title ==` take the smaller marker count; tables, preformatted text and comments stay whole. */
function wiki(lines) {
  return {
    title(i) {
      // Both runs of = are matched whole, or a long one would be tried at every length.
      const match = /^(=+)(?!=)(.+?)(?<!=)(=+)[ \t]*$/.exec(lines[i]);
      if (!match) return null;
      const level = Math.min(match[1].length, match[3].length, 6);
      const title = (match[1].slice(level) + match[2] + match[3].slice(level)).trim();
      return /[^=\s]/.test(title) ? { lines: 1, depth: level, title } : null;
    },
    fence(i) {
      if (/^[ \t]*\{\|/.test(lines[i])) {
        for (let j = i, depth = 0; j < lines.length; j++) {
          if (/^[ \t]*\{\|/.test(lines[j])) depth++;
          else if (/^[ \t]*\|\}/.test(lines[j]) && --depth === 0) return j;
        }
        return -1;
      }
      const tag = /<(pre|syntaxhighlight|source|nowiki|math|poem|!--)(?:[\s>]|$)/i.exec(lines[i])?.[1].toLowerCase();
      const end = tag === '!--' ? '-->' : tag && `</${tag}>`;
      if (!end || lines[i].toLowerCase().lastIndexOf(end) > lines[i].toLowerCase().indexOf(`<${tag}`)) return -1;
      for (let j = i + 1; j < lines.length; j++) if (lines[j].toLowerCase().includes(end)) return j;
      return -1;
    },
    warning: 'MediaWiki: indexed as source text; templates, transclusions and parser functions are not evaluated.',
  };
}

const TEXTILE_ATTRIBUTES = String.raw`(?:\([^)\n]*\)|\{[^}\n]*\}|\[[^\]\n]*\]|[<>=~]+)*`;
const TEXTILE_BLOCK = new RegExp(String.raw`^(?:h[1-6]|p|bq|bc|pre|notextile|fn\d+|###|clear)${TEXTILE_ATTRIBUTES}\.\.?(?:[ \t]|$)`);

/** Textile `h1.`–`h6.` block signatures; an extended `bc..` style block runs until the next block signature. */
function textile(lines) {
  return {
    title(i, blockStart) {
      const match = blockStart && new RegExp(String.raw`^h([1-6])${TEXTILE_ATTRIBUTES}\.[ \t]+(.*?)[ \t]*$`).exec(lines[i]);
      return match ? { lines: 1, depth: Number(match[1]), title: match[2] } : null;
    },
    fence(i) {
      if (!new RegExp(String.raw`^(?:bc|pre|bq|notextile|p)${TEXTILE_ATTRIBUTES}\.\.(?:[ \t]|$)`).test(lines[i])) return -1;
      let last = i;
      for (let j = i + 1; j < lines.length; j++) {
        if (!lines[j].trim()) continue;
        if (!lines[j - 1].trim() && TEXTILE_BLOCK.test(lines[j])) break;
        last = j;
      }
      return last;
    },
    warning: 'Textile: indexed as source text; inline markup and footnotes are not rendered.',
  };
}

// A line that opens a block of its own: `{`, or a name or addresses before it. Directives inside a block are indented.
const CADDY_BLOCK = /^(?:([^#\s].*?)[ \t]+)?\{[ \t]*(?:#.*)?$/;

/** The sites, snippets and global options of a Caddyfile; comments and further addresses right above a block belong to it. */
function caddy(lines) {
  return {
    title(i) {
      const match = CADDY_BLOCK.exec(lines[i]);
      if (!match) return null;
      let first = i;
      while (/^[^#\s].*,[ \t]*$/.test(lines[first - 1] ?? '')) first--;
      return { lines: 1, depth: 1, title: [...lines.slice(first, i).map(line => line.trim()), match[1]].filter(Boolean).join(' ') || 'Global options' };
    },
    attached: lead => lead.every(line => /^#|^\S.*,[ \t]*$/.test(line)),
    warning: 'Caddyfile: indexed as source text; imports, snippets and placeholders are not resolved.',
  };
}

const dialects = { rst, adoc, tex, org, wiki, textile, caddy };
export const markupFormats = new Map([['.rst', 'rst'], ['.adoc', 'adoc'], ['.asciidoc', 'adoc'], ['.tex', 'tex'], ['.latex', 'tex'],
  ['.org', 'org'], ['.wiki', 'wiki'], ['.mediawiki', 'wiki'], ['.textile', 'textile'], ['.caddyfile', 'caddy']]);

/** Converts reStructuredText, AsciiDoc, LaTeX, Org, MediaWiki, Textile or Caddyfile source to chunks headed by its section titles. */
export function markup(source, buffer, kind) {
  const text = utf8(buffer);
  const lines = text.split('\n').map(line => line.replace(/\r$/, ''));
  const dialect = dialects[kind](lines);
  const chunks = chunkBlocks(text, source, scanBlocks(lines, dialect));
  const includes = dialect.include ? Array.from(text.matchAll(dialect.include), match => match.slice(1).filter(Boolean).join('/').trim()) : [];
  const warnings = [dialect.warning];
  if (includes.length) warnings.push(`Unextracted include: ${includes[0].slice(0, 160)}${includes.length > 1 ? ` (+${includes.length - 1} more)` : ''}`);
  return { chunks, warnings, ...(includes.length && { unextracted: true }) };
}
