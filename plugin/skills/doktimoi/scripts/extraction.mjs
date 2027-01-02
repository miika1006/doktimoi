import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { createHash, randomUUID } from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { resolvePackage } from './dependencies.mjs';
import { boldFont, documentText, monospaced, pageLines, tableItems, withHyphens } from './pdftext.mjs';
import { areas, nonsense, places, rowsOfShapes, textBoxes } from './pdfplaces.mjs';

const run = promisify(execFile);
export const MISSING_CONVERTER = 'DOKTIMOI_MISSING_CONVERTER';
// An error that concerns one image's bytes, not the run: a document skips that image and keeps its text.
export const UNREADABLE_IMAGE = 'DOKTIMOI_UNREADABLE_IMAGE';
export const unreadableImage = (message, cause) => Object.assign(new Error(message, { cause }), { code: UNREADABLE_IMAGE });
export const NO_TEXT ='[Visual content; no readable text detected. Inspect the image.]';
export const OCR_UNAVAILABLE = '[Visual content; OCR was unavailable when indexed. Inspect the image.]';
export const hash = value => createHash('sha256').update(value).digest('hex');
const UTF16 = { fffe: 'utf-16le', feff: 'utf-16be' };
/** The text of a file in UTF-8, or in UTF-16 with a byte order mark, as Windows PowerShell 5.1 writes for `>`; `fatal`: throws on any other. */
export const decode = (buffer, fatal) => new TextDecoder(UTF16[buffer.subarray(0, 2).toString('hex')] ?? 'utf-8', { fatal }).decode(buffer);
// A lone CR (classic Mac) ends a line like LF, so it becomes LF; every other consumer splits on LF only.
export const utf8 = buffer => decode(buffer, true).replace(/\r(?!\n)/g, '\n');
/**
 * Escapes a pipe-table cell: each pipe, and a backslash directly before a pipe, which would
 * otherwise read as the escape itself and drop out of the cell. Other backslashes stay as written.
 * @example tableCell('a|b') // 'a\\|b'
 */
export const tableCell = text => text.replace(/\\(?=\|)|\|/g, '\\$&');
export const ifMissing = (promise, fallback) => promise.catch(error => { if (error.code !== 'ENOENT') throw error; return fallback; });

export async function atomicWrite(file, content) {
  const temp = `${file}.${randomUUID()}.tmp`;
  try {
    await fs.writeFile(temp, content, { flag: 'wx' });
    await fs.rename(temp, file);
  } finally {
    await fs.rm(temp, { force: true });
  }
}

/**
 * OCR lines the native text layer lacks. A line is a copy when it equals a native line or when
 * each of its words lies in a run of three words that the native text has in the same order, so
 * typography (quotes, dashes, spacing) and other line breaks (OCR reading two columns as one line)
 * do not make a copy look new. A changed number, sign or word keeps the line, and so does a short
 * line, which can be a fragment that lost its qualifier.
 */
