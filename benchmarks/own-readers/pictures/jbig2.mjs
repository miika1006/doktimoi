/**
 * JBIG2 (ITU-T T.88), the coding of black and white scans in PDF: `jbig2(data, globals)` gives `{ w, h, d }` with one byte
 * per pixel, 1 for black. `data` may also be a whole .jbig2 file.
 */
import { ccitt } from './fax.mjs';

// ---- arithmetic decoding (annex E)
const QE = [
  0x5601, 1, 1, 1, 0x3401, 2, 6, 0, 0x1801, 3, 9, 0, 0x0ac1, 4, 12, 0, 0x0521, 5, 29, 0, 0x0221, 38, 33, 0, 0x5601, 7, 6, 1, 0x5401, 8, 14, 0, 0x4801, 9, 14, 0,
  0x3801, 10, 14, 0, 0x3001, 11, 17, 0, 0x2401, 12, 18, 0, 0x1c01, 13, 20, 0, 0x1601, 29, 21, 0, 0x5601, 15, 14, 1, 0x5401, 16, 14, 0, 0x5101, 17, 15, 0,
  0x4801, 18, 16, 0, 0x3801, 19, 17, 0, 0x3401, 20, 18, 0, 0x3001, 21, 19, 0, 0x2801, 22, 19, 0, 0x2401, 23, 20, 0, 0x2201, 24, 21, 0, 0x1c01, 25, 22, 0,
  0x1801, 26, 23, 0, 0x1601, 27, 24, 0, 0x1401, 28, 25, 0, 0x1201, 29, 26, 0, 0x1101, 30, 27, 0, 0x0ac1, 31, 28, 0, 0x09c1, 32, 29, 0, 0x08a1, 33, 30, 0,
  0x0521, 34, 31, 0, 0x0441, 35, 32, 0, 0x02a1, 36, 33, 0, 0x0221, 37, 34, 0, 0x0141, 38, 35, 0, 0x0111, 39, 36, 0, 0x0085, 40, 37, 0, 0x0049, 41, 38, 0,
  0x0025, 42, 39, 0, 0x0015, 43, 40, 0, 0x0009, 44, 41, 0, 0x0005, 45, 42, 0, 0x0001, 45, 43, 0, 0x5601, 46, 46, 0,
];
// A state is its row times two, plus the more likely bit.
const P = new Uint16Array(94),
  MORE = new Uint8Array(94),
  LESS = new Uint8Array(94);
for (let i = 0; i < 47; i++)
  for (let m = 0; m < 2; m++) {
    const [q, more, less, turn] = QE.slice(i * 4, i * 4 + 4);
    P[i * 2 + m] = q;
    MORE[i * 2 + m] = more * 2 + m;
    LESS[i * 2 + m] = less * 2 + (turn ? 1 - m : m);
  }
class Coder {
  constructor(b, from, to) {
    this.b = b;
    this.p = from;
    this.to = to;
    this.c = this.at(from) << 16;
    this.next();
    this.c <<= 7;
    this.n -= 7;
    this.a = 0x8000;
  }
  at(p) {
    return p < this.to ? this.b[p] : 0xff;
  }
  next() {
    if (this.at(this.p) === 0xff) {
      const b = this.at(this.p + 1);
      if (b > 0x8f) {
        this.c += 0xff00;
        this.n = 8;
      } else {
        this.p++;
        this.c += b << 9;
        this.n = 7;
      }
    } else {
      this.p++;
      this.c += this.at(this.p) << 8;
      this.n = 8;
    }
  }
  bit(contexts, i) {
    const s = contexts[i],
      q = P[s];
    let d = s & 1;
    this.a -= q;
    if (this.c >>> 16 < q) {
      // The less likely part; where it is the larger one, its meaning is exchanged.
      if (this.a < q) contexts[i] = MORE[s];
      else {
        d ^= 1;
        contexts[i] = LESS[s];
      }
      this.a = q;
    } else {
      this.c -= q << 16;
      if (this.a & 0x8000) return d;
      if (this.a < q) {
        d ^= 1;
        contexts[i] = LESS[s];
      } else contexts[i] = MORE[s];
    }
    do {
      if (!this.n) this.next();
      this.a <<= 1;
      this.c <<= 1;
      this.n--;
    } while (!(this.a & 0x8000));
    return d;
  }
  /** A whole number (annex A), or null for "out of band". */
  number(contexts) {
    let before = 1;
    const one = () => {
        const d = this.bit(contexts, before);
        before = before < 256 ? (before << 1) | d : (((before << 1) | d) & 511) | 256;
        return d;
      },
      many = n => {
        let v = 0;
        while (n--) v = v * 2 + one();
        return v;
      };
    const sign = one();
    const v = !one() ? many(2) : !one() ? many(4) + 4 : !one() ? many(6) + 20 : !one() ? many(8) + 84 : !one() ? many(12) + 340 : many(32) + 4436;
    return sign ? (v ? -v : null) : v;
  }
  symbol(contexts, length) {
    let before = 1;
    for (let i = 0; i < length; i++) before = before * 2 + this.bit(contexts, before);
    return before - 2 ** length;
  }
}

