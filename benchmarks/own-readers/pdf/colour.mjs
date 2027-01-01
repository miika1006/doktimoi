/** Colour spaces and functions of PDF: everything becomes red, green and blue from 0 to 255. */
import { Name, Stream, latin } from './pdf.mjs';
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);

/** A PDF function (or a list of them) as a JavaScript one: numbers in, numbers out. */
export function pdfFunction(doc, f) {
  f = doc.get(f);
  if (Array.isArray(f)) {
    const all = f.map(x => pdfFunction(doc, x));
    return v => all.flatMap(g => g(v));
  }
  const d = f instanceof Stream ? f.dict : f;
  const nums = k => {
    const a = doc.get(d?.get?.(k));
    return Array.isArray(a) ? a.map(x => doc.get(x)) : null;
  };
  const domain = nums('Domain') ?? [0, 1],
    range = nums('Range'),
    type = doc.get(d?.get?.('FunctionType'));
  const within = (v, r) => (r ? v.slice(0, r.length / 2).map((x, i) => clamp(x, r[2 * i], r[2 * i + 1])) : v);
  let run = v => v;
  if (type === 2) {
    const a = nums('C0') ?? [0],
      b = nums('C1') ?? [1],
      n = doc.get(d.get('N')) ?? 1;
    run = ([x]) => a.map((c, i) => c + x ** n * (b[i] - c));
  } else if (type === 3) {
    const all = doc.get(d.get('Functions')).map(x => pdfFunction(doc, x)),
      bounds = nums('Bounds') ?? [],
      e = nums('Encode');
    run = ([x]) => {
      let k = bounds.findIndex(b => x < b);
      if (k < 0) k = all.length - 1;
      const a = k ? bounds[k - 1] : domain[0],
        z = k < bounds.length ? bounds[k] : domain[1];
      return all[k]([e[2 * k] + (z === a ? 0 : (x - a) / (z - a)) * (e[2 * k + 1] - e[2 * k])]);
    };
  } else if (type === 0) run = sampled(doc, f, domain, range, nums);
  else if (type === 4) run = calculator(latin(doc.data(f)));
  return v => within(run(within(v, domain)), range);
}

/** A table of samples, read with linear interpolation between its points. */
function sampled(doc, f, domain, range, nums) {
  const size = nums('Size'),
    bits = doc.get(f.dict.get('BitsPerSample')),
    n = range.length / 2,
    encode = nums('Encode') ?? size.flatMap(s => [0, s - 1]),
    decode = nums('Decode') ?? range,
    data = doc.data(f),
    most = 2 ** bits - 1;
  const sample = i => {
    if (bits === 8) return data[i] ?? 0;
    let v = 0;
    for (let k = 0, at = i * bits; k < bits; k++, at++) v = v * 2 + (((data[at >> 3] ?? 0) >> (7 - (at & 7))) & 1);
    return v;
  };
  return v => {
    const at = v.map((x, i) =>
      clamp(encode[2 * i] + ((x - domain[2 * i]) * (encode[2 * i + 1] - encode[2 * i])) / (domain[2 * i + 1] - domain[2 * i] || 1), 0, size[i] - 1),
    );
    const out = new Array(n).fill(0);
    for (let corner = 0; corner < 1 << at.length; corner++) {
      let weight = 1,
        index = 0,
        step = 1;
      for (let i = 0; i < at.length; i++) {
        const low = Math.floor(at[i]),
          up = (corner >> i) & 1;
        weight *= up ? at[i] - low : 1 - at[i] + low;
        index += Math.min(low + up, size[i] - 1) * step;
        step *= size[i];
      }
      if (weight) for (let j = 0; j < n; j++) out[j] += weight * sample(index * n + j);
    }
    return out.map((x, j) => decode[2 * j] + (x * (decode[2 * j + 1] - decode[2 * j])) / most);
  };
}

