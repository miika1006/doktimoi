/** Fax pictures (CCITT groups 3 and 4), common in scanned PDFs. */
const W =
  '00110101 000111 0111 1000 1011 1100 1110 1111 10011 10100 00111 01000 001000 000011 110100 110101 101010 101011 0100111 0001100 0001000 0010111 0000011 0000100 0101000 0101011 0010011 0100100 0011000 00000010 00000011 00011010 00011011 00010010 00010011 00010100 00010101 00010110 00010111 00101000 00101001 00101010 00101011 00101100 00101101 00000100 00000101 00001010 00001011 01010010 01010011 01010100 01010101 00100100 00100101 01011000 01011001 01011010 01011011 01001010 01001011 00110010 00110011 00110100 11011 10010 010111 0110111 00110110 00110111 01100100 01100101 01101000 01100111 011001100 011001101 011010010 011010011 011010100 011010101 011010110 011010111 011011000 011011001 011011010 011011011 010011000 010011001 010011010 011000 010011011';
const B =
  '0000110111 010 11 10 011 0011 0010 00011 000101 000100 0000100 0000101 0000111 00000100 00000111 000011000 0000010111 0000011000 0000001000 00001100111 00001101000 00001101100 00000110111 00000101000 00000010111 00000011000 000011001010 000011001011 000011001100 000011001101 000001101000 000001101001 000001101010 000001101011 000011010010 000011010011 000011010100 000011010101 000011010110 000011010111 000001101100 000001101101 000011011010 000011011011 000001010100 000001010101 000001010110 000001010111 000001100100 000001100101 000001010010 000001010011 000000100100 000000110111 000000111000 000000100111 000000101000 000001011000 000001011001 000000101011 000000101100 000001011010 000001100110 000001100111 0000001111 000011001000 000011001001 000001011011 000000110011 000000110100 000000110101 0000001101100 0000001101101 0000001001010 0000001001011 0000001001100 0000001001101 0000001110010 0000001110011 0000001110100 0000001110101 0000001110110 0000001110111 0000001010010 0000001010011 0000001010100 0000001010101 0000001011010 0000001011011 0000001100100 0000001100101';
const X =
  '00000001000 00000001100 00000001101 000000010010 000000010011 000000010100 000000010101 000000010110 000000010111 000000011100 000000011101 000000011110 000000011111';
const table = s => {
  const t = new Int32Array(8192).fill(-1);
  const put = (c, run) => {
    const n = c.length,
      a = parseInt(c, 2) << (13 - n);
    for (let i = 0; i < 1 << (13 - n); i++) t[a + i] = (run << 4) | n;
  };
  s.split(' ').forEach((c, i) => put(c, i < 64 ? i : (i - 63) * 64));
  X.split(' ').forEach((c, i) => put(c, 1792 + i * 64));
  return t;
};
const white = table(W),
  black = table(B);
const MODE = new Int8Array(128).fill(-1);
for (const [c, m] of [
  ['0001', 7],
  ['001', 8],
  ['1', 3],
  ['011', 4],
  ['000011', 5],
  ['0000011', 6],
  ['010', 2],
  ['000010', 1],
  ['0000010', 0],
])
  for (let i = 0; i < 1 << (7 - c.length); i++) MODE[(parseInt(c, 2) << (7 - c.length)) + i] = m | (c.length << 4);
export function ccitt(d, { k = 0, columns = 1728, rows = 0, align = false } = {}) {
  let p = 0,
    bad = 0;
  const end = d.length * 8,
    stride = (columns + 7) >> 3;
  const peek = n => {
    const b = p >> 3,
      v = ((((d[b] ?? 0) << 16) | ((d[b + 1] ?? 0) << 8) | (d[b + 2] ?? 0)) << 8) | (d[b + 3] ?? 0);
    return (v << (p & 7)) >>> (32 - n);
  };
  const run = c => {
    let n = 0;
    for (;;) {
      const v = (c ? black : white)[peek(13)];
      if (v < 0) return -1;
      p += v & 15;
      n += v >> 4;
      if (v >> 4 < 64) return n;
    }
  };
  const out = [];
  let ref = [columns, columns, columns];
  const eol = () => {
    let q = p,
      z = 0;
    while (q < end && !((d[q >> 3] >> (7 - (q & 7))) & 1)) {
      q++;
      z++;
    }
    if (z >= 11 && q < end) {
      p = q + 1;
      return true;
    }
    return false;
  };
  while (p < end && (!rows || out.length < rows)) {
    if (align) p = (p + 7) & ~7;
    let two = k < 0;
    if (k >= 0) {
      let n = 0;
      while (peek(11) === 0 || peek(12) === 1) {
        if (!eol()) break;
        n++;
        if (k > 0) ((two = !peek(1)), p++);
        if (n >= 2 && peek(k > 0 ? 12 : 12) === 1) {
          n = 6;
          break;
        }
      }
      if (n >= 6) break;
      if (p >= end) break;
    } else if (peek(24) === 0x1001) break;
    const cur = [];
    let a = 0,
      c = 0,
      ok = true;
    if (!two) {
      while (a < columns) {
        const n = run(c);
        if (n < 0) {
          ok = false;
          break;
        }
        a += n;
        cur.push(Math.min(a, columns));
        c ^= 1;
      }
    } else {
      let b = 0,
        first = true;
      while (a < columns) {
        while (b > 0 && ref[b - 1] > a) b--;
        while ((b & 1) !== c || ((first ? ref[b] < 0 : ref[b] <= a) && ref[b] < columns)) {
          b++;
          if (b >= ref.length) {
            ref.push(columns);
          }
        }
        const b1 = ref[b],
          b2 = ref[b + 1] ?? columns;
        const m = MODE[peek(7)];
        if (m < 0) {
          ok = false;
          break;
        }
        p += m >> 4;
        const t = m & 15;
        if (t === 7) {
          a = b2;
          first = false;
        } else if (t === 8) {
          const x = run(c),
            y = run(c ^ 1);
          if (x < 0 || y < 0) {
            ok = false;
            break;
          }
          cur.push(Math.min(a + x, columns));
          a = Math.min(a + x + y, columns);
          cur.push(a);
          first = false;
        } else {
          a = Math.max(0, Math.min(columns, b1 + t - 3));
          cur.push(a);
          c ^= 1;
          first = false;
        }
      }
    }
    if (!ok) {
      bad++;
      if (k < 0) break;
      if (!eol()) break;
      p -= 12;
      if (out.length) out.push(out.at(-1));
      continue;
    }
    const row = new Uint8Array(stride);
    for (let i = 0; i < cur.length; i += 2) {
      const x0 = cur[i],
        x1 = cur[i + 1] ?? columns;
      for (let x = x0; x < x1;) {
        if (!(x & 7) && x + 8 <= x1) {
          row[x >> 3] = 255;
          x += 8;
        } else {
          row[x >> 3] |= 128 >> (x & 7);
          x++;
        }
      }
    }
    out.push(row);
    cur.push(columns, columns, columns);
    ref = cur;
  }
  // The end mark belongs to the picture; `end` is the byte after it.
  if (k < 0 && peek(24) === 0x1001) p += 24;
  return { rows: out, bad, end: (p + 7) >> 3 };
}
