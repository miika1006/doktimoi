/** The outlines of letters in TrueType, CFF and Type 1 fonts. */
import { truetype, cff, latin, num, T, Stream, Name } from './pdf.mjs';
export function glyf(b) {
  const v = new DataView(b.buffer, b.byteOffset, b.length),
    tb = {};
  let base = 0;
  if (latin(b.subarray(0, 4)) === 'ttcf') base = v.getUint32(12);
  for (let i = 0, n = v.getUint16(base + 4); i < n; i++) {
    const p = base + 12 + i * 16;
    if (p + 16 <= b.length) tb[latin(b.subarray(p, p + 4))] = v.getUint32(p + 8);
  }
  if (latin(b.subarray(0, 4)) === 'OTTO') {
    const c = tb['CFF '];
    return type2(b.subarray(c));
  }
  if (tb.glyf === undefined || tb.loca === undefined) return null;
  const upm = v.getUint16(tb.head + 18) || 1000,
    long = v.getInt16(tb.head + 50);
  const at = g => (long ? v.getUint32(tb.loca + g * 4) : v.getUint16(tb.loca + g * 2) * 2);
  const count = tb.maxp !== undefined ? v.getUint16(tb.maxp + 4) : 65535;
  const one = (g, depth = 0) => {
    const out = [];
    if (g >= count || depth > 8) return out;
    let p = tb.glyf + at(g);
    if (at(g + 1) <= at(g) || p + 10 > b.length) return out;
    const n = v.getInt16(p);
    p += 10;
    if (n >= 0) {
      const ends = [];
      for (let i = 0; i < n; i++, p += 2) ends.push(v.getUint16(p));
      p += 2 + v.getUint16(p);
      const pts = (ends.at(-1) ?? -1) + 1,
        fl = [];
      while (fl.length < pts) {
        const f = b[p++];
        fl.push(f);
        if (f & 8) for (let r = b[p++]; r > 0; r--) fl.push(f);
      }
      const xs = [],
        ys = [];
      let c = 0;
      for (let i = 0; i < pts; i++) {
        const f = fl[i];
        if (f & 2) c += f & 16 ? b[p++] : -b[p++];
        else if (!(f & 16)) {
          c += v.getInt16(p);
          p += 2;
        }
        xs.push(c);
      }
      c = 0;
      for (let i = 0; i < pts; i++) {
        const f = fl[i];
        if (f & 4) c += f & 32 ? b[p++] : -b[p++];
        else if (!(f & 32)) {
          c += v.getInt16(p);
          p += 2;
        }
        ys.push(c);
      }
      let s = 0;
      for (const e of ends) {
        const k = e - s + 1;
        if (k > 1) {
          const P = i => {
            const j = s + (((i % k) + k) % k);
            return [xs[j], ys[j], fl[j] & 1];
          };
          let i0 = 0;
          while (i0 < k && !P(i0)[2]) i0++;
          let start;
          if (i0 === k) {
            i0 = 0;
            const a = P(0),
              z = P(-1);
            start = [(a[0] + z[0]) / 2, (a[1] + z[1]) / 2];
            out.push(['M', ...start]);
            for (let i = 0; i < k; i++) {
              const q = P(i),
                r = P(i + 1);
              out.push(['Q', q[0], q[1], (q[0] + r[0]) / 2, (q[1] + r[1]) / 2]);
            }
          } else {
            const a = P(i0);
            out.push(['M', a[0], a[1]]);
            for (let i = 1; i <= k; i++) {
              const q = P(i0 + i);
              if (q[2]) out.push(['L', q[0], q[1]]);
              else {
                const r = P(i0 + i + 1);
                if (r[2]) {
                  out.push(['Q', q[0], q[1], r[0], r[1]]);
                  i++;
                } else out.push(['Q', q[0], q[1], (q[0] + r[0]) / 2, (q[1] + r[1]) / 2]);
              }
            }
          }
        }
        s = e + 1;
      }
      return out;
    }
    for (;;) {
      const f = v.getUint16(p),
        gi = v.getUint16(p + 2);
      p += 4;
      let dx, dy;
      if (f & 1) {
        dx = v.getInt16(p);
        dy = v.getInt16(p + 2);
        p += 4;
      } else {
        dx = v.getInt8(p);
        dy = v.getInt8(p + 1);
        p += 2;
      }
      if (!(f & 2)) dx = dy = 0;
      let m = [1, 0, 0, 1];
      const q = () => {
        const x = v.getInt16(p) / 16384;
        p += 2;
        return x;
      };
      if (f & 8) {
        const s = q();
        m = [s, 0, 0, s];
      } else if (f & 64) m = [q(), 0, 0, q()];
      else if (f & 128) m = [q(), q(), q(), q()];
      for (const c of one(gi, depth + 1)) {
        const r = [c[0]];
        for (let i = 1; i < c.length; i += 2) r.push(c[i] * m[0] + c[i + 1] * m[2] + dx, c[i] * m[1] + c[i + 1] * m[3] + dy);
        out.push(r);
      }
      if (!(f & 32)) break;
    }
    return out;
  };
  return { one, upm, count };
}
export function type2(b) {
  const info = cff(b);
  const index = p => {
    const n = (b[p] << 8) | b[p + 1];
    if (!n) return { items: [], end: p + 2 };
    const z = b[p + 2],
      off = i => num(b.subarray(p + 3 + i * z, p + 3 + (i + 1) * z)),
      base = p + 2 + (n + 1) * z;
    return { items: Array.from({ length: n }, (_, i) => b.subarray(base + off(i), base + off(i + 1))), end: base + off(n) };
  };
  const dict = t => {
    const d = {};
    let st = [];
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
        let s = '';
        for (;;) {
          const c = t[p++];
          let done = false;
          for (const h of [c >> 4, c & 15]) {
            if (h === 15) {
              done = true;
              break;
            }
            s += '0123456789.EX -'[h === 12 ? 12 : h].replace('X', 'E-');
          }
          if (done || p >= t.length) break;
        }
        st.push(Number(s.replace(/ /g, '')) || 0);
      } else if (x < 247) st.push(x - 139);
      else if (x < 251) st.push((x - 247) * 256 + t[p++] + 108);
      else st.push(-(x - 251) * 256 - t[p++] - 108);
    }
    return d;
  };
  const nm = index(b[2]),
    top = index(nm.end),
    str = index(top.end),
    gs = index(str.end).items,
    d = dict(top.items[0]),
    cs = index(d[17][0]).items;
  const priv = x => {
    if (!x[18]) return [];
    const [n, o] = x[18],
      q = dict(b.subarray(o, o + n));
    return q[19] ? index(o + q[19][0]).items : [];
  };
  const mat = d[1207];
  let sel = null,
    subs = [priv(d)],
    fdm = [null];
  if (d[1230]) {
    const fds = index(d[1236][0]).items.map(dict);
    subs = fds.map(priv);
    fdm = fds.map(x => x[1207]);
    sel = new Uint8Array(cs.length);
    let p = d[1237][0];
    const f = b[p++];
    if (f === 0) for (let i = 0; i < cs.length; i++) sel[i] = b[p + i];
    else {
      const n = (b[p] << 8) | b[p + 1];
      p += 2;
      for (let i = 0; i < n; i++, p += 3) {
        const a = (b[p] << 8) | b[p + 1],
          z = (b[p + 3] << 8) | b[p + 4];
        sel.fill(b[p + 2], a, z);
      }
    }
  }
  const byCid = info.cids ? new Map(info.cids.map((c, i) => [c, i])) : null,
    byNm = info.names ? new Map(info.names.map((c, i) => [c, i]).reverse()) : null;
  const upm = mat?.[0] ? 1 / mat[0] : fdm[0]?.[0] && d[1230] ? 1 / fdm[0][0] : 1000;
  const one = (g, depth = 0) => {
    const out = [],
      ls = subs[sel ? sel[g] : 0] ?? [];
    let st = [],
      x = 0,
      y = 0,
      hints = 0,
      wd = false,
      n = 0;
    const bias = l => (l.length < 1240 ? 107 : l.length < 33900 ? 1131 : 32768);
    const M = (dx, dy) => {
        x += dx;
        y += dy;
        out.push(['M', x, y]);
      },
      L = (dx, dy) => {
        x += dx;
        y += dy;
        out.push(['L', x, y]);
      },
      C = (a, b, c, d, e, f) => {
        const x1 = x + a,
          y1 = y + b,
          x2 = x1 + c,
          y2 = y1 + d;
        x = x2 + e;
        y = y2 + f;
        out.push(['C', x1, y1, x2, y2, x, y]);
      };
    const width = odd => {
      if (!wd) {
        wd = true;
        if (odd) st.shift();
      }
    };
    const run = (t, lv) => {
      if (!t || lv > 12) return false;
      for (let p = 0; p < t.length && n++ < 200000;) {
        const o = t[p++];
        if (o >= 32 || o === 28) {
          if (o === 28) {
            st.push((((t[p] << 8) | t[p + 1]) << 16) >> 16);
            p += 2;
          } else if (o < 247) st.push(o - 139);
          else if (o < 251) st.push((o - 247) * 256 + t[p++] + 108);
          else if (o < 255) st.push(-(o - 251) * 256 - t[p++] - 108);
          else {
            st.push(((t[p] << 24) | (t[p + 1] << 16) | (t[p + 2] << 8) | t[p + 3]) / 65536);
            p += 4;
          }
          continue;
        }
        const s = st;
        switch (o) {
          case 1:
          case 3:
          case 18:
          case 23:
            width(s.length % 2);
            hints += st.length >> 1;
            st = [];
            break;
          case 19:
          case 20:
            width(s.length % 2);
            hints += st.length >> 1;
            st = [];
            p += (hints + 7) >> 3;
            break;
          case 21:
            width(s.length > 2);
            M(st.at(-2), st.at(-1));
            st = [];
            break;
          case 22:
            width(s.length > 1);
            M(st.at(-1), 0);
            st = [];
            break;
          case 4:
            width(s.length > 1);
            M(0, st.at(-1));
            st = [];
            break;
          case 5:
            for (let i = 0; i + 1 < s.length; i += 2) L(s[i], s[i + 1]);
            st = [];
            break;
          case 6:
          case 7:
            for (let i = 0, h = o === 6; i < s.length; i++, h = !h) h ? L(s[i], 0) : L(0, s[i]);
            st = [];
            break;
          case 8:
            for (let i = 0; i + 5 < s.length; i += 6) C(...s.slice(i, i + 6));
            st = [];
            break;
          case 24: {
            let i = 0;
            for (; i + 7 < s.length; i += 6) C(...s.slice(i, i + 6));
            L(s[i], s[i + 1]);
            st = [];
            break;
          }
          case 25: {
            let i = 0;
            for (; i + 7 < s.length; i += 2) L(s[i], s[i + 1]);
            C(...s.slice(i, i + 6));
            st = [];
            break;
          }
          case 26: {
            let i = 0,
              a = 0;
            if (s.length % 4) a = s[i++];
            for (; i + 3 < s.length; i += 4) {
              C(a, s[i], s[i + 1], s[i + 2], 0, s[i + 3]);
              a = 0;
            }
            st = [];
            break;
          }
          case 27: {
            let i = 0,
              a = 0;
            if (s.length % 4) a = s[i++];
            for (; i + 3 < s.length; i += 4) {
              C(s[i], a, s[i + 1], s[i + 2], s[i + 3], 0);
              a = 0;
            }
            st = [];
            break;
          }
          case 30:
          case 31: {
            let h = o === 31;
            for (let i = 0; i + 3 < s.length; i += 4) {
              const e = s.length - i === 5 ? s[i + 4] : 0;
              h ? C(s[i], 0, s[i + 1], s[i + 2], e, s[i + 3]) : C(0, s[i], s[i + 1], s[i + 2], s[i + 3], e);
              h = !h;
            }
            st = [];
            break;
          }
          case 10:
          case 29: {
            const l = o === 10 ? ls : gs;
            if (run(l[st.pop() + bias(l)], lv + 1)) return true;
            break;
          }
          case 11:
            return false;
          case 14:
            if (st.length >= 4 && depth < 2) {
              const [dx, dy, bc, ac] = st.slice(-4);
              for (const c of one(byNm?.get(T.enc.Standard[bc]) ?? 0, depth + 1).concat(
                one(byNm?.get(T.enc.Standard[ac]) ?? 0, depth + 1).map(c => [c[0], ...c.slice(1).map((v, i) => v + (i & 1 ? dy : dx))]),
              ))
                out.push(c);
            }
            return true;
          case 12: {
            const e = t[p++];
            if (e === 35) {
              C(...s.slice(0, 6));
              C(...s.slice(6, 12));
            } else if (e === 34) {
              C(s[0], 0, s[1], s[2], s[3], 0);
              C(s[4], 0, s[5], -s[2], s[6], 0);
            } else if (e === 36) {
              C(s[0], s[1], s[2], s[3], s[4], 0);
              C(s[5], 0, s[6], s[7], s[8], -(s[1] + s[3] + s[7]));
            } else if (e === 37) {
              const dx = s[0] + s[2] + s[4] + s[6] + s[8],
                dy = s[1] + s[3] + s[5] + s[7] + s[9];
              C(...s.slice(0, 6));
              Math.abs(dx) > Math.abs(dy) ? C(s[6], s[7], s[8], s[9], s[10], -dy) : C(s[6], s[7], s[8], s[9], -dx, s[10]);
            }
            st = [];
            break;
          }
          default:
            st = [];
        }
      }
      return false;
    };
    run(cs[g], 0);
    return out;
  };
  return { one, upm, count: cs.length, byCid, byNm, enc: info.enc };
}
const decrypt = (d, r, skip) => {
  const o = new Uint8Array(d.length);
  for (let i = 0; i < d.length; i++) {
    o[i] = d[i] ^ (r >> 8);
    r = ((d[i] + r) * 52845 + 22719) & 65535;
  }
  return o.subarray(skip);
};
export function t1(data) {
  const s = latin(data),
    e = s.indexOf('eexec');
  if (e < 0) return null;
  let p = e + 5;
  while (/[ \r\n\t]/.test(s[p])) p++;
  let enc = data.subarray(p);
  if (/^[\da-fA-F\s]{8}/.test(s.slice(p, p + 8)))
    enc = Uint8Array.from(
      Buffer.from(
        s
          .slice(p)
          .replace(/\s+/g, '')
          .replace(/[^\da-fA-F].*$/s, ''),
        'hex',
      ),
    );
  const b = decrypt(enc, 55665, 4),
    q = latin(b);
  const iv = Number(/\/lenIV\s+(-?\d+)/.exec(q)?.[1] ?? 4);
  const get = (at, n) => (iv < 0 ? b.subarray(at, at + n) : decrypt(b.subarray(at, at + n), 4330, iv));
  const subs = [],
    chars = new Map();
  const cs = q.indexOf('/CharStrings');
  let m;
  const rs = /dup\s+(\d+)\s+(\d+)\s+(?:RD|-\||\S+) /g;
  rs.lastIndex = Math.max(0, q.indexOf('/Subrs'));
  if (q.indexOf('/Subrs') >= 0)
    while ((m = rs.exec(q)) && m.index < cs) {
      const at = rs.lastIndex;
      subs[m[1]] = get(at, Number(m[2]));
      rs.lastIndex = at + Number(m[2]);
    }
  const rc = /\/(\S+)\s+(\d+)\s+(?:RD|-\||\S+) /g;
  rc.lastIndex = cs + 12;
  while ((m = rc.exec(q))) {
    const at = rc.lastIndex;
    if (!chars.has(m[1])) chars.set(m[1], get(at, Number(m[2])));
    rc.lastIndex = at + Number(m[2]);
  }
  const mm = /\/FontMatrix\s*\[\s*([-\d.eE]+)/.exec(s);
  const upm = mm && Number(mm[1]) ? 1 / Number(mm[1]) : 1000;
  const one = (name, depth = 0) => {
    const out = [];
    let st = [],
      ps = [],
      x = 0,
      y = 0,
      flex = null,
      n = 0;
    const M = (dx, dy) => {
        x += dx;
        y += dy;
        if (flex) flex.push([x, y]);
        else out.push(['M', x, y]);
      },
      L = (dx, dy) => {
        x += dx;
        y += dy;
        out.push(['L', x, y]);
      },
      C = (a, b, c, d, e, f) => {
        const x1 = x + a,
          y1 = y + b,
          x2 = x1 + c,
          y2 = y1 + d;
        x = x2 + e;
        y = y2 + f;
        out.push(['C', x1, y1, x2, y2, x, y]);
      };
    const run = (t, lv) => {
      if (!t || lv > 12) return false;
      for (let p = 0; p < t.length && n++ < 200000;) {
        const o = t[p++];
        if (o >= 32) {
          if (o < 247) st.push(o - 139);
          else if (o < 251) st.push((o - 247) * 256 + t[p++] + 108);
          else if (o < 255) st.push(-(o - 251) * 256 - t[p++] - 108);
          else {
            st.push((t[p] << 24) | (t[p + 1] << 16) | (t[p + 2] << 8) | t[p + 3]);
            p += 4;
          }
          continue;
        }
        const s = st;
        switch (o) {
          case 13:
            x = s[0];
            st = [];
            break;
          case 5:
            L(s[0], s[1]);
            st = [];
            break;
          case 6:
            L(s[0], 0);
            st = [];
            break;
          case 7:
            L(0, s[0]);
            st = [];
            break;
          case 8:
            C(...s);
            st = [];
            break;
          case 21:
            M(s.at(-2), s.at(-1));
            st = [];
            break;
          case 22:
            M(s.at(-1), 0);
            st = [];
            break;
          case 4:
            M(0, s.at(-1));
            st = [];
            break;
          case 30:
            C(0, s[0], s[1], s[2], s[3], 0);
            st = [];
            break;
          case 31:
            C(s[0], 0, s[1], s[2], 0, s[3]);
            st = [];
            break;
          case 10:
            if (run(subs[st.pop()], lv + 1)) return true;
            break;
          case 11:
            return false;
          case 14:
            return true;
          case 12: {
            const e = t[p++];
            if (e === 12) {
              const b2 = st.pop(),
                a2 = st.pop();
              st.push(a2 / b2);
            } else if (e === 7) {
              x = s[0];
              y = s[1];
              st = [];
            } else if (e === 6) {
              if (depth < 2) {
                const [asb, dx, dy, bc, ac] = s;
                for (const c of one(T.enc.Standard[bc], depth + 1).concat(
                  one(T.enc.Standard[ac], depth + 1).map(c => [c[0], ...c.slice(1).map((v, i) => v + (i & 1 ? dy : dx))]),
                ))
                  out.push(c);
              }
              return true;
            } else if (e === 16) {
              const k = st.pop(),
                c = st.pop(),
                a = st.splice(-c);
              if (k === 1) flex = [];
              else if (k === 0 && flex) {
                const f = flex;
                flex = null;
                if (f.length >= 7) {
                  out.push(['C', f[1][0], f[1][1], f[2][0], f[2][1], f[3][0], f[3][1]], ['C', f[4][0], f[4][1], f[5][0], f[5][1], f[6][0], f[6][1]]);
                  [x, y] = f[6];
                }
                ps = [a[2], a[1]];
              } else if (k === 3) ps = [3];
              else if (k !== 2) ps = a.reverse();
            } else if (e === 17) st.push(ps.pop() ?? 0);
            else if (e === 33) {
              st = [];
            } else st = [];
            break;
          }
          default:
            if (o !== 9 || true) st = [];
        }
      }
      return false;
    };
    run(chars.get(name), 0);
    return out;
  };
  return { one, upm, chars };
}
