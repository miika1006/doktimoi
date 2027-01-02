import path from 'node:path';
import JSZip from 'jszip';
import { DOMParser } from '@xmldom/xmldom';
import { NO_TEXT, UNREADABLE_IMAGE, unreadableImage } from './extraction.mjs';

export const MAX_PART = 64 * 1024 * 1024;
export const elements = (node, name) => Array.from(node.getElementsByTagName('*')).filter(n => n.localName === name);
export const relationId = (node, name = 'id') => Array.from(node.attributes ?? []).find(a => a.localName === name && a.prefix)?.value;
const DTD = /<!\s*(DOCTYPE|ENTITY)/i;
// Comments, CDATA sections and processing instructions, where markup is only text. An unclosed one runs to the end; the parser refuses it.
const LITERAL = /<!--[\s\S]*?(?:-->|$)|<!\[CDATA\[[\s\S]*?(?:\]\]>|$)|<\?[\s\S]*?(?:\?>|$)/g;
/** Parses XML and refuses document type and entity declarations, which could expand without limit. */
export function xml(text) {
  text = text.replace(/^\uFEFF/, '');
  if (DTD.test(text) && DTD.test(text.replace(LITERAL, ''))) throw new Error('XML DTDs/entities are not allowed');
  const document = new DOMParser({ onError: (_level, message) => { throw new Error(`Invalid XML: ${message}`); } }).parseFromString(text, 'text/xml');
  // The parser has the last word on what is a declaration, should it ever read one where the check above saw only text.
  if (document.doctype) throw new Error('XML DTDs/entities are not allowed');
  return document;
}

/** Undoes the URL encoding of a part name; one with a percent sign of its own, such as `50%.xml`, stays as written. */
function decodeTarget(target) {
  try { return decodeURIComponent(target); } catch { return target; }
}

/**
 * Unpacks one archive entry and stops as soon as it passes the size limit, so that an archive that
 * states a false size cannot fill the memory. Rejects with `tooLarge` as the message.
 */
export function readPart(entry, tooLarge) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    const stream = entry.internalStream('nodebuffer');
    stream.on('data', chunk => {
      size += chunk.length;
      if (size <= MAX_PART) { chunks.push(chunk); return; }
      stream.pause();
      chunks.length = 0;
      reject(new Error(tooLarge));
    }).on('error', reject).on('end', () => resolve(Buffer.concat(chunks))).resume();
  });
}

async function archive(buffer) {
  const zip = await JSZip.loadAsync(buffer);
  let total = 0;
  for (const entry of Object.values(zip.files)) {
    const size = entry._data?.uncompressedSize ?? 0;
    total += size;
    if (size > MAX_PART || total > MAX_PART * 4) throw new Error('Office archive exceeds extraction size limit');
  }
  async function read(part) {
    const entry = zip.file(part);
    if (!entry) throw new Error(`Missing Office part: ${part}`);
    return readPart(entry, `Office part is too large: ${part}`);
  }
  const document = async part => xml((await read(part)).toString('utf8'));
  async function relationships(part) {
    const rels = path.posix.join(path.posix.dirname(part), '_rels', path.posix.basename(part) + '.rels');
    if (!zip.file(rels)) return new Map();
    return new Map(elements(await document(rels), 'Relationship').map(node => {
      const target = node.getAttribute('Target');
      const external = node.getAttribute('TargetMode') === 'External';
      let resolved;
      if (!external) {
        const decoded = decodeTarget(target);
        if (/[\\\0]/.test(decoded) || /^[a-z][a-z\d+.-]*:/i.test(decoded)) throw new Error('Invalid Office relationship target');
        resolved = path.posix.normalize(decoded.startsWith('/') ? decoded.slice(1) : path.posix.join(path.posix.dirname(part), decoded));
        if (resolved === '..' || resolved.startsWith('../')) throw new Error('Office relationship escapes archive');
      }
      return [node.getAttribute('Id'), { path: resolved, type: node.getAttribute('Type'), external }];
    }));
  }
  return { read, document, relationships, has: part => !!zip.file(part) };
}

