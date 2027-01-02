import { chunkMarkdown, segmentChunks } from './sources.mjs';
import { elements, picture } from './office.mjs';
import { html } from './html.mjs';
import { openZip, parseXml, resolvePart } from './archive.mjs';

const XHTML = new Set(['application/xhtml+xml', 'text/html']);
const attribute = (node, name) => node.getAttribute(name) || Array.from(node.attributes ?? []).find(a => a.localName === name)?.value || '';
const text = node => node?.textContent.replace(/\s+/g, ' ').trim() ?? '';

// EPUB permits UTF-16 XHTML; the HTML converter reads UTF-8.
function utf8Of(buffer) {
  if (buffer[0] === 0xff && buffer[1] === 0xfe) return Buffer.from(new TextDecoder('utf-16le').decode(buffer), 'utf8');
  if (buffer[0] === 0xfe && buffer[1] === 0xff) return Buffer.from(new TextDecoder('utf-16be').decode(buffer), 'utf8');
  return buffer;
}

/** Maps chapter paths to their table-of-contents titles from the EPUB 3 nav document or the EPUB 2 NCX; a broken TOC gives no titles. */
async function contents(pkg, items, spine) {
  const nav = [...items.values()].find(item => /(?:^|\s)nav(?:\s|$)/.test(item.properties));
  const ncx = items.get(attribute(spine, 'toc')) ?? [...items.values()].find(item => item.type === 'application/x-dtbncx+xml');
  const labels = new Map();
  const add = (base, href, label) => {
    const part = resolvePart(base, href);
    if (part && label && !labels.has(part)) labels.set(part, label);
  };
  try {
    if (nav?.path) {
      const doc = parseXml((await pkg.read(nav.path)).toString('utf8'));
      const toc = elements(doc, 'nav').find(node => /(?:^|\s)toc(?:\s|$)/.test(attribute(node, 'type'))) ?? elements(doc, 'nav')[0];
      for (const link of toc ? elements(toc, 'a') : []) add(nav.path, link.getAttribute('href'), text(link));
    } else if (ncx?.path) {
      const doc = parseXml((await pkg.read(ncx.path)).toString('utf8'));
      for (const point of elements(doc, 'navPoint')) {
        add(ncx.path, elements(point, 'content')[0]?.getAttribute('src'), text(elements(elements(point, 'navLabel')[0] ?? point, 'text')[0]));
      }
    }
  } catch (error) {
    if (!/^(?:Invalid XML|XML DTDs|Missing EPUB part)/.test(error.message)) throw error;
  }
  return labels;
}

/**
 * Converts an EPUB to chunks per chapter in spine (reading) order through the HTML converter, so
 * headings come from the chapter XHTML; its table-of-contents title heads text before the first
 * heading. Locations are `chapter:N:extracted-lines:a-b`, N being the 1-based spine position.
 * A chapter that is encrypted, missing or not XHTML is reported and skipped.
 */
export async function epub(source, buffer, extraction) {
  const pkg = await openZip(buffer, 'EPUB');
  if (!pkg.has('META-INF/container.xml')) throw new Error('Invalid EPUB: META-INF/container.xml is missing');
  const container = parseXml((await pkg.read('META-INF/container.xml')).toString('utf8'));
  const opf = resolvePart('', elements(container, 'rootfile').find(node => !node.getAttribute('media-type') ||
    node.getAttribute('media-type') === 'application/oebps-package+xml')?.getAttribute('full-path'));
  if (!opf || !pkg.has(opf)) throw new Error('Invalid EPUB: the package document is missing');
  const doc = parseXml((await pkg.read(opf)).toString('utf8'));
  const items = new Map(elements(doc, 'item').map(item => [item.getAttribute('id'), {
    path: resolvePart(opf, item.getAttribute('href')), type: item.getAttribute('media-type') || '', properties: item.getAttribute('properties') || '' }]));
  const spine = elements(doc, 'spine')[0];
  if (!spine) throw new Error('Invalid EPUB: the package has no spine');
  // DRM encrypts content documents; only fonts may be obfuscated in an unprotected book.
  const encrypted = new Set();
  if (pkg.has('META-INF/encryption.xml')) {
    for (const reference of elements(parseXml((await pkg.read('META-INF/encryption.xml')).toString('utf8')), 'CipherReference')) {
      const part = resolvePart('META-INF/encryption.xml', `../${reference.getAttribute('URI')}`);
      if (part) encrypted.add(part);
    }
  }
  const labels = await contents(pkg, items, spine);
  const chunks = [], skipped = [], seen = new Set(), report = { warnings: [], skippedImages: [] };
  for (const [index, ref] of elements(spine, 'itemref').entries()) {
    const number = index + 1, item = items.get(ref.getAttribute('idref'));
    const name = item?.path ?? ref.getAttribute('idref');
    let reason;
    if (!item?.path || !pkg.has(item.path)) reason = 'missing from the archive';
    else if (encrypted.has(item.path)) reason = 'encrypted (DRM)';
    else if (!XHTML.has(item.type)) reason = `${item.type || 'unknown type'} is not XHTML`;
    if (reason) { skipped.push({ number, name, reason }); continue; }
    let page;
    try { page = html(utf8Of(await pkg.read(item.path)), { title: false }); } catch (error) {
      if (error.code !== 'ERR_ENCODING_INVALID_ENCODED_DATA') throw error;
      skipped.push({ number, name, reason: 'not valid UTF-8 or UTF-16' });
      continue;
    }
    const label = labels.get(item.path);
    chunks.push(...chunkMarkdown(page.text, source, `chapter:${number}:extracted-lines`, label ? [label] : []));
    for (const [n, src] of page.images.entries()) {
      const part = resolvePart(item.path, src);
      // A picture that comes again, such as an ornament, is read once.
      if (!part || seen.has(part)) continue;
      seen.add(part);
      chunks.push(...segmentChunks(source, await picture(pkg, part, { location: `chapter:${number}`, number: n + 1 }, extraction, report, label && ` in ${label}`)));
    }
  }
  if (!chunks.length && skipped.length) throw new Error(`Invalid EPUB: no readable chapter (chapter ${skipped[0].number} ${skipped[0].reason})`);
  const title = text(elements(doc, 'title').find(node => node.namespaceURI === 'http://purl.org/dc/elements/1.1/'));
  return { chunks, ...(skipped.length + report.skippedImages.length > 0 && { unextracted: true }), warnings: [
    `EPUB${title ? ` "${title.slice(0, 80)}"` : ''}: chapters are indexed in reading order from their XHTML; styles and scripts are not extracted, and citations use extracted lines.`,
    ...skipped.map(({ number, name, reason }) => `EPUB chapter ${number} (${name.slice(0, 120)}): ${reason}; not indexed.`), ...report.skippedImages, ...new Set(report.warnings)] };
}