// ---- Huffman decoding (annex B)
class Bits {
  constructor(b, from, to) {
    this.b = b;
    this.p = from * 8;
    this.to = to;
  }
  bit() {
    const q = this.p >> 3;
    if (q >= this.to) throw new Error('JBIG2: data ends too early');
    return (this.b[q] >> (7 - (this.p++ & 7))) & 1;
  }
  bits(n) {
    let v = 0;
    while (n--) v = v * 2 + this.bit();
    return v;
  }
  align() {
    this.p = (this.p + 7) & ~7;
    return this.p >> 3;
  }
}
/** Lines are `[low, prefix length, range length, kind]`; codes follow from the lengths (B.3). */
function huffman(lines) {
  const tree = [],
    most = lines.reduce((m, l) => Math.max(m, l[1]), 0);
  let code = 0;
  for (let n = 1; n <= most; n++, code *= 2)
    for (const l of lines)
      if (l[1] === n) {
        let t = tree;
        for (let i = n - 1; i > 0; i--) t = t[Math.floor(code / 2 ** i) % 2] ??= [];
        t[code % 2] = { l };
        code++;
      }
  return tree;
}
function decode(tree, bits) {
  let t = tree;
  while (!t.l) {
    t = t[bits.bit()];
    if (!t) throw new Error('JBIG2: unknown code');
  }
  const [low, , n, kind] = t.l;
  return kind === 'none' ? null : kind === 'lower' ? low - bits.bits(n) : low + bits.bits(n);
}
// The standard tables B.1 to B.15: low, prefix length, range length; L marks the open lower end, O "out of band".
const STANDARD = [
  '0,1,4 16,2,8 272,3,16 65808,3,32',
  '0,1,0 1,2,0 2,3,0 3,4,3 11,5,6 75,6,32 O6',
  '-256,8,8 0,1,0 1,2,0 2,3,0 3,4,3 11,5,6 L-257,8,32 75,7,32 O6',
  '1,1,0 2,2,0 3,3,0 4,4,3 12,5,6 76,5,32',
  '-255,7,8 1,1,0 2,2,0 3,3,0 4,4,3 12,5,6 L-256,7,32 76,6,32',
  '-2048,5,10 -1024,4,9 -512,4,8 -256,4,7 -128,5,6 -64,5,5 -32,4,5 0,2,7 128,3,7 256,3,8 512,4,9 1024,4,10 L-2049,6,32 2048,6,32',
  '-1024,4,9 -512,3,8 -256,4,7 -128,5,6 -64,5,5 -32,4,5 0,4,5 32,5,5 64,5,6 128,4,7 256,3,8 512,3,9 1024,3,10 L-1025,5,32 2048,5,32',
  '-15,8,3 -7,9,1 -5,8,1 -3,9,0 -2,7,0 -1,4,0 0,2,1 2,5,0 3,6,0 4,3,4 20,6,1 22,4,4 38,4,5 70,5,6 134,5,7 262,6,7 390,7,8 646,6,10 L-16,9,32 1670,9,32 O2',
  '-31,8,4 -15,9,2 -11,8,2 -7,9,1 -5,7,1 -3,4,1 -1,3,1 1,3,1 3,5,1 5,6,1 7,3,5 39,6,2 43,4,5 75,4,6 139,5,7 267,5,8 523,6,8 779,7,9 1291,6,11 L-32,9,32 3339,9,32 O2',
  '-21,7,4 -5,8,0 -4,7,0 -3,5,0 -2,2,2 2,5,0 3,6,0 4,7,0 5,8,0 6,2,6 70,5,5 102,6,5 134,6,6 198,6,7 326,6,8 582,6,9 1094,6,10 2118,7,11 L-22,8,32 4166,8,32 O2',
  '1,1,0 2,2,1 4,4,0 5,4,1 7,5,1 9,5,2 13,6,2 17,7,2 21,7,3 29,7,4 45,7,5 77,7,6 141,7,32',
  '1,1,0 2,2,0 3,3,1 5,5,0 6,5,1 8,6,1 10,7,0 11,7,1 13,7,2 17,7,3 25,7,4 41,8,5 73,8,32',
  '1,1,0 2,3,0 3,4,0 4,5,0 5,4,1 7,3,3 15,6,1 17,6,2 21,6,3 29,6,4 45,6,5 77,7,6 141,7,32',
  '-2,3,0 -1,3,0 0,1,0 1,3,0 2,3,0',
  '-24,7,4 -8,6,2 -4,5,1 -2,4,0 -1,3,0 0,1,0 1,3,0 2,4,0 3,5,1 5,6,2 9,7,4 L-25,7,32 25,7,32',
].map(s =>
  s
    .split(' ')
    .map(x => (x[0] === 'O' ? [0, Number(x.slice(1)), 0, 'none'] : x[0] === 'L' ? [...x.slice(1).split(',').map(Number), 'lower'] : x.split(',').map(Number))),
);
const made = [];
const standard = n => (made[n] ??= huffman(STANDARD[n - 1]));
/** A table of the file's own (B.2). */
function ownTable(b, p, to) {
  const v = new DataView(b.buffer, b.byteOffset),
    flags = b[p],
    low = v.getInt32(p + 1),
    high = v.getInt32(p + 5),
    bits = new Bits(b, p + 9, to),
    ps = ((flags >> 1) & 7) + 1,
    rs = ((flags >> 4) & 7) + 1,
    lines = [];
  let at = low;
  while (at < high) {
    const n = bits.bits(ps),
      r = bits.bits(rs);
    lines.push([at, n, r]);
    at += 2 ** r;
  }
  lines.push([low - 1, bits.bits(ps), 32, 'lower'], [at, bits.bits(ps), 32]);
  if (flags & 1) lines.push([0, bits.bits(ps), 0, 'none']);
  return huffman(lines);
}

