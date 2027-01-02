/** Draws a page of a PDF in colour: letters, lines, filled shapes, pictures, shadings and patterns. */
import { Doc, Stream, mul, latin, Lexer, END, Cmd, Name, Ref, WS } from './pdf.mjs';
import { flat, shapes, stroke } from './draw.mjs';
import { colourSpace, pdfFunction } from './colour.mjs';
import { image } from './images.mjs';
import { letter } from './letters.mjs';

export const BLEND = {
  Multiply: (a, b) => (a * b) / 255,
  Screen: (a, b) => a + b - (a * b) / 255,
  Darken: Math.min,
  Lighten: Math.max,
  Overlay: (a, b) => (a < 128 ? (2 * a * b) / 255 : 255 - (2 * (255 - a) * (255 - b)) / 255),
  HardLight: (a, b) => (b < 128 ? (2 * a * b) / 255 : 255 - (2 * (255 - a) * (255 - b)) / 255),
  Difference: (a, b) => Math.abs(a - b),
};

/** A sheet of pixels. `d` holds red, green, blue and cover; a page starts white, a group empty. */
export class Sheet {
  constructor(w, h, white) {
    this.w = w;
    this.h = h;
    this.d = new Uint8ClampedArray(w * h * 4);
    if (white) this.d.fill(255);
    this.acc = new Float32Array((w + 2) * (h + 1));
  }
  /** Adds one edge to the signed-area table, from which `cover` reads how much of each pixel lies inside. */
  edge(x0, y0, x1, y1, B) {
    if (y0 === y1) return;
    const { w, h, acc } = this;
    let dir = 1;
    if (y0 > y1) {
      [x0, y0, x1, y1] = [x1, y1, x0, y0];
      dir = -1;
    }
    if (y1 <= 0 || y0 >= h) return;
    const slope = (x1 - x0) / (y1 - y0);
    if (y0 < 0) {
      x0 -= y0 * slope;
      y0 = 0;
    }
    if (y1 > h) y1 = h;
    if (y0 < B[1]) B[1] = y0 | 0;
    if (y1 > B[3]) B[3] = Math.ceil(y1);
    for (let y = y0 | 0, x = x0; y < y1; y++) {
      const dy = Math.min(y + 1, y1) - Math.max(y, y0),
        next = x + slope * dy,
        d = dy * dir,
        l = Math.min(Math.max(Math.min(x, next), 0), w),
        r = Math.min(Math.max(Math.max(x, next), 0), w),
        row = y * (w + 2),
        a = Math.floor(l),
        z = Math.ceil(r);
      x = next;
      if (a < B[0]) B[0] = a;
      if (z + 1 > B[2]) B[2] = z + 1;
      if (z <= a + 1) {
        const m = 0.5 * (l + r) - a;
        acc[row + a] += d * (1 - m);
        acc[row + a + 1] += d * m;
        continue;
      }
      // The edge crosses several pixels: each gets the area between it and the edge's part in it.
      const s = 1 / (r - l);
      let before = 0,
        last = 0;
      for (let i = a; i < z; i++) {
        const from = Math.max(l, i),
          to = Math.min(r, i + 1),
          part = (to - from) * s,
          inside = (i + 1 - 0.5 * (from + to)) * part,
          area = before + inside;
        acc[row + i] += d * (area - last);
        last = area;
        before += part;
      }
      acc[row + z] += d * (1 - last);
    }
  }
  /** Calls `span(y, x0, x1, cover)` for every row of closed polygons, and leaves the table empty. */
  cover(polys, odd, clip, span) {
    const B = [this.w, this.h, 0, 0],
      { w, acc } = this;
    for (const p of polys) for (let i = 0, n = p.length; i < n; i += 2) this.edge(p[i], p[i + 1], p[(i + 2) % n], p[(i + 3) % n], B);
    const row = (this.row ??= new Float32Array(w));
    for (let y = B[1]; y < Math.min(B[3], this.h); y++) {
      let s = 0,
        from = -1,
        to = 0;
      const at = y * (w + 2);
      for (let x = B[0], end = Math.min(B[2] + 1, w + 1); x <= end; x++) {
        s += acc[at + x];
        acc[at + x] = 0;
        if (x >= w) continue;
        let c = s < 0 ? -s : s;
        if (odd) {
          c %= 2;
          if (c > 1) c = 2 - c;
        } else if (c > 1) c = 1;
        row[x] = c;
        if (c > 0.004) {
          if (from < 0) from = x;
          to = x + 1;
        }
      }
      if (from < 0 || y < clip.box[1] || y >= clip.box[3]) continue;
      from = Math.max(from, clip.box[0]);
      to = Math.min(to, clip.box[2]);
      if (from < to) span(y, from, to, row);
    }
  }
  /** Lays colour on a pixel; `a` is its cover from 0 to 1. */
  put(i, r, g, b, a, blend) {
    const d = this.d,
      under = d[i + 3] / 255;
    if (blend && under) {
      r += under * (blend(d[i], r) - r);
      g += under * (blend(d[i + 1], g) - g);
      b += under * (blend(d[i + 2], b) - b);
    }
    const all = a + under * (1 - a);
    if (!all) return;
    const k = a / all;
    d[i] += (r - d[i]) * k;
    d[i + 1] += (g - d[i + 1]) * k;
    d[i + 2] += (b - d[i + 2]) * k;
    d[i + 3] = all * 255;
  }
  /** Fills polygons with a colour `[r, g, b]` or with a function of the place that gives `[r, g, b, a]` or nothing. */
  fill(polys, paint, alpha, odd, clip, blend) {
    const { w } = this,
      free = typeof paint === 'function';
    this.cover(polys, odd, clip, (y, x0, x1, row) => {
      for (let x = x0; x < x1; x++) {
        let a = row[x] * alpha;
        if (clip.mask) a *= clip.mask[y * w + x] / 255;
        if (a < 0.004) continue;
        const c = free ? paint(x + 0.5, y + 0.5) : paint;
        if (c) this.put((y * w + x) * 4, c[0], c[1], c[2], free ? a * c[3] : a, blend);
      }
    });
  }
}

