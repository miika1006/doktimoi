/** Pictures of a PDF as pixels with red, green, blue and cover. */
import { Name, Stream } from './pdf.mjs';
import { colourSpace } from './colour.mjs';
import { jpegSamples } from '../pictures/jpeg.mjs';
import { jpeg2000 } from '../pictures/jpeg2000.mjs';
import { ccitt } from '../pictures/fax.mjs';
import { jbig2 } from '../pictures/jbig2.mjs';

/** `{ w, h, d }`, or null for a picture that cannot be read. `ink` is the colour a stencil is painted with. */
export function image(doc, s, { named, ink = [0, 0, 0] } = {}) {
  const d = s.dict,
    get = (long, short) => doc.get(d.get(long) ?? d.get(short)),
    w = get('Width', 'W'),
    h = get('Height', 'H');
  let data = doc.data(s);
  const stencil = get('ImageMask', 'IM') === true,
    cs = d.get('ColorSpace') ?? d.get('CS'),
    decode = get('Decode', 'D')?.map?.(x => doc.get(x));
  let bits = stencil ? 1 : (get('BitsPerComponent', 'BPC') ?? 8),
    space = stencil || !cs ? null : colourSpace(doc, cs, named),
    n = space?.n ?? 1,
    got = { w, h };
  if (/^(DCTDecode|DCT)$/.test(s.image)) {
    got = jpegSamples(data, doc.get(s.parms?.get?.('ColorTransform')));
    if (!got) return null;
    data = got.d;
    n = got.n;
    bits = 8;
    if (!space || space.n !== n) space = colourSpace(doc, [new Name({ 1: 'DeviceGray', 4: 'DeviceCMYK' }[n] ?? 'DeviceRGB')]);
  } else if (s.image === 'JPXDecode') {
    got = jpeg2000(data);
    if (!got) return null;
    data = got.d;
    bits = 8;
    if (!space || space.n !== got.n) space = colourSpace(doc, [new Name({ 1: 'DeviceGray', 2: 'DeviceGray', 4: 'DeviceCMYK' }[got.n] ?? 'DeviceRGB')]);
    n = got.n;
  } else if (/^(CCITTFaxDecode|CCF)$/.test(s.image)) {
    const p = s.parms,
      g = (k, z) => doc.get(p?.get?.(k)) ?? z,
      columns = g('Columns', 1728),
      rows = ccitt(data, { k: g('K', 0), columns, rows: g('Rows', 0) || h, align: g('EncodedByteAlign', false) === true }).rows,
      stride = (columns + 7) >> 3;
    data = new Uint8Array(stride * h);
    for (const [y, row] of rows.entries()) if (y < h) data.set(row.subarray(0, stride), y * stride);
    if (g('BlackIs1', false) !== true) for (let i = 0; i < data.length; i++) data[i] ^= 255;
    bits = 1;
    n = 1;
  } else if (s.image === 'JBIG2Decode') {
    const globals = doc.get(s.parms?.get?.('JBIG2Globals')),
      q = jbig2(data, globals instanceof Stream ? doc.data(globals) : undefined),
      stride = (q.w + 7) >> 3;
    got = { w: q.w, h: q.h };
    data = new Uint8Array(stride * q.h).fill(255);
    for (let y = 0, i = 0; y < q.h; y++) for (let x = 0; x < q.w; x++, i++) if (q.d[i]) data[y * stride + (x >> 3)] &= ~(128 >> (x & 7));
    bits = 1;
    n = 1;
  } else if (s.image) return null;
  const { w: W, h: H } = got,
    out = new Uint8ClampedArray(W * H * 4),
    row = Math.ceil((W * n * bits) / 8),
    most = 2 ** Math.min(bits, 8) - 1;
  const at = (x, y, c) => {
    const k = x * n + c,
      q = y * row;
    return (bits === 8 ? data[q + k] : bits === 16 ? data[q + k * 2] : (data[q + ((k * bits) >> 3)] >> (8 - bits - ((k * bits) & 7))) & most) ?? 0;
  };
  if (stencil) {
    const paint = decode?.[0] === 1 ? 1 : 0;
    for (let y = 0, j = 0; y < H; y++)
      for (let x = 0; x < W; x++, j += 4) {
        out[j] = ink[0];
        out[j + 1] = ink[1];
        out[j + 2] = ink[2];
        out[j + 3] = at(x, y, 0) === paint ? 255 : 0;
      }
    return { w: W, h: H, d: out };
  }
  space ??= colourSpace(doc, [new Name('DeviceGray')]);
  const limits = decode ?? space.ranges ?? (space.kind === 'indexed' ? [0, most] : Array.from({ length: n * 2 }, (_, i) => i % 2));
  const value = (q, c) => limits[2 * c] + (q * (limits[2 * c + 1] - limits[2 * c])) / most;
  if (bits === 8 && !decode && (space.kind === 'rgb' || space.kind === 'gray')) {
    const [b, c] = space.kind === 'rgb' ? [1, 2] : [0, 0];
    for (let y = 0, j = 0; y < H; y++)
      for (let i = y * row, x = 0; x < W; x++, i += n, j += 4) {
        out[j] = data[i];
        out[j + 1] = data[i + b];
        out[j + 2] = data[i + c];
        out[j + 3] = 255;
      }
    return masked(doc, d, keyed({ w: W, h: H, d: out }), named);
  }
  const known = new Map(),
    v = new Array(space.n).fill(0);
  for (let y = 0, j = 0; y < H; y++)
    for (let x = 0; x < W; x++, j += 4) {
      let key = 0;
      for (let c = 0; c < space.n; c++) {
        v[c] = at(x, y, c);
        key = key * 256 + v[c];
      }
      let p = known.get(key);
      if (!p) {
        p = space.rgb(v.map(value));
        if (known.size < 60000) known.set(key, p);
      }
      out[j] = p[0];
      out[j + 1] = p[1];
      out[j + 2] = p[2];
      out[j + 3] = 255;
    }
  return masked(doc, d, keyed({ w: W, h: H, d: out }), named);

  /** Takes away the colours that the picture names as see-through. */
  function keyed(q) {
    const key = doc.get(d.get('Mask'));
    if (!Array.isArray(key)) return q;
    const r = key.map(x => doc.get(x));
    for (let y = 0, j = 3; y < H; y++)
      for (let x = 0; x < W; x++, j += 4) {
        let hit = true;
        for (let c = 0; c < space.n && hit; c++) hit = at(x, y, c) >= r[2 * c] && at(x, y, c) <= r[2 * c + 1];
        if (hit) q.d[j] = 0;
      }
    return q;
  }
}