function paragraph(node) {
  let text = '';
  for (const child of Array.from(node.childNodes ?? [])) {
    // Paragraph properties list tab stops as <a:tab> elements (LibreOffice writes a dozen), and a
    // slide number field holds a placeholder such as <number>: layout, not text.
    if (child.localName === 'pPr' || (child.localName === 'fld' && child.getAttribute('type') === 'slidenum')) continue;
    if (child.localName === 't') text += child.textContent;
    else if (child.localName === 'br') text += '\n';
    else if (child.localName === 'tab') text += '\t';
    else text += paragraph(child);
  }
  return text;
}
function ancestor(node, name) {
  for (let p = node.parentNode; p; p = p.parentNode) if (p.localName === name) return p;
}
function content(doc) {
  const prose = elements(doc, 'p').filter(p => !ancestor(p, 'tbl')).map(paragraph).filter(Boolean);
  for (const [i, table] of elements(doc, 'tbl').entries()) {
    prose.push(`Table ${i + 1}`);
    for (const [row, tr] of elements(table, 'tr').entries()) {
      prose.push(`row ${row + 1}: ` + elements(tr, 'tc').map((cell, column) =>
        `${column + 1}=${JSON.stringify(elements(cell, 'p').map(paragraph).join('\n'))}`).join(' | '));
    }
  }
  return prose.join('\n');
}

/**
 * OCRs the images a part shows. `report.warnings` gets the OCR notes, `report.skippedImages` one
 * note per image that could not be read, which costs the document only that image.
 */
async function images(pkg, doc, part, location, extraction, report, suffix = '') {
  const { warnings } = report;
  const rels = await pkg.relationships(part);
  const chunks = [];
  for (const [index, blip] of elements(doc, 'blip').entries()) {
    const id = relationId(blip, 'embed') || relationId(blip, 'link');
    if (!id) continue;
    const rel = rels.get(id);
    if (rel?.external) { warnings.push(`External image not fetched: ${part} (${id})`); continue; }
    const anchor = ancestor(blip, 'twoCellAnchor') || ancestor(blip, 'oneCellAnchor');
    const from = anchor && elements(anchor, 'from')[0];
    let cell = '';
    if (from) {
      const row = Number(elements(from, 'row')[0]?.textContent), column = Number(elements(from, 'col')[0]?.textContent);
      if (!Number.isInteger(row) || !Number.isInteger(column) || row < 0 || column < 0 || column > 16383 || row > 1048575) throw new Error('Invalid spreadsheet image anchor');
      let number = column + 1, letters = '';
      while (number) { number--; letters = String.fromCharCode(65 + number % 26) + letters; number = Math.floor(number / 26); }
      cell = `!${letters}${row + 1}`;
    }
    chunks.push(...await picture(pkg, rel?.path, { location, cell, number: index + 1, missing: `relationship ${id} is missing` }, extraction, report, suffix));
  }
  return chunks;
}

/** The passage of one picture of a package; one that cannot be read gives none and goes to the report. */
export async function picture(pkg, part, { location, cell = '', number, missing }, extraction, { warnings, skippedImages }, suffix = '') {
  let result;
  try {
    // Real files reference pictures the decoder cannot read (EMF, WMF, TIFF, corrupt data) and parts that are gone.
    if (!part) throw unreadableImage(missing);
    if (!pkg.has(part)) throw unreadableImage('the image part is missing');
    const bytes = await pkg.read(part).catch(error => { throw unreadableImage(error.message, error); });
    result = await extraction.ocr(bytes);
  } catch (error) {
    if (error.code !== UNREADABLE_IMAGE) throw error;
    skippedImages.push(`Image not extracted: ${location}${cell}:image:${number}${part ? ` (${part})` : ''}; ${error.message}.`);
    return [];
  }
  warnings.push(result.unavailable ? `Image OCR unavailable: ${location}; ${result.unavailable}.` : result.disabled ? `Image OCR disabled: ${location}` : `Image OCR may misread text or miss ticks in boxes: ${location}; inspect visuals for critical facts.`);
  return [{ location: `${location}${cell}:image:${number}:ocr-lines`,
    heading: `${location}${cell} image ${number} OCR (confidence ${Math.round(result.confidence ?? 0)})${suffix}`,
    text: result.text || NO_TEXT, visual: result.visual, regions: result.regions, confidence: result.confidence }];
}