const TWO = {
  add: (a, b) => a + b,
  sub: (a, b) => a - b,
  mul: (a, b) => a * b,
  div: (a, b) => a / b,
  idiv: (a, b) => Math.trunc(a / b),
  mod: (a, b) => a % b,
  exp: (a, b) => a ** b,
  atan: (a, b) => ((Math.atan2(a, b) * 180) / Math.PI + 360) % 360,
  eq: (a, b) => a === b,
  ne: (a, b) => a !== b,
  gt: (a, b) => a > b,
  ge: (a, b) => a >= b,
  lt: (a, b) => a < b,
  le: (a, b) => a <= b,
  and: (a, b) => (typeof a === 'boolean' ? a && b : a & b),
  or: (a, b) => (typeof a === 'boolean' ? a || b : a | b),
  xor: (a, b) => (typeof a === 'boolean' ? a !== b : a ^ b),
  bitshift: (a, b) => (b > 0 ? a << b : a >> -b),
};
const ONE = {
  abs: Math.abs,
  neg: a => -a,
  ceiling: Math.ceil,
  floor: Math.floor,
  round: Math.round,
  truncate: Math.trunc,
  sqrt: Math.sqrt,
  sin: a => Math.sin((a * Math.PI) / 180),
  cos: a => Math.cos((a * Math.PI) / 180),
  ln: Math.log,
  log: Math.log10,
  cvi: Math.trunc,
  cvr: a => a,
  not: a => (typeof a === 'boolean' ? !a : ~a),
};
/** The small PostScript of calculator functions. */
function calculator(text) {
  const tokens = text.match(/[{}]|[^\s{}]+/g) ?? [];
  let at = 1;
  const block = () => {
    const list = [];
    for (; at < tokens.length && tokens[at] !== '}'; at++) {
      if (tokens[at] === '{') (at++, list.push(block()));
      else list.push(Number.isNaN(Number(tokens[at])) ? tokens[at] : Number(tokens[at]));
    }
    return list;
  };
  const program = block();
  const run = (list, s) => {
    for (const [i, t] of list.entries()) {
      if (typeof t === 'number') s.push(t);
      else if (Array.isArray(t)) continue;
      else if (TWO[t]) {
        const b = s.pop();
        s.push(TWO[t](s.pop(), b));
      } else if (ONE[t]) s.push(ONE[t](s.pop()));
      else if (t === 'if') s.pop() && run(list[i - 1], s);
      else if (t === 'ifelse') run(s.pop() ? list[i - 2] : list[i - 1], s);
      else if (t === 'pop') s.pop();
      else if (t === 'dup') s.push(s.at(-1));
      else if (t === 'exch') s.push(...s.splice(-2).reverse());
      else if (t === 'copy') s.push(...s.slice(-s.pop() || s.length));
      else if (t === 'index') s.push(s.at(-1 - s.pop()));
      else if (t === 'roll') {
        const j = s.pop(),
          n = s.pop(),
          part = s.splice(-n),
          k = ((j % n) + n) % n;
        s.push(...part.slice(n - k), ...part.slice(0, n - k));
      } else if (t === 'true' || t === 'false') s.push(t === 'true');
    }
    return s;
  };
  return v => run(program, [...v]).map(Number);
}

// What the 16 full overprints of cyan, magenta, yellow and black look like on paper; the colours between are mixed from them.
const INKS = [
  255, 255, 255, 0, 174, 239, 236, 0, 140, 46, 49, 146, 255, 242, 0, 0, 166, 81, 237, 28, 36, 54, 54, 57, 35, 31, 32, 0, 20, 28, 34, 0, 8, 0, 0, 9, 28, 26, 0,
  0, 19, 0, 30, 0, 0, 0, 0, 0,
];
export const cmyk = (c, m, y, k) => {
  const o = [0, 0, 0];
  for (let i = 0; i < 16; i++) {
    const w = (i & 1 ? c : 1 - c) * (i & 2 ? m : 1 - m) * (i & 4 ? y : 1 - y) * (i & 8 ? k : 1 - k);
    if (w) for (let j = 0; j < 3; j++) o[j] += w * INKS[i * 3 + j];
  }
  return o;
};
const GRAY = { n: 1, kind: 'gray', start: [0], rgb: v => [v[0] * 255, v[0] * 255, v[0] * 255] },
  RGB = { n: 3, kind: 'rgb', start: [0, 0, 0], rgb: v => [v[0] * 255, v[1] * 255, v[2] * 255] },
  CMYK = { n: 4, kind: 'cmyk', start: [0, 0, 0, 1], rgb: v => cmyk(clamp(v[0], 0, 1), clamp(v[1], 0, 1), clamp(v[2], 0, 1), clamp(v[3], 0, 1)) };