export const inverse = m => {
  const d = m[0] * m[3] - m[1] * m[2];
  return d ? [m[3] / d, -m[1] / d, -m[2] / d, m[0] / d, (m[2] * m[5] - m[3] * m[4]) / d, (m[1] * m[4] - m[0] * m[5]) / d] : null;
};
export const corners = (b, m) =>
  [
    [b[0], b[1]],
    [b[2], b[1]],
    [b[2], b[3]],
    [b[0], b[3]],
  ].flatMap(([x, y]) => [x * m[0] + y * m[2] + m[4], x * m[1] + y * m[3] + m[5]]);

/** Halves a picture by averaging, until its pixels are at most twice as fine as those of the sheet. */
function shrink(q, across, down) {
  let fx = Math.max(1, Math.floor(across)),
    fy = Math.max(1, Math.floor(down));
  if (fx === 1 && fy === 1) return q;
  const w = Math.ceil(q.w / fx),
    h = Math.ceil(q.h / fy),
    out = new Uint8ClampedArray(w * h * 4);
  for (let y = 0, j = 0; y < h; y++)
    for (let x = 0; x < w; x++, j += 4) {
      let r = 0,
        g = 0,
        b = 0,
        a = 0,
        n = 0;
      for (let v = y * fy, V = Math.min(q.h, v + fy); v < V; v++)
        for (let u = x * fx, U = Math.min(q.w, u + fx), i = (v * q.w + u) * 4; u < U; u++, i += 4) {
          const c = q.d[i + 3];
          r += q.d[i] * c;
          g += q.d[i + 1] * c;
          b += q.d[i + 2] * c;
          a += c;
          n++;
        }
      if (!a) continue;
      out[j] = r / a;
      out[j + 1] = g / a;
      out[j + 2] = b / a;
      out[j + 3] = a / n;
    }
  return { w, h, d: out, fx, fy, W: q.w, H: q.h };
}

/** A function of the place on the sheet that reads a picture standing in the unit square of `m`. */
export function sampler(q, m) {
  const back = inverse(m);
  if (!back) return null;
  const s = shrink(q, q.w / Math.hypot(m[0], m[1]), q.h / Math.hypot(m[2], m[3]));
  const W = (s.W ?? s.w) / (s.fx ?? 1),
    H = (s.H ?? s.h) / (s.fy ?? 1),
    { w, h, d } = s,
    o = [0, 0, 0, 0];
  return (x, y) => {
    const u = (x * back[0] + y * back[2] + back[4]) * W - 0.5,
      v = (1 - (x * back[1] + y * back[3] + back[5])) * H - 0.5;
    if (u < -3 || v < -3 || u > W + 2 || v > H + 2) return null;
    const x0 = Math.floor(u),
      y0 = Math.floor(v),
      fx = u - x0,
      fy = v - y0,
      xa = x0 < 0 ? 0 : x0 >= w ? w - 1 : x0,
      xb = x0 + 1 < 0 ? 0 : x0 + 1 >= w ? w - 1 : x0 + 1,
      ya = (y0 < 0 ? 0 : y0 >= h ? h - 1 : y0) * w,
      yb = (y0 + 1 < 0 ? 0 : y0 + 1 >= h ? h - 1 : y0 + 1) * w;
    let r = 0,
      g = 0,
      b = 0,
      a = 0;
    for (let k = 0; k < 4; k++) {
      const i = ((k & 2 ? yb : ya) + (k & 1 ? xb : xa)) * 4,
        c = (k & 1 ? fx : 1 - fx) * (k & 2 ? fy : 1 - fy) * d[i + 3];
      r += d[i] * c;
      g += d[i + 1] * c;
      b += d[i + 2] * c;
      a += c;
    }
    if (a < 1) return null;
    o[0] = r / a;
    o[1] = g / a;
    o[2] = b / a;
    o[3] = a / 255;
    return o;
  };
}

