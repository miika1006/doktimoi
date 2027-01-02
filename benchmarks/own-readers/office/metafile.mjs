/**
 * The text of EMF and WMF drawings, the vector pictures of Office files. Gives its parts, such as the boxes of a diagram,
 * each as pieces in the form in which pdftext.mjs takes those of a PDF page, and the bitmaps that the drawing holds.
 * Lines and shapes are not read. Word draws some pairs of letters, such as "tt" in Calibri, as shapes: they are missing.
 */
import { gunzipSync } from 'node:zlib';

const multiply = (m, n) => [
  m[0] * n[0] + m[1] * n[2],
  m[0] * n[1] + m[1] * n[3],
  m[2] * n[0] + m[3] * n[2],
  m[2] * n[1] + m[3] * n[3],
  m[4] * n[0] + m[5] * n[2] + n[4],
  m[4] * n[1] + m[5] * n[3] + n[5],
];
/** Windows code pages by the character set that a font names. */
const PAGES = { 0: 'windows-1252', 77: 'macintosh', 128: 'shift_jis', 129: 'euc-kr', 134: 'gb18030', 136: 'big5', 161: 'windows-1253', 162: 'windows-1254' };
Object.assign(PAGES, { 163: 'windows-1258', 177: 'windows-1255', 178: 'windows-1256', 186: 'windows-1257', 204: 'windows-1251', 222: 'windows-874' });
Object.assign(PAGES, { 238: 'windows-1250' });
const decoded = (bytes, set) => new TextDecoder(PAGES[set] ?? 'windows-1252').decode(bytes);

/** What both formats share: the mapping of places, the font in use, and the pieces found so far. */
class Canvas {
  pieces = [];
  bitmaps = [];
  saved = [];
  state = {
    world: [1, 0, 0, 1, 0, 0],
    window: [0, 0],
    windowSize: [1, 1],
    view: [0, 0],
    viewSize: [1, 1],
    mode: 1,
    align: 0,
    at: [0, 0],
    font: { height: 12 },
  };
  save() {
    this.saved.push({ ...this.state });
  }
  restore(which) {
    const index = which < 0 ? this.saved.length + which : which - 1;
    if (!this.saved[index]) return;
    this.state = this.saved[index];
    this.saved.length = index;
  }
  /** From the units of the drawing to those of its picture. */
  matrix() {
    const { world, window, windowSize, view, viewSize, mode } = this.state,
      free = mode >= 7,
      sx = free ? viewSize[0] / (windowSize[0] || 1) : 1,
      // The modes that count in millimetres or inches have their y axis upwards.
      sy = free ? viewSize[1] / (windowSize[1] || 1) : mode > 1 ? -1 : 1;
    return multiply(world, [sx, 0, 0, sy, view[0] - window[0] * sx, view[1] - window[1] * sy]);
  }
  /** One text record: `advances` are the steps from letter to letter, where the record has them. */
  text(str, x, y, advances) {
    const { align, font, at } = this.state,
      height = Math.abs(font.height) || 12,
      width = advances?.length ? advances.reduce((sum, step) => sum + step, 0) : str.length * height * 0.5;
    if (align & 1) [x, y] = at;
    const turn = ((font.turn ?? 0) * Math.PI) / 1800,
      [cos, sin] = [Math.cos(turn), Math.sin(turn)],
      across = (align & 6) === 6 ? width / 2 : align & 2 ? width : 0,
      // The place given is the top of the letters, their foot, or the line they stand on.
      down = (align & 24) === 24 ? 0 : align & 8 ? -height * 0.2 : height * 0.8,
      start = [x - across * cos + down * sin, y + across * sin + down * cos],
      m = this.matrix(),
      px = start[0] * m[0] + start[1] * m[2] + m[4],
      py = start[0] * m[1] + start[1] * m[3] + m[5],
      // Along the text, and up from it.
      ax = cos * m[0] - sin * m[2],
      ay = cos * m[1] - sin * m[3],
      ux = -sin * m[0] - cos * m[2],
      uy = -sin * m[1] - cos * m[3];
    if (align & 1) this.state.at = [x + width * cos, y - width * sin];
    const clean = str.replace(/\0/g, '');
    if (!clean.trim()) return;
    // A PDF page has its y axis upwards.
    this.pieces.push({
      str: clean,
      transform: [ax * height, -ay * height, ux * height, -uy * height, px, -py],
      width: width * Math.hypot(ax, ay),
      height: height * Math.hypot(ux, uy),
      fontName: font.bold ? 'bold' : 'plain',
    });
  }
  /** A bitmap without its file header becomes a .bmp file. */
  bitmap(head, bits) {
    if (head.length < 40 || !bits.length) return;
    const file = Buffer.alloc(14);
    file.write('BM');
    file.writeUInt32LE(14 + head.length + bits.length, 2);
    file.writeUInt32LE(14 + head.length, 10);
    this.bitmaps.push(Buffer.concat([file, head, bits]));
  }
}

