import { elements, xml } from './office.mjs';
import { openZip, resolvePart } from './archive.mjs';
import { listLabel } from './html.mjs';
import { NO_TEXT, UNREADABLE_IMAGE, tableCell, unreadableImage } from './extraction.mjs';
import { FONT_SHARE, codeBlock, codeStyle, fixedFont } from './code.mjs';

// Characters that repeated table cells and rows may add to a document, whose archive stores each of them once.
const MAX_REPEATED = 1_000_000;
const RASTER = /\.(?:png|jpe?g|gif|bmp|webp)$/i;
// Generated tables of contents and indexes repeat headings; deleted tracked changes, comments and forms are not document text.
const SKIPPED = new Set(['tracked-changes', 'table-of-content', 'alphabetical-index', 'illustration-index', 'table-index', 'object-index',
  'user-index', 'bibliography', 'sequence-decls', 'variable-decls', 'user-field-decls', 'dde-connection-decls', 'forms', 'annotation',
  'annotation-end', 'page-thumbnail', 'page-number', 'page-count', 'number']);
const attribute = (node, name) => Array.from(node?.attributes ?? []).find(a => a.localName === name)?.value;
const children = node => Array.from(node?.childNodes ?? []).filter(child => child.nodeType === 1);
const integer = (value, fallback) => Number.isSafeInteger(Number(value)) && value !== undefined && value !== '' ? Number(value) : fallback;
const hidden = node => { for (let p = node.parentNode; p; p = p.parentNode) if (SKIPPED.has(p.localName)) return true; return false; };

/** Opens an OpenDocument package and parses its content.xml; a password-protected document fails clearly. */
async function open(buffer) {
  const pkg = await openZip(buffer, 'OpenDocument');
  if (!pkg.has('content.xml')) throw new Error('Invalid OpenDocument: content.xml is missing');
  if (pkg.has('META-INF/manifest.xml')) {
    const manifest = xml((await pkg.read('META-INF/manifest.xml')).toString('utf8'));
    if (elements(manifest, 'file-entry').some(entry => attribute(entry, 'full-path') === 'content.xml' && elements(entry, 'encryption-data').length)) {
      throw new Error('Invalid OpenDocument: the document is password-protected');
    }
  }
  const content = xml((await pkg.read('content.xml')).toString('utf8'));
  const styles = pkg.has('styles.xml') ? xml((await pkg.read('styles.xml')).toString('utf8')) : null;
  return { pkg, content, styles };
}

/**
 * OCRs each image frame in document order, preferring a frame's raster image to its vector
 * variant, and returns the results by frame. An image that cannot be read (EMF, WMF, SVM, TIFF,
 * missing or corrupt) is noted in `report.skippedImages` and costs the document only that image.
 */
async function recognize(pkg, frames, extraction, report, locate) {
  const results = new Map();
  for (const [index, frame] of frames.entries()) {
    const images = children(frame).filter(child => child.localName === 'image');
    const image = images.find(item => RASTER.test(attribute(item, 'href') ?? '')) ?? images[0];
    const href = attribute(image, 'href');
    const location = locate(frame, index);
    if (href && /^[a-z][a-z\d+.-]*:/i.test(href)) {
      report.warnings.push(`External image not fetched: ${location} (${href.slice(0, 120)})`);
      results.set(frame, { external: true, location });
      continue;
    }
    let result;
    try {
      const binary = children(image).find(child => child.localName === 'binary-data');
      const part = href && resolvePart('', href);
      if (!binary && !part) throw unreadableImage('the image has no data');
      if (!binary && !pkg.has(part)) throw unreadableImage('the image part is missing');
      result = await extraction.ocr(binary ? Buffer.from(binary.textContent.replace(/\s+/g, ''), 'base64') : await pkg.read(part));
    } catch (error) {
      if (error.code !== UNREADABLE_IMAGE) throw error;
      report.skippedImages.push(`Image not extracted: ${location}${href ? ` (${href.slice(0, 120)})` : ''}; ${error.message}.`);
      results.set(frame, { skipped: true, location });
      continue;
    }
    results.set(frame, { ...result, location });
    report.warnings.push(result.unavailable ? `Image OCR unavailable: ${location}; ${result.unavailable}.` : result.disabled ? `Image OCR disabled: ${location}`
      : `Image OCR may misread text or miss ticks in boxes: ${location}; inspect visuals for critical facts.`);
  }
  return results;
}