// ---- pictures
const LARGEST = 1 << 28;
const bitmap = (w, h, v = 0) => {
  if (!(w >= 0 && h >= 0 && w * h <= LARGEST)) throw new Error('JBIG2: impossible size');
  const d = new Uint8Array(w * h);
  if (v) d.fill(1);
  return { w, h, d };
};
/** Lays one picture on another: or, and, exclusive or, equal, replace. */
function combine(on, q, x, y, how) {
  const x0 = Math.max(0, -x),
    x1 = Math.min(q.w, on.w - x);
  for (let v = Math.max(0, -y), V = Math.min(q.h, on.h - y); v < V; v++) {
    let i = (y + v) * on.w + x + x0,
      j = v * q.w + x0;
    const o = on.d,
      d = q.d;
    for (let u = x0; u < x1; u++, i++, j++) {
      if (how === 0) o[i] |= d[j];
      else if (how === 1) o[i] &= d[j];
      else if (how === 2) o[i] ^= d[j];
      else if (how === 3) o[i] ^= d[j] ^ 1;
      else o[i] = d[j];
    }
  }
}
// The pixels that predict the next one (figures 3 to 6), from the lowest bit up; 'A' stands for the movable ones in their order.
const NEAR = [
  ['-1,0', '-2,0', '-3,0', '-4,0', 'A', '2,-1', '1,-1', '0,-1', '-1,-1', '-2,-1', 'A', 'A', '1,-2', '0,-2', '-1,-2', 'A'],
  ['-1,0', '-2,0', '-3,0', 'A', '2,-1', '1,-1', '0,-1', '-1,-1', '-2,-1', '2,-2', '1,-2', '0,-2', '-1,-2'],
  ['-1,0', '-2,0', 'A', '1,-1', '0,-1', '-1,-1', '-2,-1', '1,-2', '0,-2', '-1,-2'],
  ['-1,0', '-2,0', '-3,0', '-4,0', 'A', '1,-1', '0,-1', '-1,-1', '-2,-1', '-3,-1'],
];
const USUAL = [
    [3, -1, -3, -1, 2, -2, -2, -2],
    [3, -1],
    [2, -1],
    [2, -1],
  ],
  SAME = [0x9b25, 0x0795, 0x00e5, 0x0195];
