/** PNG, GIF, BMP and TIFF. */
import zlib from 'node:zlib';
import { ccitt } from './fax.mjs';
const inflate = b => {
  try {
    return zlib.inflateSync(b, { finishFlush: zlib.constants.Z_SYNC_FLUSH });
  } catch {
    return zlib.inflateRawSync(b.subarray(2), { finishFlush: zlib.constants.Z_SYNC_FLUSH });
  }
};
const get = (row, x, bits) => (bits === 8 ? row[x] : bits === 16 ? row[x * 2] : (row[(x * bits) >> 3] >> (8 - bits - ((x * bits) & 7))) & ((1 << bits) - 1));
export function png(b) {
  const dv = new DataView(b.buffer, b.byteOffset, b.length);
  let p = 8,
    w,
    h,
    bits,
    type,
    lace,
    pal,
    tr;
  const parts = [];
  while (p + 8 <= b.length) {
    const n = dv.getUint32(p),
      t = Buffer.from(b.subarray(p + 4, p + 8)).toString('latin1'),
      d = b.subarray(p + 8, p + 8 + n);
    if (t === 'IHDR') {
      w = dv.getUint32(p + 8);
      h = dv.getUint32(p + 12);
      [bits, type, , , lace] = d.subarray(8);
    } else if (t === 'PLTE') pal = d;
    else if (t === 'tRNS') tr = d;
    else if (t === 'IDAT') parts.push(d);
    else if (t === 'IEND') break;
    p += 12 + n;
  }
  const raw = inflate(Buffer.concat(parts)),
    ch = [1, 0, 3, 1, 2, 0, 4][type],
    bpp = Math.max(1, (ch * bits) >> 3),
    out = new Uint8ClampedArray(w * h * 4);
  let q = 0;
  const passes = lace
    ? [
        [0, 0, 8, 8],
        [4, 0, 8, 8],
        [0, 4, 4, 8],
        [2, 0, 4, 4],
        [0, 2, 2, 4],
        [1, 0, 2, 2],
        [0, 1, 1, 2],
      ]
    : [[0, 0, 1, 1]];
  const max = (1 << Math.min(8, bits)) - 1;
  const key = tr && type !== 3 ? Array.from({ length: ch }, (_, i) => (tr[i * 2] << 8) | tr[i * 2 + 1]) : null;
  const full = (r, i) => (bits === 16 ? (r[i * 2] << 8) | r[i * 2 + 1] : get(r, i, bits));
  for (const [x0, y0, dx, dy] of passes) {
    const pw = Math.ceil((w - x0) / dx),
      ph = Math.ceil((h - y0) / dy);
    if (pw <= 0 || ph <= 0) continue;
    const s = (pw * ch * bits + 7) >> 3;
    let prev = new Uint8Array(s);
    for (let y = 0; y < ph; y++) {
      const f = raw[q++],
        r = raw.subarray(q, q + s);
      q += s;
      if (f === 1) for (let i = bpp; i < s; i++) r[i] += r[i - bpp];
      else if (f === 2) for (let i = 0; i < s; i++) r[i] += prev[i];
      else if (f === 3) for (let i = 0; i < s; i++) r[i] += ((i >= bpp ? r[i - bpp] : 0) + prev[i]) >> 1;
      else if (f === 4)
        for (let i = 0; i < s; i++) {
          const a = i >= bpp ? r[i - bpp] : 0,
            c0 = prev[i],
            c = i >= bpp ? prev[i - bpp] : 0,
            e = a + c0 - c,
            pa = Math.abs(e - a),
            pb = Math.abs(e - c0),
            pc = Math.abs(e - c);
          r[i] += pa <= pb && pa <= pc ? a : pb <= pc ? c0 : c;
        }
      prev = r;
      for (let x = 0; x < pw; x++) {
        const o = ((y0 + y * dy) * w + x0 + x * dx) * 4;
        if (type === 3) {
          const i = get(r, x, bits);
          out[o] = pal[i * 3];
          out[o + 1] = pal[i * 3 + 1];
          out[o + 2] = pal[i * 3 + 2];
          out[o + 3] = tr?.[i] ?? 255;
        } else {
          const v = k => get(r, x * ch + k, bits) * (bits < 8 ? 255 / max : 1);
          if (ch < 3) {
            out[o] = out[o + 1] = out[o + 2] = v(0);
            out[o + 3] = ch === 2 ? v(1) : 255;
          } else {
            out[o] = v(0);
            out[o + 1] = v(1);
            out[o + 2] = v(2);
            out[o + 3] = ch === 4 ? v(3) : 255;
          }
          if (key?.every((c, k) => full(r, x * ch + k) === c)) out[o + 3] = 0;
        }
      }
    }
  }
  return { w, h, d: out };
}
export function gif(b) {
  const u = p => b[p] | (b[p + 1] << 8);
  const W = u(6),
    H = u(8);
  let p = 13,
    pal,
    tr = -1;
  if (b[10] & 128) {
    pal = b.subarray(p, (p += 3 << ((b[10] & 7) + 1)));
  }
  const out = new Uint8ClampedArray(W * H * 4);
  while (p < b.length) {
    const c = b[p++];
    if (c === 0x21) {
      const k = b[p++];
      if (k === 0xf9) tr = b[p + 1] & 1 ? b[p + 4] : -1;
      while (b[p]) p += b[p] + 1;
      p++;
    } else if (c === 0x2c) {
      const x0 = u(p),
        y0 = u(p + 2),
        w = u(p + 4),
        h = u(p + 6),
        f = b[p + 8];
      p += 9;
      let q = pal;
      if (f & 128) q = b.subarray(p, (p += 3 << ((f & 7) + 1)));
      const min = b[p++],
        parts = [];
      while (b[p]) {
        parts.push(b.subarray(p + 1, p + 1 + b[p]));
        p += b[p] + 1;
      }
      const px = lzw(Buffer.concat(parts), min, w * h);
      const rows =
        f & 64
          ? [
              [0, 8],
              [4, 8],
              [2, 4],
              [1, 2],
            ].flatMap(([a, s]) => {
              const o = [];
              for (let y = a; y < h; y += s) o.push(y);
              return o;
            })
          : null;
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const i = px[y * w + x];
          if (i === tr) continue;
          const Y = y0 + (rows ? rows[y] : y);
          if (x0 + x >= W || Y >= H) continue;
          const o = (Y * W + x0 + x) * 4;
          out[o] = q[i * 3];
          out[o + 1] = q[i * 3 + 1];
          out[o + 2] = q[i * 3 + 2];
          out[o + 3] = 255;
        }
      break;
    } else break;
  }
  return { w: W, h: H, d: out };
}
// Least significant bit first, as in GIF.
function lzw(d, min, size) {
  const clear = 1 << min,
    out = new Uint8Array(size),
    pre = new Int32Array(4096),
    suf = new Uint8Array(4096),
    st = new Uint8Array(4097);
  for (let i = 0; i < clear; i++) suf[i] = i;
  let n = min + 1,
    next = clear + 2,
    old = -1,
    first = 0,
    o = 0,
    acc = 0,
    bits = 0,
    p = 0;
  while (o < size) {
    while (bits < n && p < d.length) {
      acc |= d[p++] << bits;
      bits += 8;
    }
    if (bits < n) break;
    const c = acc & ((1 << n) - 1);
    acc >>>= n;
    bits -= n;
    if (c === clear) {
      n = min + 1;
      next = clear + 2;
      old = -1;
      continue;
    }
    if (c === clear + 1) break;
    let k = c,
      t = 0;
    if (c >= next) {
      st[t++] = first;
      k = old;
    }
    if (k < 0) break;
    while (k >= clear) {
      st[t++] = suf[k];
      k = pre[k];
    }
    first = suf[k];
    st[t++] = first;
    while (t && o < size) out[o++] = st[--t];
    if (old >= 0 && next < 4096) {
      pre[next] = old;
      suf[next++] = first;
      if (next === 1 << n && n < 12) n++;
    }
    old = c;
  }
  return out;
}
export function bmp(b) {
  const v = new DataView(b.buffer, b.byteOffset, b.length),
    L = p => v.getUint32(p, true),
    I = p => v.getInt32(p, true),
    S = p => v.getUint16(p, true);
  let off = L(10);
  const hs = L(14),
    os2 = hs === 12;
  let w = os2 ? S(18) : I(18),
    h = os2 ? S(20) : I(22);
  const bits = os2 ? S(24) : S(28),
    comp = os2 ? 0 : L(30);
  const flip = h > 0;
  h = Math.abs(h);
  let used = os2 ? 0 : L(46);
  if (!used && bits <= 8) used = 1 << bits;
  const pa = 14 + hs,
    ps = os2 ? 3 : 4;
  let m = bits === 16 ? [0x7c00, 0x3e0, 0x1f, 0] : [0xff0000, 0xff00, 0xff, 0];
  if (comp === 3 || comp === 6) m = [L(54), L(58), L(62), hs >= 56 || comp === 6 ? L(66) : 0];
  const sc = k => {
    if (!k) return () => 255;
    let s = 0;
    while (!((k >>> s) & 1)) s++;
    const mx = k >>> s;
    return x => ((x & k) >>> s === mx ? 255 : Math.round((((x & k) >>> s) * 255) / mx));
  };
  const f = m.map(sc);
  const out = new Uint8ClampedArray(w * h * 4);
  const set = (x, y, r, g, bl, a = 255) => {
    const o = ((flip ? h - 1 - y : y) * w + x) * 4;
    out[o] = r;
    out[o + 1] = g;
    out[o + 2] = bl;
    out[o + 3] = a;
  };
  const pal = i => {
    const q = pa + i * ps;
    return [b[q + 2], b[q + 1], b[q]];
  };
  if (comp === 1 || comp === 2) {
    let x = 0,
      y = 0,
      p = off;
    for (let y1 = 0; y1 < h; y1++) for (let x1 = 0; x1 < w; x1++) set(x1, y1, ...pal(0));
    while (p < b.length && y < h) {
      const n = b[p++],
        c = b[p++];
      if (n) {
        for (let i = 0; i < n && x < w; i++) set(x++, y, ...pal(comp === 1 ? c : i & 1 ? c & 15 : c >> 4));
      } else if (c === 0) {
        x = 0;
        y++;
      } else if (c === 1) break;
      else if (c === 2) {
        x += b[p++];
        y += b[p++];
      } else {
        for (let i = 0; i < c && x < w; i++) set(x++, y, ...pal(comp === 1 ? b[p + i] : i & 1 ? b[p + (i >> 1)] & 15 : b[p + (i >> 1)] >> 4));
        const z = comp === 1 ? c : (c + 1) >> 1;
        p += z + (z & 1);
      }
    }
    return { w, h, d: out };
  }
  const stride = ((w * bits + 31) >> 5) * 4;
  for (let y = 0; y < h; y++) {
    const r = b.subarray(off + y * stride, off + (y + 1) * stride);
    for (let x = 0; x < w; x++) {
      if (bits <= 8) set(x, y, ...pal(get(r, x, bits)));
      else if (bits === 24) set(x, y, r[x * 3 + 2], r[x * 3 + 1], r[x * 3]);
      else {
        const q = bits === 16 ? r[x * 2] | (r[x * 2 + 1] << 8) : (r[x * 4] | (r[x * 4 + 1] << 8) | (r[x * 4 + 2] << 16) | (r[x * 4 + 3] << 24)) >>> 0;
        set(x, y, f[0](q), f[1](q), f[2](q), m[3] ? f[3](q) : 255);
      }
    }
  }
  return { w, h, d: out };
}
function tlzw(d, size) {
  const out = new Uint8Array(size),
    pre = new Int32Array(4097),
    suf = new Uint8Array(4097),
    st = new Uint8Array(4098);
  for (let i = 0; i < 256; i++) suf[i] = i;
  let n = 9,
    next = 258,
    old = -1,
    first = 0,
    o = 0,
    acc = 0,
    bits = 0,
    p = 0;
  while (o < size) {
    while (bits < n && p < d.length) {
      acc = (acc << 8) | d[p++];
      bits += 8;
    }
    if (bits < n) break;
    const c = (acc >>> (bits - n)) & ((1 << n) - 1);
    bits -= n;
    acc &= (1 << bits) - 1;
    if (c === 256) {
      n = 9;
      next = 258;
      old = -1;
      continue;
    }
    if (c === 257) break;
    let k = c,
      t = 0;
    if (c >= next) {
      st[t++] = first;
      k = old;
    }
    if (k < 0) break;
    while (k >= 256) {
      st[t++] = suf[k];
      k = pre[k];
    }
    first = suf[k];
    st[t++] = first;
    while (t && o < size) out[o++] = st[--t];
    if (old >= 0 && next < 4096) {
      pre[next] = old;
      suf[next++] = first;
      if (next === (1 << n) - 1 && n < 12) n++;
    }
    old = c;
  }
  return out;
}
const packbits = (d, size) => {
  const o = new Uint8Array(size);
  let q = 0,
    p = 0;
  while (q < size && p < d.length) {
    const c = d[p++];
    if (c < 128) {
      for (let i = 0; i <= c && q < size; i++) o[q++] = d[p++];
    } else if (c > 128) {
      o.fill(d[p], q, (q += 257 - c));
      p++;
    }
  }
  return o;
};
/** Every page of a TIFF file. `jpeg(bytes)` decodes the JPEG strips. */
export function tiff(b, jpeg) {
  const le = b[0] === 0x49,
    v = new DataView(b.buffer, b.byteOffset, b.length),
    s = p => v.getUint16(p, le),
    l = p => v.getUint32(p, le);
  const pages = [];
  let p = l(4);
  while (p && pages.length < 2000) {
    const t = new Map();
    const n = s(p);
    for (let i = 0; i < n; i++) {
      const e = p + 2 + i * 12,
        ty = s(e + 2),
        c = l(e + 4),
        z = [0, 1, 1, 2, 4, 8, 1, 1, 2, 4, 8, 4, 8][ty] ?? 1,
        at = z * c > 4 ? l(e + 8) : e + 8;
      if (ty === 7 || ty === 2) t.set(s(e), b.subarray(at, at + c));
      else
        t.set(
          s(e),
          Array.from({ length: c }, (_, k) => (z === 1 ? b[at + k] : z === 2 ? s(at + k * 2) : l(at + k * z))),
        );
    }
    const g = (k, d) => t.get(k)?.[0] ?? d;
    const w = g(256),
      h = g(257),
      comp = g(259, 1),
      ph = g(262, 1),
      spp = g(277, 1),
      bits = g(258, 1),
      pred = g(317, 1),
      planar = g(284, 1),
      t4 = g(292, 0),
      order = g(266, 1);
    const tw = g(322),
      tl = g(323),
      pw = tw ?? w,
      pl = tw ? tl : Math.min(h, g(278, h)),
      offs = t.get(324) ?? t.get(273),
      lens = t.get(325) ?? t.get(279),
      across = tw ? Math.ceil(w / tw) : 1,
      per = across * Math.ceil(h / pl);
    const ch = planar === 2 ? 1 : spp;
    const pal = t.get(320),
      out = new Uint8ClampedArray(w * h * 4).fill(255);
    const ex = new Uint8Array(w * h * Math.min(spp, 4));
    let rgbJ = false;
    offs.forEach((o, i) => {
      let d = b.subarray(o, o + lens[i]);
      if (order === 2) {
        d = Uint8Array.from(d, x => {
          let r = 0;
          for (let k = 0; k < 8; k++) r |= ((x >> k) & 1) << (7 - k);
          return r;
        });
      }
      const plane = planar === 2 ? Math.floor(i / per) : 0,
        j = i % per,
        X = (j % across) * pw,
        Y = Math.floor(j / across) * pl,
        rows = tw ? pl : Math.min(pl, h - Y),
        st = (pw * ch * bits + 7) >> 3,
        size = st * rows;
      if (comp === 7) {
        const tb = t.get(347);
        if (tb?.length > 4) d = Buffer.concat([d.subarray(0, 2), tb.subarray(2, tb.length - 2), d.subarray(2)]);
        const q = jpeg(d, ph);
        rgbJ = true;
        for (let y = 0; y < q.h && Y + y < h; y++)
          for (let x = 0; x < q.w && X + x < w; x++) for (let k = 0; k < 3; k++) out[((Y + y) * w + X + x) * 4 + k] = q.d[(y * q.w + x) * 4 + k];
        return;
      }
      if (comp === 8 || comp === 32946) d = inflate(d);
      else if (comp === 5) d = tlzw(d, size);
      else if (comp === 32773) d = packbits(d, size);
      else if (comp === 2 || comp === 3 || comp === 4) {
        const r = ccitt(d, { k: comp === 4 ? -1 : comp === 3 && t4 & 1 ? 1 : 0, columns: pw, rows, align: comp === 2 || (comp === 3 && !!(t4 & 4)) });
        const o2 = new Uint8Array(size);
        r.rows.forEach((x, y) => o2.set(x, y * st));
        d = o2;
      } else if (comp !== 1) throw new Error('compression ' + comp);
      if (pred === 2) {
        d = Uint8Array.from(d);
        for (let y = 0; y < rows; y++)
          if (bits === 8) for (let x = ch; x < st; x++) d[y * st + x] += d[y * st + x - ch];
          else
            for (let x = ch; x < st / 2; x++) {
              const a = y * st + x * 2,
                c = a - ch * 2,
                V = le ? (d[a] | (d[a + 1] << 8)) + (d[c] | (d[c + 1] << 8)) : ((d[a] << 8) | d[a + 1]) + ((d[c] << 8) | d[c + 1]);
              d[a] = le ? V : V >> 8;
              d[a + 1] = le ? V >> 8 : V;
            }
      }
      for (let y = 0; y < rows && Y + y < h; y++) {
        const r = d.subarray(y * st, (y + 1) * st);
        for (let x = 0; x < pw && X + x < w; x++)
          for (let k = 0; k < Math.min(ch, 4); k++) {
            const e = x * ch + k;
            ex[((Y + y) * w + X + x) * Math.min(spp, 4) + k + plane] = bits === 16 ? r[e * 2 + (le ? 1 : 0)] : get(r, e, bits);
          }
      }
    });
    const mx = bits < 8 ? 255 / ((1 << bits) - 1) : 1,
      m = Math.min(spp, 4);
    if (!rgbJ)
      for (let i = 0; i < w * h; i++) {
        const o = i * 4,
          a = ex[i * m];
        if (ph === 3) {
          const z = 1 << bits;
          out[o] = pal[a] >> 8;
          out[o + 1] = pal[z + a] >> 8;
          out[o + 2] = pal[2 * z + a] >> 8;
        } else if (ph === 5) {
          const K = 255 - ex[i * m + 3];
          for (let k = 0; k < 3; k++) out[o + k] = ((255 - ex[i * m + k]) * K) / 255;
        } else if (m >= 3) {
          out[o] = a;
          out[o + 1] = ex[i * m + 1];
          out[o + 2] = ex[i * m + 2];
          if (m === 4) out[o + 3] = ex[i * m + 3];
        } else out[o] = out[o + 1] = out[o + 2] = ph === 0 ? 255 - a * mx : a * mx;
      }
    pages.push({ w, h, d: out });
    p = l(p + 2 + n * 12);
  }
  return pages;
}
