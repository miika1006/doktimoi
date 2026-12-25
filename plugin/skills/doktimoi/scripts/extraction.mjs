import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { createHash, randomUUID } from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { gunzipSync } from 'node:zlib';
import { resolvePackage } from './dependencies.mjs';
import { download } from './network.mjs';
import { boldFont, documentText, monospaced, pageLines } from './pdftext.mjs';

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
  const normalize = text => text.trim().replace(/\s+/g, ' ').toLowerCase();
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
export function extractionConfig() {
  const languages = process.env.DOKTIMOI_OCR_LANGUAGES ?? 'eng+fin';
  const mode = process.env.DOKTIMOI_OCR ?? 'auto';
  if (!/^[a-z]{3}(?:\+[a-z]{3})*$/.test(languages)) throw new Error('OCR languages must be codes such as eng+fin');
  if (!['auto', 'always', 'off'].includes(mode)) throw new Error('DOKTIMOI_OCR must be auto, always or off');
  return { languages, mode };
}

// Tesseract boxes refer to its deskewed image. If rotation or bounds are uncertain,
// the original full-page visual remains the only reliable citation.
export function ocrRegions(data, dimensions) {
  if (!dimensions || data.rotateRadians !== 0) return [];
  const [width, height] = dimensions;
  const regions = [];
  for (const block of data.blocks ?? []) {
    for (const paragraph of block.paragraphs ?? []) for (const line of paragraph.lines ?? []) {
      const { x0, y0, x1, y1 } = line.bbox ?? {};
      if (![x0, y0, x1, y1].every(Number.isInteger) || x0 < 0 || y0 < 0 || x1 <= x0 || y1 <= y0 || x1 > width || y1 > height) continue;
      regions.push({ text: line.text.trim(), bbox: [x0, y0, x1, y1] });
    }
  }
  return regions;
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
    return { buffer: canvas.toBuffer('image/png'), dimensions: [image.width, image.height] };
  } catch (error) { throw unreadableImage(error.message, error); }
}

/**
 * Extracts text from images and PDF pages. With `assetDir`, images are stored there as PNG for
 * citation and `ocrCache` ({ get(key), put(key, text) }, the index's OCR table) keeps results by
 * image hash and languages, so an unchanged image is never recognized again.
 */
