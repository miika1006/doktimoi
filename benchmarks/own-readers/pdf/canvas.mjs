/**
 * The part of a browser's canvas that pdf.js draws with, in plain JavaScript: `new DOMMatrix`, `new Path2D` and `Canvas` take the place of
 * `@napi-rs/canvas`. In Node pdf.js draws the outlines of letters itself; only text in fonts that the PDF names but does not hold comes as text.
 */
import { mul } from './pdf.mjs';
import { flat, stroke } from './draw.mjs';
import { letter } from './letters.mjs';
import { BLEND, Sheet, corners, dashed, inverse, sampler } from './page.mjs';

export class DOMMatrix {
  constructor(m = [1, 0, 0, 1, 0, 0]) {
    [this.a, this.b, this.c, this.d, this.e, this.f] = list(m);
  }
  set(m) {
    [this.a, this.b, this.c, this.d, this.e, this.f] = m;
    return this;
  }
  multiplySelf = m => this.set(mul(list(m), list(this)));
  preMultiplySelf = m => this.set(mul(list(this), list(m)));
  invertSelf = () => this.set(inverse(list(this)) ?? [NaN, NaN, NaN, NaN, NaN, NaN]);
  multiply = m => new DOMMatrix(this).multiplySelf(m);
  inverse = () => new DOMMatrix(this).invertSelf();
  translate = (x = 0, y = 0) => this.multiply([1, 0, 0, 1, x, y]);
  scale = (x = 1, y = x) => this.multiply([x, 0, 0, y, 0, 0]);
  get isIdentity() {
    return list(this).join() === '1,0,0,1,0,0';
  }
}
const list = m => (m[Symbol.iterator] ? [...m] : [m.a, m.b, m.c, m.d, m.e, m.f]);

export class Path2D {
  constructor(from) {
    this.c = from?.c ? [...from.c] : [];
  }
  moveTo = (x, y) => void this.c.push(['M', x, y]);
  lineTo = (x, y) => void this.c.push([this.c.length ? 'L' : 'M', x, y]);
  bezierCurveTo = (...p) => void this.c.push(['C', ...p]);
  quadraticCurveTo = (...p) => void this.c.push(['Q', ...p]);
  closePath = () => void this.c.push(['Z']);
  rect(x, y, w, h) {
    this.c.push(['M', x, y], ['L', x + w, y], ['L', x + w, y + h], ['L', x, y + h], ['Z']);
  }
  addPath(path, m) {
    const t = m ? list(m) : null;
    for (const [op, ...p] of path.c)
      this.c.push([op, ...(t ? p.map((v, i) => (i % 2 ? p[i - 1] * t[1] + v * t[3] + t[5] : v * t[0] + p[i + 1] * t[2] + t[4])) : p)]);
  }
}

const NAMED = { black: [0, 0, 0, 1], white: [255, 255, 255, 1], transparent: [0, 0, 0, 0] };
const colour = css => {
  if (NAMED[css]) return NAMED[css];
  if (css[0] === '#') {
    const h = css.length < 6 ? [...css.slice(1)].map(c => c + c).join('') : css.slice(1);
    return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)).concat(h.length > 6 ? parseInt(h.slice(6), 16) / 255 : 1);
  }
  const p = css.match(/[\d.]+/g).map(Number);
  return [p[0], p[1], p[2], p[3] ?? 1];
};

class Gradient {
  constructor(...p) {
    this.p = p;
    this.stops = [];
  }
  addColorStop = (at, css) => void this.stops.push([at, colour(css)]);
  /** A function of the place on the sheet. */
  paint(m) {
    const back = inverse(m),
      { stops, p } = this;
    if (!back || !stops.length) return null;
    const at = t => {
      const k = stops.findIndex(([s]) => s >= t);
      if (k <= 0) return stops[k ? stops.length - 1 : 0][1];
      const [[a, c], [b, d]] = [stops[k - 1], stops[k]],
        f = b > a ? (t - a) / (b - a) : 0;
      return c.map((v, i) => v + (d[i] - v) * f);
    };
    const table = Array.from({ length: 1025 }, (_, i) => at(i / 1024)),
      pick = t => table[Math.round(Math.min(1, Math.max(0, t)) * 1024)];
    const [x0, y0, r0, x1, y1, r1] = p.length === 6 ? p : [p[0], p[1], 0, p[2], p[3], 0],
      [dx, dy, dr] = [x1 - x0, y1 - y0, r1 - r0];
    if (p.length === 4) {
      const l = dx * dx + dy * dy;
      return (x, y) => pick(l ? ((x * back[0] + y * back[2] + back[4] - x0) * dx + (x * back[1] + y * back[3] + back[5] - y0) * dy) / l : 0);
    }
    const a = dx * dx + dy * dy - dr * dr;
    return (x, y) => {
      const u = x * back[0] + y * back[2] + back[4] - x0,
        v = x * back[1] + y * back[3] + back[5] - y0,
        b = u * dx + v * dy + r0 * dr,
        c = u * u + v * v - r0 * r0,
        q = b * b - a * c;
      const roots = Math.abs(a) < 1e-9 ? [c / (2 * b)] : q < 0 ? [] : [(b + Math.sqrt(q)) / a, (b - Math.sqrt(q)) / a].sort((s, t) => t - s);
      const t = roots.find(t => r0 + t * dr >= 0);
      return t === undefined ? null : pick(t);
    };
  }
}