/** A generic region (6.2). */
function generic(coder, contexts, w, h, template, typical, at, skip) {
  const out = bitmap(w, h);
  if (!w || !h) return out;
  const spots = [];
  let k = 0;
  for (const s of NEAR[template]) spots.push(s === 'A' ? [at[k++], at[k++]] : s.split(',').map(Number));
  // A margin of white round the picture saves asking at every pixel whether its neighbours exist.
  const left = Math.max(...spots.map(s => -s[0]), 4),
    right = Math.max(...spots.map(s => s[0]), 3),
    top = Math.max(...spots.map(s => -s[1]), 2),
    W = left + w + right,
    b = new Uint8Array(W * (h + top)),
    usual = USUAL[template].every((v, i) => v === at[i]),
    offsets = spots.map(([x, y]) => y * W + x);
  let same = 0;
  for (let y = 0; y < h; y++) {
    const row = (y + top) * W + left;
    if (typical) {
      same ^= coder.bit(contexts, SAME[template]);
      if (same) {
        b.copyWithin(row, row - W, row - W + w);
        continue;
      }
    }
    if (usual && template === 0 && !skip) {
      let c = 0,
        u = (b[row - W] << 2) | (b[row - W + 1] << 1) | b[row - W + 2],
        t = (b[row - 2 * W] << 1) | b[row - 2 * W + 1];
      for (let x = 0, i = row; x < w; x++, i++) {
        u = ((u << 1) | b[i - W + 3]) & 127;
        t = ((t << 1) | b[i - 2 * W + 2]) & 31;
        const v = coder.bit(contexts, c | ((u & 1) << 4) | ((u & 62) << 4) | ((u & 64) << 4) | ((t & 1) << 11) | ((t & 14) << 11) | ((t & 16) << 11));
        b[i] = v;
        c = ((c << 1) | v) & 15;
      }
      continue;
    }
    for (let x = 0, i = row; x < w; x++, i++) {
      if (skip && skip[y * w + x]) continue;
      let c = 0;
      for (let n = offsets.length - 1; n >= 0; n--) c = (c << 1) | b[i + offsets[n]];
      b[i] = coder.bit(contexts, c);
    }
  }
  for (let y = 0; y < h; y++) out.d.set(b.subarray((y + top) * W + left, (y + top) * W + left + w), y * w);
  return out;
}
/** A fax-coded picture inside JBIG2. `end` is the byte after it. */
function fax(b, from, to, w, h) {
  const out = bitmap(w, h),
    r = ccitt(b.subarray(from, to), { k: -1, columns: w, rows: h });
  for (const [y, row] of r.rows.entries()) for (let x = 0; x < w; x++) out.d[y * w + x] = (row[x >> 3] >> (7 - (x & 7))) & 1;
  out.end = from + r.end;
  return out;
}
/** A refinement region (6.3): `ref` is the picture that is refined, moved by dx and dy. */
function refine(coder, contexts, w, h, template, ref, dx, dy, typical, at) {
  const out = bitmap(w, h),
    d = out.d;
  const own = (x, y) => (x < 0 || y < 0 || x >= w ? 0 : d[y * w + x]),
    old = (x, y) => (x < 0 || y < 0 || x >= ref.w || y >= ref.h ? 0 : ref.d[y * ref.w + x]);
  let same = 0;
  for (let y = 0; y < h; y++) {
    if (typical) same ^= coder.bit(contexts, template ? 0x80 : 0x100);
    for (let x = 0; x < w; x++) {
      const u = x - dx,
        v = y - dy;
      if (same) {
        const m = old(u, v);
        let all = true;
        for (let k = 0; k < 9 && all; k++) all = old(u - 1 + (k % 3), v - 1 + Math.floor(k / 3)) === m;
        if (all) {
          d[y * w + x] = m;
          continue;
        }
      }
      const c = template
        ? own(x - 1, y) |
          (own(x + 1, y - 1) << 1) |
          (own(x, y - 1) << 2) |
          (own(x - 1, y - 1) << 3) |
          (old(u + 1, v + 1) << 4) |
          (old(u, v + 1) << 5) |
          (old(u + 1, v) << 6) |
          (old(u, v) << 7) |
          (old(u - 1, v) << 8) |
          (old(u, v - 1) << 9)
        : own(x - 1, y) |
          (own(x + 1, y - 1) << 1) |
          (own(x, y - 1) << 2) |
          (own(x + at[0], y + at[1]) << 3) |
          (old(u + 1, v + 1) << 4) |
          (old(u, v + 1) << 5) |
          (old(u - 1, v + 1) << 6) |
          (old(u + 1, v) << 7) |
          (old(u, v) << 8) |
          (old(u - 1, v) << 9) |
          (old(u + 1, v - 1) << 10) |
          (old(u, v - 1) << 11) |
          (old(u + at[2], v + at[3]) << 12);
      d[y * w + x] = coder.bit(contexts, c);
    }
  }
  return out;
}
const lengthOf = n => {
  let k = 0;
  while (2 ** k < n) k++;
  return k;
};
/** Contexts for the numbers of a text region. They live as long as the segment does. */
const textContexts = length => ({
  ...Object.fromEntries(['dt', 'fs', 'ds', 'it', 'ri', 'rdw', 'rdh', 'rdx', 'rdy'].map(k => [k, new Uint8Array(512)])),
  id: new Uint8Array(2 ** (length + 1)),
});