function emf(b) {
  const canvas = new Canvas(),
    fonts = new Map();
  for (let p = 0; p + 8 <= b.length;) {
    const type = b.readUInt32LE(p),
      size = b.readUInt32LE(p + 4);
    if (size < 8 || p + size > b.length) break;
    const r = b.subarray(p, p + size),
      at = o => (o + 4 <= size ? r.readInt32LE(o) : 0),
      real = o => (o + 4 <= size ? r.readFloatLE(o) : 0),
      form = o => [0, 4, 8, 12, 16, 20].map(k => real(o + k)),
      s = canvas.state;
    p += size;
    if (type === 14) break;
    else if (type === 9) s.windowSize = [at(8), at(12)];
    else if (type === 10) s.window = [at(8), at(12)];
    else if (type === 11) s.viewSize = [at(8), at(12)];
    else if (type === 12) s.view = [at(8), at(12)];
    else if (type === 17) s.mode = at(8);
    else if (type === 22) s.align = at(8);
    else if (type === 27) s.at = [at(8), at(12)];
    else if (type === 33) canvas.save();
    else if (type === 34) canvas.restore(at(8));
    else if (type === 35) s.world = form(8);
    else if (type === 36) {
      const mode = at(32);
      s.world = mode === 1 ? [1, 0, 0, 1, 0, 0] : mode === 2 ? multiply(form(8), s.world) : mode === 3 ? multiply(s.world, form(8)) : form(8);
    } else if (type === 82) fonts.set(at(8), { height: at(12), turn: at(20), bold: at(28) >= 600, set: r[35] });
    else if (type === 37) s.font = fonts.get(at(8)) ?? s.font;
    else if (type === 40) fonts.delete(at(8));
    else if (type === 83 || type === 84) {
      const count = at(44),
        from = at(48),
        options = at(52),
        steps = at(72),
        each = options & 0x2000 ? 8 : 4,
        bytes = r.subarray(from, from + count * (type === 84 ? 2 : 1));
      // Some printers' drawings name the letters by their number in the font. Without the font that is no text.
      if (options & 0x10 || from < 76) continue;
      const str = type === 84 ? bytes.toString('utf16le') : decoded(bytes, s.font.set);
      canvas.text(str, at(36), at(40), steps && steps + count * each <= size ? Array.from({ length: count }, (_, k) => at(steps + k * each)) : null);
    } else if (type === 108) {
      const count = at(16),
        options = at(20),
        from = options & 0x100 ? 36 : 52;
      if (options & 0x10) continue;
      const bytes = r.subarray(from, from + count * (options & 0x200 ? 1 : 2));
      canvas.text(options & 0x200 ? bytes.toString('latin1') : bytes.toString('utf16le'), at(8), at(12));
    } else if (type === 80 || type === 81) canvas.bitmap(r.subarray(at(48), at(48) + at(52)), r.subarray(at(56), at(56) + at(60)));
    else if ((type === 76 || type === 77 || type === 114) && at(88)) canvas.bitmap(r.subarray(at(84), at(84) + at(88)), r.subarray(at(92), at(92) + at(96)));
  }
  return canvas;
}

