import { unreadableImage } from './extraction.mjs';

// The PDF pipeline renders at 2.5 times 72 dpi; pages sized pixels / 2.5 render at native resolution.
const SCALE = 2.5;
const SIZES = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 6: 1, 7: 1, 8: 2, 9: 4, 10: 8, 11: 4, 12: 8 };
// Only the tags needed to place and decode the image data; ICC profiles and metadata can be large.
const NEEDED = new Set([254, 256, 257, 258, 259, 262, 266, 273, 277, 278, 279, 284, 292, 317, 320, 322, 323, 324, 325, 339, 347]);
const REVERSED = Uint8Array.from({ length: 256 }, (_, byte) => { let r = 0; for (let i = 0; i < 8; i++) r |= (byte >> i & 1) << (7 - i); return r; });
const number = value => String(Math.round(value * 1000) / 1000);
const unsupported = what => unreadableImage(`TIFF ${what} is not supported`);

/** Reads every image file directory (page) of a classic TIFF, refusing loops and offsets outside the file. */
function directories(buffer) {
  const order = buffer.toString('latin1', 0, 2), little = order === 'II';
  if (buffer.length < 8 || (!little && order !== 'MM')) throw unreadableImage('not a TIFF file');
  const u16 = at => little ? buffer.readUInt16LE(at) : buffer.readUInt16BE(at);
  const u32 = at => little ? buffer.readUInt32LE(at) : buffer.readUInt32BE(at);
  if (u16(2) === 43) throw unsupported('BigTIFF');
  if (u16(2) !== 42) throw unreadableImage('not a TIFF file');
  const pages = [], seen = new Set();
  for (let offset = u32(4); offset;) {
    if (seen.has(offset) || pages.length >= 1000 || offset + 2 > buffer.length || offset + 6 + u16(offset) * 12 > buffer.length) throw unreadableImage('corrupt TIFF directory');
    seen.add(offset);
    const count = u16(offset), tags = new Map();
    for (let i = 0; i < count; i++) {
      const entry = offset + 2 + i * 12, tag = u16(entry), type = u16(entry + 2), n = u32(entry + 4), size = SIZES[type];
      if (!NEEDED.has(tag) || !size) continue;
      const start = size * n > 4 ? u32(entry + 8) : entry + 8;
      if (start + size * n > buffer.length) throw unreadableImage('corrupt TIFF directory');
      if (tag === 347) { tags.set(tag, buffer.subarray(start, start + n)); continue; }
      tags.set(tag, Array.from({ length: n }, (_, k) => {
        const at = start + k * size;
        return size === 1 ? buffer[at] : size === 2 ? u16(at) : size === 4 ? u32(at) : u32(at) / (u32(at + 4) || 1);
      }));
    }
    pages.push(tags);
    offset = u32(offset + 2 + count * 12);
  }
  return pages;
}