/** A text region (6.4): symbols set side by side. */
function text(t) {
  const out = bitmap(t.w, t.h, t.fill),
    { coder, bits, cx, tables, symbols, strips } = t,
    log = lengthOf(strips);
  const get = (name, contexts) => (bits ? decode(tables[name], bits) : coder.number(contexts));
  let strip = -get('dt', cx?.dt) * strips,
    first = 0,
    n = 0;
  while (n < t.count) {
    strip += get('dt', cx?.dt) * strips;
    let s = (first += get('fs', cx?.fs));
    for (let start = true; ; start = false) {
      if (!start) {
        const d = get('ds', cx?.ds);
        if (d === null) break;
        s += d + t.offset;
      }
      if (n >= t.count && !start) throw new Error('JBIG2: too many symbols');
      const y0 = strip + (strips === 1 ? 0 : bits ? bits.bits(log) : coder.number(cx.it)),
        id = bits ? decode(t.codes, bits) : coder.symbol(cx.id, t.length);
      let q = symbols[id];
      if (!q) throw new Error('JBIG2: unknown symbol');
      if (t.refine && (bits ? bits.bit() : coder.number(cx.ri))) {
        const dw = get('rdw', cx?.rdw),
          dh = get('rdh', cx?.rdh),
          dx = get('rdx', cx?.rdx),
          dy = get('rdy', cx?.rdy);
        let from = coder,
          end;
        if (bits) {
          const size = decode(tables.rsize, bits),
            at = bits.align();
          end = at + size;
          from = new Coder(bits.b, at, end);
        }
        q = refine(from, t.refineContexts, q.w + dw, q.h + dh, t.refineTemplate, q, (dw >> 1) + dx, (dh >> 1) + dy, false, t.refineAt);
        if (bits) bits.p = end * 8;
      }
      // Corners: 0 bottom left, 1 top left, 2 bottom right, 3 top right.
      const right = t.corner > 1,
        bottom = !(t.corner & 1);
      if (!t.turned && right) s += q.w - 1;
      else if (t.turned && bottom) s += q.h - 1;
      const [x, y] = t.turned ? [y0, s] : [s, y0];
      combine(out, q, right ? x - q.w + 1 : x, bottom ? y - q.h + 1 : y, t.how);
      if (!t.turned && !right) s += q.w - 1;
      else if (t.turned && !bottom) s += q.h - 1;
      n++;
    }
  }
  return out;
}
const signed = (b, p, n) => Array.from(b.subarray(p, p + n), x => (x << 24) >> 24);