class Pattern {
  constructor(canvas, repeat) {
    this.q = canvas.sheet;
    this.repeat = repeat !== 'no-repeat';
    this.m = [1, 0, 0, 1, 0, 0];
  }
  setTransform = m => void (this.m = list(m));
  paint(ctm) {
    const { w, h } = this.q,
      m = mul(this.m, ctm),
      back = inverse(m);
    if (!back) return null;
    if (!this.repeat) return sampler(this.q, mul([w, 0, 0, -h, 0, h], m));
    const read = sampler(this.q, [w, 0, 0, -h, 0, h]),
      wrap = (v, n) => v - Math.floor(v / n) * n;
    return (x, y) => read(wrap(x * back[0] + y * back[2] + back[4], w), wrap(x * back[1] + y * back[3] + back[5], h));
  }
}

/** Shares of the new and of the old colour, after Porter and Duff; `s` and `d` are their covers. */
const DUFF = {
  'source-in': (s, d) => [d, 0],
  'source-out': (s, d) => [1 - d, 0],
  'source-atop': (s, d) => [d, 1 - s],
  'destination-over': (s, d) => [1 - d, 1],
  'destination-in': s => [0, s],
  'destination-out': s => [0, 1 - s],
  'destination-atop': (s, d) => [1 - d, s],
  copy: () => [1, 0],
  lighter: () => [1, 1],
};
const BLENDS = Object.fromEntries(Object.entries(BLEND).map(([name, f]) => [name.replace(/(?<=[a-z])(?=[A-Z])/g, '-').toLowerCase(), f]));

class Context {
  constructor(canvas) {
    this.canvas = canvas;
    this.stack = [];
    this.clear();
  }
  clear() {
    const { w, h } = this.canvas.sheet;
    Object.assign(this, { m: [1, 0, 0, 1, 0, 0], region: { box: [0, 0, w, h], mask: null }, dash: [], path: new Path2D() });
    Object.assign(this, { fillStyle: '#000000', strokeStyle: '#000000', globalAlpha: 1, globalCompositeOperation: 'source-over', filter: 'none', font: '' });
    Object.assign(this, { lineWidth: 1, lineCap: 'butt', lineJoin: 'miter', miterLimit: 10, lineDashOffset: 0, imageSmoothingEnabled: true });
  }
  save() {
    const { canvas, stack, path, ...state } = this;
    stack.push({ ...state });
  }
  restore() {
    Object.assign(this, this.stack.pop());
  }
  setTransform(...m) {
    this.m = m.length === 6 ? m : list(m[0] ?? [1, 0, 0, 1, 0, 0]);
  }
  resetTransform = () => void (this.m = [1, 0, 0, 1, 0, 0]);
  getTransform = () => new DOMMatrix(this.m);
  transform = (...m) => void (this.m = mul(m, this.m));
  translate = (x, y) => this.transform(1, 0, 0, 1, x, y);
  scale = (x, y) => this.transform(x, 0, 0, y, 0, 0);
  rotate = t => this.transform(Math.cos(t), Math.sin(t), -Math.sin(t), Math.cos(t), 0, 0);
  setLineDash = dash => void (this.dash = dash.length % 2 ? [...dash, ...dash] : [...dash]);
  getLineDash = () => this.dash;
  beginPath = () => void (this.path = new Path2D());
  createLinearGradient = (...p) => new Gradient(...p);
  createRadialGradient = (...p) => new Gradient(...p);
  createPattern = (canvas, repeat) => new Pattern(canvas, repeat);
  get size() {
    return parseFloat(/[\d.]+(?=px)/.exec(this.font)?.[0] ?? 0) / 512;
  }
  measureText = text => ({ width: [...text].reduce((sum, c) => sum + (letter(c)?.width ?? 0), 0) * this.size });
  fillText(text, x, y) {
    for (const c of text) {
      const { width = 0, path = [] } = letter(c) ?? {};
      this.lay(flat(path, mul([this.size, 0, 0, -this.size, x, y], this.m)), this.ink(this.fillStyle));
      x += width * this.size;
    }
  }
  strokeText() {}