export function createExtraction(assetDir, ocrCache) {
  const { languages, mode } = extractionConfig();
  let worker, unavailable;
  let queue = Promise.resolve();
  const stats = { ocrCalls: 0, ocrCacheHits: 0 };
  const seen = new Map();
  const unlinked = async (file, cache) => {
    const stat = await ifMissing(fs.lstat(file));
    if (stat?.isSymbolicLink()) throw new Error(`Symlink in ${cache} cache`);
    return stat;
  };
  async function ocr(buffer) {
    const digest = hash(buffer);
    if (seen.has(digest)) { stats.ocrCacheHits++; return seen.get(digest); }
    let visual, cacheKey, dimensions;
    if (assetDir) {
      await fs.mkdir(assetDir, { recursive: true });
      ({ buffer, dimensions } = await decodeImage(buffer));
      const imageHash = hash(buffer);
      visual = `.doktimoi/visuals/${imageHash}.png`;
      const dest = path.join(assetDir, `${imageHash}.png`);
      if (!await unlinked(dest, 'visual')) await fs.writeFile(dest, buffer, { flag: 'wx' });
      if (ocrCache) cacheKey = `${imageHash}-${languages}`;
      const text = cacheKey && mode !== 'off' ? ocrCache.get(cacheKey) : undefined;
      if (text !== undefined) {
        const cached = JSON.parse(text);
        if (cached.version === 3 && Array.isArray(cached.regions) && typeof cached.text === 'string' && Number.isFinite(cached.confidence)) {
          const result = { text: cached.text, confidence: cached.confidence, regions: cached.regions, visual };
          stats.ocrCacheHits++; seen.set(digest, result); return result;
        }
      }
    }
    if (mode === 'off') return { text: '', confidence: null, visual, disabled: true };
    // One failed download makes OCR unavailable for the rest of this run instead of retrying per image.
    if (unavailable) return { text: OCR_UNAVAILABLE, confidence: null, visual, unavailable };
    if (!worker) {
      const cachePath = process.env.DOKTIMOI_OCR_CACHE ?? path.join(process.env.XDG_CACHE_HOME ?? path.join(os.homedir(), '.cache'), 'doktimoi', 'ocr');
      await fs.mkdir(cachePath, { recursive: true });
      try { await ensureLanguageData(languages, cachePath); }
      catch (error) {
        unavailable = `${error.message}; set DOKTIMOI_OCR_LANG_PATH to a mirror or folder with <lang>.traineddata.gz, or DOKTIMOI_OCR=off; build retries it`;
        return { text: OCR_UNAVAILABLE, confidence: null, visual, unavailable };
      }
      const { createWorker } = await import('tesseract.js');
      // The data is cached locally now, so tesseract.js does not fetch. Its createWorker never settles
      // when a download fails (7.0.0 only reports it to errorHandler), which hung builds offline.
      worker = await createWorker(languages, 1, { cachePath, logger: () => {}, errorHandler: () => {} });
      await worker.setParameters({ tessedit_pageseg_mode: '3' });
    }
    stats.ocrCalls++;
    const { data } = await worker.recognize(buffer, { rotateAuto: true }, { text: true, blocks: true });
    const regions = ocrRegions(data, dimensions);
    const result = { text: data.text.trim(), confidence: data.confidence, regions, visual };
    if (cacheKey) ocrCache.put(cacheKey, JSON.stringify({ version: 3, regions, text: result.text, confidence: result.confidence }));
    seen.set(digest, result);
    return result;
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
    const pages = [], warnings = [];
    try {
      for (let number = 1; number <= doc.numPages; number++) {
        const page = await doc.getPage(number);
        const content = await page.getTextContent();
        // Fonts reach commonObjs with the operator list; their names tell bold faces apart.
        const operations = await page.getOperatorList();
        const ofFont = test => fontName => { try { return test(page.commonObjs.get(fontName)); } catch { return false; } };
        const lines = pageLines(content.items, ofFont(boldFont), ofFont(monospaced));
        const text = lines.map(line => line.text).join('\n');
        const entry = { number, lines };
        pages.push(entry);
        const hasImages = operations.fnArray.some(op => [pdfjs.OPS.paintImageXObject, pdfjs.OPS.paintInlineImageXObject, pdfjs.OPS.paintImageMaskXObject].includes(op));
        if (mode === 'always' || (mode === 'auto' && (hasImages || !text))) {
          const viewport = page.getViewport({ scale: 2.5 });
          if (viewport.width * viewport.height > 40_000_000) throw new Error(`PDF page ${number} exceeds render size limit`);
          const surface = doc.canvasFactory.create(Math.ceil(viewport.width), Math.ceil(viewport.height));
          try {
            await page.render({ canvasContext: surface.context, viewport }).promise;
            const result = await ocr(surface.canvas.toBuffer('image/png'));
            entry.visual = result.visual;
            if (result.unavailable) {
              if (!text) entry.ocr = { text: OCR_UNAVAILABLE, location: `page:${number}:ocr-lines`, heading: `Page ${number} OCR (unavailable)`, visual: result.visual };
              warnings.push(`PDF page ${number}: OCR unavailable; ${result.unavailable}.`);
            } else {
              // Avoid repeating the native text layer when OCR sees the same lines.
              const extra = additionalOcrLines(result.text, text);
              if (extra || !text) entry.ocr = { text: extra || NO_TEXT,
                location: `page:${number}:ocr-lines`, heading: `Page ${number} OCR (confidence ${Math.round(result.confidence ?? 0)})`, visual: result.visual, regions: result.regions, confidence: result.confidence };
              if (extra || !text) warnings.push(`PDF page ${number}: OCR may misread text; check the page for critical facts.`);
            }
          } finally { doc.canvasFactory.destroy(surface); }
        } else if (hasImages || !text) {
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
  }, pdf, close: async () => { await queue; if (worker) await worker.terminate(); } };
}

/**
 * Puts each language's unzipped `<lang>.traineddata` into tesseract.js's cache, where it looks
 * before fetching, so every network access has doktimoi's timeouts and error messages.
 * shortcut: copies tesseract.js 7's default LSTM data URL (tests check it still matches);
 * revisit when upgrading tesseract.js.
 */
async function ensureLanguageData(languages, cachePath) {
  for (const lang of languages.split('+')) {
    if (!/^[a-z_]{3,16}$/i.test(lang)) throw new Error(`Invalid OCR language: ${lang}`);
    const file = path.join(cachePath, `${lang}.traineddata`);
    if ((await ifMissing(fs.lstat(file)))?.isFile()) continue;
    const base = process.env.DOKTIMOI_OCR_LANG_PATH || `${TESSDATA_URL}/${lang}/4.0.0_best_int`;
    let data;
    if (/^https?:\/\//i.test(base)) data = await download(`${base.replace(/\/$/, '')}/${lang}.traineddata.gz`);
    else data = await ifMissing(fs.readFile(path.join(base, `${lang}.traineddata.gz`))) ?? await fs.readFile(path.join(base, `${lang}.traineddata`));
    if (data[0] === 0x1f && data[1] === 0x8b) data = gunzipSync(data);
    // A proxy or captive portal can answer with an HTML page instead of the model file.
    if (data.length < 1024 || /^\s*</.test(data.subarray(0, 64).toString('latin1'))) throw new Error(`OCR language data for ${lang} from ${base} is not a traineddata file`);
    await atomicWrite(file, data);
  }
}
export const TESSDATA_URL = 'https://cdn.jsdelivr.net/npm/@tesseract.js-data';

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
    const executable = await findSoffice();
    // A fresh profile can make LibreOffice exit after initializing it without converting, so retry once.
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        await run(executable, [`-env:UserInstallation=${pathToFileURL(profile).href}`, '--headless', '--nologo', '--nodefault', '--norestore',
          '--convert-to', conversion[0], '--outdir', temp, input], { timeout: 120000, maxBuffer: 1024 * 1024, windowsHide: true });
      } catch (e) {
        if (e.code === 'ENOENT') throw Object.assign(new Error(`${{ '.rtf': 'RTF', '.xlsb': 'An .xlsb with images' }[extension] ?? `Legacy ${extension}`} requires LibreOffice; install it or set DOKTIMOI_SOFFICE to its executable`), { code: MISSING_CONVERTER });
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

async function findSoffice() {
  const candidates = officeCandidates();
  for (const candidate of candidates.slice(0, -1)) if (await fs.stat(candidate).catch(() => null)) return candidate;
  return candidates.at(-1);
}