/** A dictionary of symbols (6.5). */
function dictionary(b, p, to, before, tables, kept) {
  const v = new DataView(b.buffer, b.byteOffset),
    flags = v.getUint16(p),
    huff = flags & 1,
    agg = flags & 2,
    template = (flags >> 10) & 3,
    refineTemplate = (flags >> 12) & 1;
  p += 2;
  const choose = (bitsOf, options) => (bitsOf < options.length ? standard(options[bitsOf]) : tables.shift());
  const t = huff && {
    dh: choose((flags >> 2) & 3, [4, 5]),
    dw: choose((flags >> 4) & 3, [2, 3]),
    size: choose((flags >> 6) & 1, [1]),
    agg: choose((flags >> 7) & 1, [1]),
  };
  let at = [],
    refineAt = [];
  if (!huff) {
    at = signed(b, p, template ? 2 : 8);
    p += at.length;
  }
  if (agg && !refineTemplate) {
    refineAt = signed(b, p, 4);
    p += 4;
  }
  const exported = v.getUint32(p),
    fresh = v.getUint32(p + 4);
  p += 8;
  if (fresh > 1e6 || exported > 1e6 + before.length) throw new Error('JBIG2: too many symbols');
  const bits = huff ? new Bits(b, p, to) : null,
    coder = huff ? null : new Coder(b, p, to),
    gb = flags & 0x100 && kept?.gb ? kept.gb.slice() : new Uint8Array(65536),
    gr = flags & 0x100 && kept?.gr ? kept.gr.slice() : new Uint8Array(8192),
    c = Object.fromEntries(['dh', 'dw', 'ex', 'ai'].map(k => [k, new Uint8Array(512)])),
    length = huff ? Math.max(1, lengthOf(before.length + fresh)) : lengthOf(before.length + fresh),
    cx = textContexts(length),
    codes = huff && agg ? huffman(Array.from({ length: before.length + fresh }, (_, i) => [i, length, 0])) : null,
    symbols = [...before],
    get = (name, contexts) => (huff ? decode(t[name], bits) : coder.number(contexts));
  let height = 0;
  while (symbols.length < before.length + fresh) {
    height += get('dh', c.dh);
    let width = 0,
      all = 0;
    const widths = [];
    for (;;) {
      const d = get('dw', c.dw);
      if (d === null) break;
      if (symbols.length + widths.length >= before.length + fresh) throw new Error('JBIG2: too many symbols');
      width += d;
      all += width;
      if (huff && !agg) {
        widths.push(width);
        continue;
      }
      if (!agg) {
        symbols.push(generic(coder, gb, width, height, template, false, at));
        continue;
      }
      const n = get('agg', c.ai);
      if (n === 1) {
        const id = huff ? decode(codes, bits) : coder.symbol(cx.id, length),
          dx = huff ? decode(standard(15), bits) : coder.number(cx.rdx),
          dy = huff ? decode(standard(15), bits) : coder.number(cx.rdy);
        let from = coder,
          end;
        if (huff) {
          const size = decode(standard(1), bits),
            start = bits.align();
          end = start + size;
          from = new Coder(b, start, end);
        }
        if (!symbols[id]) throw new Error('JBIG2: unknown symbol');
        symbols.push(refine(from, gr, width, height, refineTemplate, symbols[id], dx, dy, false, refineAt));
        if (huff) bits.p = end * 8;
      } else
        symbols.push(
          text({
            w: width,
            h: height,
            fill: 0,
            coder,
            bits,
            cx,
            codes,
            length,
            symbols,
            strips: 1,
            count: n,
            offset: 0,
            corner: 1,
            turned: false,
            how: 0,
            refine: true,
            refineTemplate,
            refineAt,
            refineContexts: gr,
            tables: huff && {
              fs: standard(6),
              ds: standard(8),
              dt: standard(11),
              rdw: standard(15),
              rdh: standard(15),
              rdx: standard(15),
              rdy: standard(15),
              rsize: standard(1),
            },
          }),
        );
    }
    if (huff && !agg && widths.length) {
      const size = decode(t.size, bits),
        from = bits.align();
      let strip;
      if (size) strip = fax(b, from, from + size, all, height);
      else {
        strip = bitmap(all, height);
        for (let y = 0; y < height; y++, bits.align()) for (let x = 0; x < all; x++) strip.d[y * all + x] = bits.bit();
      }
      if (size) bits.p = (from + size) * 8;
      let x = 0;
      for (const w of widths) {
        symbols.push(cut(strip, x, 0, w, height));
        x += w;
      }
    }
  }
  const out = [];
  for (let i = 0, on = false, turns = 0; i < symbols.length; on = !on) {
    if (++turns > 2 * symbols.length + 2) throw new Error('JBIG2: wrong list of symbols');
    const n = huff ? decode(standard(1), bits) : coder.number(c.ex);
    if (n === null || n < 0 || i + n > symbols.length) throw new Error('JBIG2: wrong list of symbols');
    for (const end = i + n; i < end; i++) if (on) out.push(symbols[i]);
  }
  return { symbols: out, gb, gr };
}
function cut(q, x, y, w, h) {
  const out = bitmap(w, h);
  for (let v = 0; v < h; v++) out.d.set(q.d.subarray((y + v) * q.w + x, (y + v) * q.w + x + w), v * w);
  return out;
}

/** Grey values as planes of bits (annex C), then a pattern for each (6.6). */
function halftone(b, p, to, w, h, patterns) {
  const v = new DataView(b.buffer, b.byteOffset),
    flags = b[p],
    template = (flags >> 1) & 3,
    gw = v.getUint32(p + 1),
    gh = v.getUint32(p + 5),
    gx = v.getInt32(p + 9),
    gy = v.getInt32(p + 13),
    rx = v.getUint16(p + 17),
    ry = v.getUint16(p + 19),
    { w: pw, h: ph } = patterns[0],
    out = bitmap(w, h, flags >> 7),
    place = (m, n) => [(gx + m * ry + n * rx) >> 8, (gy + m * rx - n * ry) >> 8];
  p += 21;
  let skip = null;
  if (flags & 8) {
    skip = bitmap(gw, gh).d;
    for (let m = 0; m < gh; m++)
      for (let n = 0; n < gw; n++) {
        const [x, y] = place(m, n);
        if (x + pw <= 0 || x >= w || y + ph <= 0 || y >= h) skip[m * gw + n] = 1;
      }
  }
  const grey = new Uint32Array(bitmap(gw, gh).d.length),
    coder = flags & 1 ? null : new Coder(b, p, to),
    contexts = new Uint8Array(65536),
    at = [template < 2 ? 3 : 2, -1, -3, -1, 2, -2, -2, -2].slice(0, template ? 2 : 8);
  let last = null;
  for (let j = lengthOf(patterns.length) - 1; j >= 0; j--) {
    const plane = coder ? generic(coder, contexts, gw, gh, template, false, at, skip) : fax(b, p, to, gw, gh);
    if (!coder) p = plane.end;
    for (let i = 0; i < grey.length; i++) {
      if (last) plane.d[i] ^= last.d[i];
      grey[i] |= plane.d[i] << j;
    }
    last = plane;
  }
  for (let m = 0; m < gh; m++)
    for (let n = 0; n < gw; n++) {
      const [x, y] = place(m, n);
      combine(out, patterns[Math.min(grey[m * gw + n], patterns.length - 1)], x, y, (flags >> 4) & 7);
    }
  return out;
}