  /** Lays polygons on the sheet with a colour or a function of the place. */
  lay(polys, paint, odd) {
    const { sheet } = this.canvas,
      op = this.globalCompositeOperation;
    if (!paint) return;
    const free = typeof paint === 'function',
      alpha = this.globalAlpha * (free ? 1 : paint[3]);
    if (!DUFF[op]) return sheet.fill(polys, paint, alpha, odd, this.region, BLENDS[op]);
    // The other ways to combine also change what lies beside the shape, so it is drawn on a sheet of its own first.
    const { w, h } = sheet,
      top = new Sheet(w, h),
      { box, mask } = this.region,
      d = sheet.d;
    top.fill(polys, paint, alpha, odd, { box, mask: null });
    for (let y = box[1]; y < box[3]; y++)
      for (let x = box[0], i = (y * w + x) * 4; x < box[2]; x++, i += 4) {
        const part = mask ? mask[y * w + x] / 255 : 1;
        if (!part) continue;
        const s = top.d[i + 3] / 255,
          under = d[i + 3] / 255,
          [f, g] = DUFF[op](s, under),
          [a, b] = [s * f * part, under * (g * part + 1 - part)],
          all = a + b;
        if (all) for (let c = 0; c < 3; c++) d[i + c] = (top.d[i + c] * a + d[i + c] * b) / all;
        d[i + 3] = all * 255;
      }
  }
  ink = style => (typeof style === 'string' ? colour(style) : style.paint(this.m));
  fill(path, rule) {
    if (!path?.c) [path, rule] = [this.path, path];
    this.lay(flat(path.c, this.m), this.ink(this.fillStyle), rule === 'evenodd');
  }
  stroke(path = this.path) {
    const size = Math.sqrt(Math.abs(this.m[0] * this.m[3] - this.m[1] * this.m[2])) || 1;
    let lines = flat(path.c, this.m);
    if (this.dash.some(Boolean))
      lines = dashed(
        lines,
        this.dash.map(x => x * size),
      );
    this.lay(stroke(lines, this.lineWidth * size), this.ink(this.strokeStyle));
  }
  clip(path, rule) {
    if (!path?.c) [path, rule] = [this.path, path];
    const polys = flat(path.c, this.m),
      { sheet } = this.canvas,
      old = this.region,
      p = polys.length === 1 && polys[0];
    if (p && upright(p)) {
      const box = [Math.min(p[0], p[4]), Math.min(p[1], p[5]), Math.max(p[0], p[4]), Math.max(p[1], p[5])].map(Math.round);
      this.region = { box: box.map((v, i) => (i < 2 ? Math.max(v, old.box[i]) : Math.min(v, old.box[i]))), mask: old.mask };
      return;
    }
    const mask = new Uint8Array(sheet.w * sheet.h),
      box = [sheet.w, sheet.h, 0, 0];
    sheet.cover(polys, rule === 'evenodd', old, (y, a, z, row) => {
      box[0] = Math.min(box[0], a);
      box[1] = Math.min(box[1], y);
      box[2] = Math.max(box[2], z);
      box[3] = Math.max(box[3], y + 1);
      for (let x = a, i = y * sheet.w + a; x < z; x++, i++) mask[i] = row[x] * (old.mask ? old.mask[i] : 255);
    });
    this.region = { box, mask };
  }
  fillRect(x, y, w, h) {
    const path = new Path2D();
    path.rect(x, y, w, h);
    this.fill(path);
  }
  clearRect(x, y, w, h) {
    const path = new Path2D(),
      op = this.globalCompositeOperation;
    path.rect(x, y, w, h);
    this.globalCompositeOperation = 'destination-out';
    const alpha = this.globalAlpha;
    this.globalAlpha = 1;
    this.lay(flat(path.c, this.m), [0, 0, 0, 1]);
    this.globalAlpha = alpha;
    this.globalCompositeOperation = op;
  }
  drawImage(image, ...p) {
    let q = image.sheet;
    const [sx, sy, sw, sh, x, y, w, h] = p.length === 8 ? p : [0, 0, q.w, q.h, p[0], p[1], p[2] ?? q.w, p[3] ?? q.h];
    if (!q.w || !q.h || !sw || !sh) return;
    if (sx || sy || sw !== q.w || sh !== q.h)
      q = { w: Math.round(sw), h: Math.round(sh), d: part(q, Math.round(sx), Math.round(sy), Math.round(sw), Math.round(sh)) };
    const m = mul([w, 0, 0, -h, x, y + h], this.m);
    let read = sampler(q, m);
    if (m[1] === 0 && m[2] === 0 && m[0] === q.w && m[3] === -q.h && Number.isInteger(m[4]) && Number.isInteger(m[5])) {
      const [left, top] = [m[4], m[5] - q.h],
        o = [0, 0, 0, 0];
      read = (u, v) => {
        const i = ((Math.floor(v) - top) * q.w + Math.floor(u) - left) * 4;
        ((o[0] = q.d[i]), (o[1] = q.d[i + 1]), (o[2] = q.d[i + 2]), (o[3] = q.d[i + 3] / 255));
        return o[3] ? o : null;
      };
    }
    this.lay([corners([0, 0, 1, 1], m)], read);
  }
  createImageData = (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) });
  getImageData(x, y, w, h) {
    return { width: w, height: h, data: part(this.canvas.sheet, x, y, w, h) };
  }
  putImageData(image, x, y) {
    const { sheet } = this.canvas,
      wide = Math.min(image.width, sheet.w - x);
    for (let v = Math.max(0, -y); v < image.height && y + v < sheet.h; v++)
      sheet.d.set(image.data.subarray(v * image.width * 4, (v * image.width + wide) * 4), ((y + v) * sheet.w + x) * 4);
  }
}

