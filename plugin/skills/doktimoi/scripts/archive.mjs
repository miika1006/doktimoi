import path from 'node:path';
import JSZip from 'jszip';
import { xml } from './office.mjs';

const MAX_PART = 64 * 1024 * 1024;

/**
 * Opens a ZIP-based document with the same limits as Office archives: 64 MiB per part and 256 MiB
 * in all, by the sizes the archive declares and again by each part's real size when it is read.
 * @param {Buffer} buffer the archive
 * @param {string} label the format named in errors, such as `EPUB`
 */
export async function openZip(buffer, label) {
  const zip = await JSZip.loadAsync(buffer);
  let total = 0;
  for (const entry of Object.values(zip.files)) {
    const size = entry._data?.uncompressedSize ?? 0;
    total += size;
    if (size > MAX_PART || total > MAX_PART * 4) throw new Error(`${label} archive exceeds extraction size limit`);
  }
  return {
    has: part => !!zip.file(part),
    async read(part) {
      const entry = zip.file(part);
      if (!entry) throw new Error(`Missing ${label} part: ${part}`);
      const raw = await entry.async('nodebuffer');
      if (raw.length > MAX_PART) throw new Error(`${label} part is too large: ${part}`);
      return raw;
    },
  };
}

/**
 * Parses XML that may start with a public or system document type declaration, which publishing
 * formats (NCX, XHTML, DocBook) carry without needing it; xml() still refuses any internal subset
 * or entity declaration.
 */
export function parseXml(text) {
  return xml(text.replace(/^﻿/, '').replace(/^(\s*<\?xml[^>]*\?>)?(\s*(?:<!--(?:[^-]|-(?!->))*-->\s*)*)<!DOCTYPE\s+[\w:.-]+(?:\s+PUBLIC\s+(?:"[^"]*"|'[^']*')(?:\s+(?:"[^"]*"|'[^']*'))?|\s+SYSTEM\s+(?:"[^"]*"|'[^']*'))?\s*>/i, '$1$2'));
}

/**
 * Resolves a relative reference inside an archive, as a POSIX path from the archive root, or
 * returns null for URLs, fragments only, malformed escapes and paths leaving the archive.
 * @example resolvePart('OEBPS/content.opf', 'text/ch%201.xhtml#top') // 'OEBPS/text/ch 1.xhtml'
 */
export function resolvePart(base, reference) {
  let decoded;
  try { decoded = decodeURIComponent(String(reference ?? '').replace(/#.*$/, '')); } catch { return null; }
  if (!decoded || /[\\\0]/.test(decoded) || /^[a-z][a-z\d+.-]*:/i.test(decoded)) return null;
  const resolved = path.posix.normalize(decoded.startsWith('/') ? decoded.slice(1) : path.posix.join(path.posix.dirname(base), decoded));
  return resolved === '..' || resolved.startsWith('../') ? null : resolved;
}