export async function powerpoint(buffer, extraction) {
  const pkg = await archive(buffer), segments = [], report = { warnings: [], skippedImages: [] };
  const main = 'ppt/presentation.xml';
  const doc = await pkg.document(main), rels = await pkg.relationships(main);
  for (const [index, slide] of elements(doc, 'sldId').entries()) {
    const rel = rels.get(relationId(slide));
    if (!rel || rel.external) throw new Error('Invalid slide relationship');
    const slideDoc = await pkg.document(rel.path);
    const location = `slide:${index + 1}`;
    const hidden = ['0', 'false'].includes(slideDoc.documentElement.getAttribute('show')) ? ' (hidden)' : '';
    const text = content(slideDoc);
    if (text) segments.push({ text, location: `${location}:extracted-lines`, heading: `Slide ${index + 1}${hidden}` });
    segments.push(...await images(pkg, slideDoc, rel.path, location, extraction, report, hidden));
    for (const [id, part] of await pkg.relationships(rel.path)) {
      if (part.external || !/\/(?:diagramData|comments)$/.test(part.type) || !pkg.has(part.path)) continue;
      const smart = part.type.endsWith('/diagramData'), name = `Slide ${index + 1} ${smart ? 'SmartArt' : 'comments'}`;
      let list;
      try { list = elements(await pkg.document(part.path), smart ? 'pt' : 'cm'); }
      catch (error) { report.skippedImages.push(`${name} not extracted (${part.path}); ${error.message}.`); continue; }
      const lines = list.map(node => (elements(node, 'text')[0]?.textContent ?? elements(node, 'p').map(paragraph).join(' ')).replace(/\s*\n\s*/g, ' ')).filter(line => line.trim());
      if (lines.length) segments.push({ text: lines.map(line => `- ${line}`).join('\n'), location: `${location}:${smart ? 'diagram' : 'comments'}:${id}:extracted-lines`, heading: `${name}${hidden}` });
    }
    for (const note of (await pkg.relationships(rel.path)).values()) {
      if (note.type.endsWith('/notesSlide') && !note.external) {
        const notes = await pkg.document(note.path);
        const body = content(notes);
        if (body) segments.push({ text: body, location: `${location}:notes-lines`, heading: `Slide ${index + 1} speaker notes${hidden}` });
        segments.push(...await images(pkg, notes, note.path, `${location}:notes`, extraction, report, hidden));
      }
    }
  }
  report.warnings.push('PowerPoint: text order is XML order; layout/master content, charts, SmartArt, animations and media may need inspection.');
  return { segments, ...report };
}

export async function spreadsheetImages(buffer, extraction) {
  const pkg = await archive(buffer), segments = [], report = { warnings: [], skippedImages: [] };
  const missingCaches = new Map();
  const main = 'xl/workbook.xml';
  const doc = await pkg.document(main), rels = await pkg.relationships(main);
  for (const sheet of elements(doc, 'sheet')) {
    const rel = rels.get(relationId(sheet));
    if (!rel || rel.external) throw new Error('Invalid worksheet relationship');
    const sheetDoc = await pkg.document(rel.path), drawings = await pkg.relationships(rel.path);
    // SheetJS supplies zero when an OOXML formula has no cached result.
    missingCaches.set(sheet.getAttribute('name'), new Set(elements(sheetDoc, 'c')
      .filter(cell => elements(cell, 'f').length && !elements(cell, 'v')[0]?.textContent).map(cell => cell.getAttribute('r'))));
    for (const [index, drawing] of elements(sheetDoc, 'drawing').entries()) {
      const target = drawings.get(relationId(drawing));
      if (!target || target.external) throw new Error('Invalid spreadsheet drawing relationship');
      const drawingDoc = await pkg.document(target.path);
      const state = sheet.getAttribute('state');
      const name = sheet.getAttribute('name') + (state && state !== 'visible' ? ` (${state})` : '');
      segments.push(...await images(pkg, drawingDoc, target.path, `sheet:${name}:drawing:${index + 1}`, extraction, report));
    }
  }
  return { segments, ...report, missingCaches };
}

export function legacyHasDrawings(buffer, XLSX) {
  let data = buffer;
  if (buffer.subarray(0, 8).equals(Buffer.from('d0cf11e0a1b11ae1', 'hex'))) {
    const cfb = XLSX.CFB.read(buffer, { type: 'buffer' });
    const index = cfb.FullPaths.findIndex(p => /\/(Workbook|Book)$/.test(p));
    if (index < 0) throw new Error('Legacy workbook stream is missing');
    data = Buffer.from(cfb.FileIndex[index].content);
  }
  const drawing = [];
  let continuation = false;
  for (let pos = 0; pos + 4 <= data.length;) {
    const type = data.readUInt16LE(pos), length = data.readUInt16LE(pos + 2);
    if (type === 0x7f) return true;
    if (type === 0xeb || (type === 0x3c && continuation)) drawing.push(data.subarray(pos + 4, pos + 4 + length));
    continuation = type === 0xeb || (type === 0x3c && continuation);
    pos += 4 + length;
  }
  const art = Buffer.concat(drawing);
  function containsImages(start, end, depth = 0) {
    if (depth > 100) throw new Error('Legacy drawing nesting exceeds 100 levels');
    for (let pos = start; pos + 8 <= end;) {
      const type = art.readUInt16LE(pos + 2), next = pos + 8 + art.readUInt32LE(pos + 4);
      if (next > end) throw new Error('Invalid legacy drawing record');
      if (type === 0xf007) return true; // OfficeArtFBSE: an embedded image store entry.
      if ((art[pos] & 15) === 15 && containsImages(pos + 8, next, depth + 1)) return true;
      pos = next;
    }
    return false;
  }
  return containsImages(0, art.length);
}