/** Reads the head of a segment. */
function head(b, p) {
  const v = new DataView(b.buffer, b.byteOffset),
    s = { number: v.getUint32(p), type: b[p + 4] & 63 },
    wide = b[p + 4] & 64;
  p += 5;
  let n = b[p] >> 5;
  if (n === 7) {
    n = v.getUint32(p) & 0x1fffffff;
    p += 4 + Math.ceil((n + 1) / 8);
  } else p++;
  const size = s.number <= 256 ? 1 : s.number <= 65536 ? 2 : 4;
  s.refers = [];
  for (let i = 0; i < n; i++, p += size) s.refers.push(size === 1 ? b[p] : size === 2 ? v.getUint16(p) : v.getUint32(p));
  p += wide ? 4 : 1;
  s.length = v.getUint32(p);
  s.end = p + 4;
  return s;
}
/** A picture of unknown length ends with a mark and its number of rows (7.2.7). */
function findLength(b, p) {
  const [x, y] = b[p + 17] & 1 ? [0, 0] : [0xff, 0xac];
  for (let q = p + 18; q + 5 < b.length; q++) if (b[q] === x && b[q + 1] === y) return q + 6 - p;
  return b.length - p;
}
function segments(b, file) {
  const out = [];
  let p = 0,
    random = false;
  if (file) {
    random = !(b[8] & 1);
    p = b[8] & 2 ? 9 : 13;
  }
  while (p + 11 <= b.length) {
    const s = head(b, p);
    p = s.end;
    out.push(s);
    if (random) {
      if (s.type === 51) break;
      continue;
    }
    s.from = p;
    if (s.length === 0xffffffff) s.length = findLength(b, p);
    p += s.length;
  }
  if (random)
    for (const s of out) {
      s.from = p;
      if (s.length === 0xffffffff) s.length = findLength(b, p);
      p += s.length;
    }
  for (const s of out) s.b = b;
  return out;
}

