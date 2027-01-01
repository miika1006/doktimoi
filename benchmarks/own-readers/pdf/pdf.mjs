/** PDF files: objects, encryption, text runs with their places, pictures, and the marked content that tags point to. */
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import fs from 'node:fs';
const T = JSON.parse(fs.readFileSync(new URL('./tables.json', import.meta.url)));
class Name {
  constructor(n) {
    this.name = n;
  }
}
class Ref {
  constructor(n, g) {
    this.num = n;
    this.gen = g;
  }
}
class Cmd {
  constructor(c) {
    this.cmd = c;
  }
}
export class Stream {
  constructor(d, raw) {
    this.dict = d;
    this.raw = raw;
  }
}
const WS = new Uint8Array(256),
  DL = new Uint8Array(256);
for (const c of [0, 9, 10, 12, 13, 32]) WS[c] = 1;
for (const c of '()<>[]{}/%') DL[c.charCodeAt(0)] = 1;
const hex = c => (c > 47 && c < 58 ? c - 48 : c > 64 && c < 71 ? c - 55 : c > 96 && c < 103 ? c - 87 : -1);
const END = Symbol('end');
const latin = b => Buffer.from(b.buffer, b.byteOffset, b.length).toString('latin1');
class Lexer {
  constructor(b, p = 0) {
    this.b = b;
    this.p = p;
  }
  skip() {
    const b = this.b;
    for (;;) {
      const c = b[this.p];
      if (WS[c] && this.p < b.length) this.p++;
      else if (c === 37) {
        while (this.p < b.length && b[this.p] !== 10 && b[this.p] !== 13) this.p++;
      } else return;
    }
  }
  token() {
    this.skip();
    const b = this.b;
    if (this.p >= b.length) return END;
    const c = b[this.p];
    if (c === 47) {
      let s = '';
      this.p++;
      while (this.p < b.length && !WS[b[this.p]] && !DL[b[this.p]]) {
        let x = b[this.p++];
        if (x === 35 && hex(b[this.p]) >= 0 && hex(b[this.p + 1]) >= 0) {
          x = hex(b[this.p]) * 16 + hex(b[this.p + 1]);
          this.p += 2;
        }
        s += String.fromCharCode(x);
      }
      return new Name(s);
    }
    if (c === 40) return this.string();
    if (c === 60) {
      if (b[this.p + 1] === 60) {
        this.p += 2;
        return new Cmd('<<');
      }
      this.p++;
      const o = [];
      let h = -1;
      while (this.p < b.length && b[this.p] !== 62) {
        const v = hex(b[this.p++]);
        if (v < 0) continue;
        if (h < 0) h = v;
        else {
          o.push(h * 16 + v);
          h = -1;
        }
      }
      this.p++;
      if (h >= 0) o.push(h * 16);
      return Uint8Array.from(o);
    }
    if (c === 62 && b[this.p + 1] === 62) {
      this.p += 2;
      return new Cmd('>>');
    }
    if (DL[c]) {
      this.p++;
      return new Cmd(String.fromCharCode(c));
    }
    const at = this.p;
    while (this.p < b.length && !WS[b[this.p]] && !DL[b[this.p]]) this.p++;
    if (this.p === at) {
      this.p++;
      return new Cmd('');
    }
    if (c < 58 && c > 42 && c !== 44 && c !== 47) {
      const s = latin(b.subarray(at, this.p));
      const n = Number(s);
      if (!Number.isNaN(n)) return n;
      const m = /^[+-]*(\d*\.?\d*)/.exec(s);
      if (m[1] && m[1] !== '.') return (s.startsWith('-') ? -1 : 1) * Number(m[1]);
    }
    return new Cmd(latin(b.subarray(at, this.p)));
  }
  string() {
    const b = this.b,
      o = [];
    let depth = 1;
    this.p++;
    while (this.p < b.length) {
      let c = b[this.p++];
      if (c === 40) depth++;
      else if (c === 41) {
        if (!--depth) break;
      } else if (c === 92) {
        c = b[this.p++];
        if (c === 110) c = 10;
        else if (c === 114) c = 13;
        else if (c === 116) c = 9;
        else if (c === 98) c = 8;
        else if (c === 102) c = 12;
        else if (c >= 48 && c < 56) {
          let v = c - 48;
          for (let i = 0; i < 2 && b[this.p] >= 48 && b[this.p] < 56; i++) v = v * 8 + b[this.p++] - 48;
          c = v & 255;
        } else if (c === 13) {
          if (b[this.p] === 10) this.p++;
          continue;
        } else if (c === 10) continue;
      }
      o.push(c);
    }
    return Uint8Array.from(o);
  }
  object(t = this.token()) {
    if (t instanceof Cmd) {
      if (t.cmd === '[') {
        const a = [];
        for (;;) {
          t = this.token();
          if (t === END || (t instanceof Cmd && t.cmd === ']')) return a;
          if (t instanceof Cmd && t.cmd === '>>') return a;
          a.push(this.object(t));
        }
      }
      if (t.cmd === '<<') {
        const d = new Map();
        for (;;) {
          t = this.token();
          if (t === END || (t instanceof Cmd && t.cmd === '>>')) return d;
          if (!(t instanceof Name)) {
            if (t instanceof Cmd && /^(endobj|stream)$/.test(t.cmd)) {
              this.p -= t.cmd.length;
              return d;
            }
            continue;
          }
          const k = t.name;
          t = this.token();
          if (t instanceof Cmd && t.cmd === '>>') return d;
          d.set(k, this.object(t));
        }
      }
      return t.cmd === 'true' ? true : t.cmd === 'false' ? false : t.cmd === 'null' ? null : t;
    }
    if (Number.isInteger(t) && t >= 0) {
      const at = this.p;
      this.skip();
      if (this.b[this.p] > 47 && this.b[this.p] < 58) {
        const g = this.token();
        if (Number.isInteger(g)) {
          this.skip();
          if (this.b[this.p] === 82 && (this.p + 1 >= this.b.length || WS[this.b[this.p + 1]] || DL[this.b[this.p + 1]])) {
            this.p++;
            return new Ref(t, g);
          }
        }
      }
      this.p = at;
    }
    return t;
  }
}
const inflate = raw => {
  for (const f of [zlib.inflateSync, b => zlib.inflateRawSync(b.subarray(2)), zlib.inflateRawSync])
    try {
      return f(raw, { finishFlush: zlib.constants.Z_SYNC_FLUSH });
    } catch {
      /* next way */
    }
  return partial(raw);
};
const partial = raw => {
  let lo = 0,
    hi = raw.length,
    best = new Uint8Array(0);
  for (let i = 0; i < 14; i++) {
    const m = (lo + hi) >> 1;
    try {
      best = zlib.inflateSync(raw.subarray(0, m), { finishFlush: zlib.constants.Z_SYNC_FLUSH });
      lo = m;
    } catch {
      hi = m;
    }
  }
  return best;
};
function lzw(b, early) {
  const out = [];
  let bits = 0,
    n = 0,
    w = 9,
    p = 0,
    table = [],
    prev;
  const reset = () => {
    table = [];
    for (let i = 0; i < 256; i++) table.push([i]);
    table.push(null, null);
    w = 9;
    prev = null;
  };
  reset();
  while (p < b.length || n >= w) {
    while (n < w && p < b.length) {
      bits = ((bits << 8) | b[p++]) & 0xffffff;
      n += 8;
    }
    if (n < w) break;
    const c = (bits >> (n - w)) & ((1 << w) - 1);
    n -= w;
    if (c === 256) {
      reset();
      continue;
    }
    if (c === 257) break;
    let e = table[c];
    if (!e) {
      if (!prev) break;
      e = [...prev, prev[0]];
    }
    for (const x of e) out.push(x);
    if (prev) table.push([...prev, e[0]]);
    prev = e;
    const s = table.length + early;
    w = s >= 4096 ? 12 : s >= 2048 ? 12 : s >= 1024 ? 11 : s >= 512 ? 10 : 9;
  }
  return Uint8Array.from(out);
}
function a85(b) {
  const o = [];
  let t = [],
    p = 0;
  for (; p < b.length; p++) {
    const c = b[p];
    if (WS[c]) continue;
    if (c === 126) break;
    if (c === 122 && !t.length) {
      o.push(0, 0, 0, 0);
      continue;
    }
    if (c < 33 || c > 117) continue;
    t.push(c - 33);
    if (t.length === 5) {
      const v = t.reduce((s, x) => s * 85 + x, 0);
      o.push((v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255);
      t = [];
    }
  }
  if (t.length > 1) {
    const k = t.length - 1;
    while (t.length < 5) t.push(84);
    const v = t.reduce((s, x) => s * 85 + x, 0);
    o.push(...[(v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255].slice(0, k));
  }
  return Uint8Array.from(o);
}
function ahx(b) {
  const o = [];
  let h = -1;
  for (const c of b) {
    if (c === 62) break;
    const v = hex(c);
    if (v < 0) continue;
    if (h < 0) h = v;
    else {
      o.push(h * 16 + v);
      h = -1;
    }
  }
  if (h >= 0) o.push(h * 16);
  return Uint8Array.from(o);
}
function rl(b) {
  const o = [];
  for (let p = 0; p < b.length;) {
    const n = b[p++];
    if (n === 128) break;
    if (n < 128) {
      for (let i = 0; i <= n && p < b.length; i++) o.push(b[p++]);
    } else {
      const v = b[p++];
      for (let i = 0; i < 257 - n; i++) o.push(v);
    }
  }
  return Uint8Array.from(o);
}
function predict(b, pr, colors, bpc, cols) {
  const bpp = Math.max(1, (colors * bpc) >> 3),
    row = (colors * bpc * cols + 7) >> 3;
  if (pr === 2) {
    const o = Uint8Array.from(b);
    if (bpc === 8) for (let y = 0; y + row <= o.length; y += row) for (let x = bpp; x < row; x++) o[y + x] += o[y + x - bpp];
    return o;
  }
  const rows = Math.ceil(b.length / (row + 1)),
    o = new Uint8Array(rows * row);
  let prev = new Uint8Array(row);
  for (let y = 0; y < rows; y++) {
    const f = b[y * (row + 1)],
      cur = o.subarray(y * row, (y + 1) * row),
      s = y * (row + 1) + 1;
    for (let x = 0; x < row; x++) {
      const v = b[s + x] ?? 0,
        l = x >= bpp ? cur[x - bpp] : 0,
        u = prev[x],
        c = x >= bpp ? prev[x - bpp] : 0;
      let a = 0;
      if (f === 1) a = l;
      else if (f === 2) a = u;
      else if (f === 3) a = (l + u) >> 1;
      else if (f === 4) {
        const q = l + u - c,
          pa = Math.abs(q - l),
          pb = Math.abs(q - u),
          pc = Math.abs(q - c);
        a = pa <= pb && pa <= pc ? l : pb <= pc ? u : c;
      }
      cur[x] = v + a;
    }
    prev = cur;
  }
  return o;
}
const rc4 = (key, d) => {
  const s = Uint8Array.from({ length: 256 }, (_, i) => i);
  let j = 0;
  for (let i = 0; i < 256; i++) {
    j = (j + s[i] + key[i % key.length]) & 255;
    [s[i], s[j]] = [s[j], s[i]];
  }
  const o = new Uint8Array(d.length);
  let a = 0;
  j = 0;
  for (let i = 0; i < d.length; i++) {
    a = (a + 1) & 255;
    j = (j + s[a]) & 255;
    [s[a], s[j]] = [s[j], s[a]];
    o[i] = d[i] ^ s[(s[a] + s[j]) & 255];
  }
  return o;
};
const md5 = (...p) => {
  const h = crypto.createHash('md5');
  p.forEach(x => h.update(x));
  return h.digest();
};
const PAD = Buffer.from('28BF4E5E4E758A4164004E56FFFA01082E2E00B6D0683E802F0CA9FE6453697A', 'hex');
const aes = (bits, key, d) => {
  if (d.length < 32) return new Uint8Array(0);
  const c = crypto.createDecipheriv(`aes-${bits}-cbc`, key, d.subarray(0, 16));
  c.setAutoPadding(false);
  const body = d.subarray(16, 16 + ((d.length - 16) & ~15)),
    o = Buffer.concat([c.update(body), c.final()]),
    n = o.at(-1);
  return n > 0 && n <= 16 ? o.subarray(0, o.length - n) : o;
};
function hash5(pw, salt, udata, r) {
  let k = crypto.createHash('sha256').update(pw).update(salt).update(udata).digest();
  if (r < 6) return k;
  for (let i = 0, last = 0; i < 64 || last > i - 32; i++) {
    const one = Buffer.concat([pw, k, udata]),
      all = Buffer.concat(Array(64).fill(one));
    const c = crypto.createCipheriv('aes-128-cbc', k.subarray(0, 16), k.subarray(16, 32));
    c.setAutoPadding(false);
    const e = Buffer.concat([c.update(all), c.final()]);
    let m = 0;
    for (let j = 0; j < 16; j++) m += e[j];
    k = crypto
      .createHash(['sha256', 'sha384', 'sha512'][m % 3])
      .update(e)
      .digest();
    last = e.at(-1);
  }
  return k.subarray(0, 32);
}
export class Doc {
  constructor(b) {
    this.b = b;
    this.x = new Map();
    this.cache = new Map();
    this.os = new Map();
    this.trailer = new Map();
    this.notes = new Set();
    try {
      this.xref();
      if (!(this.get(this.trailer.get('Root')) instanceof Map) || !this.pages().length) throw new Error('no pages');
    } catch (e) {
      this.rebuilt = e.message;
      this.rebuild();
    }
    const enc = this.get(this.trailer.get('Encrypt'));
    if (enc) {
      this.cache.clear();
      this.os.clear();
      this.crypt(enc);
    }
  }
  xref() {
    const tail = latin(this.b.subarray(Math.max(0, this.b.length - 2048))),
      m = [...tail.matchAll(/startxref\s+(\d+)/g)].at(-1);
    if (!m) throw new Error('no startxref');
    const seen = new Set(),
      todo = [Number(m[1])];
    while (todo.length) {
      const at = todo.shift();
      if (seen.has(at)) continue;
      seen.add(at);
      const l = new Lexer(this.b, at);
      let t = l.token();
      let d;
      if (t instanceof Cmd && t.cmd === 'xref') {
        for (;;) {
          t = l.token();
          if (t instanceof Cmd) break;
          if (t === END) throw new Error('xref');
          let first = t;
          const n = l.token();
          for (let i = 0; i < n; i++) {
            const off = l.token(),
              gen = l.token(),
              k = l.token();
            if (!(k instanceof Cmd)) throw new Error('xref row');
            if (i === 0 && first === 1 && gen === 65535 && k.cmd === 'f') first = 0;
            if (k.cmd === 'n' && !this.x.has(first + i)) this.x.set(first + i, [1, off, gen]);
            else if (k.cmd === 'f' && !this.x.has(first + i)) this.x.set(first + i, [0]);
          }
        }
        d = l.object();
        if (!(d instanceof Map)) throw new Error('trailer');
        if (d.has('XRefStm')) todo.unshift(d.get('XRefStm'));
      } else {
        if (!Number.isInteger(t)) throw new Error('xref place');
        l.p = at;
        const s = this.parseAt(at);
        if (!(s instanceof Stream)) throw new Error('xref stream');
        d = s.dict;
        const w = d.get('W'),
          data = this.data(s),
          ix = d.get('Index') ?? [0, d.get('Size')];
        let p = 0;
        const f = n => {
          let v = 0;
          for (let i = 0; i < n; i++) v = v * 256 + data[p++];
          return v;
        };
        for (let i = 0; i < ix.length; i += 2)
          for (let k = 0; k < ix[i + 1] && p < data.length; k++) {
            const ty = w[0] ? f(w[0]) : 1,
              a = f(w[1]),
              g = f(w[2]),
              n = ix[i] + k;
            if (!this.x.has(n)) this.x.set(n, ty === 1 ? [1, a, g] : ty === 2 ? [2, a, g] : [0]);
          }
      }
      for (const [k, v] of d) if (!this.trailer.has(k)) this.trailer.set(k, v);
      if (Number.isInteger(d.get('Prev'))) todo.push(d.get('Prev'));
    }
  }
  rebuild() {
    this.x = new Map();
    this.cache.clear();
    this.os.clear();
    const s = latin(this.b);
    for (const m of s.matchAll(/(?<!\d)(\d{1,10})\s+(\d{1,5})\s+obj\b/g)) this.x.set(Number(m[1]), [1, m.index, Number(m[2])]);
    for (const m of s.matchAll(/trailer/g)) {
      const d = new Lexer(this.b, m.index + 7).object();
      if (d instanceof Map) for (const [k, v] of d) this.trailer.set(k, v);
    }
    for (const [n] of [...this.x]) {
      let o;
      try {
        o = this.get(new Ref(n, 0));
      } catch {
        continue;
      }
      const d = o instanceof Stream ? o.dict : o;
      if (!(d instanceof Map)) continue;
      const ty = d.get('Type')?.name;
      if (ty === 'Catalog') this.trailer.set('Root', new Ref(n, 0));
      if (ty === 'XRef') for (const k of ['Root', 'Encrypt', 'ID', 'Info']) if (d.has(k) && !this.trailer.has(k)) this.trailer.set(k, d.get(k));
      if (ty === 'ObjStm') {
        try {
          const os = this.objstm(n);
          for (const k of os.keys()) if (!this.x.has(k)) this.x.set(k, [2, n, 0]);
        } catch {
          /* unreadable */
        }
      }
    }
  }
  parseAt(at, num, gen) {
    const l = new Lexer(this.b, at);
    const n = l.token(),
      g = l.token(),
      o = l.token();
    if (!(o instanceof Cmd) || !o.cmd.startsWith('obj')) throw new Error(`no object at ${at}`);
    if (num !== undefined && n !== num) throw new Error(`object ${n} instead of ${num}`);
    if (o.cmd.length > 3) l.p -= o.cmd.length - 3;
    const v = l.object();
    if (!(v instanceof Map)) return v;
    l.skip();
    const b = this.b;
    if (latin(b.subarray(l.p, l.p + 6)) !== 'stream') return v;
    let p = l.p + 6;
    if (b[p] === 13) p++;
    if (b[p] === 10) p++;
    let len = this.get(v.get('Length'));
    const ends = q => /^\s*endstream/.test(latin(b.subarray(q, q + 16)));
    if (!Number.isInteger(len) || len < 0 || !ends(p + len)) {
      const e = Buffer.from(b.buffer, b.byteOffset, b.length).indexOf('endstream', p);
      len = (e < 0 ? b.length : e) - p;
      if (b[p + len - 1] === 10) len--;
      if (b[p + len - 1] === 13) len--;
    }
    return new Stream(v, b.subarray(p, p + Math.max(0, len)));
  }
  get(r) {
    for (let i = 0; r instanceof Ref && i < 20; i++) {
      if (this.cache.has(r.num)) {
        r = this.cache.get(r.num);
        continue;
      }
      const e = this.x.get(r.num);
      let v = null;
      if (e?.[0] === 1) {
        v = this.parseAt(e[1], r.num);
        if (this.key && !(v instanceof Stream && v.dict.get('Type')?.name === 'XRef')) v = this.decrypt(v, r.num, e[2]);
      } else if (e?.[0] === 2) v = this.objstm(e[1]).get(r.num) ?? null;
      this.cache.set(r.num, v);
      r = v;
    }
    return r;
  }
  objstm(n) {
    if (this.os.has(n)) return this.os.get(n);
    const s = this.get(new Ref(n, 0)),
      m = new Map();
    this.os.set(n, m);
    const d = this.data(s),
      N = this.get(s.dict.get('N')),
      first = this.get(s.dict.get('First')),
      l = new Lexer(d);
    const idx = [];
    for (let i = 0; i < N; i++) idx.push([l.token(), l.token()]);
    for (const [k, off] of idx) {
      try {
        m.set(k, new Lexer(d, first + off).object());
      } catch {
        /* broken object */
      }
    }
    return m;
  }
  crypt(e) {
    const g = k => this.get(e.get(k));
    const V = g('V') ?? 0,
      R = g('R'),
      id = this.get(this.get(this.trailer.get('ID'))?.[0]) ?? new Uint8Array(0);
    let len = (g('Length') ?? 40) / 8;
    this.alg = 'rc4';
    if (V >= 4) {
      const cf = this.get(g('CF')?.get(g('StmF')?.name ?? 'Identity'));
      const c = this.get(cf?.get('CFM'))?.name;
      this.alg = { V2: 'rc4', AESV2: 'aes', AESV3: 'aes5' }[c] ?? 'none';
      if (V === 4) len = 16;
    }
    const O = g('O'),
      U = g('U'),
      P = g('P');
    const pw = Buffer.alloc(0);
    if (V === 5) {
      const z = Buffer.alloc(0);
      const k = hash5(pw, U.subarray(40, 48), z, R);
      const c = crypto.createDecipheriv('aes-256-cbc', k, Buffer.alloc(16));
      c.setAutoPadding(false);
      this.key = Buffer.concat([c.update(g('UE').subarray(0, 32)), c.final()]);
      if (!Buffer.from(hash5(pw, U.subarray(32, 40), z, R)).equals(Buffer.from(U.subarray(0, 32)))) throw new Error('password');
      return;
    }
    if (V < 2) len = 5;
    const p4 = Buffer.alloc(4);
    p4.writeInt32LE(P | 0);
    let k = md5(PAD, O.subarray(0, 32), p4, id, ...(R >= 4 && g('EncryptMetadata') === false ? [Buffer.from([255, 255, 255, 255])] : []));
    if (R >= 3) for (let i = 0; i < 50; i++) k = md5(k.subarray(0, len));
    this.key = k.subarray(0, len);
    let u;
    if (R === 2) u = rc4(this.key, PAD);
    else {
      u = rc4(this.key, md5(PAD, id));
      for (let i = 1; i < 20; i++)
        u = rc4(
          this.key.map(x => x ^ i),
          u,
        );
    }
    if (!Buffer.from(u.subarray(0, 16)).equals(Buffer.from(U.subarray(0, 16)))) throw new Error('password');
  }
  decrypt(v, num, gen) {
    if (this.alg === 'none') return v;
    const k =
      this.alg === 'aes5'
        ? this.key
        : md5(
            this.key,
            Buffer.from([num & 255, (num >> 8) & 255, (num >> 16) & 255, gen & 255, (gen >> 8) & 255]),
            ...(this.alg === 'aes' ? [Buffer.from('sAlT')] : []),
          ).subarray(0, Math.min(16, this.key.length + 5));
    const d = x => (this.alg === 'rc4' ? rc4(k, x) : aes(this.alg === 'aes5' ? 256 : 128, k, x));
    const walk = x => (x instanceof Uint8Array ? d(x) : Array.isArray(x) ? x.map(walk) : x instanceof Map ? new Map([...x].map(([a, b]) => [a, walk(b)])) : x);
    if (v instanceof Stream) {
      const s = new Stream(walk(v.dict), v.raw);
      if (![].concat(this.get(v.dict.get('Filter')) ?? []).some(f => f?.name === 'Crypt')) s.raw = d(v.raw);
      return s;
    }
    return walk(v);
  }
  data(s, stopAtImage) {
    let d = s.raw;
    const f = [].concat(this.get(s.dict.get('Filter') ?? s.dict.get('F')) ?? []).map(x => this.get(x)?.name),
      ps = [].concat(this.get(s.dict.get('DecodeParms') ?? s.dict.get('DP')) ?? []).map(x => this.get(x));
    for (const [i, n] of f.entries()) {
      const p = ps[i],
        g = (k, z) => this.get(p?.get?.(k)) ?? z;
      if (/^(FlateDecode|Fl|LZWDecode|LZW)$/.test(n)) {
        d = n[0] === 'F' ? inflate(d) : lzw(d, g('EarlyChange', 1));
        const pr = g('Predictor', 1);
        if (pr > 1) d = predict(d, pr, g('Colors', 1), g('BitsPerComponent', 8), g('Columns', 1));
      } else if (/^(ASCII85Decode|A85)$/.test(n)) d = a85(d);
      else if (/^(ASCIIHexDecode|AHx)$/.test(n)) d = ahx(d);
      else if (/^(RunLengthDecode|RL)$/.test(n)) d = rl(d);
      else if (n === 'Crypt') continue;
      else {
        s.image = n;
        s.parms = p;
        if (stopAtImage) return d;
        return d;
      }
    }
    return d;
  }
  pages() {
    const out = [],
      seen = new Set();
    const walk = (r, inh) => {
      if (r instanceof Ref) {
        if (seen.has(r.num)) return;
        seen.add(r.num);
      }
      const d = this.get(r);
      if (!(d instanceof Map)) return;
      const i = { ...inh };
      for (const k of ['Resources', 'MediaBox', 'CropBox', 'Rotate']) if (d.has(k)) i[k] = this.get(d.get(k));
      const kids = this.get(d.get('Kids'));
      if (Array.isArray(kids) && d.get('Type')?.name !== 'Page') kids.forEach(k => walk(k, i));
      else out.push({ num: r instanceof Ref ? r.num : undefined, dict: d, ...i });
    };
    walk(this.get(this.trailer.get('Root'))?.get('Pages'), {});
    return out;
  }
}
// ---- character maps and fonts
const u16 = b => {
  let s = '';
  for (let i = 0; i + 1 < b.length; i += 2) s += String.fromCharCode((b[i] << 8) | b[i + 1]);
  return s;
};
const num = b => b.reduce((s, x) => s * 256 + x, 0);
function cmap(data) {
  const l = new Lexer(data),
    m = { codes: [], uni: new Map(), cid: new Map(), ranges: [], cidRanges: [] };
  const st = [];
  for (let t; (t = l.object()) !== END;) {
    if (!(t instanceof Cmd)) {
      st.push(t);
      continue;
    }
    const c = t.cmd;
    if (c === 'endcodespacerange')
      for (let i = 0; i + 1 < st.length; i += 2) {
        if (st[i] instanceof Uint8Array) m.codes.push([st[i].length, num(st[i]), num(st[i + 1])]);
      }
    else if (c === 'endbfchar')
      for (let i = 0; i + 1 < st.length; i += 2) {
        if (st[i] instanceof Uint8Array) m.uni.set(num(st[i]), st[i + 1] instanceof Uint8Array ? u16(st[i + 1]) : (T.agl[st[i + 1]?.name] ?? ''));
      }
    else if (c === 'endbfrange')
      for (let i = 0; i + 2 < st.length; i += 3) {
        const a = num(st[i]),
          z = num(st[i + 1]),
          d = st[i + 2];
        if (Array.isArray(d)) d.forEach((x, k) => x instanceof Uint8Array && m.uni.set(a + k, u16(x)));
        else if (d instanceof Uint8Array && z - a < 65536) {
          const s = u16(d);
          for (let k = a; k <= z; k++) m.uni.set(k, s.slice(0, -1) + String.fromCharCode(s.charCodeAt(s.length - 1) + k - a));
        }
      }
    else if (c === 'endcidrange') for (let i = 0; i + 2 < st.length; i += 3) m.cidRanges.push([st[i].length, num(st[i]), num(st[i + 1]), st[i + 2]]);
    else if (c === 'endcidchar') for (let i = 0; i + 1 < st.length; i += 2) m.cidRanges.push([st[i].length, num(st[i]), num(st[i]), st[i + 1]]);
    else if (c === 'usecmap') m.use = st.at(-1)?.name;
    st.length = 0;
  }
  return m;
}
const byName = n => {
  if (!n || n === '.notdef') return '';
  if (T.agl[n]) return T.agl[n];
  let m = /^uni([0-9A-F]{4})+$/.exec(n);
  if (m) return u16(Buffer.from(n.slice(3), 'hex'));
  m = /^u([0-9A-F]{4,6})$/.exec(n);
  if (m) return String.fromCodePoint(parseInt(m[1], 16));
  const b = n.split('.')[0];
  if (b !== n) return byName(b);
  if (n.includes('_')) return n.split('_').map(byName).join('');
  return undefined;
};
// Encoding built into an embedded font: glyph names by code (Type 1, CFF) or characters by code (TrueType).
function type1(data) {
  const s = latin(data.subarray(0, 60000)),
    e = s.indexOf('/Encoding');
  if (e < 0) return null;
  if (/^\/Encoding\s+StandardEncoding/.test(s.slice(e, e + 40))) return T.enc.Standard;
  const o = [];
  for (const m of s.slice(e, s.indexOf('eexec') > 0 ? s.indexOf('eexec') : undefined).matchAll(/dup\s+(\d+)\s*\/(\S+)\s+put/g)) o[m[1]] = m[2];
  return o.length ? o : null;
}
function cff(b) {
  const index = p => {
    const n = (b[p] << 8) | b[p + 1];
    if (!n) return { items: [], end: p + 2 };
    const z = b[p + 2],
      off = i => num(b.subarray(p + 3 + i * z, p + 3 + (i + 1) * z)),
      base = p + 2 + (n + 1) * z;
    return { items: Array.from({ length: n }, (_, i) => b.subarray(base + off(i), base + off(i + 1))), end: base + off(n) };
  };
  const nm = index(b[2]),
    top = index(nm.end),
    str = index(top.end);
  const d = {};
  let st = [];
  const t = top.items[0];
  for (let p = 0; p < t.length;) {
    const x = t[p++];
    if (x < 22) {
      const k = x === 12 ? 1200 + t[p++] : x;
      d[k] = st;
      st = [];
    } else if (x === 28) {
      st.push((((t[p] << 8) | t[p + 1]) << 16) >> 16);
      p += 2;
    } else if (x === 29) {
      st.push((t[p] << 24) | (t[p + 1] << 16) | (t[p + 2] << 8) | t[p + 3]);
      p += 4;
    } else if (x === 30) {
      while ((t[p] & 15) !== 15 && t[p] >> 4 !== 15) p++;
      p++;
      st.push(0);
    } else if (x < 247) st.push(x - 139);
    else if (x < 251) st.push((x - 247) * 256 + t[p++] + 108);
    else st.push(-(x - 251) * 256 - t[p++] - 108);
  }
  const glyphs = index(d[17][0]).items.length,
    sid = n => (n < 391 ? STD[n] : latin(str.items[n - 391] ?? new Uint8Array(0)));
  const names = ['.notdef'],
    cs = d[15]?.[0] ?? 0,
    cids = [0];
  if (cs > 2) {
    let p = cs;
    const f = b[p++];
    if (f === 0)
      while (cids.length < glyphs) {
        cids.push((b[p] << 8) | b[p + 1]);
        p += 2;
      }
    else
      while (cids.length < glyphs) {
        const a = (b[p] << 8) | b[p + 1];
        p += 2;
        let n = b[p++];
        if (f === 2) n = (n << 8) | b[p++];
        for (let i = 0; i <= n; i++) cids.push(a + i);
      }
  } else for (let i = 1; i < glyphs; i++) cids.push(i);
  const isCid = d[1230] !== undefined;
  if (isCid) return { cids };
  for (let i = 1; i < glyphs; i++) names[i] = sid(cids[i]);
  const e = d[16]?.[0] ?? 0;
  if (e < 2) return { enc: e ? [] : T.enc.Standard, names };
  const o = [];
  let p = e;
  const f = b[p++];
  if ((f & 127) === 0) {
    const n = b[p++];
    for (let i = 1; i <= n; i++) o[b[p++]] = names[i];
  } else {
    const n = b[p++];
    let g = 1;
    for (let i = 0; i < n; i++) {
      const a = b[p++],
        l = b[p++];
      for (let k = 0; k <= l; k++) o[a + k] = names[g++];
    }
  }
  if (f & 128) {
    const n = b[p++];
    for (let i = 0; i < n; i++) {
      o[b[p]] = sid((b[p + 1] << 8) | b[p + 2]);
      p += 3;
    }
  }
  return { enc: o, names };
}
const STD = fs.existsSync(new URL('./std.json', import.meta.url)) ? JSON.parse(fs.readFileSync(new URL('./std.json', import.meta.url))) : [];
export function truetype(b) {
  const v = new DataView(b.buffer, b.byteOffset, b.length),
    tb = {};
  let base = 0;
  if (latin(b.subarray(0, 4)) === 'ttcf') base = v.getUint32(12);
  const n = v.getUint16(base + 4);
  for (let i = 0; i < n; i++) {
    const p = base + 12 + i * 16;
    if (p + 16 > b.length) break;
    tb[latin(b.subarray(p, p + 4))] = [v.getUint32(p + 8), v.getUint32(p + 12)];
  }
  const maps = {};
  if (tb.cmap && tb.cmap[0] + 4 < b.length) {
    const c = tb.cmap[0],
      k = v.getUint16(c + 2);
    for (let i = 0; i < k; i++) {
      const pid = v.getUint16(c + 4 + i * 8),
        eid = v.getUint16(c + 6 + i * 8),
        o = c + v.getUint32(c + 8 + i * 8),
        m = new Map();
      try {
        const f = v.getUint16(o);
        if (f === 0) for (let x = 0; x < 256; x++) m.set(x, b[o + 6 + x]);
        else if (f === 6) {
          const a = v.getUint16(o + 6),
            q = v.getUint16(o + 8);
          for (let x = 0; x < q; x++) m.set(a + x, v.getUint16(o + 10 + x * 2));
        } else if (f === 4) {
          const s = v.getUint16(o + 6) / 2;
          for (let x = 0; x < s; x++) {
            const e = v.getUint16(o + 14 + x * 2),
              a = v.getUint16(o + 16 + s * 2 + x * 2),
              dl = v.getUint16(o + 16 + s * 4 + x * 2),
              rp = o + 16 + s * 6 + x * 2,
              r = v.getUint16(rp);
            for (let q = a; q <= e && q < 65535; q++) {
              let g = r ? v.getUint16(rp + r + (q - a) * 2) : q;
              if (g) g = (g + dl) & 65535;
              if (r === 0) g = (q + dl) & 65535;
              if (g) m.set(q, g);
            }
          }
        } else if (f === 12) {
          const q = v.getUint32(o + 12);
          for (let x = 0; x < q; x++) {
            const a = v.getUint32(o + 16 + x * 12),
              e = v.getUint32(o + 20 + x * 12),
              g = v.getUint32(o + 24 + x * 12);
            for (let y = a; y <= e && y - a < 65536; y++) m.set(y, g + y - a);
          }
        }
      } catch {
        /* broken table */
      }
      maps[`${pid},${eid}`] = m;
    }
  }
  let post;
  if (tb.post && tb.post[0] + 34 < b.length && v.getUint32(tb.post[0]) === 0x20000)
    try {
      const p = tb.post[0],
        q = v.getUint16(p + 32),
        ix = [];
      for (let i = 0; i < q; i++) ix.push(v.getUint16(p + 34 + i * 2));
      const s = [];
      let at = p + 34 + q * 2;
      const end = Math.min(b.length, p + tb.post[1]);
      while (at < end) {
        const l = b[at++];
        s.push(latin(b.subarray(at, at + l)));
        at += l;
      }
      post = ix.map(x => (x < 258 ? MAC[x] : s[x - 258]));
    } catch {
      /* broken table */
    }
  return { maps, post };
}
const MAC =
  '.notdef .null nonmarkingreturn space exclam quotedbl numbersign dollar percent ampersand quotesingle parenleft parenright asterisk plus comma hyphen period slash zero one two three four five six seven eight nine colon semicolon less equal greater question at A B C D E F G H I J K L M N O P Q R S T U V W X Y Z bracketleft backslash bracketright asciicircum underscore grave a b c d e f g h i j k l m n o p q r s t u v w x y z braceleft bar braceright asciitilde Adieresis Aring Ccedilla Eacute Ntilde Odieresis Udieresis aacute agrave acircumflex adieresis atilde aring ccedilla eacute egrave ecircumflex edieresis iacute igrave icircumflex idieresis ntilde oacute ograve ocircumflex odieresis otilde uacute ugrave ucircumflex udieresis dagger degree cent sterling section bullet paragraph germandbls registered copyright trademark acute dieresis notequal AE Oslash infinity plusminus lessequal greaterequal yen mu partialdiff summation product pi integral ordfeminine ordmasculine Omega ae oslash questiondown exclamdown logicalnot radical florin approxequal Delta guillemotleft guillemotright ellipsis nonbreakingspace Agrave Atilde Otilde OE oe endash emdash quotedblleft quotedblright quoteleft quoteright divide lozenge ydieresis Ydieresis fraction currency guilsinglleft guilsinglright fi fl daggerdbl periodcentered quotesinglbase quotedblbase perthousand Acircumflex Ecircumflex Aacute Edieresis Egrave Iacute Icircumflex Idieresis Igrave Oacute Ocircumflex apple Ograve Uacute Ucircumflex Ugrave dotlessi circumflex tilde macron breve dotaccent ring cedilla hungarumlaut ogonek caron Lslash lslash Scaron scaron Zcaron zcaron brokenbar Eth eth Yacute yacute Thorn thorn minus multiply onesuperior twosuperior threesuperior onehalf onequarter threequarters franc Gbreve gbreve Idotaccent Scedilla scedilla Cacute cacute Ccaron ccaron dcroat'.split(
    ' ',
  );
function font(doc, d) {
  const g = (x, k) => doc.get(x?.get?.(k)),
    sub = g(d, 'Subtype')?.name,
    f = { name: g(d, 'BaseFont')?.name ?? '', sub, missing: 0, why: '' };
  const tu = g(d, 'ToUnicode'),
    toU = tu instanceof Stream ? cmap(doc.data(tu)) : null;
  if (sub === 'Type0') {
    const df = doc.get(g(d, 'DescendantFonts')?.[0]),
      fd = g(df, 'FontDescriptor'),
      e = g(d, 'Encoding');
    f.desc = fd;
    const w = new Map(),
      W = g(df, 'W');
    if (Array.isArray(W))
      for (let i = 0; i < W.length;) {
        const a = doc.get(W[i]),
          b = doc.get(W[i + 1]);
        if (Array.isArray(b)) {
          b.forEach((x, k) => w.set(a + k, doc.get(x)));
          i += 2;
        } else {
          const z = doc.get(W[i + 2]);
          for (let k = a; k <= b && k - a < 70000; k++) w.set(k, z);
          i += 3;
        }
      }
    const dw = g(df, 'DW') ?? 1000;
    const cm = e instanceof Stream ? cmap(doc.data(e)) : null,
      ident = e instanceof Name && e.name.startsWith('Identity');
    if (!ident && !cm) {
      f.why = 'predefined map ' + e?.name;
      doc.notes.add(f.why);
    }
    let rev;
    const file = g(fd, 'FontFile2') ?? g(fd, 'FontFile3');
    const reverse = () => {
      if (rev) return rev;
      rev = new Map();
      if (g(fd, 'FontFile2'))
        try {
          const tt = truetype(doc.data(file)),
            gid = g(df, 'CIDToGIDMap');
          const m = tt.maps['3,10'] ?? tt.maps['3,1'] ?? tt.maps['0,3'] ?? tt.maps['0,4'] ?? tt.maps['0,1'];
          if (m) for (const [u, x] of m) if (!rev.has(x)) rev.set(x, String.fromCodePoint(u));
          if (gid instanceof Stream) {
            const t = doc.data(gid),
              r2 = new Map();
            for (let c = 0; c * 2 + 1 < t.length; c++) {
              const x = (t[c * 2] << 8) | t[c * 2 + 1];
              if (x && rev.has(x)) r2.set(c, rev.get(x));
            }
            rev = r2;
          }
        } catch {
          /* unreadable font */
        }
      return rev;
    };
    f.decode = b => {
      const out = [];
      for (let i = 0; i < b.length;) {
        let n = 2,
          code = (b[i] << 8) | b[i + 1] ?? 0;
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
        let u = toU?.uni.get(code);
        if (u === undefined) u = reverse().get(cid);
        if (u === undefined) {
          f.missing++;
          u = '';
        }
        out.push({ u, w: w.get(cid) ?? dw, sp: n === 1 && code === 32 });
      }
      return out;
    };
    return f;
  }
  const fd = (f.desc = g(d, 'FontDescriptor')),
    flags = g(fd, 'Flags') ?? 0,
    first = g(d, 'FirstChar') ?? 0,
    W = g(d, 'Widths'),
    e = g(d, 'Encoding');
  let base = e instanceof Name ? e.name : g(e, 'BaseEncoding')?.name;
  const diff = g(e, 'Differences');
  let names = base ? T.enc[base.replace('Encoding', '')] : null,
    tt,
    chars;
  const nm = f.name.replace(/^[A-Z]{6}\+/, '');
  const file = g(fd, 'FontFile'),
    file3 = g(fd, 'FontFile3'),
    file2 = g(fd, 'FontFile2');
  if (!names)
    try {
      if (file instanceof Stream) names = type1(doc.data(file));
      else if (file3 instanceof Stream) {
        const x = cff(doc.data(file3));
        names = x.enc;
      } else if (file2 instanceof Stream && sub === 'TrueType') {
        tt = truetype(doc.data(file2));
      }
    } catch (x) {
      f.why = 'font file: ' + x.message;
    }
  if (tt && !(diff && !(flags & 4))) {
    chars = [];
    const m = tt.maps['3,0'] ?? tt.maps['1,0'],
      u = tt.maps['3,1'],
      r = new Map();
    if (u) for (const [c, x] of u) if (!r.has(x)) r.set(x, String.fromCodePoint(c));
    if (m)
      for (let c = 0; c < 256; c++) {
        const x = m.get(c) ?? m.get(0xf000 + c);
        if (x) chars[c] = r.get(x) ?? byName(tt.post?.[x]) ?? (x === undefined ? undefined : undefined);
      }
    else if (u) for (let c = 0; c < 256; c++) if (u.has(c)) chars[c] = String.fromCharCode(c);
  }
  names = [
    ...(names ??
      (/symbol/i.test(nm) && !fd ? T.enc.Symbol : /zapf|dingbat/i.test(nm) && !fd ? T.enc.Zapf : T.enc[sub === 'TrueType' ? 'WinAnsi' : 'Standard'])),
  ];
  if (Array.isArray(diff)) {
    let c = 0;
    for (let x of diff) {
      x = doc.get(x);
      if (typeof x === 'number') c = x;
      else if (x instanceof Name) names[c++] = x.name;
    }
  }
  const plain = nm.replace(/PSMT|PS|MT/g, ''),
    bi = (/bold|black/i.test(plain) ? 1 : 0) + (/italic|oblique/i.test(plain) ? 2 : 0),
    std =
      T.std14[nm] ??
      T.std14[
        /symbol/i.test(nm)
          ? 'Symbol'
          : /dingbat/i.test(nm)
            ? 'ZapfDingbats'
            : /cour|mono|consol/i.test(nm)
              ? ['Courier', 'Courier-Bold', 'Courier-Oblique', 'Courier-BoldOblique'][bi]
              : /times|serif|roman|georgia|garamond|book/i.test(nm) && !/sans/i.test(nm)
                ? ['Times-Roman', 'Times-Bold', 'Times-Italic', 'Times-BoldItalic'][bi]
                : ['Helvetica', 'Helvetica-Bold', 'Helvetica-Oblique', 'Helvetica-BoldOblique'][bi]
      ];
  const mw = g(fd, 'MissingWidth') ?? (W ? 0 : 500),
    fm = g(d, 'FontMatrix'),
    scale = sub === 'Type3' && Array.isArray(fm) ? doc.get(fm[0]) * 1000 : 1;
  f.type3 = sub === 'Type3';
  if (!W) {
    f.std = true;
    doc.notes.add('no widths: ' + nm);
  }
  f.decode = b =>
    Array.from(b, code => {
      let u = toU?.uni.get(code);
      if (u === undefined || (u === '' && !toU)) u = chars?.[code] ?? byName(names[code]);
      if (u === undefined && /^(?:[a-zA-Z]{1,2})?\d{1,3}$/.test(names[code] ?? '') && !f.type3) u = undefined;
      if (u === undefined) {
        f.missing++;
        u = '';
      }
      const w = doc.get(W?.[code - first]);
      return { u, w: (typeof w === 'number' ? w : W ? mw : (std[names[code]] ?? 500)) * scale, sp: code === 32 };
    });
  return f;
}
const mul = (a, b) => [
  a[0] * b[0] + a[1] * b[2],
  a[0] * b[1] + a[1] * b[3],
  a[2] * b[0] + a[3] * b[2],
  a[2] * b[1] + a[3] * b[3],
  a[4] * b[0] + a[5] * b[2] + b[4],
  a[4] * b[1] + a[5] * b[3] + b[5],
];
export function readPage(doc, page) {
  const items = [],
    images = [],
    fonts = new Map();
  let paths = 0,
    run = null,
    shown = 0;
  const mc = [];
  const c = doc.get(page.dict.get('Contents')),
    parts = []
      .concat(c ?? [])
      .map(x => doc.get(x))
      .filter(x => x instanceof Stream)
      .map(x => {
        try {
          return doc.data(x);
        } catch {
          return new Uint8Array(0);
        }
      });
  const body = Buffer.concat(parts.flatMap(p => [Buffer.from(p), Buffer.from('\n')]));
  const box = (page.CropBox ?? page.MediaBox ?? [0, 0, 612, 792]).map(x => doc.get(x));
  const [bx0, by0, bx1, by1] = [Math.min(box[0], box[2]), Math.min(box[1], box[3]), Math.max(box[0], box[2]), Math.max(box[1], box[3])];
  const flush = () => {
    if (run && run.str.trim()) {
      const x = run.transform[4],
        y = run.transform[5];
      if (Math.max(x, run.ex) >= bx0 && Math.min(x, run.ex) <= bx1 && Math.max(y, run.ey) >= by0 - run.size && Math.min(y, run.ey) <= by1) items.push(run);
    }
    run = null;
  };
  const rot = (((page.Rotate ?? 0) % 360) + 360) % 360;
  const exec = (data, res, ctm, depth) => {
    const l = new Lexer(data);
    let st = [];
    let g = { ctm, font: null, size: 0, tc: 0, tw: 0, tz: 1, tl: 0, rise: 0 },
      tm = [1, 0, 0, 1, 0, 0],
      tlm = tm;
    const stack = [];
    const resd = k => doc.get(res?.get?.(k));
    const getFont = n => {
      const r = resd('Font')?.get?.(n),
        key = r instanceof Ref ? r.num : r;
      if (!fonts.has(key)) {
        const d = doc.get(r);
        let f = null;
        if (d instanceof Map)
          try {
            f = (doc.fonts ??= new Map()).get(key) ?? font(doc, d);
            doc.fonts.set(key, f);
            f.id = 'f' + (typeof key === 'number' ? key : fonts.size);
          } catch (e) {
            doc.notes.add('font: ' + e.message);
          }
        fonts.set(key, f);
      }
      return fonts.get(key);
    };
    let placed = true;
    const show = b => {
      const f = g.font;
      if (!f || !(b instanceof Uint8Array)) return;
      for (const { u, w, sp } of f.decode(b)) {
        const adv = ((w / 1000) * g.size + g.tc + (sp ? g.tw : 0)) * g.tz;
        const glyph = (w / 1000) * g.size * g.tz;
        const m = mul(tm, g.ctm),
          sx = Math.hypot(m[0], m[1]) || 1;
        const x = m[4] + g.rise * m[2],
          y = m[5] + g.rise * m[3];
        shown++;
        const size = Math.abs(g.size) * Math.hypot(m[2], m[3]);
        const dir = [m[0] / sx, m[1] / sx];
        if (g.size < 0) {
          dir[0] = -dir[0];
          dir[1] = -dir[1];
        }
        if (run) {
          const wide = placed || Math.hypot(run.ex - run.gx, run.ey - run.gy) > (/\d$/.test(run.str) && /^\d/.test(u) ? 0.25 : 0.5) * size;
          const dx = x - (wide ? run.gx : run.ex),
            dy = y - (wide ? run.gy : run.ey),
            along = dx * run.dir[0] + dy * run.dir[1],
            across = Math.abs(dx * run.dir[1] - dy * run.dir[0]);
          const same =
            run.fontName === f.id &&
            Math.abs(run.size - size) < 0.01 * size + 0.01 &&
            across < 0.05 * size &&
            Math.abs(dir[0] - run.dir[0]) + Math.abs(dir[1] - run.dir[1]) < 0.01;
          if (!same || along > 0.6 * size || along < -0.2 * size) flush();
          else if (along > 0.102 * size && !run.str.endsWith(' ') && u !== ' ') run.str += ' ';
        }
        const text = u >= '\ufb00' && u <= '\ufb06' ? u.normalize('NFKC') : u === '\u00a0' ? ' ' : u === '\u00ad' ? '-' : u;
        const ax = adv * sx * (g.size < 0 ? 1 : 1);
        if (!run) {
          if (text === ' ' || text === '') {
            tm = mul([1, 0, 0, 1, adv, 0], tm);
            continue;
          }
          run = {
            str: '',
            transform: [dir[0] * size, dir[1] * size, (m[2] / (Math.hypot(m[2], m[3]) || 1)) * size, (m[3] / (Math.hypot(m[2], m[3]) || 1)) * size, x, y],
            width: 0,
            fontName: f.id,
            size,
            dir,
            x0: x,
            y0: y,
            hidden: g.tr === 3,
            mcid: mc.at(-1),
          };
        }
        run.str += text;
        const e = [x + Math.abs(ax) * dir[0], y + Math.abs(ax) * dir[1]];
        run.ex = e[0];
        run.ey = e[1];
        run.gx = x + Math.abs(glyph * sx) * dir[0];
        run.gy = y + Math.abs(glyph * sx) * dir[1];
        placed = false;
        if (text.trim())
          run.width =
            (x + glyph * sx * Math.sign(g.size || 1) * dir[0] - run.x0) * run.dir[0] + (y + glyph * sx * Math.sign(g.size || 1) * dir[1] - run.y0) * run.dir[1];
        tm = mul([1, 0, 0, 1, adv, 0], tm);
      }
    };
    const line = (x, y) => {
      placed = true;
      tlm = mul([1, 0, 0, 1, x, y], tlm);
      tm = tlm;
    };
    const image = (d, s, inline) => {
      const m = g.ctm;
      const w = doc.get(d.get('Width') ?? d.get('W')),
        h = doc.get(d.get('Height') ?? d.get('H'));
      const f = [].concat(doc.get(d.get('Filter') ?? d.get('F')) ?? []).map(x => doc.get(x)?.name);
      const cs = doc.get(d.get('ColorSpace') ?? d.get('CS'));
      images.push({
        w,
        h,
        m,
        filter: f.join('+') || 'raw',
        bpc: doc.get(d.get('BitsPerComponent') ?? d.get('BPC')),
        cs: cs instanceof Name ? cs.name : Array.isArray(cs) ? doc.get(cs[0])?.name : undefined,
        mask: doc.get(d.get('ImageMask') ?? d.get('IM')) === true,
        smask: d.has('SMask'),
        key: crypto.createHash('sha1').update(s.raw).digest('hex').slice(0, 12),
        inline,
        stream: s,
        fill: g.fill,
      });
    };
    for (let t; (t = l.object()) !== END;) {
      if (!(t instanceof Cmd)) {
        st.push(t);
        if (st.length > 200) st = st.slice(-100);
        continue;
      }
      const a = st;
      st = [];
      const n = a.at(-1);
      switch (t.cmd) {
        case 'BDC':
        case 'BMC': {
          const q = doc.get(a[1] instanceof Name ? resd('Properties')?.get?.(a[1].name) : a[1]);
          flush();
          mc.push(q instanceof Map && typeof doc.get(q.get('MCID')) === 'number' ? doc.get(q.get('MCID')) : mc.at(-1));
          placed = true;
          break;
        }
        case 'EMC':
          flush();
          mc.pop();
          placed = true;
          break;
        case 'q':
          stack.push({ ...g });
          break;
        case 'Q':
          if (stack.length) g = stack.pop();
          break;
        case 'cm':
          if (a.length >= 6) g.ctm = mul(a.slice(-6), g.ctm);
          break;
        case 'BT':
          tm = tlm = [1, 0, 0, 1, 0, 0];
          break;
        case 'ET':
          break;
        case 'Tf':
          g.font = getFont(a[0]?.name);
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
          placed = true;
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
        case 'gs': {
          const e = doc.get(resd('ExtGState')?.get?.(a[0]?.name));
          const f = doc.get(e?.get?.('Font'));
          if (Array.isArray(f)) {
            g.size = doc.get(f[1]);
            const k = f[0];
            const m = new Map([['x', k]]);
            const r0 = res;
            res = new Map([['Font', m]]);
            g.font = getFont('x');
            res = r0;
          }
          break;
        }
        case 'f':
        case 'F':
        case 'f*':
        case 'B':
        case 'B*':
        case 'b':
        case 'b*':
        case 'S':
        case 's':
        case 'sh':
          paths++;
          break;
        case 'Do': {
          const x = doc.get(resd('XObject')?.get?.(a[0]?.name));
          if (!(x instanceof Stream)) break;
          const sub = doc.get(x.dict.get('Subtype'))?.name;
          if (sub === 'Image') image(x.dict, x);
          else if (sub === 'Form' && depth < 12) {
            const m = doc.get(x.dict.get('Matrix'));
            let d;
            try {
              d = doc.data(x);
            } catch {
              break;
            }
            exec(
              d,
              doc.get(x.dict.get('Resources')) ?? res,
              Array.isArray(m)
                ? mul(
                    m.map(v => doc.get(v)),
                    g.ctm,
                  )
                : g.ctm,
              depth + 1,
            );
          }
          break;
        }
        case 'BI': {
          const d = new Map();
          let k;
          while ((k = l.token()) instanceof Name) d.set(k.name, l.object());
          let p = l.p + 1;
          const b = l.b;
          let e = p;
          for (; e < b.length; e++)
            if (b[e] === 69 && b[e + 1] === 73 && WS[b[e - 1]] && (e + 2 >= b.length || WS[b[e + 2]])) {
              const after = latin(b.subarray(e + 2, e + 22));
              if (/^[\s\x20-\x7e]*$/.test(after)) break;
            }
          const s = new Stream(d, b.subarray(p, Math.max(p, e - 1)));
          image(d, s, true);
          l.p = e + 2;
          break;
        }
      }
    }
  };
  exec(body, doc.get(page.Resources), [1, 0, 0, 1, 0, 0], 0);
  flush();
  return { items, images, paths, shown, box: box.map(x => doc.get(x)), rot, fonts: [...fonts.values()].filter(Boolean) };
}

export { font, cmap, cff, type1, mul, latin, num, Lexer, END, Cmd, Name, Ref, T, byName, WS };