/** A function of the place on the sheet for a shading; `m` leads from the shading's own space to the sheet. */
function shading(doc, sh, m, named) {
  const d = sh instanceof Stream ? sh.dict : sh,
    g = k => doc.get(d?.get?.(k)),
    list = k => g(k)?.map?.(x => doc.get(x)),
    type = g('ShadingType'),
    space = colourSpace(doc, d.get('ColorSpace'), named),
    back = inverse(m);
  if (!back) return null;
  const f = d.get('Function') ? pdfFunction(doc, d.get('Function')) : null,
    o = [0, 0, 0, 1],
    steps = new Map();
  const colour = t => {
    const key = Math.round(t * 1024);
    let c = steps.get(key);
    if (!c) steps.set(key, (c = space.rgb(f ? f([t]) : [t])));
    return (([o[0], o[1], o[2]] = c), o);
  };
  const [t0, t1] = list('Domain') ?? [0, 1],
    [e0, e1] = list('Extend') ?? [false, false];
  if (type === 2) {
    const [x0, y0, x1, y1] = list('Coords'),
      dx = x1 - x0,
      dy = y1 - y0,
      l = dx * dx + dy * dy;
    return (x, y) => {
      const u = x * back[0] + y * back[2] + back[4],
        v = x * back[1] + y * back[3] + back[5];
      let t = l ? ((u - x0) * dx + (v - y0) * dy) / l : 0;
      if ((t < 0 && !e0) || (t > 1 && !e1)) return null;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      return colour(t0 + t * (t1 - t0));
    };
  }
  if (type === 3) {
    const [x0, y0, r0, x1, y1, r1] = list('Coords'),
      dx = x1 - x0,
      dy = y1 - y0,
      dr = r1 - r0,
      a = dx * dx + dy * dy - dr * dr;
    return (x, y) => {
      const u = x * back[0] + y * back[2] + back[4] - x0,
        v = x * back[1] + y * back[3] + back[5] - y0,
        b = u * dx + v * dy + r0 * dr,
        c = u * u + v * v - r0 * r0;
      const roots =
        Math.abs(a) < 1e-9
          ? [c / (2 * b)]
          : b * b - a * c < 0
            ? []
            : [(b + Math.sqrt(b * b - a * c)) / a, (b - Math.sqrt(b * b - a * c)) / a].sort((p, q) => q - p);
      for (let t of roots) {
        if (r0 + t * dr < 0 || (t < 0 && !e0) || (t > 1 && !e1)) continue;
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        return colour(t0 + t * (t1 - t0));
      }
      return null;
    };
  }
  if (type === 1) {
    const [a0, a1, b0, b1] = list('Domain') ?? [0, 1, 0, 1],
      own = inverse(list('Matrix') ?? [1, 0, 0, 1, 0, 0]);
    return (x, y) => {
      const p = x * back[0] + y * back[2] + back[4],
        q = x * back[1] + y * back[3] + back[5],
        u = p * own[0] + q * own[2] + own[4],
        v = p * own[1] + q * own[3] + own[5];
      if (u < a0 || u > a1 || v < b0 || v > b1) return null;
      return (([o[0], o[1], o[2]] = space.rgb(f([u, v]))), o);
    };
  }
  // shortcut: meshes (types 4 to 7) get the middle colour of their range, when a document with one is found to need more
  const mid = space.rgb(f ? f([(t0 + t1) / 2]) : space.start);
  return () => [...mid, 1];
}

