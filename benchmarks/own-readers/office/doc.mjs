/** Old Word (.doc) to paragraphs and table rows. */
import { ole } from './ole.mjs';
const HI = {
  0x82: '‚',
  0x83: 'ƒ',
  0x84: '„',
  0x85: '…',
  0x86: '†',
  0x87: '‡',
  0x88: 'ˆ',
  0x89: '‰',
  0x8a: 'Š',
  0x8b: '‹',
  0x8c: 'Œ',
  0x91: '‘',
  0x92: '’',
  0x93: '“',
  0x94: '”',
  0x95: '•',
  0x96: '–',
  0x97: '—',
  0x98: '˜',
  0x99: '™',
  0x9a: 'š',
  0x9b: '›',
  0x9c: 'œ',
  0x9f: 'Ÿ',
  0x80: '€',
  0x8e: 'Ž',
  0x9e: 'ž',
};
const sprms = function* (d) {
  for (let p = 0; p + 2 <= d.length;) {
    const op = d.readUInt16LE(p);
    p += 2;
    const s = op >> 13;
    let n = [1, 1, 2, 4, 2, 2, -1, 3][s];
    if (n < 0) {
      if (op === 0xd608) {
        n = d.readUInt16LE(p) + 1;
      } else if (op === 0xc615) {
        n = d[p] === 255 ? d[p + 1] * 4 + 2 + d[p + 2 + d[p + 1] * 4] * 3 + 1 : d[p] + 1;
      } else n = (d[p] ?? 0) + 1;
    }
    yield [op, d.subarray(p, p + n)];
    p += n;
  }
};
export function doc(buffer) {
  // Word 2 wrote the document itself, without a container around it.
  const word2 = buffer.length > 768 && buffer.readUInt16LE(0) === 0xa5db;
  const files = word2 ? new Map() : ole(buffer);
  if (!files) throw new Error('not an OLE file');
  const stream = name => [...files].find(([given]) => given.toLowerCase() === name.toLowerCase())?.[1].data;
  const w = word2 ? buffer : stream('WordDocument');
  if (!w) throw new Error('no WordDocument');
  const nFib = w.readUInt16LE(2),
    flags = w.readUInt16LE(10);
  const lid = w.readUInt16LE(6) & 0x3ff,
    page = {
      0x19: 1251,
      0x02: 1251,
      0x22: 1251,
      0x23: 1251,
      0x2f: 1251,
      0x08: 1253,
      0x1f: 1254,
      0x0d: 1255,
      0x01: 1256,
      0x15: 1250,
      0x05: 1250,
      0x0e: 1250,
      0x1a: 1250,
      0x18: 1250,
      0x25: 1257,
      0x26: 1257,
      0x27: 1257,
    }[lid];
  const dec = new TextDecoder('windows-' + (page ?? 1252));
  if (flags & 0x100) throw new Error('password protected');
  const old = nFib < 0xc1;
  const t = old ? w : (stream(flags & 0x200 ? '1Table' : '0Table') ?? stream('0Table') ?? stream('1Table'));
  const u32 = p => (p + 4 <= w.length ? w.readUInt32LE(p) : 0);
  const pair = i => {
    const p = 0x9a + i * 8;
    return [u32(p), u32(p + 4)];
  };
  const pieces = [];
  const byte = s => s.replace(/[\x80-\x9f]/g, c => HI[c.charCodeAt(0)] ?? c);
  if (old) {
    const a = u32(0x18),
      n = word2 ? u32(0x1c) - a : u32(0x34) + u32(0x38) + u32(0x3c) + u32(0x44) + u32(0x48) + u32(0x4c);
    pieces.push({ cp: 0, n, fc: a, wide: false });
  } else {
    const [fc, lcb] = pair(33),
      c = t.subarray(fc, fc + lcb);
    let p = 0;
    while (c[p] === 1) p += 3 + c.readUInt16LE(p + 1);
    if (c[p] !== 2) throw new Error('no piece table');
    const len = c.readUInt32LE(p + 1),
      q = c.subarray(p + 5, p + 5 + len),
      n = ((len - 4) / 12) | 0;
    for (let i = 0; i < n; i++) {
      const a = q.readUInt32LE(i * 4),
        z = q.readUInt32LE(i * 4 + 4),
        f = q.readUInt32LE((n + 1) * 4 + i * 8 + 2);
      pieces.push({ cp: a, n: z - a, fc: f & 0x40000000 ? (f & 0x3fffffff) >>> 1 : f, wide: !(f & 0x40000000) });
    }
  }
  const runs = (plc, px) => {
    const out = [];
    if (old) return out;
    const [fc, lcb] = pair(plc),
      d = t.subarray(fc, fc + lcb),
      n = ((lcb - 4) / 8) | 0;
    for (let i = 0; i < n; i++) {
      const pg = w.subarray((d.readUInt32LE((n + 1) * 4 + i * 4) & 0x3fffff) * 512, ((d.readUInt32LE((n + 1) * 4 + i * 4) & 0x3fffff) + 1) * 512);
      if (pg.length < 512) continue;
      const k = pg[511];
      for (let j = 0; j < k; j++) {
        const a = pg.readUInt32LE(j * 4),
          z = pg.readUInt32LE(j * 4 + 4);
        let data = null;
        if (px) {
          const o = pg[(k + 1) * 4 + j * 13] * 2;
          if (o) {
            const cb = pg[o];
            data = cb ? pg.subarray(o + 1, o + cb * 2) : pg.subarray(o + 2, o + 2 + pg[o + 1] * 2);
          }
        } else {
          const o = pg[(k + 1) * 4 + j] * 2;
          if (o) data = pg.subarray(o + 1, o + 1 + pg[o]);
        }
        out.push([a, z, data]);
      }
    }
    return out;
  };
  const paps = runs(13, true),
    chps = runs(12, false);
  const styles = [];
  if (!old) {
    const [fc, lcb] = pair(1),
      d = t.subarray(fc, fc + lcb);
    if (lcb > 4) {
      const cb = d.readUInt16LE(0),
        n = d.readUInt16LE(2),
        base = d.readUInt16LE(4);
      let p = 2 + cb;
      for (let i = 0; i < n && p + 2 <= d.length; i++) {
        const k = d.readUInt16LE(p);
        p += 2;
        if (k) {
          const s = d.subarray(p, p + k);
          const sti = s.readUInt16LE(0) & 0xfff,
            kind = s.readUInt16LE(2) & 15,
            on = s.readUInt16LE(2) >> 4,
            cupx = s.readUInt16LE(4) & 15;
          const nm = s.readUInt16LE(base);
          let q = base + 2 + nm * 2 + 2;
          let lvl;
          if (kind === 1 && cupx) {
            if (q & 1) q++;
            const m = q + 2 <= s.length ? s.readUInt16LE(q) : 0;
            if (m > 2) for (const [op, v] of sprms(s.subarray(q + 4, q + 2 + m))) if (op === 0x2640) lvl = v[0];
          }
          styles[i] = { name: s.toString('utf16le', base + 2, base + 2 + nm * 2), sti, on, lvl };
          p += k + (k & 1 ? 1 : 0);
        }
      }
    }
  }
  const level = i => {
    for (let k = 0; k < 12 && styles[i]; k++) {
      const s = styles[i];
      if (s.sti >= 1 && s.sti <= 9) return s.sti;
      if (s.sti === 62) return 1;
      if (s.lvl !== undefined && s.lvl < 9) return s.lvl + 1;
      if (s.on === 0xfff) break;
      i = s.on;
    }
    return 0;
  };
  let text = '';
  const fcs = [];
  for (const q of pieces) {
    const s = q.wide
      ? w.toString('utf16le', q.fc, q.fc + q.n * 2)
      : page && old
        ? dec.decode(w.subarray(q.fc, q.fc + q.n))
        : byte(w.toString('latin1', q.fc, q.fc + q.n));
    fcs.push([text.length, q.fc, q.wide ? 2 : 1, s.length]);
    text += s;
  }
  const fcAt = cp => {
    let a = 0,
      z = fcs.length - 1;
    while (a < z) {
      const m = (a + z + 1) >> 1;
      if (fcs[m][0] <= cp) a = m;
      else z = m - 1;
    }
    const f = fcs[a];
    return f ? f[1] + (cp - f[0]) * f[2] : 0;
  };
  const sorted = l => l.sort((a, b) => a[0] - b[0]);
  sorted(paps);
  sorted(chps);
  const find = (l, fc) => {
    let a = 0,
      z = l.length - 1;
    while (a < z) {
      const m = (a + z + 1) >> 1;
      if (l[m][0] <= fc) a = m;
      else z = m - 1;
    }
    return l[a] && l[a][0] <= fc && fc < l[a][1] ? l[a] : null;
  };
  const gone = new Map();
  /** Text deleted under tracked changes. Hidden text stays, as today. */
  const deleted = r => {
    if (!r?.[2]) return false;
    if (gone.has(r)) return gone.get(r);
    let h = false;
    for (const [op, v] of sprms(r[2])) {
      if (op === 0x0800 && v[0]) h = true;
    }
    gone.set(r, h);
    return h;
  };
  const L = word2 ? [0x34, 0x38, 0x3c, 0x44] : old ? [0x34, 0x38, 0x3c, 0x44, 0x48, 0x4c, 0x50] : [0x4c, 0x50, 0x54, 0x5c, 0x60, 0x64, 0x68];
  const names = ['body', 'footnotes', 'headers', 'comments', 'endnotes', 'boxes', 'header boxes'];
  const out = {};
  let cp = 0;
  names.forEach((nm, i) => {
    const n = u32(L[i]),
      end = Math.min(text.length, cp + n),
      list = [];
    let s = '',
      fld = 0,
      hide = [],
      from = cp,
      cells = [],
      row = [];
    for (let c = cp; c < end; c++) {
      const ch = text[c],
        x = ch.charCodeAt(0);
      if (x === 0x13) {
        hide.push(true);
        continue;
      }
      if (x === 0x14) {
        hide[hide.length - 1] = false;
        continue;
      }
      if (x === 0x15) {
        hide.pop();
        continue;
      }
      if (x === 13 || x === 7 || x === 12) {
        const r = find(paps, fcAt(c));
        let istd = 0,
          tbl = x === 7,
          ttp = false,
          lvl;
        if (r?.[2]?.length >= 2) {
          istd = r[2].readUInt16LE(0);
          for (const [op, v] of sprms(r[2].subarray(2))) {
            if (op === 0x2416) tbl = !!v[0];
            else if (op === 0x2417) ttp = !!v[0];
            else if (op === 0x2640) lvl = v[0];
          }
        }
        if (!hide.includes(true)) {
          const h = lvl !== undefined && lvl < 9 ? lvl + 1 : level(istd);
          const v = s.trim();
          if (x === 7) {
            if (!ttp) {
              cells.push(v);
              row.push(cells.join(' ').trim());
              cells = [];
            }
            if (ttp || (old && !v && row.length > 1)) {
              if (row.length) list.push({ row });
              row = [];
            }
          } else if (tbl) cells.push(v);
          else if (v) list.push({ h, text: v, style: styles[istd]?.name });
        }
        s = '';
        continue;
      }
      if (hide.includes(true) || (!old && deleted(find(chps, fcAt(c))))) continue;
      s += x === 11 ? '\n' : x === 30 ? '-' : x === 31 ? '' : x < 32 && x !== 9 ? '' : ch;
    }
    if (s.trim()) list.push({ h: 0, text: s.trim() });
    if (row.length) list.push({ row });
    out[nm] = list;
    cp += n;
  });
  return { nFib, parts: out };
}
