import fs from 'node:fs/promises';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import ignore from 'ignore';
import { textRecords, tableRecords, FRONT_MATTER } from './source-records.mjs';
import { fromMarkdown } from 'mdast-util-from-markdown';
import { MISSING_CONVERTER, NO_TEXT, UNREADABLE_IMAGE, createExtraction, decode, ifMissing, legacyOffice, programOnPath, tableCell, tableTitle, unreadableImage, utf8 } from './extraction.mjs';
import { markup, markupFormats } from './markup.mjs';
import { vocabulary, xmlFormats } from './xmldoc.mjs';
import { isSequence, sequence, sequenceFile } from './sequence.mjs';
import { OVERSIZED, codeBlock, codeParagraphs, continued, cutCode } from './code.mjs';

// Markdown variants whose embedded code or components are kept as source text.
const markdownVariants = {
  '.mdx': 'MDX: indexed as Markdown source; imports, JSX components and expressions are not evaluated.',
  '.qmd': 'Quarto: indexed as Markdown source; code chunks are not run, so their output is absent.',
  '.rmd': 'R Markdown: indexed as Markdown source; code chunks are not run, so their output is absent.',
};
const textFormats = new Set(['.md', '.markdown', '.txt', '.text', ...Object.keys(markdownVariants)]);
// Macro-enabled files and templates share their format's converter; legacy .doc, .rtf, .xls and .ppt go through LibreOffice.
const wordFormats = new Set(['.docx', '.docm', '.dotx', '.dotm', '.doc', '.rtf']);
const excelFormats = new Set(['.xlsx', '.xlsm', '.xltx', '.xltm', '.xlsb', '.xls', '.ods']);
const powerPointFormats = new Set(['.pptx', '.pptm', '.potx', '.potm', '.ppsx', '.ppsm', '.ppt']);
const MACROS = 'Macros are neither run nor indexed.';
const imageFormats = new Set(['.png', '.jpg', '.jpeg', '.webp', '.bmp', '.gif']);
/** Formats read as records with field labels; a folder made mostly of these starts with `files`. */
export const tabularFormats = new Set([...excelFormats, '.csv', '.tsv']);
export const supported = new Set([...textFormats, ...markupFormats.keys(), ...xmlFormats.keys(), ...wordFormats, ...excelFormats, ...powerPointFormats, '.odt', '.odp', '.pdf', ...imageFormats, '.tif', '.tiff', '.drawio', '.dio', '.sduml', '.svg', '.mmd', '.csv', '.tsv', '.yaml', '.yml', '.json', '.html', '.htm', '.ipynb', '.epub', '.eml', '.mbox', '.vtt', '.srt']);
/** Tells whether XML is a draw.io diagram, by its root element. */
const isDrawio = head => /^\uFEFF?\s*(?:<\?xml[^>]*\?>\s*)?(?:<!--(?:(?!-->)[\s\S])*-->\s*)*<(?:mxfile|mxGraphModel)[\s>]/.test(head);
/**
 * The lowercase extension that decides how a file is read. A Caddyfile usually has none and is known by its name.
 * @example formatOf('proxy/Caddyfile') // '.caddyfile'
 */
export const formatOf = source => /(?:^|\/)caddyfile$/i.test(source) ? '.caddyfile' : path.extname(source).toLowerCase();
const excluded = new Set(['node_modules', 'vendor', 'dist', 'build', 'coverage']);

// Faults of the installation, the computer or the index, by error code; ERR_INVALID_STATE is a closed database.
const HOST_CODES = new Set(['MODULE_NOT_FOUND', 'ERR_MODULE_NOT_FOUND', 'ERR_DLOPEN_FAILED', 'ENOSPC', 'EMFILE', 'ENFILE', 'ENOMEM', 'EROFS',
  'ERR_INVALID_STATE', 'DOKTIMOI_SOURCE_CHANGED', MISSING_CONVERTER]);
// The same faults where the error has no code. Anchored, since a parser's message can quote the document.
const HOST_MESSAGES = /^(?:Index lock lost|Index busy|Symlink in \w+ cache|(?:Cannot find|Failed to load) native binding|(?:DOMMatrix|ImageData|Path2D) is not defined)/;

/** Tells whether an error is a fault of the installation, the computer or the index, not of a document. */
function hostFault({ code, syscall, message }) {
  // Converters read documents from memory, so a failed file operation concerns the cache, a temporary folder or a package.
  return HOST_CODES.has(code) || String(code).startsWith('ERR_SQLITE') || !!syscall && !syscall.startsWith('spawn') || HOST_MESSAGES.test(message);
}

/**
 * Tells whether an error a converter threw costs only its own file. Host faults, also as the
 * cause of another error, must abort the update: they would mark every healthy file as failed.
 */
export function documentError(_source, error) {
  if (error.code === UNREADABLE_IMAGE) return true;
  for (let fault = error; fault; fault = fault.cause) if (hostFault(fault)) return false;
  return true;
}

/**
 * Checks every path component and rejects unsafe relative paths or symlinks.
 * With existingOnly, returns null if the final component is missing.
 * @example await safePath(root, 'guide.md')
 */
export async function safePath(root, relative, { existingOnly = false } = {}) {
  if (!relative || /^[a-z]:/i.test(relative) || relative.includes('\\') || relative.split('/').some(p => !p || p === '.' || p === '..')) {
    throw new Error('Expected a relative path inside the selected directory');
  }
  let current = root, stat;
  for (const part of relative.split('/')) {
    current = path.join(current, part);
    stat = await ifMissing(fs.lstat(current));
    if (stat?.isSymbolicLink()) throw new Error(`Symlink refused: ${relative}`);
  }
  return existingOnly && !stat ? null : current;
}