/** Describes one page as image pieces (strips or tiles) with the PDF image dictionary that decodes them. */
function page(buffer, tags) {
  const get = (tag, fallback) => tags.get(tag)?.[0] ?? fallback;
  const width = get(256), height = get(257);
  if (!width || !height) throw unreadableImage('TIFF page has no size');
  if (width * height > 40_000_000) throw unreadableImage('Image exceeds 40 megapixels; resize it before indexing');
  const compression = get(259, 1), photometric = get(262, 1), samples = get(277, 1), bits = get(258, 1), predictor = get(317, 1);
  if ((tags.get(258) ?? [1]).some(value => value !== bits) || ![1, 2, 4, 8].includes(bits)) throw unsupported(`${bits}-bit sample`);
  if ((tags.get(339) ?? [1]).some(value => value !== 1)) throw unsupported('floating-point or signed sample');
  if (samples > 1 && get(284, 1) === 2) throw unsupported('separate color plane');
  const color = { 0: ['/DeviceGray', 1], 1: ['/DeviceGray', 1], 2: ['/DeviceRGB', 3], 3: [null, 1], 5: ['/DeviceCMYK', 4], 6: ['/DeviceRGB', 3] }[photometric];
  if (!color) throw unsupported(`photometric interpretation ${photometric}`);
  if (samples !== color[1]) throw unsupported(samples > color[1] ? 'image with alpha or extra channels' : 'image with missing channels');
  let space = color[0];
  if (photometric === 3) {
    const map = tags.get(320), entries = 1 << bits;
    if (!map || map.length < entries * 3) throw unreadableImage('TIFF palette is missing');
    const rgb = Buffer.alloc(entries * 3);
    for (let i = 0; i < entries; i++) for (let c = 0; c < 3; c++) rgb[i * 3 + c] = map[c * entries + i] >> 8;
    space = `[/Indexed /DeviceRGB ${entries - 1} <${rgb.toString('hex')}>]`;
  }
  if (photometric === 6 && compression !== 7) throw unsupported('uncompressed YCbCr image');
  const tiled = tags.has(322), offsets = tags.get(tiled ? 324 : 273), counts = tags.get(tiled ? 325 : 279);
  if (!offsets?.length || offsets.length !== counts?.length) throw unreadableImage('TIFF page has no image data');
  const pieceWidth = tiled ? get(322) : width, pieceHeight = tiled ? get(323) : Math.min(get(278, height), height);
  if (!pieceWidth || !pieceHeight) throw unreadableImage('corrupt TIFF directory');
  const across = Math.ceil(width / pieceWidth);
  const ccitt = [2, 3, 4].includes(compression), t4 = get(292, 0);
  let filter = '', parameters = '';
  if (compression === 5 || compression === 8 || compression === 32946) {
    filter = compression === 5 ? '/LZWDecode' : '/FlateDecode';
    if (predictor === 2) parameters = `/Predictor 2 /Colors ${samples} /BitsPerComponent ${bits} /Columns ${pieceWidth}`;
    else if (predictor !== 1) throw unsupported('floating-point predictor');
  } else if (compression === 32773) filter = '/RunLengthDecode';
  else if (ccitt) {
    if (bits !== 1 || samples !== 1) throw unreadableImage('TIFF fax image is not bilevel');
    if (compression === 3 && t4 & 2) throw unsupported('uncompressed fax mode');
    filter = '/CCITTFaxDecode';
  } else if (compression === 7) {
    filter = '/DCTDecode';
    if (photometric === 2) parameters = '/ColorTransform 0';
  } else if (compression !== 1) throw unsupported(`compression ${compression}`);
  // Fax data maps black runs to black; a page that declares 0 as black shows them inverted, as do
  // other encodings that declare 0 as white.
  const decode = (photometric === 0 && !ccitt) || (photometric === 1 && ccitt) ? ' /Decode [1 0]' : '';
  const tables = tags.get(347);
  const pieces = [];
  for (const [index, offset] of offsets.entries()) {
    const x = index % across * pieceWidth, y = Math.floor(index / across) * pieceHeight;
    if (y >= height) break;
    const h = tiled ? pieceHeight : Math.min(pieceHeight, height - y);
    if (offset + counts[index] > buffer.length) throw unreadableImage('TIFF image data is truncated');
    let data = buffer.subarray(offset, offset + counts[index]);
    if (get(266, 1) === 2) data = Buffer.from(Uint8Array.from(data, byte => REVERSED[byte]));
    if (compression === 5 && data[0] === 0 && data[1] & 1) throw unsupported('old-style LZW compression');
    // A JPEG strip often leaves its quantization and Huffman tables to the shared JPEGTables tag.
    if (compression === 7 && tables?.length > 4) data = Buffer.concat([data.subarray(0, 2), tables.subarray(2, tables.length - 2), data.subarray(2)]);
    const fax = ccitt && `/K ${compression === 4 ? -1 : compression === 3 && t4 & 1 ? 1 : 0} /Columns ${pieceWidth} /Rows ${h}` +
      `${compression === 2 || (compression === 3 && t4 & 4) ? ' /EncodedByteAlign true' : ''}${compression === 3 ? ' /EndOfLine true' : ''}`;
    const params = fax || parameters;
    pieces.push({ x, y, width: pieceWidth, height: h, data,
      dictionary: `/Type /XObject /Subtype /Image /Width ${pieceWidth} /Height ${h} /ColorSpace ${space} /BitsPerComponent ${bits}${decode}${filter ? ` /Filter ${filter}` : ''}${params ? ` /DecodeParms << ${params} >>` : ''}` });
  }
  return { width, height, pieces };
}

/**
 * Wraps the pages of a TIFF in a PDF whose page images keep the TIFF's own compressed data (fax,
 * LZW, Deflate, PackBits or JPEG), so the PDF pipeline renders, OCRs and cites them page by page.
 * Reduced-resolution thumbnails are skipped. Encodings pdf.js cannot decode fail as unreadable.
 * shortcut: BigTIFF, 16-bit, alpha, separate planes and old-style JPEG or LZW are refused; decode
 * them here if scans in those encodings turn up.
 */
export function tiffPdf(buffer) {
  const pages = directories(buffer).filter(tags => !((tags.get(254)?.[0] ?? 0) & 1));
  if (!pages.length) throw unreadableImage('TIFF has no pages');
  const objects = [null, null], kids = [];
  const add = (dictionary, data) => objects.push(data ? Buffer.concat([Buffer.from(`<< ${dictionary} /Length ${data.length} >>\nstream\n`), data, Buffer.from('\nendstream')]) : Buffer.from(dictionary));
  for (const tags of pages) {
    const { width, height, pieces } = page(buffer, tags);
    const names = pieces.map(piece => add(piece.dictionary, piece.data));
    const content = pieces.map((piece, i) => `q ${number(piece.width / SCALE)} 0 0 ${number(piece.height / SCALE)} ${number(piece.x / SCALE)} ${number((height - piece.y - piece.height) / SCALE)} cm /I${i} Do Q`).join('\n');
    const stream = add('', Buffer.from(content));
    kids.push(add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${number(width / SCALE)} ${number(height / SCALE)}] /Resources << /XObject << ${names.map((ref, i) => `/I${i} ${ref} 0 R`).join(' ')} >> >> /Contents ${stream} 0 R >>`));
  }
  objects[0] = Buffer.from('<< /Type /Catalog /Pages 2 0 R >>');
  objects[1] = Buffer.from(`<< /Type /Pages /Kids [${kids.map(ref => `${ref} 0 R`).join(' ')}] /Count ${kids.length} >>`);
  const parts = [Buffer.from('%PDF-1.7\n')], offsets = [];
  let length = parts[0].length;
  for (const [index, body] of objects.entries()) {
    offsets.push(length);
    for (const part of [Buffer.from(`${index + 1} 0 obj\n`), body, Buffer.from('\nendobj\n')]) { parts.push(part); length += part.length; }
  }
  parts.push(Buffer.from(`xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map(offset => `${String(offset).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${length}\n%%EOF\n`));
  return { pdf: Buffer.concat(parts), pages: pages.length };
}