export function additionalOcrLines(ocrText, nativeText) {
  const normalize = text => text.replace(/\|/g, ' ').trim().replace(/\s+/g, ' ').toLowerCase();
  const fold = text => text.normalize('NFKC').toLowerCase().replace(/[\u2018\u2019\u201a\u201b\u2032]/g, "'").replace(/[\u201c\u201d\u201e\u201f\u2033]/g, '"').replace(/[\u2010-\u2015]/g, '-');
  // Words with their inner punctuation (10.00, 2018-23-51, a@b.gov) and a leading minus sign; single
  // letters are mostly misread bullets.
  const words = text => (fold(text).match(/(?<![\p{L}\p{N}])-?[\p{L}\p{N}]+(?:[.,:/'@-][\p{L}\p{N}]+)*/gu) ?? []).filter(word => word.replace(/^-/, '').length > 1);
  const native = new Set(nativeText.split('\n').map(normalize));
  const sequence = words(nativeText);
  const triples = new Set(sequence.slice(2).map((word, k) => `${sequence[k]} ${sequence[k + 1]} ${word}`));
  return ocrText.split('\n').filter(line => {
    if (!normalize(line) || native.has(normalize(line))) return false;
    const list = words(line);
    if (list.length < 3) return true;
    const covered = list.map(() => false);
    for (let k = 0; k + 2 < list.length; k++) if (triples.has(`${list[k]} ${list[k + 1]} ${list[k + 2]}`)) covered[k] = covered[k + 1] = covered[k + 2] = true;
    return !covered.every(Boolean);
  }).join('\n');
}
/** Pixels of a drawn PDF page at most, a little under the limit for pictures: rounding up adds a row and a column. */
const LARGEST_PAGE = 39_900_000;
export function extractionConfig() {
  const languages = process.env.DOKTIMOI_OCR_LANGUAGES ?? 'eng+fin';
  const mode = process.env.DOKTIMOI_OCR ?? 'auto';
  if (!/^[a-z]{3}(?:_[a-z]+)?(?:\+[a-z]{3}(?:_[a-z]+)?)*$/.test(languages)) throw new Error('OCR languages must be codes such as eng+fin');
  if (!['auto', 'always', 'off'].includes(mode)) throw new Error('DOKTIMOI_OCR must be auto, always or off');
  return { languages, mode };
}

/**
 * Decodes an image locally (never fetching URLs) and re-encodes it as PNG for OCR and later
 * inspection. A failure here concerns the bytes alone: the decoder has no EMF, WMF or TIFF
 * support, and data can be empty, corrupt or too large. Loading the decoder stays outside, as a
 * broken installation must still abort the update.
 */
async function decodeImage(buffer) {
  const { loadImage, createCanvas } = await import('@napi-rs/canvas');
  try {
    const image = await loadImage(buffer);
    if (image.width * image.height > 40_000_000) throw new Error('Image exceeds 40 megapixels; resize it before indexing');
    const canvas = createCanvas(image.width, image.height);
    canvas.getContext('2d').drawImage(image, 0, 0);
    return canvas.toBuffer('image/png');
  } catch (error) { throw unreadableImage(error.message, error); }
}

/**
 * Extracts text from images and PDF pages. With `assetDir`, images are stored there as PNG for
 * citation and `ocrCache` ({ get(key), put(key, text) }, the index's OCR table) keeps results by
 * image hash and languages, so an unchanged image is never recognized again.
 */
export function createExtraction(assetDir, ocrCache, start) {
  const { languages, mode } = extractionConfig();
  let recognition, unavailable;
  let queue = Promise.resolve();
  const stats = { ocrCalls: 0, ocrCacheHits: 0 };
  const seen = new Map();
  const unlinked = async (file, cache) => {
    const stat = await ifMissing(fs.lstat(file));
    if (stat?.isSymbolicLink()) throw new Error(`Symlink in ${cache} cache`);
    return stat;
  };
  /** Reads a picture, or only the `boxes` of its `canvas`, whose lines come in one list with their positions in the whole picture. */
  async function ocr(buffer, boxes, canvas) {
    const part = boxes ? `-${hash(JSON.stringify(boxes)).slice(0, 12)}` : '', digest = hash(buffer) + part;
    if (seen.has(digest)) { stats.ocrCacheHits++; return seen.get(digest); }
    let visual, cacheKey;
    if (assetDir) {
      await fs.mkdir(assetDir, { recursive: true });
      buffer = await decodeImage(buffer);
      const imageHash = hash(buffer);
      visual = `.doktimoi/visuals/${imageHash}.png`;
      const dest = path.join(assetDir, `${imageHash}.png`);
      if (!await unlinked(dest, 'visual')) await fs.writeFile(dest, buffer, { flag: 'wx' });
      if (ocrCache) cacheKey = `${imageHash}-${languages}${part}`;
      const text = cacheKey && mode !== 'off' ? ocrCache.get(cacheKey) : undefined;
      if (text !== undefined) {
        const cached = JSON.parse(text);
        if (cached.version === 4 && Array.isArray(cached.regions) && typeof cached.text === 'string' && Number.isFinite(cached.confidence)) {
          const result = { text: cached.text, confidence: cached.confidence, regions: cached.regions, visual };
          stats.ocrCacheHits++; seen.set(digest, result); return result;
        }
      }
    }
    if (mode === 'off') return { text: '', confidence: null, visual, disabled: true };
    if (boxes?.length === 0) return { text: '', confidence: null, regions: [], visual };
    // One failed download makes OCR unavailable for the rest of this run instead of retrying per image.
    if (unavailable) return { text: OCR_UNAVAILABLE, confidence: null, visual, unavailable };
    if (!recognition?.running) {
      start ??= (await import('./ocr.mjs')).startRecognition;
      try { recognition = await start(languages); }
      catch (error) {
        unavailable = `${error.message}, or DOKTIMOI_OCR=off; build retries it`;
        return { text: OCR_UNAVAILABLE, confidence: null, visual, unavailable };
      }
    }
    stats.ocrCalls++;
    let read;
    try { read = boxes ? await readBoxes(boxes, canvas) : await recognition.read(buffer); }
    catch (error) {
      if (recognition.running) throw error;
      // A crash of native code costs this picture alone; the next one starts a new process.
      return { text: OCR_UNAVAILABLE, confidence: null, visual, unavailable: `${error.message}; build retries it` };
    }
    const { lines, confidence } = read;
    const result = { text: lines.map(line => line.text).join('\n'), confidence, regions: lines.filter(line => line.bbox), visual };
    if (cacheKey) ocrCache.put(cacheKey, JSON.stringify({ version: 4, regions: result.regions, text: result.text, confidence }));
    seen.set(digest, result);
    return result;
  }
  async function readBoxes(boxes, canvas) {
    const { createCanvas } = await import('@napi-rs/canvas'), lines = [];
    let sum = 0;
    for (const [x, y, right, bottom] of boxes) {
      const cut = createCanvas(right - x, bottom - y);
      cut.getContext('2d').drawImage(canvas, -x, -y);
      const read = await recognition.read(cut.toBuffer('image/png'));
      sum += read.confidence * read.lines.length;
      lines.push(...read.lines.map(line => line.bbox ? { ...line, bbox: line.bbox.map((at, k) => at + (k % 2 ? y : x)) } : line));
    }
    return { lines, confidence: lines.length ? sum / lines.length : 0 };
  }
  async function pdf(buffer) {
    const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
    const base = path.dirname(resolvePackage(path.dirname(path.dirname(fileURLToPath(import.meta.url))), 'pdfjs-dist/package.json'));
    // Scans store pages as JPEG 2000, JBIG2 or CCITT fax images, which pdf.js decodes only with its
    // WebAssembly decoders; without them such pages render blank and OCR finds no text.
    // shortcut: pdf.js skips an image it cannot decode with only a console warning, so OCR misses it
    // unnoted; note the gap if pdf.js ever reports such failures per page.
    const task = pdfjs.getDocument({ data: new Uint8Array(buffer), isEvalSupported: false, fontExtraProperties: true,
      cMapUrl: path.join(base, 'cmaps').replaceAll('\\', '/') + '/', cMapPacked: true,
      standardFontDataUrl: path.join(base, 'standard_fonts').replaceAll('\\', '/') + '/', useSystemFonts: false,
      wasmUrl: path.join(base, 'wasm').replaceAll('\\', '/') + '/' });
    const doc = await task.promise;
    const pages = [], warnings = [], known = new Set();
    try {
      for (let number = 1; number <= doc.numPages; number++) {
        const page = await doc.getPage(number);
        const content = await page.getTextContent({ includeMarkedContent: true });
        // What people fill in is not part of the page's text: pdf.js gives it with the form's fields.
        for (const { subtype, hidden, password, rect: [left, low, right, high], fieldValue: value, options = [], checkBox, radioButton, exportValue, buttonValue } of await page.getAnnotations()) {
          if (subtype !== 'Widget' || hidden || password) continue;
          const shown = part => options.find(option => option.exportValue === part)?.displayValue ?? part;
          const str = checkBox || radioButton ? (value && value !== 'Off' && value === (exportValue ?? buttonValue) ? '[x]' : '[ ]') : [value].flat().filter(part => typeof part === 'string').map(shown).join(', ');
          if (!str.trim()) continue;
          // On a turned page the text runs along another side of the field.
          const [transform, length] = { 90: [[0, 10, -10, 0, right - 4, low + 2], high - low], 180: [[-10, 0, 0, -10, right - 2, high - 4], right - left],
            270: [[0, -10, 10, 0, left + 4, high - 2], high - low] }[page.rotate] ?? [[10, 0, 0, 10, left + 2, low + 4], right - left];
          content.items.push({ str, dir: 'ltr', transform, width: Math.min(length, str.length * 5), height: 10, fontName: '', hasEOL: false, field: true });
        }
        // Fonts reach commonObjs with the operator list; their names tell bold faces apart.
        const operations = await page.getOperatorList();
        const ofFont = test => fontName => { try { return test(page.commonObjs.get(fontName)); } catch { return false; } };
        const tree = await page.getStructTree(), items = withHyphens(content.items, operations, pdfjs.OPS.showText), codes = nonsense(items);
        const linesOf = items => pageLines(tableItems(items, tree), ofFont(boldFont), ofFont(monospaced));
        const entry = { number, lines: linesOf(items) };
        pages.push(entry);
        const printed = items.some(item => !item.field && !codes.has(item.fontName) && item.str?.trim());
        const readable = codes.size ? linesOf(items.filter(item => !codes.has(item.fontName))) : entry.lines, text = readable.map(line => line.text).join('\n');
        // A drawing on a large sheet, or a scan whose every pixel counts as a point, is drawn at less than 180 dpi.
        const wanted = page.getViewport({ scale: 2.5 });
        const viewport = page.getViewport({ scale: 2.5 * Math.min(1, Math.sqrt(LARGEST_PAGE / (wanted.width * wanted.height))) });
        const { pictures, shapes } = places(operations, pdfjs.OPS, viewport), rows = rowsOfShapes(shapes);
        // Words that are only drawn count when the document has not shown them before: a logo stands on every page.
        const drawn = rows.some(row => !known.has(row.key));
        for (const row of rows) known.add(row.key);
        const hasImages = pictures.length > 0 || codes.size > 0 || drawn;
        if (mode === 'always' || (mode === 'auto' && (hasImages || !printed))) {
          const surface = doc.canvasFactory.create(Math.ceil(viewport.width), Math.ceil(viewport.height));
          try {
            await page.render({ canvasContext: surface.context, viewport }).promise;
            const { canvas } = surface, [coded, plain] = [true, false].map(is => textBoxes(items.filter(item => codes.has(item.fontName) === is), viewport));
            // A page without text of its own is read whole.
            const boxes = mode === 'auto' && printed ? areas([...pictures, ...rows.map(row => row.box)], coded, shapes, plain, canvas.width, canvas.height, viewport.scale) : undefined;
            const result = await ocr(canvas.toBuffer('image/png'), boxes, canvas);
            entry.visual = result.visual;
            if (result.unavailable) {
              if (!printed) entry.ocr = { text: OCR_UNAVAILABLE, location: `page:${number}:ocr-lines`, heading: `Page ${number} OCR (unavailable)`, visual: result.visual };
              warnings.push(`PDF page ${number}: OCR unavailable; ${result.unavailable}.`);
            } else {
              // Avoid repeating the native text layer when OCR sees the same lines.
              const extra = additionalOcrLines(result.text, text);
              entry.lines = readable;
              if (extra || !printed) entry.ocr = { text: extra || NO_TEXT,
                location: `page:${number}:ocr-lines`, heading: `Page ${number} OCR (confidence ${Math.round(result.confidence ?? 0)})`, visual: result.visual, regions: result.regions, confidence: result.confidence };
              if (extra || !printed) warnings.push(`PDF page ${number}: OCR may misread text or miss ticks in boxes; check the page for critical facts.`);
            }
          } finally { doc.canvasFactory.destroy(surface); }
        } else if (hasImages || !printed) {
          warnings.push(`PDF page ${number}: visual content was not OCRed (DOKTIMOI_OCR=off).`);
        }
        page.cleanup();
      }
      // Headings, running headers and hyphenation are decided over the whole document. Headings
      // carry over page breaks, so a page continuing a section is found under its heading.
      const texts = documentText(pages.map(entry => entry.lines));
      const headings = [];
      const segments = pages.flatMap((entry, k) => {
        const native = texts[k] ? [{ text: texts[k], location: `page:${entry.number}:extracted-lines`, heading: `Page ${entry.number}`, headings,
          ...(entry.visual && !entry.ocr && { visual: entry.visual }) }] : [];
        return [...native, ...(entry.ocr ? [entry.ocr] : [])];
      });
      warnings.push('PDF: reading order, tables and diagrams may need visual verification.');
      return { segments, warnings };
    } finally { await task.destroy(); }
  }
  return { stats, ocr: buffer => {
    const job = queue.then(() => ocr(buffer));
    queue = job.catch(() => {});
    return job;
  }, pdf, close: async () => { await queue; await recognition?.close(); } };
}

// Use a private profile with macros disabled, so an open LibreOffice cannot intercept conversion.
export async function legacyOffice(buffer, extension) {
  // .rtf and .ppt go through LibreOffice like legacy Word and Excel; .xlsb only for its images, which SheetJS does not read.
  const conversion = { ".doc": ["docx:Office Open XML Text", ".docx", "Writer"], ".rtf": ["docx:Office Open XML Text", ".docx", "Writer"],
    ".xls": ["xlsx:Calc MS Excel 2007 XML", ".xlsx", "Calc"], ".xlsb": ["xlsx:Calc MS Excel 2007 XML", ".xlsx", "Calc"],
    ".ppt": ["pptx:Impress MS PowerPoint 2007 XML", ".pptx", "Impress"] }[extension];
  if (!conversion) throw new Error("Unsupported legacy Office conversion");
  const temp = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-doc-'));
  try {
    const profile = path.join(temp, 'profile');
    await fs.mkdir(path.join(profile, 'user'), { recursive: true });
    await fs.writeFile(path.join(profile, 'user/registrymodifications.xcu'), '<?xml version="1.0"?><oor:items xmlns:oor="http://openoffice.org/2001/registry"><item oor:path="/org.openoffice.Office.Common/Security/Scripting"><prop oor:name="MacroSecurityLevel" oor:op="fuse"><value>3</value></prop></item><item oor:path="/org.openoffice.Office.Writer/Content/Update"><prop oor:name="Link" oor:op="fuse"><value>0</value></prop></item><item oor:path="/org.openoffice.Office.Calc/Content/Update"><prop oor:name="Link" oor:op="fuse"><value>1</value></prop></item></oor:items>');
    const input = path.join(temp, `input${extension}`);
    await fs.writeFile(input, buffer);
    const missing = () => Object.assign(new Error(`${{ '.rtf': 'RTF', '.xlsb': 'An .xlsb with images' }[extension] ?? `Legacy ${extension}`} requires LibreOffice; install it or set DOKTIMOI_SOFFICE to its executable`), { code: MISSING_CONVERTER });
    const executable = await findSoffice();
    if (!executable) throw missing();
    // A fresh profile can make LibreOffice exit after initializing it without converting, so retry once.
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        await run(executable, [`-env:UserInstallation=${pathToFileURL(profile).href}`, '--headless', '--nologo', '--nodefault', '--norestore',
          '--convert-to', conversion[0], '--outdir', temp, input], { timeout: 120000, maxBuffer: 1024 * 1024, windowsHide: true });
      } catch (e) {
        if (e.code === 'ENOENT') throw missing();
        throw e;
      }
      const output = await fs.readFile(path.join(temp, `input${conversion[1]}`)).catch(error => {
        if (error.code !== 'ENOENT') throw error;
      });
      if (output) return output;
    }
    throw new Error(`LibreOffice produced no ${conversion[1]} output; check the document and install LibreOffice ${conversion[2]}`);
  } finally { await fs.rm(temp, { recursive: true, force: true }); }
}

export function officeCandidates(platform = process.platform, env = process.env) {
  if (env.DOKTIMOI_SOFFICE) return [env.DOKTIMOI_SOFFICE];
  if (platform === 'win32') return [...new Set([env.ProgramFiles, env.PROGRAMFILES, env['ProgramFiles(x86)'], env['PROGRAMFILES(X86)']].filter(Boolean))]
    .map(root => path.win32.join(root, 'LibreOffice', 'program', 'soffice.exe')).concat('soffice.exe');
  return platform === 'darwin' ? ['/Applications/LibreOffice.app/Contents/MacOS/soffice', 'soffice'] : ['soffice'];
}

/** The LibreOffice executable to start, or null when there is none. */
async function findSoffice() {
  const candidates = officeCandidates();
  for (const candidate of candidates.slice(0, -1)) if (await fs.stat(candidate).catch(() => null)) return candidate;
  const last = candidates.at(-1);
  return path.basename(last) === last ? programOnPath(last) : last;
}

/**
 * The absolute path of a program in the folders of PATH, or null. Started by its bare name, a program
 * of that name in the working folder, which can be the indexed one, would run instead on Windows.
 * @example await programOnPath('git') // 'C:\\Program Files\\Git\\cmd\\git.exe'
 */
export async function programOnPath(name, searchPath = process.env.PATH) {
  const endings = process.platform === 'win32' && !path.extname(name) ? ['.exe', '.com'] : [''];
  for (const entry of (searchPath ?? '').split(path.delimiter)) {
    const folder = entry.replace(/^"(.*)"$/, '$1');
    if (!path.isAbsolute(folder)) continue;
    for (const ending of endings) {
      const file = path.join(folder, name + ending);
      if ((await fs.stat(file).catch(() => null))?.isFile() && await fs.access(file, fs.constants.X_OK).then(() => true, () => false)) return file;
    }
  }
  return null;
}