/** Treats missing ignore files as empty, including files removed after the path check. */
async function readIgnoreFile(root, relative) {
  const file = await safePath(root, relative, { existingOnly: true });
  return file ? decode(await ifMissing(fs.readFile(file), Buffer.alloc(0))) : '';
}

/** Parses the root's additional exclusion rules. */
async function readUserIgnore(root) {
  return ignore().add(await readIgnoreFile(root, '.doktimoiignore'));
}

/** Reads the first 4 KiB of a file, enough for an XML declaration, comments, a document type and the root element. */
async function xmlHead(file) {
  const handle = await fs.open(file, 'r');
  try {
    const { buffer, bytesRead } = await handle.read(Buffer.alloc(4096), 0, 4096, 0);
    const head = buffer.subarray(0, bytesRead);
    return head[0] === 0xff && head[1] === 0xfe ? head.toString('utf16le') : head.toString('utf8');
  } finally { await handle.close(); }
}

const isDocumentXml = head => isDrawio(head) || !!vocabulary(head);

const GIT_LOCATIONS = ['GIT_DIR', 'GIT_WORK_TREE', 'GIT_COMMON_DIR', 'GIT_INDEX_FILE', 'GIT_OBJECT_DIRECTORY'];

/**
 * A listed name in the form names are compared in: Git keeps the old spelling of a file renamed only in case.
 * shortcut: a case-sensitive volume on Windows or macOS counts as case-insensitive, so an ignored a.md beside a tracked A.md is indexed; upgrade if such folders appear.
 */
function foldName(name) {
  const composed = name.normalize('NFC');
  return ['win32', 'darwin'].includes(process.platform) ? composed.toLowerCase() : composed;
}

/**
 * Asks Git about tracked and untracked paths unless no enclosing repository can apply. Returns the
 * listed names and the folders above them, folded; a repository inside is listed by its folder's
 * name alone. With `nested`, only a repository at `root` itself counts.
 */
async function gitInventory(root, { nested = false } = {}) {
  if (!nested && !await mayUseGit(root)) return null;
  const git = await programOnPath('git');
  if (!git) return null;
  // The folder's own .git/config is not trusted: core.fsmonitor names a command to run (empty is off in every Git
  // version), and a missing object is fetched from a remote whose settings name one too.
  const env = { ...process.env, GIT_NO_LAZY_FETCH: '1', GIT_ALLOW_PROTOCOL: 'none' };
  if (nested) {
    for (const name of GIT_LOCATIONS) delete env[name];
    env.GIT_CEILING_DIRECTORIES = path.dirname(root);
  }
  try {
    const { stdout } = await promisify(execFile)(git, ['-c', 'core.fsmonitor=', 'ls-files', '--cached', '--others', '--exclude-standard', '-z', '--', '.'],
      { cwd: root, env, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, windowsHide: true });
    const files = new Set(stdout.split('\0').map(foldName));
    const dirs = new Set();
    for (const file of files) {
      let dir = path.posix.dirname(file);
      while (dir !== '.') { dirs.add(dir); dir = path.posix.dirname(dir); }
    }
    return { files, dirs };
  } catch (error) {
    // A sandbox may refuse to start Git (Codex's unelevated Windows sandbox throws EPERM): treat it as absent.
    // shortcut: the fallback walk applies only .gitignore files inside the folder, not parent or global excludes; upgrade if sandboxed indexes diverge.
    if (!['ENOENT', 'EPERM', 'EACCES'].includes(error.code) && error.code !== 128) throw error;
    return null;
  }
}

/** A gitfile, worktree, bare repository, location override or uncertain filesystem check requires Git itself. */
async function mayUseGit(root) {
  if (GIT_LOCATIONS.some(name => process.env[name] !== undefined)) return true;
  try {
    let dir = await fs.realpath(root);
    if (dir !== path.resolve(root)) return true;
    for (;;) {
      if (await ifMissing(fs.lstat(path.join(dir, '.git'))) || await ifMissing(fs.lstat(path.join(dir, 'HEAD')))) return true;
      const parent = path.dirname(dir);
      if (parent === dir) return false;
      dir = parent;
    }
  } catch {
    return true;
  }
}

/** Lists eligible sources and unsupported files without blocking concurrent writers during Git discovery.
 * @example const { files, unsupported } = await inventory(root);
 */