/** Whether a polygon is a rectangle with level sides. */
const upright = p => {
  const level = (i, j) => Math.abs(p[i] - p[j]) < 0.02;
  if (p.length !== 8 && !(p.length === 10 && level(0, 8) && level(1, 9))) return false;
  return (level(0, 2) && level(3, 5) && level(4, 6) && level(7, 1)) || (level(1, 3) && level(2, 4) && level(5, 7) && level(6, 0));
};

/** A cut from a sheet; what lies beside it is empty. */
function part(q, x, y, w, h) {
  const out = new Uint8ClampedArray(w * h * 4),
    from = Math.max(0, -x),
    to = Math.min(w, q.w - x);
  for (let v = Math.max(0, -y); v < h && y + v < q.h && from < to; v++)
    out.set(q.d.subarray(((y + v) * q.w + x + from) * 4, ((y + v) * q.w + x + to) * 4), (v * w + from) * 4);
  return out;
}

export class Canvas {
  constructor(w, h) {
    this.sheet = new Sheet(Math.ceil(w), Math.ceil(h));
  }
  getContext() {
    return (this.context ??= new Context(this));
  }
  get width() {
    return this.sheet.w;
  }
  get height() {
    return this.sheet.h;
  }
  set width(w) {
    this.resize(w, this.sheet.h);
  }
  set height(h) {
    this.resize(this.sheet.w, h);
  }
  resize(w, h) {
    this.sheet = new Sheet(w, h);
    this.context?.clear();
  }
}

/** What `getDocument` takes as `CanvasFactory` to draw on this canvas. */
export class CanvasFactory {
  create(w, h) {
    const canvas = new Canvas(w, h);
    return { canvas, context: canvas.getContext() };
  }
  getNoAlphaContext = canvas => canvas.getContext();
  reset = (pair, w, h) => pair.canvas.resize(w, h);
  destroy = pair => pair.canvas.resize(0, 0);
}

/** Draws one page with pdf.js on this canvas, next to a pdf.js that uses another one in the same process. */
export async function drawWithPdfjs(pdfjs, options, number, scale) {
  const { Path2D: path, DOMMatrix: matrix } = globalThis;
  Object.assign(globalThis, { Path2D, DOMMatrix });
  const task = pdfjs.getDocument({ ...options, CanvasFactory });
  try {
    const page = await (await task.promise).getPage(number),
      viewport = page.getViewport({ scale }),
      canvas = new Canvas(Math.ceil(viewport.width), Math.ceil(viewport.height));
    await page.render({ canvasContext: canvas.getContext(), viewport }).promise;
    return { w: canvas.width, h: canvas.height, d: canvas.sheet.d };
  } finally {
    await task.destroy();
    Object.assign(globalThis, { Path2D: path, DOMMatrix: matrix });
  }
}