export function jbig2(data, globals) {
  const isFile = data[0] === 0x97 && data[1] === 0x4a && data[2] === 0x42 && data[3] === 0x32,
    list = [...(globals ? segments(globals) : []), ...segments(data, isFile)],
    results = new Map();
  let page = null,
    fill = 0,
    growing = false;
  const region = (b, p) => {
    const v = new DataView(b.buffer, b.byteOffset);
    return { w: v.getUint32(p), h: v.getUint32(p + 4), x: v.getUint32(p + 8) | 0, y: v.getUint32(p + 12) | 0, how: b[p + 16] & 7 };
  };
  const grow = h => {
    if (!growing || h <= page.h) return;
    const taller = bitmap(page.w, h, fill);
    taller.d.set(page.d);
    page = taller;
  };
  const show = (s, q, r) => {
    // Even types before the last two are kept for a later refinement, the others go to the page.
    if ([4, 20, 36, 40].includes(s.type)) results.set(s.number, { region: q });
    else if (page) {
      grow(r.y + q.h);
      combine(page, q, r.x, r.y, r.how);
    }
  };
  for (const s of list) {
    const { b, type } = s;
    let p = s.from;
    const to = Math.min(b.length, p + s.length),
      v = new DataView(b.buffer, b.byteOffset),
      refers = s.refers.map(n => results.get(n)).filter(Boolean),
      tables = refers.filter(r => r.table).map(r => r.table);
    if (type === 48) {
      const w = v.getUint32(p),
        h = v.getUint32(p + 4);
      fill = (b[p + 16] >> 2) & 1;
      growing = h === 0xffffffff;
      page = bitmap(w, growing ? 0 : h, fill);
    } else if (type === 50) grow(v.getUint32(p) + 1);
    else if (type === 53) results.set(s.number, { table: ownTable(b, p, to) });
    else if (type === 0) {
      const dictionaries = refers.filter(r => r.symbols);
      results.set(
        s.number,
        dictionary(
          b,
          p,
          to,
          dictionaries.flatMap(r => r.symbols),
          tables,
          dictionaries.at(-1),
        ),
      );
    } else if (type === 16) {
      const flags = b[p],
        pw = b[p + 1],
        ph = b[p + 2],
        n = v.getUint32(p + 3) + 1,
        template = (flags >> 1) & 3;
      p += 7;
      const all =
        flags & 1
          ? fax(b, p, to, n * pw, ph)
          : generic(new Coder(b, p, to), new Uint8Array(65536), n * pw, ph, template, false, [-pw, 0, -3, -1, 2, -2, -2, -2].slice(0, template ? 2 : 8));
      results.set(s.number, { patterns: Array.from({ length: n }, (_, i) => cut(all, i * pw, 0, pw, ph)) });
    } else if ([4, 6, 7].includes(type)) {
      const r = region(b, p),
        flags = v.getUint16(p + 17),
        huff = flags & 1,
        refined = flags & 2,
        refineTemplate = flags >> 15,
        symbols = refers.filter(x => x.symbols).flatMap(x => x.symbols);
      p += 19;
      let named = null;
      if (huff) {
        const f = v.getUint16(p),
          choose = (i, n, options) => {
            const k = (f >> i) & n;
            return k < options.length ? standard(options[k]) : tables.shift();
          };
        p += 2;
        named = {
          fs: choose(0, 3, [6, 7]),
          ds: choose(2, 3, [8, 9, 10]),
          dt: choose(4, 3, [11, 12, 13]),
          rdw: choose(6, 3, [14, 15]),
          rdh: choose(8, 3, [14, 15]),
          rdx: choose(10, 3, [14, 15]),
          rdy: choose(12, 3, [14, 15]),
          rsize: choose(14, 1, [1]),
        };
      }
      let refineAt = [];
      if (refined && !refineTemplate) {
        refineAt = signed(b, p, 4);
        p += 4;
      }
      const count = v.getUint32(p);
      p += 4;
      const length = lengthOf(symbols.length),
        bits = huff ? new Bits(b, p, to) : null;
      let codes = null;
      if (huff) {
        // The codes of the symbols come first, their lengths packed by a small table of their own (7.4.3.1.7).
        const runs = huffman(Array.from({ length: 35 }, (_, i) => [i, bits.bits(4), 0])),
          lengths = [];
        while (lengths.length < symbols.length) {
          const c = decode(runs, bits);
          if (c < 32) lengths.push(c);
          else {
            const [value, n] = c === 32 ? [lengths.at(-1), bits.bits(2) + 3] : [0, c === 33 ? bits.bits(3) + 3 : bits.bits(7) + 11];
            for (let i = 0; i < n; i++) lengths.push(value);
          }
        }
        bits.align();
        codes = huffman(lengths.slice(0, symbols.length).map((n, i) => [i, n, 0]));
      }
      show(
        s,
        text({
          w: r.w,
          h: r.h,
          fill: (flags >> 9) & 1,
          coder: huff ? null : new Coder(b, p, to),
          bits,
          cx: textContexts(length),
          codes,
          length,
          symbols,
          strips: 1 << ((flags >> 2) & 3),
          count,
          offset: (((flags >> 10) & 31) << 27) >> 27,
          corner: (flags >> 4) & 3,
          turned: Boolean(flags & 64),
          how: (flags >> 7) & 3,
          refine: refined,
          refineTemplate,
          refineAt,
          refineContexts: new Uint8Array(8192),
          tables: named,
        }),
        r,
      );
    } else if ([20, 22, 23].includes(type)) {
      const r = region(b, p),
        patterns = refers.find(x => x.patterns)?.patterns;
      if (!patterns) throw new Error('JBIG2: halftone without patterns');
      show(s, halftone(b, p + 17, to, r.w, r.h, patterns), r);
    } else if ([36, 38, 39].includes(type)) {
      const r = region(b, p),
        flags = b[p + 17],
        template = (flags >> 1) & 3;
      p += 18;
      if (flags & 1) show(s, fax(b, p, to, r.w, r.h), r);
      else {
        const at = signed(b, p, template ? 2 : 8);
        show(s, generic(new Coder(b, p + at.length, to), new Uint8Array(65536), r.w, r.h, template, Boolean(flags & 8), at), r);
      }
    } else if ([40, 42, 43].includes(type)) {
      const r = region(b, p),
        flags = b[p + 17],
        at = flags & 1 ? [] : signed(b, p + 18, 4),
        ref = refers.find(x => x.region)?.region ?? cut(page, r.x, r.y, r.w, r.h);
      p += 18 + at.length;
      const q = refine(new Coder(b, p, to), new Uint8Array(8192), r.w, r.h, flags & 1, ref, 0, 0, Boolean(flags & 2), at);
      // What refines the page itself takes the place of what was there.
      show(s, q, refers.some(x => x.region) ? r : { ...r, how: 4 });
    } else if (type === 51) break;
  }
  return page;
}