export async function inventory(root) {
  const userIgnore = await readUserIgnore(root);
  const files = [];
  const unsupported = [];
  /**
   * Applies inherited ignore rules before descending into eligible subfolders. `git` is the listing
   * of the repository whose folder is `repository`, relative to the root, or null without Git.
   */
  async function visit(dir, rules, git, repository) {
    const relativeDir = path.relative(root, dir).split(path.sep).join('/');
    const text = await readIgnoreFile(root, [relativeDir, '.gitignore'].filter(Boolean).join('/'));
    const localRules = [...rules, { base: relativeDir, matcher: ignore().add(text) }];
    for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
      if (entry.name.startsWith('.') || entry.name.startsWith('~$') || excluded.has(entry.name) || entry.isSymbolicLink()) continue;
      const relative = [relativeDir, entry.name].filter(Boolean).join('/');
      if (userIgnore.ignores(relative + (entry.isDirectory() ? '/' : ''))) continue;
      const listed = git && foldName(repository ? relative.slice(repository.length + 1) : relative);
      if (!git) {
        let ignored = false;
        for (const { base, matcher } of localRules) {
          const result = matcher.test((base ? relative.slice(base.length + 1) : relative) + (entry.isDirectory() ? '/' : ''));
          if (result.ignored || result.unignored) ignored = result.ignored;
        }
        if (ignored) continue;
      }
      if (entry.isDirectory()) {
        const child = path.join(dir, entry.name);
        if (!git || git.dirs.has(listed)) await visit(child, localRules, git, repository);
        // Git names a repository inside this one, a submodule or not, but none of its files: its own Git lists them.
        // shortcut: one Git process per nested repository on every listing; cache the listings if folders with hundreds of them appear.
        else if (git.files.has(listed) || git.files.has(`${listed}/`)) {
          const own = await ifMissing(fs.lstat(path.join(child, '.git')));
          await visit(child, own ? [] : localRules, own ? await gitInventory(child, { nested: true }) : null, relative);
        }
      }
      else if (entry.isFile() && (!git || git.files.has(listed))) {
        if (supported.has(formatOf(entry.name)) || entry.name.toLowerCase().endsWith('.drawio.xml')) files.push(relative);
        // XML is indexed only when its root names a document vocabulary or a draw.io diagram, never configuration or data.
        else if (path.extname(entry.name).toLowerCase() === '.xml' && isDocumentXml(await xmlHead(path.join(dir, entry.name)))) files.push(relative);
        else unsupported.push(relative);
      }
    }
  }
  await visit(root, [], await gitInventory(root), '');
  return { files: files.sort(), unsupported: unsupported.sort() };
}

