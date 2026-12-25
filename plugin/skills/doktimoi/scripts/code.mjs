// Code, scripts and configuration inside documents. Their line breaks and indentation carry meaning, so office
// formats, which store code as ordinary paragraphs in a fixed-width font, are read as code blocks.

// Fixed-width fonts by name; a style named for code counts too.
const FIXED = /\b(?:mono(?:space(?:d)?)?|courier|consolas|menlo|monaco|inconsolata|lucida console|lucida sans typewriter|andale mono|fira code|jetbrains|cascadia|hack|source code|terminal|letter gothic|ocr)\b|\bmono\b|mono$/i;
const CODE_STYLE = /(?:^|[\s_-])(?:source[\s_-]*code|code(?:[\s_-]*(?:block|box|example|snippet|listing))?|preformatted(?:[\s_-]*text)?|html[\s_-]*preformatted|verbatim|listing|programlisting|koodi)(?:$|[\s_-])/i;

/** Above this share of a document's text in a fixed-width font, the document is typed in it; a guide can be mostly code. */
export const FONT_SHARE = 0.9;

/** Tells whether a font name is one of the usual fixed-width fonts. */
export const fixedFont = name => FIXED.test(name ?? '');
/** Tells whether a paragraph style is meant for code, by its name. LibreOffice writes `Preformatted_20_Text`. */
export const codeStyle = name => CODE_STYLE.test((name ?? '').replace(/_20_/g, ' '));

/**
 * Wraps code in a Markdown fence longer than any run of backticks in it.
 * @example codeBlock('a:\n  b: 1\n') // '\n\n```\na:\n  b: 1\n```\n\n'
 */
export function codeBlock(code) {
  const fence = '`'.repeat(Math.max(3, ...Array.from(code.matchAll(/`+/g), match => match[0].length + 1)));
  return `\n\n${fence}\n${code.replace(/\s+$/, '')}\n${fence}\n\n`;
}

/**
 * Marks the paragraphs of a Mammoth document that are code: their style is named for it, or all their text is in a
 * fixed-width font. A single such line between ordinary paragraphs is code as well (`npm run build`). An empty
 * paragraph between two of them is a blank line of the same code. A document typed in such a font throughout is
 * not code: there the font says nothing.
 */
export function codeParagraphs(node, byFont = codeByFont(node)) {
  if (!node.children) return node;
  const children = node.children.map(child => codeParagraphs(child, byFont));
  const code = children.map(child => child.type === 'paragraph' && !child.numbering && isCode(child, byFont));
  const empty = child => child?.type === 'paragraph' && !runs(child).some(run => text(run).trim());
  for (let i = 1; i < children.length - 1; i++) {
    if (!empty(children[i]) || !code[i - 1]) continue;
    let next = i;
    while (empty(children[next])) next++;
    if (code[next]) code[i] = true;
  }
  return { ...node, children: children.map((child, i) => code[i] ? { ...child, styleId: null, styleName: 'doktimoi code', children: [{ type: 'run', children: [{ type: 'text', value: text(child) || ' ' }] }] } : child) };
}

/** Tells whether the fixed-width font sets text apart, which needs text in another one. */
function codeByFont(document) {
  let all = 0, fixed = 0;
  for (const run of runs(document)) {
    const { length } = text(run);
    all += length;
    if (fixedFont(run.font)) fixed += length;
  }
  return fixed <= FONT_SHARE * all;
}

const runs = node => node.type === 'run' ? [node] : (node.children ?? []).flatMap(runs);

function isCode(paragraph, byFont) {
  if (/^heading|^title/i.test(paragraph.styleName ?? '')) return false;
  const written = runs(paragraph).filter(run => text(run).trim());
  // A picture or a note in the paragraph would be lost with its formatting.
  if (!written.length || holds(paragraph, node => ['image', 'noteReference', 'commentReference', 'checkbox'].includes(node.type))) return false;
  return codeStyle(paragraph.styleName) || byFont && written.every(run => fixedFont(run.font) || codeStyle(run.styleName));
}

const holds = (node, test) => test(node) || (node.children ?? []).some(child => holds(child, test));

/** The text of a Mammoth element with its line breaks and tabs. */
function text(node) {
  if (node.type === 'text') return node.value;
  if (node.type === 'tab') return '\t';
  if (node.type === 'break') return '\n';
  return (node.children ?? []).map(text).join('');
}

/** A block this long holds the words of almost any question, so whole it would outrank the passage that answers. */
export const OVERSIZED = 4800;
const PART = 2400;
const COMMENT = /^\s*(?:#|\/\/|--|\/?\*|<!--)/;

/** Heads the later parts of a long block, which start in the middle of it. */
export const continued = heading => `${heading ? `${heading} ` : ''}(continued)`;
/** Tells by its heading whether a chunk starts in the middle of code, where a line with `#` is a comment. */
export const isContinued = heading => /(?:^| )\(continued\)$/.test(heading ?? '');

/**
 * Cuts a long block to parts of up to about 2400 characters, before a line that starts something of its own: the
 * least indented one in the second half of a part, such as the next service of a YAML file or the next function.
 * @param {string[]} lines
 * @returns {{ start: number, end: number }[]} line indexes
 * @example cutCode(['a:', '  x: 1', 'b:', '  y: 2'], 14) // [{ start: 0, end: 1 }, { start: 2, end: 3 }]
 */
export function cutCode(lines, limit = PART) {
  const parts = [], indent = line => /^\s*[}\])]/.test(line) || !line.trim() ? Infinity : /^\s*/.exec(line)[0].length;
  for (let start = 0; start < lines.length;) {
    let end = start, size = lines[start].length + 1, cut;
    while (end + 1 < lines.length && size + lines[end + 1].length < limit) {
      end++;
      size += lines[end].length + 1;
      if (size - lines[end].length - 1 >= limit / 2 && (cut === undefined || indent(lines[end]) <= indent(lines[cut]))) cut = end;
    }
    // The line after the last that fits may be the best border of all.
    if (end + 1 < lines.length && !(cut !== undefined && indent(lines[cut]) < indent(lines[end + 1]))) cut = end + 1;
    if (end + 1 >= lines.length) cut = lines.length;
    // Comments right above the border belong to what follows.
    else {
      let above = cut;
      while (above > start + 1 && COMMENT.test(lines[above - 1])) above--;
      // A longer run of them is a text of its own and may be cut anywhere.
      if (cut - above <= 10 && above > start + 1) cut = above;
    }
    parts.push({ start, end: cut - 1 });
    start = cut;
  }
  return parts;
}
