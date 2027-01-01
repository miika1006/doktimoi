/** Draws a page in grey for text recognition: letters, lines, filled shapes. */
import { Doc, Stream, font, cmap, truetype, type1, mul, latin, num, Lexer, END, Cmd, Name, Ref, T, byName, WS } from './pdf.mjs';
import { glyf, type2, t1 } from './outline.mjs';
export class Grey {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.px = new Uint8ClampedArray(w * h).fill(255);
    this.acc = new Float32Array((w + 2) * (h + 1));
  }
  line(x0, y0, x1, y1, B) {
    if (y0 === y1) return;
    const { w, acc } = this,
      W = w + 2;
    let dir = 1;
    if (y0 > y1) {
      [x0, y0, x1, y1] = [x1, y1, x0, y0];
      dir = -1;
    }
    const dxdy = (x1 - x0) / (y1 - y0);
    if (y1 <= 0 || y0 >= this.h) return;
    if (y0 < 0) {
      x0 -= y0 * dxdy;
      y0 = 0;
    }
    if (y1 > this.h) {
      x1 -= (y1 - this.h) * dxdy;
      y1 = this.h;
    }
    let x = x0;
    B[1] = Math.min(B[1], y0 | 0);
    B[3] = Math.max(B[3], Math.ceil(y1));
    for (let y = y0 | 0; y < y1; y++) {
      const a = Math.max(y, y0),
        z = Math.min(y + 1, y1),
        dy = z - a,
        xn = x + dxdy * dy,
        d = dy * dir;
      let l = Math.min(x, xn),
        r = Math.max(x, xn);
      x = xn;
      l = Math.min(Math.max(l, 0), w);
      r = Math.min(Math.max(r, 0), w);
      const row = y * W,
        lf = Math.floor(l),
        rc = Math.ceil(r);
      B[0] = Math.min(B[0], lf);
      B[2] = Math.max(B[2], rc + 1);
      if (rc <= lf + 1) {
        const xm = 0.5 * (l + r) - lf;
        acc[row + lf] += d * (1 - xm);
        acc[row + lf + 1] += d * xm;
      } else {
        const s = 1 / (r - l),
          x0f = l - lf,
          a0 = 0.5 * s * (1 - x0f) ** 2,
          x1f = r - rc + 1,
          am = 0.5 * s * x1f * x1f;
        acc[row + lf] += d * a0;
        if (rc === lf + 2) acc[row + lf + 1] += d * (1 - a0 - am);
        else {
          const a1 = s * (1.5 - x0f);
          acc[row + lf + 1] += d * (a1 - a0);
          for (let i = lf + 2; i < rc - 1; i++) acc[row + i] += d * s;
          const a2 = a1 + (rc - lf - 3) * s;
          acc[row + rc - 1] += d * (1 - a2 - am);
        }
        acc[row + rc] += d * am;
      }
    }
  }
  /** Fills closed polygons; `odd` for the even-odd rule, `clip` a box. */ fill(polys, grey, alpha, odd, clip) {
    const B = [this.w, this.h, 0, 0],
      W = this.w + 2;
    for (const p of polys)
      for (let i = 0, n = p.length; i < n; i += 2) {
        const j = (i + 2) % n;
        this.line(p[i], p[i + 1], p[j], p[j + 1], B);
      }
    const [x0, y0, x1, y1] = B;
    for (let y = y0; y < Math.min(y1, this.h); y++) {
      let s = 0;
      const row = y * W,
        o = y * this.w,
        inY = y + 0.5 >= clip[1] && y + 0.5 <= clip[3];
      for (let x = x0; x <= Math.min(x1 + 1, this.w + 1); x++) {
        const v = this.acc[row + x];
        this.acc[row + x] = 0;
        s += v;
        if (x >= this.w || !inY || x + 0.5 < clip[0] || x + 0.5 > clip[2]) continue;
        let c = Math.abs(s);
        if (odd) {
          c %= 2;
          if (c > 1) c = 2 - c;
        } else if (c > 1) c = 1;
        if (c > 0.004) {
          c *= alpha;
          this.px[o + x] = this.px[o + x] * (1 - c) + grey * c;
        }
      }
    }
  }
}
export const flat = (path, m, tol = 0.2) => {
  const out = [];
  let cur = null,
    sx = 0,
    sy = 0,
    x = 0,
    y = 0;
  const X = (a, b) => a * m[0] + b * m[2] + m[4],
    Y = (a, b) => a * m[1] + b * m[3] + m[5];
  for (const c of path) {
    if (c[0] === 'M') {
      cur = [(x = X(c[1], c[2])), (y = Y(c[1], c[2]))];
      sx = x;
      sy = y;
      out.push(cur);
    } else if (!cur) continue;
    else if (c[0] === 'L') cur.push((x = X(c[1], c[2])), (y = Y(c[1], c[2])));
    else if (c[0] === 'Z') {
      cur.closed = true;
      x = sx;
      y = sy;
      const k = cur;
      cur = [sx, sy];
      cur.again = k;
      out.push(cur);
    } else {
      let p;
      if (c[0] === 'Q') {
        const qx = X(c[1], c[2]),
          qy = Y(c[1], c[2]),
          ex = X(c[3], c[4]),
          ey = Y(c[3], c[4]);
        p = [x + ((qx - x) * 2) / 3, y + ((qy - y) * 2) / 3, ex + ((qx - ex) * 2) / 3, ey + ((qy - ey) * 2) / 3, ex, ey];
      } else p = [X(c[1], c[2]), Y(c[1], c[2]), X(c[3], c[4]), Y(c[3], c[4]), X(c[5], c[6]), Y(c[5], c[6])];
      const d = Math.hypot(p[0] - x, p[1] - y) + Math.hypot(p[2] - p[0], p[3] - p[1]) + Math.hypot(p[4] - p[2], p[5] - p[3]),
        n = Math.min(40, Math.max(1, Math.ceil(Math.sqrt(d / tol) / 2)));
      for (let i = 1; i <= n; i++) {
        const t = i / n,
          u = 1 - t,
          a = u * u * u,
          b = 3 * u * u * t,
          e = 3 * u * t * t,
          f = t * t * t;
        cur.push(a * x + b * p[0] + e * p[2] + f * p[4], a * y + b * p[1] + e * p[3] + f * p[5]);
      }
      x = p[4];
      y = p[5];
    }
  }
  return out.filter(p => p.length > 2);
};
export const stroke = (polys, w) => {
  const o = [],
    h = w / 2;
  for (const p of polys) {
    const q = p.closed ? [...p, p[0], p[1]] : p;
    for (let i = 0; i + 3 < q.length; i += 2) {
      let dx = q[i + 2] - q[i],
        dy = q[i + 3] - q[i + 1];
      const l = Math.hypot(dx, dy);
      if (!l) continue;
      dx = (dx / l) * h;
      dy = (dy / l) * h;
      const e = q.length > 4 ? 0.5 : 0;
      o.push([
        q[i] - dx * e + dy,
        q[i + 1] - dy * e - dx,
        q[i + 2] + dx * e + dy,
        q[i + 3] + dy * e - dx,
        q[i + 2] + dx * e - dy,
        q[i + 3] + dy * e + dx,
        q[i] - dx * e - dy,
        q[i + 1] - dy * e + dx,
      ]);
    }
  }
  return o;
};
export function shapes(doc, d) {
  const g = (x, k) => doc.get(x?.get?.(k)),
    sub = g(d, 'Subtype')?.name;
  const f = font(doc, d),
    s = { f, sub, name: String(g(d, 'BaseFont')?.name ?? '') };
  const program = fd => {
    const a = g(fd, 'FontFile2'),
      b = g(fd, 'FontFile3'),
      c = g(fd, 'FontFile');
    if (a) return ['tt', glyf(doc.data(a)), doc.data(a)];
    if (b) {
      const x = doc.data(b);
      return x[0] === 1 ? ['cff', type2(x)] : ['otf', glyf(x), x];
    }
    if (c) {
      const x = doc.data(c);
      return x[0] === 1 && x[1] === 0 ? ['cff', type2(x)] : ['t1', t1(x), x];
    }
    return [null];
  };
  if (sub === 'Type0') {
    const df = doc.get(g(d, 'DescendantFonts')?.[0]),
      [kind, o] = program(g(df, 'FontDescriptor'));
    const e = g(d, 'Encoding'),
      cm = e instanceof Stream ? cmap(doc.data(e)) : null,
      gid = g(df, 'CIDToGIDMap'),
      map = gid instanceof Stream ? doc.data(gid) : null;
    s.glyphs = b => {
      const r = [];
      for (let i = 0; i < b.length;) {
        let n = 2,
          code = (b[i] << 8) | b[i + 1];
        if (cm?.codes.length) {
          n = 0;
          for (let k = 1; k <= 4 && !n; k++) {
            const v = num(b.subarray(i, i + k));
            if (cm.codes.some(([l, a, z]) => l === k && v >= a && v <= z)) {
              n = k;
              code = v;
            }
          }
          if (!n) ((n = cm.codes[0][0]), (code = num(b.subarray(i, i + n))));
        }
        i += n;
        let cid = code;
        if (cm) {
          cid = 0;
          for (const [l, a, z, c] of cm.cidRanges)
            if (l === n && code >= a && code <= z) {
              cid = c + code - a;
              break;
            }
        }
        r.push(!o ? null : kind === 'tt' ? (map ? (map[cid * 2] << 8) | map[cid * 2 + 1] : cid) : o.byCid ? (o.byCid.get(cid) ?? 0) : cid);
      }
      return r;
    };
    s.o = o;
    return s;
  }
  if (sub === 'Type3') {
    const names = [];
    let c = 0;
    for (let x of g(g(d, 'Encoding'), 'Differences') ?? []) {
      x = doc.get(x);
      if (typeof x === 'number') c = x;
      else names[c++] = x.name;
    }
    s.t3 = { procs: g(d, 'CharProcs'), names, m: g(d, 'FontMatrix').map(x => doc.get(x)), res: g(d, 'Resources') };
    s.glyphs = b => Array.from(b);
    return s;
  }
  const fd = g(d, 'FontDescriptor'),
    [kind, o, raw] = program(fd);
  s.o = o;
  if (!o) {
    s.glyphs = b => Array.from(b, () => null);
    return s;
  }
  const e = g(d, 'Encoding'),
    flags = g(fd, 'Flags') ?? 0;
  let base = e instanceof Name ? e.name : g(e, 'BaseEncoding')?.name;
  const diff = g(e, 'Differences');
  let names = [
    ...(base
      ? (T.enc[base.replace('Encoding', '')] ?? [])
      : kind === 't1'
        ? (type1(raw) ?? T.enc.Standard)
        : kind === 'cff'
          ? (o.enc ?? T.enc.Standard)
          : flags & 4 && !diff
            ? []
            : T.enc.Standard),
  ];
  if (Array.isArray(diff)) {
    let c = 0;
    for (let x of diff) {
      x = doc.get(x);
      if (typeof x === 'number') c = x;
      else if (x instanceof Name) names[c++] = x.name;
    }
  }
  const cache = [];
  if (kind === 't1') s.glyphs = b => Array.from(b, c => names[c]);
  else if (kind === 'cff' || o.byNm) s.glyphs = b => Array.from(b, c => o.byNm?.get(names[c]) ?? (o.byCid ? c : 0));
  else {
    const tt = truetype(raw),
      m30 = tt.maps['3,0'],
      m10 = tt.maps['1,0'],
      m31 = tt.maps['3,1'] ?? tt.maps['0,3'] ?? tt.maps['0,1'];
    const mac = new Map(T.enc.MacRoman.map((n, i) => [n, i]));
    const post = tt.post ? new Map(tt.post.map((n, i) => [n, i])) : null;
    s.glyphs = b =>
      Array.from(
        b,
        c =>
          (cache[c] ??= (() => {
            const nm = names[c];
            if (nm && !(flags & 4 && !e)) {
              const u = byName(nm)?.codePointAt(0);
              const x = (u !== undefined && m31?.get(u)) || (mac.has(nm) && m10?.get(mac.get(nm))) || post?.get(nm);
              if (x) return x;
            }
            return m30?.get(c) || m30?.get(0xf000 + c) || m10?.get(c) || m31?.get(c) || 0;
          })()),
      );
  }
  return s;
}