const imageFrames = scope => elements(scope, 'frame').filter(frame => !hidden(frame) && children(frame).some(child => child.localName === 'image'));
const segments = (results, heading) => [...results.values()].filter(result => !result.skipped && !result.external).map(result => ({
  location: `${result.location}:ocr-lines`, heading: `${heading(result)} OCR (confidence ${Math.round(result.confidence ?? 0)})`,
  text: result.text || NO_TEXT, visual: result.visual, regions: result.regions, confidence: result.confidence }));

/** Reads a numbering level: its format, prefix, suffix, shown parent levels, LibreOffice's label pattern and start; bullets have none. */
function numbering(level) {
  const format = attribute(level, 'num-format');
  if (!level.localName.endsWith('-style-number') && level.localName !== 'outline-level-style' || !format) return null;
  return { format, prefix: attribute(level, 'num-prefix') ?? '', suffix: attribute(level, 'num-suffix') ?? '', display: integer(attribute(level, 'display-levels'), 1),
    pattern: attribute(level, 'num-list-format'), start: integer(attribute(level, 'start-value'), 1) };
}

/** Tells for a paragraph whether it is code: by the name of its style or by a fixed-width font in all its text. */
function codeTest(content, ...docs) {
  const styles = new Map();
  for (const doc of docs.filter(Boolean)) for (const style of elements(doc, 'style')) {
    const properties = children(style).find(child => child.localName === 'text-properties');
    styles.set(attribute(style, 'name'), { parent: attribute(style, 'parent-style-name'), font: attribute(properties, 'font-name') ?? attribute(properties, 'font-family') });
  }
  /** What the style or the nearest of its parents that sets a font says: true, false or undefined. */
  const fixed = name => {
    for (let depth = 0; name && depth < 8; depth++) {
      if (codeStyle(name)) return 'style';
      const style = styles.get(name);
      if (style?.font) return fixedFont(style.font) ? 'font' : false;
      name = style?.parent;
    }
  };
  /** The parts of a paragraph with text, each with what its styles say. */
  const parts = (node, inherited) => Array.from(node.childNodes ?? []).flatMap(child => child.nodeType === 3 ? child.data.trim() ? [{ length: child.data.length, kind: inherited }] : []
    : child.nodeType === 1 && !SKIPPED.has(child.localName) ? parts(child, fixed(attribute(child, 'style-name')) ?? inherited) : []);
  const paragraphParts = node => parts(node, fixed(attribute(node, 'style-name')));
  let all = 0, inFont = 0;
  for (const paragraph of elements(content, 'p')) for (const { length, kind } of paragraphParts(paragraph)) { all += length; if (kind === 'font') inFont += length; }
  const byFont = inFont <= FONT_SHARE * all;
  return node => {
    if (node?.localName !== 'p' || elements(node, 'note').length || elements(node, 'frame').length) return false;
    const found = paragraphParts(node);
    return found.length > 0 && found.every(({ kind }) => kind === 'style' || byFont && kind === 'font');
  };
}

/** Collects list styles, the heading outline style and the list style of each paragraph style from content.xml and styles.xml. */
function numberingStyles(...docs) {
  const lists = new Map(), outline = new Map(), paragraphs = new Map();
  for (const doc of docs.filter(Boolean)) {
    for (const style of elements(doc, 'list-style')) lists.set(attribute(style, 'name'), new Map(children(style).map(level => [integer(attribute(level, 'level'), 1), numbering(level)])));
    for (const level of elements(doc, 'outline-level-style')) outline.set(integer(attribute(level, 'level'), 1), numbering(level));
    for (const style of elements(doc, 'style')) if (attribute(style, 'family') === 'paragraph') {
      paragraphs.set(attribute(style, 'name'), { list: attribute(style, 'list-style-name'), parent: attribute(style, 'parent-style-name') });
    }
  }
  return { lists, outline, paragraphs };
}