const DEVICE = { DeviceGray: GRAY, G: GRAY, CalGray: GRAY, DeviceRGB: RGB, RGB, CalRGB: RGB, DeviceCMYK: CMYK, CMYK };

/** A colour space: how many numbers a colour has, its first colour, and the way to red, green and blue. */
export function colourSpace(doc, cs, named = () => undefined, depth = 0) {
  cs = doc.get(cs);
  if (cs instanceof Name) {
    if (DEVICE[cs.name]) return DEVICE[cs.name];
    if (cs.name === 'Pattern') return { n: 0, kind: 'pattern', start: [], rgb: () => [0, 0, 0] };
    const other = depth < 5 && named(cs.name);
    return other ? colourSpace(doc, other, named, depth + 1) : GRAY;
  }
  if (!Array.isArray(cs)) return GRAY;
  const kind = doc.get(cs[0])?.name;
  if (DEVICE[kind]) return DEVICE[kind];
  if (kind === 'ICCBased') return { 1: GRAY, 3: RGB, 4: CMYK }[doc.get(doc.get(cs[1])?.dict?.get('N'))] ?? RGB;
  if (kind === 'Pattern') return { n: 0, kind: 'pattern', start: [], rgb: () => [0, 0, 0], under: cs[1] ? colourSpace(doc, cs[1], named, depth + 1) : null };
  if (kind === 'Indexed' || kind === 'I') {
    const base = colourSpace(doc, cs[1], named, depth + 1);
    let table = doc.get(cs[3]);
    if (table instanceof Stream) table = doc.data(table);
    const scale = base.ranges ?? null;
    return {
      n: 1,
      kind: 'indexed',
      start: [0],
      rgb: v => {
        const at = clamp(Math.round(v[0]), 0, 255) * base.n,
          c = Array.from({ length: base.n }, (_, i) => (table[at + i] ?? 0) / 255);
        return base.rgb(scale ? c.map((x, i) => scale[2 * i] + x * (scale[2 * i + 1] - scale[2 * i])) : c);
      },
    };
  }
  if (kind === 'Separation' || kind === 'DeviceN') {
    const names = [].concat(doc.get(cs[1])).map(x => doc.get(x)?.name),
      base = colourSpace(doc, cs[2], named, depth + 1),
      tint = pdfFunction(doc, cs[3]);
    return { n: names.length, kind: 'tint', start: names.map(() => 1), none: names.every(x => x === 'None'), rgb: v => base.rgb(tint(v)) };
  }
  if (kind === 'Lab') {
    const d = doc.get(cs[1]),
      list = (k, z) => (doc.get(d?.get?.(k)) ?? z).map(x => doc.get(x)),
      white = list('WhitePoint', [0.95, 1, 1.09]),
      range = list('Range', [-100, 100, -100, 100]);
    const g = x => (x >= 6 / 29 ? x ** 3 : (108 / 841) * (x - 4 / 29)),
      s = x => 255 * clamp(x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055, 0, 1);
    return {
      n: 3,
      kind: 'lab',
      start: [0, 0, 0],
      ranges: [0, 100, ...range],
      rgb: ([l, a, b]) => {
        const m = (l + 16) / 116,
          // Towards the white of a screen, which is a little bluer than that of paper.
          x = g(m + a / 500) * 0.9505,
          y = g(m),
          z = g(m - b / 200) * 1.089;
        void white;
        return [s(3.2406 * x - 1.5372 * y - 0.4986 * z), s(-0.9689 * x + 1.8758 * y + 0.0415 * z), s(0.0557 * x - 0.204 * y + 1.057 * z)];
      },
    };
  }
  return GRAY;
}