function wmf(b) {
  const canvas = new Canvas(),
    objects = [];
  canvas.state.mode = 8;
  // The places have no size in points here: the window alone decides, so one unit of it is one of ours.
  const keep = object => {
    const free = objects.indexOf(null);
    objects[free < 0 ? objects.length : free] = object;
  };
  for (let p = (b.readUInt32LE(0) === 0x9ac6cdd7 ? 22 : 0) + 18; p + 6 <= b.length;) {
    const size = b.readUInt32LE(p) * 2,
      type = b.readUInt16LE(p + 4);
    if (size < 6 || p + size > b.length || !type) break;
    const r = b.subarray(p + 6, p + size),
      at = o => (o + 2 <= r.length ? r.readInt16LE(o) : 0),
      s = canvas.state;
    p += size;
    if (type === 0x020b) s.window = [at(2), at(0)];
    else if (type === 0x020c) {
      s.windowSize = [at(2), at(0)];
      s.viewSize = [Math.abs(at(2)), Math.abs(at(0))];
    } else if (type === 0x012e) s.align = at(0);
    else if (type === 0x0214) s.at = [at(2), at(0)];
    else if (type === 0x001e) canvas.save();
    else if (type === 0x0127) canvas.restore(at(0));
    else if (type === 0x02fb) keep({ height: at(0), turn: at(4), bold: at(8) >= 600, set: r[13] });
    else if ([0x02fa, 0x02fc, 0x00f7, 0x01f9, 0x0142, 0x06ff].includes(type)) keep({});
    else if (type === 0x012d) s.font = objects[at(0)]?.height === undefined ? s.font : objects[at(0)];
    else if (type === 0x01f0) objects[at(0)] = null;
    else if (type === 0x0a32) {
      const count = at(4),
        from = 8 + (at(6) & 6 ? 8 : 0),
        steps = from + count + (count & 1);
      if (at(6) & 0x10) continue;
      canvas.text(
        decoded(r.subarray(from, from + count), s.font.set),
        at(2),
        at(0),
        steps + count * 2 <= r.length ? Array.from({ length: count }, (_, k) => at(steps + k * 2)) : null,
      );
    } else if (type === 0x0521) {
      const count = at(0),
        after = 2 + count + (count & 1);
      canvas.text(decoded(r.subarray(2, 2 + count), s.font.set), at(after + 2), at(after));
    } else if (type === 0x0f43 || type === 0x0b41) {
      const head = r.subarray(type === 0x0f43 ? 22 : 20),
        depth = head.length > 40 ? head.readUInt16LE(14) : 0,
        colours = depth && depth <= 8 ? (head.readUInt32LE(32) || 1 << depth) * 4 : 0;
      if (depth) canvas.bitmap(head.subarray(0, 40 + colours), head.subarray(40 + colours));
    }
  }
  return canvas;
}

/**
 * Many drawings place every letter by itself. Letters that follow each other closely become one piece again; the line
 * builder would take the second letter of "ll" for the shadow of the first.
 */
function joined(pieces) {
  const result = [];
  for (const piece of pieces) {
    const last = result.at(-1),
      [a, b, , , x, y] = piece.transform,
      size = Math.hypot(a, b);
    if (last && last.fontName === piece.fontName && Math.abs(Math.hypot(last.transform[0], last.transform[1]) - size) < size * 0.02) {
      const [cos, sin] = [a / size, b / size],
        dx = x - last.transform[4],
        dy = y - last.transform[5],
        gap = dx * cos + dy * sin - last.width;
      if (Math.abs(dy * cos - dx * sin) < size * 0.05 && Math.abs(gap) < size * 0.1) {
        last.str += piece.str;
        last.width += gap + piece.width;
        continue;
      }
    }
    result.push({ ...piece });
  }
  return result;
}

/** A new part begins where the drawing goes back up by more than a line: boxes side by side are drawn one after the other. */
function parted(pieces) {
  const parts = [];
  let low = Infinity;
  for (const piece of pieces) {
    const y = piece.transform[5];
    if (!parts.length || y > low + piece.height * 1.5) {
      parts.push([]);
      low = Infinity;
    }
    parts.at(-1).push(piece);
    low = Math.min(low, y);
  }
  return parts;
}

export function metafile(buffer) {
  if (buffer[0] === 0x1f && buffer[1] === 0x8b) buffer = gunzipSync(buffer, { maxOutputLength: 64 << 20 });
  const isEmf = buffer.length > 44 && buffer.readUInt32LE(0) === 1 && buffer.readUInt32LE(40) === 0x464d4520;
  const { pieces, bitmaps } = isEmf ? emf(buffer) : wmf(buffer);
  return { parts: parted(joined(pieces)), bitmaps };
}