// Keep Markdown blocks and individual list items intact; large lists split only between items. A
// heading directly followed by another heading stays with it, so no chunk is a bare heading.
// `headings` is the open heading path, updated in place, so notebook cells continue their section.
export function chunkMarkdown(text, source, locationKind = 'lines', headings = []) {
  const chunks = [];
  let pending = [];
  let length = 0;
  function flush() {
    if (!pending.length) return;
    const first = pending[0].position;
    const last = pending.at(-1).position;
    const body = text.slice(first.start.offset, last.end.offset);
    const heading = headings.filter(Boolean).join(' > ');
    chunks.push({ source, location: `${locationKind}:${first.start.line}-${last.end.line}`, heading: pending[0].part ? continued(heading) : heading, text: body });
    pending = [];
    length = 0;
  }
  const sizeOf = node => node.position.end.offset - node.position.start.offset;
  // CommonMark reads YAML front matter as a rule plus a setext heading holding every field. Parse
  // it blanked out (positions stay) and keep it as one block of the first chunk, headed by its title.
  let front = FRONT_MATTER.exec(text)?.[0];
  const parsed = fromMarkdown(front ? front.replace(/[^\r\n]/g, ' ') + text.slice(front.length) : text);
  const blocks = parsed.children.flatMap(node => node.type === 'list' && sizeOf(node) > 2400 ? node.children
    : node.type === 'html' && sizeOf(node) > OVERSIZED ? splitLines(text, node)
    : node.type === 'code' && sizeOf(node) > OVERSIZED ? codeParts(text, node) : [node]);
  if (front) {
    blocks.unshift({ type: 'frontMatter', position: { start: { line: 1, offset: 0 }, end: { line: front.split('\n').length, offset: front.length } } });
    headings[0] = /^title:[ \t]*["']?(.*?)["']?[ \t]*$/m.exec(front)?.[1];
  }
  for (const node of blocks) {
    if (node.type === 'heading') {
      if (pending.some(block => block.type !== 'heading')) flush();
      if (front) { headings.length = 0; front = null; }
      headings.length = node.depth;
      headings[node.depth - 1] = text.slice(node.position.start.offset, node.position.end.offset).replace(/^#+\s*/, '');
    }
    const size = sizeOf(node);
    // A part of a long block stands alone: what follows it is no longer code.
    if (node.part || pending.at(-1)?.part || length + size > 2400 && pending.some(block => block.type !== 'heading')) flush();
    pending.push(node);
    length += size;
  }
  flush();
  return chunks;
}


/** Cuts a long code block at its natural borders; all parts but the first are marked as such. */
function codeParts(text, node) {
  const { line, offset } = node.position.start, lines = text.slice(offset, node.position.end.offset).split('\n');
  const starts = [offset];
  for (const content of lines) starts.push(starts.at(-1) + content.length + 1);
  return cutCode(lines).map(({ start, end }) => ({ type: 'code', part: start > 0,
    position: { start: { line: line + start, offset: starts[start] }, end: { line: line + end, offset: starts[end + 1] - 1 } } }));
}

/** Cuts a long HTML block, usually a table, at line ends into blocks of about 2400 characters.
 * @example splitLines(text, node) // [{ type: 'html', position: { start: { line: 4, offset: 90 }, end: { line: 40, offset: 2480 } } }, ...]
 */
function splitLines(text, node) {
  const parts = [];
  let { line, offset } = node.position.start;
  let start = { line, offset };
  const lines = text.slice(offset, node.position.end.offset).split('\n');
  for (const [i, content] of lines.entries()) {
    const end = { line, offset: offset + content.length };
    const next = lines[i + 1];
    if (next === undefined || end.offset + 1 + next.length - start.offset > 2400) {
      parts.push({ type: node.type, position: { start, end } });
      start = { line: line + 1, offset: end.offset + 1 };
    }
    line++;
    offset = end.offset + 1;
  }
  return parts;
}

// Cells are often padded with runs of spaces for layout; shown text keeps one. The indentation of a
// cell's later lines is code or an outline and stays. Records keep the value.
const spaced = value => value.replace(/(?<![\n \t\u00a0])[ \t\u00a0]{2,}/g, ' ').replace(/ +$/gm, '').trim();

/**
 * Renders Word tables as pipe tables, one row per line with the first row as header. The GFM
 * plugin keeps a table without a header row as raw HTML and breaks rows at cell paragraphs;
 * Word tables have neither header markup nor single-paragraph cells.
 */
function wordTables(converter) {
  // A damaged file can claim a cell over millions of columns; HTML allows at most 1000 as well.
  const span = (cell, name) => Math.min(1000, Math.max(1, Number(cell.getAttribute?.(name)) || 1));
  const cellText = (content, node) => {
    const code = Array.from(node.childNodes).filter(child => child.textContent.trim());
    return code.length && code.every(child => child.nodeName === 'PRE') ? tableCell(code.map(child => child.textContent.trimEnd()).join('\n').replace(/\n/g, '<br>'))
      : tableCell(content.trim().replace(/\s*\n+\s*/g, ' '));
  };
  const width = row => Array.from(row.children ?? row.childNodes).filter(cell => /^T[DH]$/.test(cell.nodeName))
    .reduce((sum, cell) => sum + (cell.taken ?? 0) + span(cell, 'colspan'), 0);
  const tableOf = node => { for (let p = node.parentNode; p; p = p.parentNode) if (p.nodeName === 'TABLE') return p; };
  // Places that a cell from a row above reaches into, for each cell of the table.
  const before = node => {
    const table = tableOf(node), open = [];
    for (const row of Array.from(table.getElementsByTagName('tr')).filter(row => tableOf(row) === table)) {
      let column = 0;
      const next = () => { let taken = 0; while (open[column] > 0) { open[column++]--; taken++; } return taken; };
      for (const cell of Array.from(row.childNodes).filter(cell => /^T[DH]$/.test(cell.nodeName))) {
        cell.taken = next();
        for (let k = span(cell, 'colspan'); k > 0; k--) open[column++] = (Number(cell.getAttribute('rowspan')) || 1) - 1;
      }
      while (column < open.length) open[column++]--;
    }
  };
  converter.addRule('word-cell', { filter: ['th', 'td'], replacement: (content, node) => {
    if (node.taken === undefined) before(node);
    return `${' |'.repeat(node.taken)} ${cellText(content, node)} |${' |'.repeat(span(node, 'colspan') - 1)}`;
  } });
  converter.addRule('word-row', { filter: 'tr', replacement: (content, node) => {
    const table = tableOf(node);
    const rows = table ? Array.from(table.getElementsByTagName('tr')).filter(row => tableOf(row) === table) : [];
    const columns = rows.reduce((most, row) => Math.max(most, width(row)), 1);
    const line = `|${content.replace(/\n+/g, ' ')}${' |'.repeat(Math.max(0, columns - width(node)))}`;
    return `\n${line}${rows[0] === node ? `\n|${' --- |'.repeat(columns)}` : ''}`;
  } });
  converter.addRule('word-table', { filter: 'table', replacement: content => `\n\n${content.replace(/\n{2,}/g, '\n').trim()}\n\n` });
  // A frame around code is often a table of one cell. Turndown asks the rule added last first.
  converter.addRule('word-frame', { filter: node => node.nodeName === 'TABLE' && node.querySelectorAll('td, th').length === 1 && !!node.querySelector('pre'),
    replacement: (_, node) => Array.from(node.querySelector('td, th').childNodes).filter(child => child.textContent.trim())
      .map(child => child.nodeName === 'PRE' ? codeBlock(child.textContent) : `\n\n${child.textContent.trim()}\n\n`).join('') });
}

/**
 * Headings in a template's own styles: Word lists a paragraph in its outline when its style, or one that it is based on,
 * has an outline level. Mammoth knows only the built-in heading styles.
 */
async function outlineStyles(buffer) {
  // A style sheet that cannot be read costs only these headings: Mammoth reads the text without it.
  try { return await readOutlineStyles(buffer); } catch { return []; }
}

async function readOutlineStyles(buffer) {
  const [{ openZip }, { elements, xml }] = await Promise.all([import('./archive.mjs'), import('./office.mjs')]);
  const zip = await openZip(buffer, 'Word');
  if (!zip.has('word/styles.xml')) return [];
  const value = (node, name) => { const child = node && elements(node, name)[0]; return child?.getAttribute('w:val'); };
  const styles = new Map(elements(xml((await zip.read('word/styles.xml')).toString('utf8')), 'style').filter(style => style.getAttribute('w:type') === 'paragraph').map(style => [style.getAttribute('w:styleId'), style]));
  const level = (id, depth = 0) => { const style = styles.get(id); return !style || depth > 20 ? undefined : value(style, 'outlineLvl') ?? level(value(style, 'basedOn'), depth + 1); };
  return [...styles].map(([id, style]) => [value(style, 'name'), Number(level(id) ?? 9)])
    .filter(([name, at]) => name && at < 6 && !/^(?:heading \d|title|subtitle)$/i.test(name));
}

// Images that could not be read lead the warnings, since a search result shows only their start,
// and leave the source unextracted, so coverage notes and build --strict report the gap.
const withSkippedImages = (skippedImages = [], warnings) => ({ warnings: [...skippedImages, ...warnings], ...(skippedImages.length > 0 && { unextracted: true }) });

// A segment with `headings` (an array shared by the segments of one document) keeps its Markdown
// heading path across segments, after its own heading: `Page 3 > Required Actions`.
export const segmentChunks = (source, segments) => segments.flatMap(segment => chunkMarkdown(segment.text, source, segment.location, segment.headings)
  .map(chunk => ({ ...chunk, heading: segment.headings && chunk.heading ? `${segment.heading} > ${chunk.heading}` : segment.heading, visual: segment.visual, regions: segment.regions,
    ...(Number.isFinite(segment.confidence) && { confidence: Math.round(segment.confidence) }) })));

/**
 * The index of a sheet's row of column headings. Sheets often start with a title or a few lines about the report: the
 * first row about as wide as the rows after it, among the first 20, names the columns if it holds only text and no row
 * before it can be one with empty cells. Otherwise 0, the first row. A row that leaves the first column of the headings
 * empty groups columns (`2023` above `Men` and `Women`) and decides nothing.
 */
export function headingRow(rows) {
  const filled = cells => cells.filter(cell => String(cell.raw ?? '').trim());
  const text = cell => typeof cell.raw === 'string' && !cell.formula;
  for (const [i, cells] of rows.slice(0, 20).entries()) {
    const after = rows.slice(i + 1, i + 31).map(row => filled(row).length).sort((a, b) => a - b), own = filled(cells);
    if (after.length && own.length > 1 && own.length >= after[after.length >> 1] * 0.6) return own.every(text) ? i : 0;
    if (own.filter(text).length > 1 && own[0].column === Math.min(...rows.slice(i, i + 31).flatMap(row => filled(row).map(cell => cell.column)))) return 0;
  }
  return 0;
}

/**
 * The rows that name columns together with the row of headings, as [first, last]: rows of text directly above and below it that
 * leave its first column empty, as the parts of a heading over two or three rows do.
 */
export function headingRows(rows, heads) {
  const part = cells => cells?.length > 0 && cells[0].column > rows[heads][0].column && cells.every(cell => typeof cell.raw === 'string' && !cell.formula);
  let first = heads, last = heads;
  while (heads - first < 2 && part(rows[first - 1])) first--;
  while (last - heads < 2 && part(rows[last + 1])) last++;
  return [first, last];
}

export async function convert(source, buffer, extraction) {
  if (!extraction) {
    const context = createExtraction();
    try { return await convert(source, buffer, context); } finally { await context.close(); }
  }
  const result = await convertFile(source, buffer, extraction);
  const records = result.records ?? result.chunks.flatMap(textRecords);
  for (const record of records) for (const field of record.fields) {
    if (field.value == null) continue;
    const quantity = /^([-−–]?\d+(?:[.,]\d+)?)\s+([\p{L}][\p{L}\d/%.-]{0,19})$/u.exec(field.value);
    if (quantity) { field.numeric = quantity[1]; field.unit = quantity[2]; }
    else if (/^[-−–]?\d+(?:[.,]\d+)?$/.test(field.value)) {
      const unit = /\(([\p{L}][\p{L}\d/%.-]{0,19})\)$/u.exec(field.label)?.[1];
      if (unit) field.unit = unit;
    }
  }
  if (records.length) result.records = records;
  return result;
}

async function convertFile(source, buffer, extraction) {
  const extension = formatOf(source);
  if (extension === '.txt' || extension === '.text') {
    const text = utf8(buffer);
    // SequenceDiagram.org saves its diagrams as .txt.
    if (isSequence(text)) return sequence(source, text);
  }
  if (textFormats.has(extension)) return { chunks: chunkMarkdown(utf8(buffer), source), warnings: markdownVariants[extension] ? [markdownVariants[extension]] : [] };
  if (markupFormats.has(extension)) return markup(source, buffer, markupFormats.get(extension));
  const head = extension === '.xml' ? buffer[0] === 0xff && buffer[1] === 0xfe ? buffer.subarray(0, 8192).toString('utf16le') : buffer.subarray(0, 4096).toString('utf8') : '';
  if (['.drawio', '.dio'].includes(extension) || source.toLowerCase().endsWith('.drawio.xml') || isDrawio(head)) return (await import('./drawio.mjs')).drawio(source, buffer);
  if (extension === '.xml' || xmlFormats.has(extension)) {
    const kind = vocabulary(head || (buffer[0] === 0xff && buffer[1] === 0xfe ? buffer.subarray(0, 8192).toString('utf16le') : buffer.subarray(0, 4096).toString('utf8')), extension);
    if (!kind) throw new Error('Invalid XML document: not DocBook, DITA, JATS or Akoma Ntoso');
    const result = await (await import('./xmldoc.mjs')).xmldoc(source, buffer, kind);
    return { chunks: chunkMarkdown(result.text, source, 'extracted-lines'), warnings: result.warnings, ...(result.unextracted && { unextracted: true }) };
  }
  if (extension === '.html' || extension === '.htm') {
    const result = (await import('./html.mjs')).html(buffer);
    return { chunks: chunkMarkdown(result.text, source, 'extracted-lines'), warnings: result.warnings };
  }
  if (extension === '.ipynb') return (await import('./notebook.mjs')).notebook(source, buffer);
  if (extension === '.epub') return (await import('./epub.mjs')).epub(source, buffer, extraction);
  if (extension === '.vtt' || extension === '.srt') return (await import('./subtitles.mjs')).subtitles(source, buffer, extension.slice(1));
  if (extension === '.eml' || extension === '.mbox') {
    const mail = await import('./email.mjs');
    if (extension === '.mbox') return mail.mbox(source, buffer);
    const { files, ...message } = mail.email(source, buffer, name => supported.has(formatOf(name)) && !/\.(?:eml|mbox)$/i.test(name));
    message.records = message.chunks.flatMap(textRecords);
    for (const { number, name, bytes } of files) {
      try {
        const inside = await convertFile(name, bytes, extraction), at = item => ({ ...item, location: `attachment:${number}:${item.location}` });
        for (const chunk of inside.chunks) message.chunks.push({ ...at(chunk), source, heading: [name.replace(/\s+/g, ' '), chunk.heading].filter(Boolean).join(' > ') });
        for (const record of inside.records ?? inside.chunks.flatMap(textRecords)) message.records.push(at(record));
        message.warnings.push(...inside.warnings.map(warning => `${name}: ${warning}`));
        if (inside.unextracted) message.unextracted = true;
      } catch (error) {
        // A full disk or a missing package is no fault of this file; a missing converter is, until build finds it.
        if (!documentError(name, error) && error.code !== MISSING_CONVERTER) throw error;
        message.unextracted = true; message.warnings.unshift(`${name}: not extracted; ${error.message}`);
      }
    }
    return message;
  }
  if (extension === '.csv' || extension === '.tsv') return (await import('./structured.mjs')).csv(source, buffer);
  if (['.json', '.yaml', '.yml'].includes(extension)) return (await import('./structured.mjs')).structured(source, buffer, extension === '.json');
  if (extension === '.sduml') return sequenceFile(source, buffer);
  if (extension === '.mmd') return (await import('./structured.mjs')).mermaid(source, buffer);
  if (extension === '.svg') {
    const result = (await import('./svg.mjs')).svg(source, buffer);
    return result.chunks ? result : { chunks: chunkMarkdown(result.text, source, 'extracted-lines'), warnings: result.warnings };
  }
  if (extension === '.ppt' && !buffer.subarray(0, 8).equals(Buffer.from('d0cf11e0a1b11ae1', 'hex'))) throw new Error('Invalid PPT presentation');
  if (powerPointFormats.has(extension) || extension === '.pdf' || extension === '.odp') {
    const result = extension === '.pdf' ? await extraction.pdf(buffer) : extension === '.odp' ? await (await import('./opendocument.mjs')).odp(buffer, extraction)
      : await (await import('./office.mjs')).powerpoint(extension === '.ppt' ? await legacyOffice(buffer, '.ppt') : buffer, extraction);
    return { chunks: segmentChunks(source, result.segments), ...withSkippedImages(result.skippedImages, [...result.warnings, ...(/m$/.test(extension) ? [MACROS] : [])]) };
  }
  if (extension === '.odt') {
    const result = await (await import('./opendocument.mjs')).odt(buffer, extraction);
    return { chunks: [...chunkMarkdown(result.text, source, 'extracted-lines'), ...segmentChunks(source, result.segments)], ...withSkippedImages(result.skippedImages, result.warnings) };
  }
  if (imageFormats.has(extension)) {
    const diagram = extension === '.png' && (await import('./drawio.mjs')).embeddedDiagram(buffer);
    if (diagram) {
      const result = (await import('./drawio.mjs')).drawio(source, Buffer.from(diagram));
      return { chunks: result.chunks, warnings: ['PNG: draw.io export indexed from its embedded diagram.', ...result.warnings] };
    }
    const result = await extraction.ocr(buffer);
    return { chunks: segmentChunks(source, [{ text: result.text || NO_TEXT, location: 'ocr-lines',
      heading: `Image OCR (confidence ${Math.round(result.confidence ?? 0)})`, visual: result.visual, regions: result.regions, confidence: result.confidence }]),
      warnings: [result.unavailable ? `Image OCR unavailable; ${result.unavailable}.` : result.disabled ? 'Image OCR is disabled.' : 'Image: OCR may misread text or miss ticks in boxes; diagrams require visual inspection.',
        ...(extension === '.gif' ? ['GIF: only the first frame is OCRed.'] : [])] };
  }
  // Scanned TIFF pages become PDF page images with the scan's own compressed data, rendered and OCRed page by page.
  if (extension === '.tif' || extension === '.tiff') {
    const result = await extraction.pdf((await import('./tiff.mjs')).tiffPdf(buffer).pdf);
    return { chunks: segmentChunks(source, result.segments), warnings: [...result.warnings.filter(warning => !warning.startsWith('PDF: ')).map(warning => warning.replace(/^PDF page/, 'TIFF page')),
      'TIFF: pages are OCRed as images; layout and diagrams need visual inspection.'] };
  }
  if (wordFormats.has(extension)) {
    if (extension === '.rtf' && !/^\s*\{\\rtf/.test(buffer.subarray(0, 64).toString('latin1'))) throw new Error('Invalid RTF document');
    if (extension === '.doc' || extension === '.rtf') buffer = await legacyOffice(buffer, extension);
    await (await import('./archive.mjs')).checkArchiveSize(buffer);
    const [{ default: mammoth }, { default: Turndown }, { default: gfm }] = await Promise.all([
      import('mammoth'), import('turndown'), import('turndown-plugin-gfm'),
    ]);
    const images = [], skippedImages = [];
    let imageError;
    const outline = new Map(await outlineStyles(buffer)), words = node => node.value ?? (node.children ?? []).map(words).join('');
    // Some templates use a heading style for whole paragraphs.
    const plainWhenLong = paragraph => outline.has(paragraph.styleName) && words(paragraph).length > 200 ? { ...paragraph, styleId: null, styleName: null } : paragraph;
    const result = await mammoth.convertToHtml({ buffer }, {
      externalFileAccess: false,
      includeEmbeddedStyleMap: false,
      // Word's built-in title styles are headings; comments are kept after the text, each marked
      // where it is anchored, since reviewers' remarks can qualify a passage.
      transformDocument: document => codeParagraphs(mammoth.transforms.paragraph(plainWhenLong)(document)),
      styleMap: [...outline].map(([name, at]) => `p[style-name='${name.replace(/[\\']/g, '\\$&')}'] => h${at + 1}:fresh`).concat("p[style-name='doktimoi code'] => pre:separator('\n')", "p[style-name='Title'] => h1:fresh", "p[style-name='Subtitle'] => h2:fresh", 'p.Title => h1:fresh', 'p.Subtitle => h2:fresh', 'comment-reference => sup'),
      convertImage: mammoth.images.imgElement(async image => {
        const entry = { number: images.length + 1 };
        images.push(entry);
        try {
          let raw;
          // Mammoth reads the image from the in-memory archive and refuses linked files, so a failed read
          // concerns this image alone; its reader throws a TypeError when the part is absent.
          try { raw = await image.readAsBuffer(); }
          catch (error) { throw unreadableImage(error instanceof TypeError ? 'the image part is missing' : error.message, error); }
          Object.assign(entry, await extraction.ocr(raw));
        } catch (error) {
          if (error.code !== UNREADABLE_IMAGE) { imageError ??= error; throw error; }
          entry.skipped = true;
          skippedImages.push(`Image not extracted: image:${entry.number}${image.contentType ? ` (${image.contentType})` : ''}; ${error.message}.`);
          return { src: `doktimoi-image:${entry.number}`, alt: `Image ${entry.number}; not extracted` };
        }
        return { src: `doktimoi-image:${entry.number}`, alt: `Image ${entry.number}; OCR indexed separately` };
      }),
    });
    // Mammoth converts image callback failures to warnings; an incomplete index must fail.
    if (imageError) throw new Error(`Word image extraction failed: ${imageError.message}`, { cause: imageError });
    const converter = new Turndown({ headingStyle: 'atx' });
    converter.use(gfm.gfm);
    converter.keep(['sup', 'sub']);
    converter.addRule('image-reference', { filter: 'img', replacement: (_, node) => `[${node.getAttribute('alt')}]` });
    wordTables(converter);
    converter.addRule('checkbox', { filter: node => node.nodeName === 'INPUT' && node.type === 'checkbox', replacement: (_, node) => node.hasAttribute('checked') ? '[x] ' : '[ ] ' });
    converter.addRule('code', { filter: 'pre', replacement: (_, node) => codeBlock(node.textContent) });
    // Comment and note marks: the label stays ([RV1]), the back links (↑) to the mark go.
    converter.addRule('note-mark', { filter: node => node.nodeName === 'SUP' && /^#(?:comment|footnote|endnote)-/.test(node.querySelector?.('a')?.getAttribute('href') ?? ''),
      replacement: content => content.replace(/\[(\\?\[[^\]]*\]?)\]\([^)]*\)/, '$1') });
    converter.addRule('back-link', { filter: node => node.nodeName === 'A' && node.textContent.trim() === '↑', replacement: () => '' });
    // Italics mark titles and template instructions in Word; the underscores around every run
    // cost tokens and split phrases without adding meaning. Bold stays: it marks terms and labels.
    converter.addRule('plain-emphasis', { filter: ['em', 'i'], replacement: content => content });
    const text = converter.turndown(result.value);
    return { chunks: [...chunkMarkdown(text, source, 'extracted-lines'), ...segmentChunks(source, images.filter(image => !image.skipped).map(image => ({ text: image.text || NO_TEXT,
      location: `image:${image.number}:ocr-lines`, heading: `Image ${image.number} OCR (confidence ${Math.round(image.confidence ?? 0)})`, visual: image.visual, regions: image.regions, confidence: image.confidence })))],
      ...withSkippedImages(skippedImages, ['Word: layout and tracked changes are not fully represented.',
        ...(images.some(image => image.disabled) ? ['Word image OCR is disabled.'] : []),
        ...(images.find(image => image.unavailable) ? [`Word image OCR unavailable; ${images.find(image => image.unavailable).unavailable}.`] : []),
        ...(images.some(image => !image.skipped && !image.unavailable && !image.disabled) ? ['Word images: OCR may misread text or miss ticks in boxes; inspect images for critical facts and diagram meaning.'] : []),
        ...(/m$/.test(extension) ? [MACROS] : []),
        // Mammoth's note that a format would not show in web browsers is about HTML output, never shown here.
        ...result.messages.map(m => m.message).filter(message => !/unlikely to display in web browsers/.test(message))]) };
  }
  if (excelFormats.has(extension)) {
    if (extension !== '.xls' && !buffer.subarray(0, 4).equals(Buffer.from([0x50, 0x4b, 3, 4]))) throw new Error(`Invalid ${extension.slice(1).toUpperCase()} archive`);
    if (extension === '.xls' && !buffer.subarray(0, 8).equals(Buffer.from('d0cf11e0a1b11ae1', 'hex')) &&
      !(buffer[0] === 9 && [0, 2, 4, 8].includes(buffer[1]))) throw new Error('Invalid XLS workbook');
    // OpenDocument images are read first: that also reports a password-protected sheet clearly.
    const odsImages = extension === '.ods' ? await (await import('./opendocument.mjs')).odsImages(buffer, extraction) : null;
    if (!['.xls', '.ods'].includes(extension)) await (await import('./archive.mjs')).checkArchiveSize(buffer);
    const XLSX = await import('xlsx');
    // SheetJS logs every OpenDocument conditional number format it simplifies, used or not (LibreOffice
    // defines a dozen). Cell values stay exact, so the log is noise on the CLI's stderr.
    const log = console.error;
    let workbook;
    console.error = (...args) => { if (!/^ODS number format may be incorrect/.test(args[0])) log(...args); };
    try { workbook = XLSX.read(buffer, { type: 'buffer', cellFormula: true, sheetStubs: true, cellNF: true, cellDates: false, dateNF: 'yyyy-mm-dd', bookVBA: false, bookFiles: extension === '.xlsb' }); }
    finally { console.error = log; }
    const { spreadsheetImages, legacyHasDrawings } = await import('./office.mjs');
    // Binary workbooks keep pictures in XML drawing parts that only LibreOffice maps to their sheets.
    const legacy = extension === '.xls' || extension === '.xlsb';
    const drawings = extension === '.xls' ? legacyHasDrawings(buffer, XLSX) : extension !== '.xlsb' || workbook.keys.some(name => /^xl\/drawings\/[^/]+\.xml$/i.test(name));
    const images = odsImages ?? (drawings ? await spreadsheetImages(legacy ? await legacyOffice(buffer, extension) : buffer, extraction) : { segments: [], warnings: [] });
    const chunks = [], records = [];
    for (const name of workbook.SheetNames) {
      const sheet = workbook.Sheets[name];
      const rows = new Map();
      // Enumerate populated cells, not a potentially enormous sparse !ref rectangle.
      for (const address of Object.keys(sheet).filter(k => /^[A-Z]+[1-9]\d*$/.test(k))) {
        const cell = sheet[address];
        const row = XLSX.utils.decode_cell(address).r + 1;
        const missingCache = images.missingCaches?.get(name)?.has(address);
        const raw = missingCache ? null : cell.v ?? null;
        const display = raw == null ? null : cell.w ?? String(raw);
        const value = cell.f ? `formula=${cell.f}; cached=${JSON.stringify(raw)}` : cell.v;
        const notes = (cell.c ?? []).map(({ a, t }) => a && !t.startsWith(a) ? `${a}: ${t}` : t).filter(note => note?.trim());
        if (value === undefined && !notes.length) continue;
        const cells = rows.get(row) ?? [];
        cells.push({ coordinate: address, column: XLSX.utils.decode_cell(address).c, raw, value: display, empty: value === undefined,
          ...(cell.f && { formula: cell.f, cached: raw }), text: `${address}=${JSON.stringify(typeof value === 'string' ? spaced(value) : value ?? '')}${cell.z && cell.z !== 'General' ? ` [${cell.z}]` : ''}${display !== null && display !== String(raw) ? ` display=${JSON.stringify(display)}` : ''}${notes.map(note => ` comment=${JSON.stringify(spaced(note))}`).join('')}` });
        rows.set(row, cells);
      }
      const entries = [...rows].sort(([a], [b]) => a - b);
      for (const [, cells] of entries) cells.sort((a, b) => a.column - b.column);
      const renderCells = cells => cells.map(cell => cell.text).join(' | ');
      const heads = headingRow(entries.map(([, cells]) => cells)), [from, to] = entries.length ? headingRows(entries.map(([, cells]) => cells), heads) : [0, 0];
      const headed = entries[to]?.[0], header = entries.slice(from, to + 1).map(([, cells]) => renderCells(cells)).join(' | ');
      const title = tableTitle(entries.slice(0, from).flatMap(([, cells]) => cells.map(cell => typeof cell.raw === 'string' ? cell.raw : '')));
      const sheetRows = [];
      let group = [], length = 0;
      const flush = () => {
        if (!group.length) return;
        chunks.push({ source, location: `${name}!rows:${group[0][0]}-${group.at(-1)[0]}`, heading: `${name}${workbook.Workbook?.Sheets?.find(s => s.name === name)?.Hidden ? ' (hidden)' : ''}${title}`,
          text: `${group[0][0] <= headed ? '' : `context: ${header}\n`}${group.map(([, line]) => line).join('\n')}` });
        for (const [row] of group) {
          // A cell with nothing but a comment is no value.
          const cells = rows.get(row).filter(cell => !cell.empty).map(({ text, empty, ...cell }) => cell);
          if (cells.length) sheetRows.push({ row, location: chunks.at(-1).location, cells });
        }
        group = []; length = 0;
      };
      for (const [row, cells] of entries) {
        const line = renderCells(cells);
        if (length + line.length > 2000) flush();
        group.push([row, line]); length += line.length;
      }
      flush();
      // What stands above the headings has no name; the headings belong to the rows below them.
      for (const record of [...sheetRows.slice(0, heads).map(({ row, location, cells }) => ({ sheet: name, row, location, fields: cells.map(cell => ({ ...cell, label: '' })) })),
        ...tableRecords(name, sheetRows.slice(heads), sheet['!merges'])]) records.push(record);
    }
    const scans = segmentChunks(source, images.segments);
    chunks.push(...scans);
    records.push(...scans.flatMap(textRecords));
    return { chunks, records, ...withSkippedImages(images.skippedImages, [`${extension === '.ods' ? 'OpenDocument spreadsheet' : 'Excel'}: formulas are not recalculated; cached results may be stale. Charts, in-cell rich-data images and embedded objects may need inspection.`,
      ...images.warnings, ...(/m$/.test(extension) ? [MACROS] : [])]) };
  }
  throw new Error(`Unsupported source format: ${extension}`);
}