/** Draws a page. `scale` is pixels per point; `layers.text`, `.paths` and `.pictures` can be false to leave them out. */
export function drawPage(doc, page, scale, layers = {}) {
  const box = (page.CropBox ?? page.MediaBox ?? [0, 0, 612, 792]).map(x => doc.get(x)),
    [x0, y0, x1, y1] = [Math.min(box[0], box[2]), Math.min(box[1], box[3]), Math.max(box[0], box[2]), Math.max(box[1], box[3])],
    turn = (((page.Rotate ?? 0) % 360) + 360) % 360;
  const across = (x1 - x0) * scale,
    down = (y1 - y0) * scale,
    W = Math.ceil(turn % 180 ? down : across),
    H = Math.ceil(turn % 180 ? across : down);
  const upright = [scale, 0, 0, -scale, -x0 * scale, y1 * scale],
    ctm =
      turn === 90
        ? mul(upright, [0, 1, -1, 0, down, 0])
        : turn === 180
          ? mul(upright, [-1, 0, 0, -1, across, down])
          : turn === 270
            ? mul(upright, [0, -1, 1, 0, 0, across])
            : upright;
  const page0 = new Sheet(W, H, true),
    fonts = new Map(),
    pictures = new Map(),
    stats = { glyphs: 0, paths: 0, pictures: 0, unread: 0, noOutline: 0, replaced: 0, shadings: 0, patterns: 0, masks: 0, placed: [], shapes: [] };
  const start = {
    ctm,
    clip: { box: [0, 0, W, H], mask: null },
    fill: [0, 0, 0],
    line: [0, 0, 0],
    fs: null,
    ls: null,
    ca: 1,
    CA: 1,
    lw: 1,
    dash: null,
    blend: null,
    font: null,
    size: 0,
    tc: 0,
    tw: 0,
    tz: 1,
    tl: 0,
    rise: 0,
    tr: 0,
  };

  function exec(sheet, data, res, g0, depth) {
    const l = new Lexer(data);
    let st = [],
      g = { ...g0 },
      tm = [1, 0, 0, 1, 0, 0],
      tlm = tm,
      path = [],
      px = 0,
      py = 0,
      clipNext = null,
      textClip = null;
    const stack = [],
      own = k => doc.get(res?.get?.(k)),
      named = n => own('ColorSpace')?.get?.(n);
    const fontOf = n => {
      const r = own('Font')?.get?.(n),
        key = r instanceof Ref ? r.num : r;
      if (!fonts.has(key)) {
        let f = null;
        try {
          f = shapes(doc, doc.get(r));
        } catch (e) {
          stats.error ??= e.message;
        }
        fonts.set(key, f);
      }
      return fonts.get(key);
    };
    /** Narrows the clip to polygons: a box where they are one upright rectangle, otherwise a mask. */
    const narrow = (polys, odd) => {
      const old = g.clip;
      const p = polys.length === 1 && polys[0];
      if (p && (p.length === 8 || (p.length === 10 && p[0] === p[8] && p[1] === p[9]))) {
        const level = (i, j) => Math.abs(p[i] - p[j]) < 0.02;
        if ((level(0, 2) && level(3, 5) && level(4, 6) && level(7, 1)) || (level(1, 3) && level(2, 4) && level(5, 7) && level(6, 0))) {
          const xs = [p[0], p[2], p[4], p[6]],
            ys = [p[1], p[3], p[5], p[7]];
          g.clip = {
            box: [
              Math.max(old.box[0], Math.round(Math.min(...xs))),
              Math.max(old.box[1], Math.round(Math.min(...ys))),
              Math.min(old.box[2], Math.round(Math.max(...xs))),
              Math.min(old.box[3], Math.round(Math.max(...ys))),
            ],
            mask: old.mask,
          };
          return;
        }
      }
      const w = sheet.w,
        mask = new Uint8Array(w * sheet.h),
        box = [w, sheet.h, 0, 0];
      sheet.cover(polys, odd, old, (y, a, z, row) => {
        box[0] = Math.min(box[0], a);
        box[2] = Math.max(box[2], z);
        box[1] = Math.min(box[1], y);
        box[3] = Math.max(box[3], y + 1);
        for (let x = a, i = y * w + a; x < z; x++, i++) mask[i] = row[x] * (old.mask ? old.mask[i] : 255);
      });
      g.clip = { box, mask };
    };
    /** Remembers filled outlines that could be letters: text turned into shapes, as in logos, is in no text layer. */
    const shape = q => {
      const b = [Infinity, Infinity, -Infinity, -Infinity];
      let slanted = 0;
      for (let i = 0, n = q.length; i < n; i += 2) {
        b[0] = Math.min(b[0], q[i]);
        b[1] = Math.min(b[1], q[i + 1]);
        b[2] = Math.max(b[2], q[i]);
        b[3] = Math.max(b[3], q[i + 1]);
        if (Math.abs(q[i] - q[(i + 2) % n]) > 0.01 && Math.abs(q[i + 1] - q[(i + 3) % n]) > 0.01) slanted++;
      }
      const h = b[3] - b[1],
        c = g.clip.box;
      if (h < 3 * scale || h > 80 * scale || b[2] - b[0] > 2 * h || (!slanted && q.length < 12)) return;
      if (b[0] >= c[0] && b[1] >= c[1] && b[2] <= c[2] && b[3] <= c[3]) stats.shapes.push(b);
    };
    const paintWith = (polys, paint, alpha, odd) => {
      if (paint) sheet.fill(polys, paint, alpha, odd, g.clip, g.blend);
    };
    const paint = (fill, odd, line) => {
      if (path.length) {
        const f = flat(path, g.ctm);
        stats.paths++;
        if (layers.paths !== false) {
          if (fill) paintWith(f, g.fill, g.ca, odd);
          if (fill && g.fill) for (const q of f) shape(q);
          if (line) {
            const k = Math.sqrt(Math.abs(g.ctm[0] * g.ctm[3] - g.ctm[1] * g.ctm[2]));
            paintWith(
              stroke(
                g.dash
                  ? dashed(
                      f,
                      g.dash.map(x => x * k),
                    )
                  : f,
                Math.max(1, g.lw * k),
              ),
              g.line,
              g.CA,
              false,
            );
          }
        }
        if (clipNext) narrow(f, clipNext === 'W*');
      } else if (clipNext) g.clip = { box: [0, 0, 0, 0], mask: null };
      clipNext = null;
      path = [];
    };
    const show = b => {
      const f = g.font;
      if (!f || !(b instanceof Uint8Array)) return;
      const glyphs = f.glyphs(b),
        codes = f.f.decode(b);
      for (const [i, id] of glyphs.entries()) {
        const { w, sp, u } = codes[i] ?? { w: 0 },
          adv = ((w / 1000) * g.size + g.tc + (sp ? g.tw : 0)) * g.tz;
        if (layers.text !== false && g.tr !== 3) {
          const m0 = mul([g.size * g.tz, 0, 0, g.size, 0, g.rise], mul(tm, g.ctm));
          if (f.t3) {
            const p = doc.get(f.t3.procs?.get(f.t3.names[id]));
            if (p instanceof Stream && depth < 6) {
              stats.glyphs++;
              exec(sheet, doc.data(p), f.t3.res ?? res, { ...g, ctm: mul(f.t3.m, m0) }, depth + 1);
            }
          } else if (f.o && id !== null && id !== undefined) {
            f.paths ??= new Map();
            let p = f.paths.get(id);
            if (!p) {
              try {
                p = f.o.one(id);
              } catch {
                p = [];
              }
              f.paths.set(id, p);
            }
            if (p.length) {
              stats.glyphs++;
              const k = 1 / f.o.upm,
                polys = flat(p, mul([k, 0, 0, k, 0, 0], m0));
              if (g.tr % 4 !== 1 && g.tr !== 7) paintWith(polys, g.fill, g.ca, false);
              if (g.tr % 4 === 1 || g.tr % 4 === 2)
                paintWith(stroke(polys, Math.max(1, g.lw * Math.sqrt(Math.abs(g.ctm[0] * g.ctm[3] - g.ctm[1] * g.ctm[2])))), g.line, g.CA, false);
              if (g.tr > 3) (textClip ??= []).push(...polys);
            }
          } else if (u?.trim()) {
            // The font is not in the file: our own letters stand in, as wide as the file says the real ones are.
            const all = Array.from(u, letter).filter(Boolean),
              natural = all.reduce((n, x) => n + x.width, 0);
            stats.replaced++;
            if (!all.length) stats.noOutline++;
            const name = f.name ?? '',
              room = ((w || (natural * 1000) / 512) * 512) / 1000,
              // A narrow letter in a wide place, as in typewriter fonts, stands in the middle instead of being stretched.
              wide = natural ? Math.min(room / natural, 1.2) : 1,
              lean = /Italic|Oblique/i.test(name) ? 0.2 : 0;
            let x = (room - natural * wide) / 2 / wide;
            for (const c of all) {
              const polys = flat(c.path, mul([wide / 512, 0, lean / 512, 1 / 512, (x * wide) / 512, 0], m0));
              paintWith(polys, g.fill, g.ca, false);
              if (/Bold|Black|Heavy/i.test(name))
                paintWith(stroke(polys, (0.045 * g.size * Math.sqrt(Math.abs(m0[0] * m0[3] - m0[1] * m0[2]))) / (g.size || 1)), g.fill, g.ca, false);
              x += c.width;
            }
          }
        }
        tm = mul([1, 0, 0, 1, adv, 0], tm);
      }
    };
    const line = (x, y) => {
      tlm = mul([1, 0, 0, 1, x, y], tlm);
      tm = tlm;
    };
    const space = n => colourSpace(doc, new Name(n), named);
    const setSpace = (k, n) => {
      g[k === 'fill' ? 'fs' : 'ls'] = space(n);
      g[k] = g[k === 'fill' ? 'fs' : 'ls'].rgb(g[k === 'fill' ? 'fs' : 'ls'].start);
    };
    const device = (k, n, a) => {
      const s = space(n);
      g[k === 'fill' ? 'fs' : 'ls'] = s;
      g[k] = s.rgb(a.slice(-s.n));
    };
    const colour = (k, a) => {
      const s = g[k === 'fill' ? 'fs' : 'ls'] ?? space('DeviceGray');
      if (s.kind === 'pattern' || a.at(-1) instanceof Name) g[k] = pattern(a.at(-1)?.name, s, a.slice(0, -1));
      else g[k] = s.none ? null : s.rgb(a.slice(-s.n));
    };
    /** A paint for a pattern. Its space hangs on the page (or the form), not on the matrix of the moment. */
    const pattern = (n, s, tint) => {
      const p = doc.get(own('Pattern')?.get?.(n)),
        d = p instanceof Stream ? p.dict : p;
      if (!d) return null;
      const m = mul(
        (doc.get(d.get('Matrix')) ?? [1, 0, 0, 1, 0, 0]).map(x => doc.get(x)),
        g0.base ?? ctm,
      );
      if (doc.get(d.get('PatternType')) === 2) {
        stats.shadings++;
        return shading(doc, doc.get(d.get('Shading')), m, named);
      }
      if (!(p instanceof Stream) || depth > 4) return null;
      stats.patterns++;
      const [a, b, c, e] = doc.get(d.get('BBox')).map(x => doc.get(x)),
        sx = Math.abs(doc.get(d.get('XStep'))) || c - a,
        sy = Math.abs(doc.get(d.get('YStep'))) || e - b,
        kx = Math.hypot(m[0], m[1]),
        ky = Math.hypot(m[2], m[3]),
        w = Math.max(1, Math.min(2000, Math.round(sx * kx))),
        h = Math.max(1, Math.min(2000, Math.round(sy * ky)));
      const cell = new Sheet(w, h),
        small = { ...start, ctm: [w / sx, 0, 0, h / sy, (-a * w) / sx, (-b * h) / sy], clip: { box: [0, 0, w, h], mask: null } };
      if (doc.get(d.get('PaintType')) === 2 && s.under) small.fill = small.line = s.under.rgb(tint);
      small.base = small.ctm;
      exec(cell, doc.data(p), doc.get(d.get('Resources')) ?? res, small, depth + 1);
      const back = inverse(m),
        o = [0, 0, 0, 0];
      if (!back) return null;
      return (x, y) => {
        const u = ((((x * back[0] + y * back[2] + back[4] - a) / sx) % 1) + 1) % 1,
          v = ((((x * back[1] + y * back[3] + back[5] - b) / sy) % 1) + 1) % 1,
          i = (Math.min(h - 1, Math.floor(v * h)) * w + Math.min(w - 1, Math.floor(u * w))) * 4;
        o[0] = cell.d[i];
        o[1] = cell.d[i + 1];
        o[2] = cell.d[i + 2];
        o[3] = cell.d[i + 3] / 255;
        return o[3] ? o : null;
      };
    };
    const picture = s => {
      const m = g.ctm,
        b = corners([0, 0, 1, 1], m),
        xs = [b[0], b[2], b[4], b[6]],
        ys = [b[1], b[3], b[5], b[7]];
      const place = [
        Math.max(g.clip.box[0], Math.min(...xs)),
        Math.max(g.clip.box[1], Math.min(...ys)),
        Math.min(g.clip.box[2], Math.max(...xs)),
        Math.min(g.clip.box[3], Math.max(...ys)),
      ];
      if (place[0] >= place[2] || place[1] >= place[3]) return;
      stats.placed.push(place);
      if (layers.pictures === false) return;
      const stencil = doc.get(s.dict.get('ImageMask') ?? s.dict.get('IM')) === true,
        ink = Array.isArray(g.fill) ? g.fill : [0, 0, 0],
        key = stencil ? null : s;
      let q = pictures.get(key);
      if (!q || stencil) {
        try {
          q = image(doc, s, { named, ink });
        } catch (e) {
          q = null;
          stats.error ??= e.message;
        }
        if (!stencil && q && q.w * q.h < 4e6) pictures.set(key, q);
      }
      if (!q) {
        stats.unread++;
        return;
      }
      stats.pictures++;
      const at = sampler(q, m);
      // A picture thinner than a pixel still has to show, for rules are often drawn so.
      if (at) paintWith([thick(b)], at, g.ca, false);
    };
    /** A group with a soft mask of its own: the mask's brightness (or cover) becomes part of the clip. */
    const softMask = e => {
      const s = doc.get(e);
      if (!(s instanceof Map)) {
        g.clip = g.hard ?? g.clip;
        g.hard = undefined;
        return;
      }
      const form = doc.get(s.get('G'));
      if (!(form instanceof Stream) || depth > 6) return;
      stats.masks++;
      const light = doc.get(s.get('S'))?.name === 'Luminosity',
        layer = new Sheet(sheet.w, sheet.h),
        m = (doc.get(form.dict.get('Matrix')) ?? [1, 0, 0, 1, 0, 0]).map(x => doc.get(x));
      exec(
        layer,
        doc.data(form),
        doc.get(form.dict.get('Resources')) ?? res,
        { ...start, clip: { box: [0, 0, sheet.w, sheet.h], mask: null }, ctm: mul(m, g.ctm), base: mul(m, g.ctm) },
        depth + 1,
      );
      const old = (g.hard ??= g.clip),
        mask = new Uint8Array(sheet.w * sheet.h);
      for (let i = 0, j = 0; i < mask.length; i++, j += 4) {
        const c = light ? ((layer.d[j] * 0.3 + layer.d[j + 1] * 0.59 + layer.d[j + 2] * 0.11) * layer.d[j + 3]) / 255 : layer.d[j + 3];
        mask[i] = old.mask ? (c * old.mask[i]) / 255 : c;
      }
      g.clip = { box: old.box, mask };
    };
    const form = x => {
      if (depth > 12) return;
      let d;
      try {
        d = doc.data(x);
      } catch {
        return;
      }
      const m = doc.get(x.dict.get('Matrix')),
        to = Array.isArray(m)
          ? mul(
              m.map(v => doc.get(v)),
              g.ctm,
            )
          : g.ctm,
        box = doc.get(x.dict.get('BBox')),
        keep = g;
      g = { ...g, ctm: to, base: to };
      if (Array.isArray(box)) {
        const b = box.map(v => doc.get(v));
        narrow([corners([Math.min(b[0], b[2]), Math.min(b[1], b[3]), Math.max(b[0], b[2]), Math.max(b[1], b[3])], to)], false);
      }
      const inner = g;
      g = keep;
      const whole = doc.get(x.dict.get('Group')) instanceof Map && (keep.ca < 1 || keep.blend);
      if (!whole) return exec(sheet, d, doc.get(x.dict.get('Resources')) ?? res, inner, depth + 1);
      // A group drawn half transparent is drawn apart first, so that its parts do not show through each other.
      const layer = new Sheet(sheet.w, sheet.h),
        b = inner.clip.box;
      exec(layer, d, doc.get(x.dict.get('Resources')) ?? res, { ...inner, ca: 1, CA: 1, blend: null }, depth + 1);
      for (let y = b[1]; y < b[3]; y++)
        for (let xx = b[0], i = (y * sheet.w + xx) * 4; xx < b[2]; xx++, i += 4)
          if (layer.d[i + 3]) sheet.put(i, layer.d[i], layer.d[i + 1], layer.d[i + 2], (layer.d[i + 3] / 255) * keep.ca, keep.blend);
    };
    for (let t; (t = l.object()) !== END;) {
      if (!(t instanceof Cmd)) {
        st.push(t);
        if (st.length > 200) st = st.slice(-100);
        continue;
      }
      const a = st,
        n = a.at(-1);
      st = [];
      switch (t.cmd) {
        case 'q':
          stack.push({ ...g });
          break;
        case 'Q':
          if (stack.length) g = stack.pop();
          break;
        case 'cm':
          if (a.length >= 6) g.ctm = mul(a.slice(-6), g.ctm);
          break;
        case 'w':
          g.lw = n;
          break;
        case 'd':
          g.dash = Array.isArray(a[0]) && a[0].some(x => x > 0) ? a[0] : null;
          break;
        case 'BT':
          tm = tlm = [1, 0, 0, 1, 0, 0];
          break;
        case 'ET':
          if (textClip) narrow(textClip, false);
          textClip = null;
          break;
        case 'Tf':
          g.font = fontOf(a[0]?.name);
          g.size = n;
          break;
        case 'Tc':
          g.tc = n;
          break;
        case 'Tw':
          g.tw = n;
          break;
        case 'Tz':
          g.tz = n / 100;
          break;
        case 'TL':
          g.tl = n;
          break;
        case 'Ts':
          g.rise = n;
          break;
        case 'Tr':
          g.tr = n;
          break;
        case 'Td':
          line(a[0], a[1]);
          break;
        case 'TD':
          g.tl = -a[1];
          line(a[0], a[1]);
          break;
        case 'Tm':
          if (a.length >= 6) tm = tlm = a.slice(-6);
          break;
        case 'T*':
          line(0, -g.tl);
          break;
        case 'Tj':
          show(n);
          break;
        case "'":
          line(0, -g.tl);
          show(n);
          break;
        case '"':
          g.tw = a[0];
          g.tc = a[1];
          line(0, -g.tl);
          show(n);
          break;
        case 'TJ':
          if (Array.isArray(n))
            for (const x of n) {
              if (typeof x === 'number') tm = mul([1, 0, 0, 1, (-x / 1000) * g.size * g.tz, 0], tm);
              else show(x);
            }
          break;
        case 'm':
          path.push(['M', (px = a[0]), (py = a[1])]);
          break;
        case 'l':
          path.push(['L', (px = a[0]), (py = a[1])]);
          break;
        case 'c':
          path.push(['C', ...a.slice(0, 6)]);
          px = a[4];
          py = a[5];
          break;
        case 'v':
          path.push(['C', px, py, ...a.slice(0, 4)]);
          px = a[2];
          py = a[3];
          break;
        case 'y':
          path.push(['C', a[0], a[1], a[2], a[3], a[2], a[3]]);
          px = a[2];
          py = a[3];
          break;
        case 'h':
          path.push(['Z']);
          break;
        case 're':
          path.push(['M', a[0], a[1]], ['L', a[0] + a[2], a[1]], ['L', a[0] + a[2], a[1] + a[3]], ['L', a[0], a[1] + a[3]], ['Z']);
          px = a[0];
          py = a[1];
          break;
        case 'f':
        case 'F':
          paint(true, false, false);
          break;
        case 'f*':
          paint(true, true, false);
          break;
        case 'B':
          paint(true, false, true);
          break;
        case 'B*':
          paint(true, true, true);
          break;
        case 'b':
          path.push(['Z']);
          paint(true, false, true);
          break;
        case 'b*':
          path.push(['Z']);
          paint(true, true, true);
          break;
        case 's':
          path.push(['Z']);
          paint(false, false, true);
          break;
        case 'S':
          paint(false, false, true);
          break;
        case 'n':
          paint(false, false, false);
          break;
        case 'W':
        case 'W*':
          clipNext = t.cmd;
          break;
        case 'g':
          device('fill', 'DeviceGray', a);
          break;
        case 'G':
          device('line', 'DeviceGray', a);
          break;
        case 'rg':
          device('fill', 'DeviceRGB', a);
          break;
        case 'RG':
          device('line', 'DeviceRGB', a);
          break;
        case 'k':
          device('fill', 'DeviceCMYK', a);
          break;
        case 'K':
          device('line', 'DeviceCMYK', a);
          break;
        case 'cs':
          setSpace('fill', a[0]?.name);
          break;
        case 'CS':
          setSpace('line', a[0]?.name);
          break;
        case 'sc':
        case 'scn':
          colour('fill', a);
          break;
        case 'SC':
        case 'SCN':
          colour('line', a);
          break;
        case 'sh': {
          const s = doc.get(own('Shading')?.get?.(a[0]?.name));
          if (!s) break;
          stats.shadings++;
          const b = g.clip.box;
          if (layers.paths !== false) paintWith([[b[0], b[1], b[2], b[1], b[2], b[3], b[0], b[3]]], shading(doc, s, g.ctm, named), g.ca, false);
          break;
        }
        case 'gs': {
          const e = doc.get(own('ExtGState')?.get?.(a[0]?.name));
          if (!(e instanceof Map)) break;
          for (const [k, q] of [
            ['ca', 'ca'],
            ['CA', 'CA'],
            ['LW', 'lw'],
          ]) {
            const x = doc.get(e.get(k));
            if (typeof x === 'number') g[q] = x;
          }
          if (e.has('BM')) g.blend = BLEND[[].concat(doc.get(e.get('BM')))[0]?.name] ?? null;
          if (e.has('SMask')) softMask(e.get('SMask'));
          break;
        }
        case 'Do': {
          const x = doc.get(own('XObject')?.get?.(a[0]?.name));
          if (!(x instanceof Stream)) break;
          const sub = doc.get(x.dict.get('Subtype'))?.name;
          if (sub === 'Image') picture(x);
          else if (sub === 'Form') form(x);
          break;
        }
        case 'BI': {
          const d = new Map();
          let k;
          while ((k = l.token()) instanceof Name) d.set(k.name, l.object());
          const from = l.p + 1,
            b = l.b;
          let e = from;
          for (; e < b.length; e++)
            if (
              b[e] === 69 &&
              b[e + 1] === 73 &&
              WS[b[e - 1]] &&
              (e + 2 >= b.length || WS[b[e + 2]]) &&
              /^[\s\x20-\x7e]*$/.test(latin(b.subarray(e + 2, e + 22)))
            )
              break;
          picture(new Stream(d, b.subarray(from, Math.max(from, e - 1))));
          l.p = e + 2;
          break;
        }
      }
    }
  }
  exec(page0, content(doc, page), doc.get(page.Resources), start, 0);
  for (const a of doc.get(page.dict.get('Annots')) ?? []) appearance(doc.get(a));
  return { w: W, h: H, d: page0.d, stats };

  /** Draws what an annotation looks like: stamps, filled form fields, marks. */
  function appearance(a) {
    if (!(a instanceof Map) || doc.get(a.get('F')) & 2 || doc.get(a.get('Subtype'))?.name === 'Popup') return;
    let s = doc.get(doc.get(a.get('AP'))?.get?.('N'));
    if (s instanceof Map) s = doc.get(s.get(doc.get(a.get('AS'))?.name));
    if (!(s instanceof Stream)) return;
    const r = doc.get(a.get('Rect'))?.map(x => doc.get(x)),
      b = doc.get(s.dict.get('BBox'))?.map(x => doc.get(x)),
      m = (doc.get(s.dict.get('Matrix')) ?? [1, 0, 0, 1, 0, 0]).map(x => doc.get(x));
    if (!r || !b) return;
    const c = corners(b, m),
      xs = [c[0], c[2], c[4], c[6]],
      ys = [c[1], c[3], c[5], c[7]],
      [bx, by, bw, bh] = [Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)];
    if (!bw || !bh) return;
    const kx = Math.abs(r[2] - r[0]) / bw,
      ky = Math.abs(r[3] - r[1]) / bh,
      to = mul(m, mul([kx, 0, 0, ky, Math.min(r[0], r[2]) - bx * kx, Math.min(r[1], r[3]) - by * ky], ctm));
    try {
      exec(page0, doc.data(s), doc.get(s.dict.get('Resources')), { ...start, ctm: to, base: to }, 1);
    } catch (e) {
      stats.error ??= e.message;
    }
  }
}