/** Formats the label of `level` from the running counts, as LibreOffice shows it, e.g. `2.1.` or `b)`. */
function label(levels, counts, level) {
  const style = levels.get(level);
  const number = n => listLabel(BigInt(counts[n] ?? levels.get(n)?.start ?? 1), levels.get(n)?.format ?? '1');
  if (style.pattern) return style.pattern.replace(/%(\d+)%/g, (_, n) => Number(n) >= 1 && Number(n) <= level ? number(Number(n)) : '');
  const shown = Math.min(Math.max(style.display, 1), level);
  return style.prefix + Array.from({ length: shown }, (_, i) => number(level - shown + 1 + i)).join('.') + style.suffix;
}

/**
 * Renders OpenDocument text as Markdown: numbered headings by outline level, paragraphs with
 * explicit spaces, tabs and line breaks, lists numbered as their styles show them, tables as
 * Markdown tables, footnotes after the block citing them, and image frames as placeholders.
 */
function renderer({ lists, outline, paragraphs }, images, isCode = () => false, room = { left: MAX_REPEATED }) {
  const notes = [], chains = new Map(), headings = [];
  let tracked = false, objects = 0, cut = false;
  /** How many of `wanted` equal cells or rows of `size` characters are written; the copies share the room of the document. */
  function repeats(wanted, most, size) {
    const count = Math.min(wanted, most, 1 + Math.floor(room.left / size));
    if (count < wanted) cut = true;
    room.left -= Math.max(count - 1, 0) * size;
    return count;
  }
  function inline(node) {
    let text = '';
    for (const child of Array.from(node.childNodes ?? [])) {
      if (child.nodeType === 3 || child.nodeType === 4) { text += child.data.replace(/[ \t\r\n]+/g, ' '); continue; }
      if (child.nodeType !== 1 || SKIPPED.has(child.localName)) continue;
      const name = child.localName;
      if (name === 's') text += ' '.repeat(Math.min(integer(attribute(child, 'c'), 1), 1000));
      else if (name === 'tab') text += '\t';
      else if (name === 'line-break') text += '\n';
      else if (name === 'note') {
        const mark = elements(child, 'note-citation')[0]?.textContent.trim() || String(notes.length + 1);
        notes.push(`[^${mark}]: ${blocks(elements(child, 'note-body')[0]).join(' ')}`);
        text += `[^${mark}]`;
      } else if (name === 'frame') text += ` ${frame(child).join(' ')} `;
      // Shapes anchored in a paragraph hold paragraphs of their own.
      else if (['p', 'h', 'list', 'table'].includes(name)) text += ` ${blocks({ childNodes: [child] }).join(' ')} `;
      else if (name === 'a' && /^(?:https?|mailto):/i.test(attribute(child, 'href') ?? '')) text += `[${inline(child)}](${attribute(child, 'href')})`;
      else text += inline(child);
    }
    return text;
  }
  function frame(node) {
    const result = images.get(node), out = [];
    if (result) {
      const title = children(node).filter(child => child.localName === 'title' || child.localName === 'desc').map(item => item.textContent.trim()).find(Boolean);
      out.push(`[Image ${result.location.split(':').at(-1)}${title ? `: ${JSON.stringify(title)}` : ''}; ${result.skipped ? 'not extracted' : result.external ? 'external, not fetched' : 'OCR indexed separately'}]`);
    }
    if (children(node).some(child => child.localName === 'object' || child.localName === 'object-ole')) objects++;
    out.push(...blocks({ childNodes: children(node).filter(child => child.localName === 'text-box' || child.localName === 'table') }));
    return out;
  }
  function heading(node, marker = '') {
    const level = Math.min(Math.max(integer(attribute(node, 'outline-level'), 1), 1), 10);
    let number = children(node).find(child => child.localName === 'number')?.textContent.trim();
    if (attribute(node, 'is-list-header') !== 'true') {
      const style = outline.get(level), start = attribute(node, 'start-value');
      headings[level] = start ? integer(start, 1) : attribute(node, 'restart-numbering') !== 'true' && headings[level] !== undefined ? headings[level] + 1 : style?.start ?? 1;
      headings.length = level + 1;
      if (!number && style) number = label(outline, headings, level);
    }
    const text = inline(node).trim();
    return text ? `${'#'.repeat(Math.min(level, 6))} ${marker}${number ? `${number} ` : ''}${text}` : '';
  }
  function listStyle(node) {
    let style = paragraphs.get(attribute(children(children(node)[0]).find(child => child.localName === 'p' || child.localName === 'h'), 'style-name'));
    for (let depth = 0; style && depth < 8; depth++, style = paragraphs.get(style.parent)) if (style.list) return style.list;
  }
  // Items continue the counts of their list style; a list restarts them unless it continues numbering.
  function list(root) {
    const out = [], lines = [];
    const flush = () => { if (lines.length) out.push(lines.splice(0).join('\n')); };
    (function walk(node, level, inherited, pad) {
      const style = attribute(node, 'style-name') ?? inherited ?? listStyle(node), levels = lists.get(style);
      if (level === 1 && attribute(node, 'continue-numbering') !== 'true' && !attribute(node, 'continue-list')) chains.set(style, []);
      if (!chains.has(style)) chains.set(style, []);
      const counts = chains.get(style);
      for (const item of children(node).filter(child => child.localName === 'list-item' || child.localName === 'list-header')) {
        let marker = '';
        if (item.localName === 'list-item' && children(item).some(child => child.localName === 'p' || child.localName === 'h')) {
          const start = attribute(item, 'start-value');
          counts[level] = start ? integer(start, 1) : counts[level] !== undefined ? counts[level] + 1 : levels?.get(level)?.start ?? 1;
          counts.length = level + 1;
          marker = levels?.get(level) ? `${label(levels, counts, level)} ` : '- ';
        }
        let first = true;
        for (const child of children(item)) {
          if (child.localName === 'list') { walk(child, level + 1, style, pad + ' '.repeat(marker.length || 2)); continue; }
          // A numbered heading is a heading first: it opens a section instead of nesting in a list.
          if (child.localName === 'h') { flush(); out.push(heading(child, first ? marker : '')); first = false; continue; }
          for (const block of blocks({ childNodes: [child] })) {
            const indent = pad + ' '.repeat(marker.length);
            lines.push(`${pad}${first ? marker : ' '.repeat(marker.length)}${block.replace(/\n/g, `\n${indent}`)}`);
            first = false;
          }
        }
      }
    })(root, 1, undefined, '');
    flush();
    return out.filter(Boolean);
  }
  function table(node) {
    const rows = [];
    (function collect(parent) {
      for (const child of children(parent)) {
        if (child.localName === 'table-row') {
          const row = [];
          for (const cell of children(child).filter(item => item.localName === 'table-cell' || item.localName === 'covered-table-cell')) {
            const text = cell.localName === 'covered-table-cell' ? '' : tableCell(blocks(cell).map(block => block.replace(/^(`{3,})\n([\s\S]*)\n\1$/, '$2')).join('<br>').replace(/\n/g, '<br>'));
            // Repeated cells are stored once; expanding them keeps later columns aligned.
            // shortcut: empty cells before a filled one are not counted as added text, count them if files with very many wide rows appear
            const wanted = integer(attribute(cell, 'number-columns-repeated'), 1), most = 1024 - row.length;
            for (let i = text ? repeats(wanted, most, text.length + 3) : Math.min(wanted, most); i > 0; i--) row.push(text);
          }
          while (row.length && !row.at(-1)) row.pop();
          const repeat = row.length ? repeats(integer(attribute(child, 'number-rows-repeated'), 1), 1024, row.reduce((sum, text) => sum + text.length + 3, 0)) : 1;
          for (let i = 0; i < repeat; i++) rows.push(row);
        } else if (['table-header-rows', 'table-rows', 'table-row-group'].includes(child.localName)) collect(child);
      }
    })(node);
    while (rows.length && !rows.at(-1).length) rows.pop();
    // A frame around code is often a table of one cell.
    const cells = elements(node, 'table-cell');
    if (cells.length === 1 && children(cells[0]).some(isCode)) return blocks(cells[0]);
    if (!rows.length) return [];
    const width = rows.reduce((most, row) => Math.max(most, row.length), 0);
    const line = row => `| ${Array.from({ length: width }, (_, i) => row[i] ?? '').join(' | ')} |`;
    return [[line(rows[0]), `| ${Array(width).fill('---').join(' | ')} |`, ...rows.slice(1).map(line)].join('\n')];
  }
  function blocks(node, top = false) {
    const out = [];
    let code = [];
    const flush = () => { if (code.length) out.push(codeBlock(code.join('\n')).trim()); code = []; };
    const all = children(node), codeAfter = i => { while (all[i]?.localName === 'p' && !all[i].textContent.trim()) i++; return isCode(all[i]); };
    for (const [i, child] of all.entries()) {
      const name = child.localName;
      // An empty paragraph between two lines of code is a blank line of it.
      if (isCode(child) || code.length && name === 'p' && !child.textContent.trim() && codeAfter(i)) { code.push(inline(child).trimEnd()); continue; }
      flush();
      if (name === 'tracked-changes') { tracked = true; continue; }
      if (SKIPPED.has(name) || name === 'notes') continue;
      if (name === 'h') out.push(heading(child));
      else if (name === 'p') out.push(inline(child).trim());
      else if (name === 'list') out.push(...list(child));
      else if (name === 'numbered-paragraph') {
        const number = children(child).find(item => item.localName === 'number')?.textContent.trim();
        const [first = '', ...rest] = blocks(child);
        out.push(number && first ? `${number} ${first}` : first, ...rest);
      } else if (name === 'table') out.push(...table(child));
      else if (name === 'frame') out.push(...frame(child));
      else out.push(...blocks(child, top));
      if (top && notes.length) out.push(...notes.splice(0));
    }
    flush();
    return out.filter(Boolean);
  }
  return { blocks, notes, warnings: () => [...(tracked ? ['OpenDocument: tracked changes are shown as accepted; deleted text is not indexed.'] : []),
    ...(cut ? ['OpenDocument: a table repeats a cell or row more often than is indexed; the further copies are left out.'] : []),
    ...(objects ? [`OpenDocument: ${objects} embedded object${objects > 1 ? 's' : ''} (charts, formulas or OLE objects) not extracted as text.`] : [])] };
}

/** Converts an OpenDocument text (.odt) to Markdown plus OCR segments for its images, cited as `image:N` like Word images. */
export async function odt(buffer, extraction) {
  const { pkg, content, styles } = await open(buffer);
  const body = elements(content, 'text').find(node => node.parentNode?.localName === 'body');
  if (!body) throw new Error('Invalid OpenDocument: no text body');
  const report = { warnings: [], skippedImages: [] };
  const images = await recognize(pkg, imageFrames(body), extraction, report, (_, index) => `image:${index + 1}`);
  const render = renderer(numberingStyles(styles, content), images, codeTest(body, styles, content));
  const text = [...render.blocks(body, true), ...render.notes].join('\n\n');
  return { text, segments: segments(images, result => result.location.replace('image:', 'Image ')), skippedImages: report.skippedImages,
    warnings: ['OpenDocument: layout, headers, footers and comments are not represented.', ...render.warnings(), ...report.warnings] };
}

/** Converts an OpenDocument presentation (.odp) to segments per slide and speaker notes, cited like PowerPoint slides. */
export async function odp(buffer, extraction) {
  const { pkg, content, styles } = await open(buffer);
  const presentation = elements(content, 'presentation').find(node => node.parentNode?.localName === 'body');
  if (!presentation) throw new Error('Invalid OpenDocument: no presentation body');
  const report = { warnings: [], skippedImages: [] }, out = [], notes = new Set();
  const hiddenStyles = new Set(elements(content, 'style').filter(style => elements(style, 'drawing-page-properties')
    .some(props => attribute(props, 'visibility') === 'hidden')).map(style => attribute(style, 'name')));
  const numbering = numberingStyles(styles, content), room = { left: MAX_REPEATED };
  for (const [index, page] of children(presentation).filter(child => child.localName === 'page').entries()) {
    const location = `slide:${index + 1}`, suffix = hiddenStyles.has(attribute(page, 'style-name')) ? ' (hidden)' : '';
    const speaker = children(page).find(child => child.localName === 'notes');
    const noteFrames = new Set(speaker ? elements(speaker, 'frame') : []);
    for (const [scope, kind, heading] of [[page, '', `Slide ${index + 1}`], [speaker, ':notes', `Slide ${index + 1} speaker notes`]]) {
      if (!scope) continue;
      const frames = imageFrames(scope).filter(frame => kind || !noteFrames.has(frame));
      const images = await recognize(pkg, frames, extraction, report, (_, i) => `${location}${kind}:image:${i + 1}`);
      const render = renderer(numbering, images, undefined, room);
      const text = [...render.blocks(scope, true), ...render.notes].join('\n\n');
      if (text) out.push({ text, location: `${location}${kind ? ':notes' : ':extracted'}-lines`, heading: `${heading}${suffix}` });
      out.push(...segments(images, result => `${heading.replace(' speaker notes', ' notes')} image ${result.location.split(':').at(-1)}${suffix}`));
      for (const warning of render.warnings()) notes.add(warning);
    }
  }
  return { segments: out, skippedImages: report.skippedImages, warnings: ['OpenDocument presentation: text order is XML order; master pages, charts, animations and media may need inspection.',
    ...notes, ...report.warnings] };
}

/** Converts a 0-based column number to spreadsheet letters. */
function columnName(column) {
  let letters = '';
  for (let number = column + 1; number; number = Math.floor((number - 1) / 26)) letters = String.fromCharCode(65 + (number - 1) % 26) + letters;
  return letters;
}

/** OCRs the images of an OpenDocument spreadsheet (.ods), cited to their sheet and, when anchored to one, their cell. */
export async function odsImages(buffer, extraction) {
  const { pkg, content } = await open(buffer);
  const report = { warnings: [], skippedImages: [] }, out = [];
  for (const sheet of elements(content, 'table').filter(node => node.parentNode?.localName === 'spreadsheet')) {
    const name = attribute(sheet, 'name') ?? 'Sheet';
    // Addresses count repeated rows and columns, since a sheet stores runs of equal cells once.
    const addresses = new Map();
    let row = 0;
    for (const tableRow of elements(sheet, 'table-row')) {
      let column = 0;
      for (const cell of children(tableRow).filter(child => child.localName === 'table-cell' || child.localName === 'covered-table-cell')) {
        addresses.set(cell, `${columnName(column)}${row + 1}`);
        column += integer(attribute(cell, 'number-columns-repeated'), 1);
      }
      row += integer(attribute(tableRow, 'number-rows-repeated'), 1);
    }
    const cellOf = frame => { for (let p = frame.parentNode; p; p = p.parentNode) if (addresses.has(p)) return addresses.get(p); };
    const results = await recognize(pkg, imageFrames(sheet), extraction, report, (frame, index) => `sheet:${name}${cellOf(frame) ? `!${cellOf(frame)}` : ''}:image:${index + 1}`);
    out.push(...segments(results, result => result.location.replace(/^sheet:/, '').replace(/:image:(\d+)$/, ' image $1')));
  }
  return { segments: out, ...report };
}