/** Takes the cover from the picture's mask, which may have another size. */
function masked(doc, d, q, named) {
  const soft = doc.get(d.get('SMask')),
    hard = doc.get(d.get('Mask')),
    from = soft instanceof Stream ? soft : hard instanceof Stream ? hard : null,
    a = from && image(doc, from, { named });
  if (!a) return q;
  const part = from === soft ? 0 : 3;
  if (a.w * a.h > q.w * q.h) {
    // A mask finer than its picture holds the sharp letters of a scan: the picture takes its size.
    const big = new Uint8ClampedArray(a.w * a.h * 4);
    for (let y = 0, j = 0; y < a.h; y++)
      for (let x = 0; x < a.w; x++, j += 4) {
        const i = (Math.floor((y * q.h) / a.h) * q.w + Math.floor((x * q.w) / a.w)) * 4;
        big[j] = q.d[i];
        big[j + 1] = q.d[i + 1];
        big[j + 2] = q.d[i + 2];
        big[j + 3] = (a.d[j + part] * q.d[i + 3]) / 255;
      }
    return { w: a.w, h: a.h, d: big };
  }
  for (let y = 0, j = 3; y < q.h; y++)
    for (let x = 0; x < q.w; x++, j += 4) q.d[j] = (q.d[j] * a.d[(Math.floor((y * a.h) / q.h) * a.w + Math.floor((x * a.w) / q.w)) * 4 + part]) / 255;
  return q;
}