const content = (doc, page) =>
  Buffer.concat(
    []
      .concat(doc.get(page.dict.get('Contents')) ?? [])
      .map(x => doc.get(x))
      .filter(x => x instanceof Stream)
      .flatMap(x => {
        try {
          return [Buffer.from(doc.data(x)), Buffer.from('\n')];
        } catch {
          return [];
        }
      }),
  );

/** An upright picture's outline on whole pixels, so that strips of one picture leave no seam, and never thinner than one. */
function thick(b) {
  const level = (i, j) => Math.abs(b[i] - b[j]) < 0.05;
  if (!(level(1, 3) && level(5, 7)) && !(level(0, 2) && level(4, 6))) return b;
  const xs = [b[0], b[2], b[4], b[6]],
    ys = [b[1], b[3], b[5], b[7]],
    x = Math.round(Math.min(...xs)),
    y = Math.round(Math.min(...ys)),
    X = Math.max(x + 1, Math.round(Math.max(...xs))),
    Y = Math.max(y + 1, Math.round(Math.max(...ys)));
  return [x, y, X, y, X, Y, x, Y];
}

/** Cuts lines into dashes. */
export function dashed(polys, dash) {
  const total = dash.reduce((s, x) => s + x, 0);
  if (total < 1) return polys;
  const out = [];
  for (const p of polys) {
    const q = p.closed ? [...p, p[0], p[1]] : p;
    let k = 0,
      left = dash[0],
      on = true,
      cur = [q[0], q[1]];
    for (let i = 0; i + 3 < q.length; i += 2) {
      let [x, y] = [q[i], q[i + 1]];
      const l = Math.hypot(q[i + 2] - x, q[i + 3] - y);
      if (!l) continue;
      const ux = (q[i + 2] - x) / l,
        uy = (q[i + 3] - y) / l;
      for (let rest = l; rest > 0;) {
        const s = Math.min(rest, left);
        x += ux * s;
        y += uy * s;
        rest -= s;
        left -= s;
        if (on) cur.push(x, y);
        if (left <= 1e-6) {
          if (on && cur.length > 2) out.push(cur);
          k = (k + 1) % dash.length;
          left = Math.max(dash[k], 1e-3);
          on = !on;
          cur = [x, y];
        }
      }
    }
    if (on && cur.length > 2) out.push(cur);
  }
  return out;
}
