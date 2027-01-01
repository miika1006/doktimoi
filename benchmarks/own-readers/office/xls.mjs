/** Old Excel (.xls, BIFF 2 to 8) and binary Excel (.xlsb) to the same cells as xlsx.mjs. */
import { ole } from './ole.mjs';
import { formula, quote, ERR } from './xls-formula.mjs';
import { zip } from '../text/zip.mjs';
import { parse } from '../text/xml.mjs';
import { format, BUILTIN } from './number-format.mjs';
import { colName } from './xlsx.mjs';
const rk = n => {
  const v =
    n & 2
      ? n >> 2
      : (() => {
          const b = Buffer.alloc(8);
          b.writeInt32LE(n & ~3, 4);
          return b.readDoubleLE(0);
        })();
  return n & 1 ? v / 100 : v;
};
const enc = cp => {
  try {
    return new TextDecoder(
      { 10000: 'macintosh', 932: 'shift_jis', 936: 'gbk', 949: 'euc-kr', 950: 'big5', 874: 'windows-874' }[cp] ??
        (cp >= 1250 && cp <= 1258 ? 'windows-' + cp : 'windows-1252'),
    );
  } catch {
    return new TextDecoder('windows-1252');
  }
};
export function xls(buffer) {
  const files = ole(buffer);
  let b;
  if (files) {
    b = ([...files].find(([k]) => /^(Workbook)$/i.test(k)) ?? [...files].find(([k]) => /^Book$/i.test(k)))?.[1].data;
    if (!b) throw new Error('no workbook stream');
  } else b = buffer;
  const recs = [];
  for (let p = 0; p + 4 <= b.length;) {
    const id = b.readUInt16LE(p),
      n = b.readUInt16LE(p + 2);
    recs.push([id, b.subarray(p + 4, p + 4 + n), p]);
    p += 4 + n;
  }
  let v = 8,
    d1904 = false,
    dec = enc(1252);
  const first = recs[0];
  v = first[0] === 0x0809 ? (first[1].readUInt16LE(0) === 0x0600 ? 8 : 5) : first[0] === 0x0009 ? 2 : first[0] === 0x0209 ? 3 : first[0] === 0x0409 ? 4 : 8;
  const sheets = [],
    fmts = new Map(Object.entries(BUILTIN).map(([k, x]) => [Number(k), x])),
    xfs = [],
    sst = [],
    names = [],
    books = [],
    xti = [],
    ext = [];
  const u16 = (d, p) => d.readUInt16LE(p);
  const str = (d, p, wide) => {
    if (v < 8) {
      const n = wide ? u16(d, p) : d[p];
      p += wide ? 2 : 1;
      return [dec.decode(d.subarray(p, p + n)), p + n];
    }
    const n = wide ? u16(d, p) : d[p];
    p += wide ? 2 : 1;
    const g = d[p++];
    let r = 0,
      e = 0;
    if (g & 8) {
      r = u16(d, p);
      p += 2;
    }
    if (g & 4) {
      e = d.readUInt32LE(p);
      p += 4;
    }
    const z = p + (g & 1 ? n * 2 : n);
    return [d.toString(g & 1 ? 'utf16le' : 'latin1', p, z), z + r * 4 + e];
  };
  const readSst = i => {
    let d = recs[i][1],
      n = d.readUInt32LE(4),
      p = 8;
    const more = () => {
      i++;
      if (recs[i]?.[0] !== 0x3c) return false;
      d = recs[i][1];
      p = 0;
      return true;
    };
    for (let k = 0; k < n; k++) {
      if (p >= d.length && !more()) break;
      const c = u16(d, p);
      let g = d[p + 2];
      p += 3;
      let r = 0,
        e = 0;
      if (g & 8) {
        r = u16(d, p);
        p += 2;
      }
      if (g & 4) {
        e = d.readUInt32LE(p);
        p += 4;
      }
      let s = '',
        left = c;
      while (left > 0) {
        if (p >= d.length) {
          if (!more()) break;
          g = d[p++];
        }
        const w = g & 1 ? 2 : 1,
          m = Math.min(left, ((d.length - p) / w) | 0);
        s += d.toString(w === 2 ? 'utf16le' : 'latin1', p, p + m * w);
        p += m * w;
        left -= m;
        if (!m && left) {
          if (!more()) break;
          g = d[p++];
        }
      }
      let skip = r * 4 + e;
      while (skip > 0) {
        const m = Math.min(skip, d.length - p);
        p += m;
        skip -= m;
        if (skip && !more()) break;
      }
      sst.push(s);
    }
  };
  const isBig = v >= 5;
  const offs = new Map();
  let cur = isBig ? null : { name: 'Sheet1', hidden: false, cells: new Map(), merges: [], notes: [] };
  if (!isBig) sheets.push(cur);
  let depth = 0,
    last = null,
    obj = -1;
  const shared = new Map(),
    pending = [];
  const txt = new Map(),
    notes = [];
  const ctx = () => ({
    v,
    names,
    text: x => dec.decode(x),
    sheetOf: (i, a, z) => {
      if (v === 8) {
        const q = xti[i];
        if (!q) return '';
        const bk = books[q[0]];
        if (bk && !bk.self) return quote(`[${q[0]}]${bk.tabs?.[q[1]] ?? ''}`);
        if (q[1] === 0xffff) return null;
        if (q[1] === 0xfffe) return '';
        const n1 = sheets[q[1]]?.name,
          n2 = sheets[q[2]]?.name;
        return n1 === undefined ? '' : n1 === n2 || n2 === undefined ? quote(n1) : quote(n1 + ':' + n2);
      }
      if (i < 0) {
        const n = ext[-i - 1];
        return n === undefined ? '' : quote(n);
      }
      return sheets[a] ? quote(sheets[a].name) : '';
    },
    nameX: (i, n) => {
      const q = xti[i],
        bk = v === 8 ? books[q?.[0]] : null;
      return bk ? (bk.self ? (names[n - 1] ?? '#NAME?') : (bk.names?.[n - 1] ?? '#NAME?')) : (names[n - 1] ?? '#NAME?');
    },
  });
  const xfm = i => fmts.get(xfs[i] ?? 0) ?? 'General';
  const put = (r, c, x, value, more) => {
    const z = xfm(x);
    cur.cells.set(colName(c) + (r + 1), (last = { v: value, z, w: value === undefined ? undefined : format(z, value, d1904), ...more }));
    return last;
  };
  for (let i = 0; i < recs.length; i++) {
    const [id, d, pos] = recs[i];
    if (offs.has(pos)) cur = offs.get(pos);
    if (id === 0x0809 || id === 9 || id === 0x209 || id === 0x409) {
      depth++;
      if (depth === 1 && offs.has(pos)) {
        shared.clear();
        txt.clear();
      }
      continue;
    }
    if (id === 0x000a) {
      depth = Math.max(0, depth - 1);
      continue;
    }
    if (depth > 1) continue;
    switch (id) {
      case 0x2f:
        throw new Error('password protected');
      case 0x42: {
        const c = u16(d, 0);
        dec = enc(c === 0x8000 ? 10000 : c === 0x8001 ? 1252 : c);
        break;
      }
      case 0x22:
        d1904 = d1904 || u16(d, 0) === 1;
        break;
      case 0x85: {
        const [n] = str(d, 6, false);
        const s = { name: n, hidden: (d[4] & 3) !== 0, type: d[5], cells: new Map(), merges: [], notes: [] };
        sheets.push(s);
        offs.set(d.readUInt32LE(0), s);
        break;
      }
      case 0x41e:
      case 0x1e: {
        if (v >= 5) {
          const [s] = str(d, 2, v === 8);
          fmts.set(u16(d, 0), s);
        } else {
          const [s] = str(d, v === 4 ? 2 : 0, false);
          fmts.fmt = (fmts.fmt ?? -1) + 1;
          fmts.set(fmts.fmt, s);
        }
        break;
      }
      case 0xe0:
        xfs.push(u16(d, 2));
        break;
      case 0x43:
        xfs.push(d[2] & 63);
        break;
      case 0x243:
      case 0x443:
        xfs.push(d[1]);
        break;
      case 0xfc:
        readSst(i);
        break;
      case 0x1ae: {
        const n = u16(d, 0),
          c = u16(d, 2);
        if (c === 0x0401) books.push({ self: true });
        else if (c === 0x3a01) books.push({ addin: true, names: [] });
        else {
          const tabs = [];
          try {
            let [, p] = str(d, 2, true);
            for (let k = 0; k < n; k++) {
              const [s, q] = str(d, p, true);
              tabs.push(s);
              p = q;
            }
          } catch {
            /* an unreadable link */
          }
          books.push({ tabs, names: [] });
        }
        break;
      }
      case 0x23:
      case 0x223: {
        const bk = books.at(-1);
        if (bk?.names)
          try {
            bk.names.push(str(d, 6, false)[0]);
          } catch {
            bk.names.push('#NAME?');
          }
        break;
      }
      case 0x17:
        if (v === 8) {
          const n = u16(d, 0);
          for (let k = 0; k < n; k++) xti.push([u16(d, 2 + k * 6), u16(d, 4 + k * 6), u16(d, 6 + k * 6)]);
        } else {
          const n = d[0];
          ext.push(d[1] === 3 ? dec.decode(d.subarray(2, 2 + n)) : '');
        }
        break;
      case 0x18:
      case 0x218: {
        const n = d[3];
        let s;
        if (v === 8) {
          const g = d[14];
          s = g & 1 ? d.toString('utf16le', 15, 15 + n * 2) : d.toString('latin1', 15, 15 + n);
        } else s = dec.decode(d.subarray(v === 5 ? 14 : 5, (v === 5 ? 14 : 5) + n));
        if (d[0] & 0x20 && s.length === 1)
          s =
            {
              0: 'Consolidate_Area',
              1: 'Auto_Open',
              2: 'Auto_Close',
              3: 'Extract',
              4: 'Database',
              5: 'Criteria',
              6: 'Print_Area',
              7: 'Print_Titles',
              8: 'Recorder',
              9: 'Data_Form',
              10: 'Auto_Activate',
              11: 'Auto_Deactivate',
              12: 'Sheet_Title',
              13: '_FilterDatabase',
            }[s.charCodeAt(0)] ?? s;
        names.push(s);
        break;
      }
    }
    if (!cur || (cur.type > 0 && cur.type !== undefined && cur.type !== 0 && cur.type !== 1)) continue;
    const o = v === 2 ? 7 : 6,
      xf = () => (v === 2 ? d[4] & 63 : u16(d, 4));
    switch (id) {
      case 0xfd:
        put(u16(d, 0), u16(d, 2), u16(d, 4), sst[d.readUInt32LE(6)]);
        break;
      case 0x203:
      case 3:
        put(u16(d, 0), u16(d, 2), xf(), d.readDoubleLE(o));
        break;
      case 2:
        put(u16(d, 0), u16(d, 2), xf(), u16(d, 7));
        break;
      case 0x27e:
        put(u16(d, 0), u16(d, 2), u16(d, 4), rk(d.readInt32LE(6)));
        break;
      case 0xbd:
        for (let p = 4, c = u16(d, 2); p + 6 <= d.length - 2; p += 6, c++) put(u16(d, 0), c, u16(d, p), rk(d.readInt32LE(p + 2)));
        break;
      case 0x205:
      case 5: {
        const q = d[o],
          e = d[o + 1];
        put(u16(d, 0), u16(d, 2), xf(), e ? (ERR[q] ?? '#ERR') : q !== 0);
        if (e) {
          last.w = last.v;
          last.t = 'e';
        }
        break;
      }
      case 0x204:
      case 4:
      case 0xd6:
        put(u16(d, 0), u16(d, 2), xf(), str(d, v === 2 ? 7 : 6, v !== 2)[0]);
        break;
      case 0x406:
      case 0x206:
      case 6: {
        const r = u16(d, 0),
          c = u16(d, 2),
          q = v === 2 ? 7 : 6;
        let val, t;
        if (d[q + 6] === 255 && d[q + 7] === 255) {
          if (d[q] === 1) val = d[q + 2] !== 0;
          else if (d[q] === 2) {
            val = ERR[d[q + 2]] ?? '#ERR';
            t = 'e';
          } else if (d[q] === 3) val = '';
          else {
            let k = i + 1;
            while (recs[k] && [0x4bc, 0x221, 0x21, 0x236, 0x37, 0x36].includes(recs[k][0])) k++;
            if (recs[k]?.[0] === 0x207 || recs[k]?.[0] === 7) {
              let x = recs[k][1];
              if (v === 8) {
                const n = u16(x, 0),
                  g = x[2];
                let s = x.toString(g & 1 ? 'utf16le' : 'latin1', 3, 3 + (g & 1 ? n * 2 : n));
                while (s.length < n && recs[k + 1]?.[0] === 0x3c) {
                  x = recs[++k][1];
                  s += x.toString(x[0] & 1 ? 'utf16le' : 'latin1', 1, 1 + (n - s.length) * (x[0] & 1 ? 2 : 1));
                }
                val = s;
              } else val = str(x, 0, v !== 2)[0];
            } else val = '';
          }
        } else val = d.readDoubleLE(q);
        const e = v >= 5 ? q + 14 : q + (v === 2 ? 9 : 10);
        const n = v === 2 ? d[e] : u16(d, e),
          g = d.subarray(e + (v === 2 ? 1 : 2), e + (v === 2 ? 1 : 2) + n),
          ex = d.subarray(e + (v === 2 ? 1 : 2) + n);
        const cell = put(r, c, xf(), val);
        if (t) {
          cell.t = t;
          cell.w = val;
        }
        if (g[0] === 1) {
          const sk = u16(g, 1) + ',' + u16(g, 3);
          pending.push([cell, r, c, sk, cur, shared]);
        } else
          try {
            cell.f = formula(g, ex, { ...ctx(), cell: [r, c] }) ?? undefined;
          } catch (err) {
            cell.bad = err.message;
          }
        break;
      }
      case 0x4bc: {
        const r0 = u16(d, 0),
          c0 = d[4],
          n = u16(d, 8);
        cur.shared ??= new Map();
        const g = [d.subarray(10, 10 + n), d.subarray(10 + n)];
        const pv = recs
          .slice(Math.max(0, i - 3), i)
          .reverse()
          .find(x => x[0] === 6);
        cur.shared.set(pv ? u16(pv[1], 0) + ',' + u16(pv[1], 2) : r0 + ',' + c0, g);
        if (!cur.shared.has(r0 + ',' + c0)) cur.shared.set(r0 + ',' + c0, g);
        break;
      }
      case 0x221:
      case 0x21: {
        const n = u16(d, 12);
        cur.shared ??= new Map();
        cur.shared.set(u16(d, 0) + ',' + d[4], [d.subarray(14, 14 + n), d.subarray(14 + n), true]);
        break;
      }
      case 0xe5: {
        const n = u16(d, 0);
        for (let k = 0; k < n; k++) cur.merges.push([u16(d, 2 + k * 8), u16(d, 4 + k * 8), u16(d, 6 + k * 8), u16(d, 8 + k * 8)]);
        break;
      }
      case 0x5d:
        if (d.length >= 8) obj = u16(d, 6);
        break;
      case 0x1b6: {
        const n = u16(d, 10),
          x = recs[i + 1];
        if (n && x?.[0] === 0x3c) txt.set(obj, x[1].toString(x[1][0] & 1 ? 'utf16le' : 'latin1', 1, 1 + n * (x[1][0] & 1 ? 2 : 1)));
        break;
      }
      case 0x1c:
        if (v === 8) cur.notes.push([colName(u16(d, 2)) + (u16(d, 0) + 1), txt.get(u16(d, 6)) ?? '']);
        else if (d.length > 6) cur.notes.push([colName(u16(d, 2)) + (u16(d, 0) + 1), dec.decode(d.subarray(6))]);
        break;
    }
  }
  for (const [cell, r, c, k, sh] of pending) {
    const g = sh.shared?.get(k);
    if (g)
      try {
        cell.f = formula(g[0], g[1], { ...ctx(), cell: [r, c] }) ?? undefined;
        cell.array = g[2];
      } catch (e) {
        cell.bad = e.message;
      }
  }
  return { sheets: sheets.filter(s => !s.type || s.type === 0), d1904, v };
}
export function xlsb(buffer) {
  const z = zip(buffer),
    part = p => {
      const k = z.names.find(n => n.toLowerCase() === p.toLowerCase());
      return k ? z.read(k) : null;
    };
  const recs = function* (b) {
    if (!b) return;
    for (let p = 0; p < b.length;) {
      let id = b[p++];
      if (id & 128) id = (id & 127) | ((b[p++] & 127) << 7);
      let n = 0;
      for (let i = 0; i < 4; i++) {
        const x = b[p++];
        n |= (x & 127) << (7 * i);
        if (!(x & 128)) break;
      }
      yield [id, b.subarray(p, p + n)];
      p += n;
    }
  };
  const rels = p => {
    const i = p.lastIndexOf('/'),
      d = part(`${p.slice(0, i + 1)}_rels/${p.slice(i + 1)}.rels`);
    return new Map(
      (d ? parse(d.toString('utf8')).documentElement.childNodes : [])
        .filter(e => e.nodeType === 1)
        .map(e => {
          const t = e.getAttribute('Target');
          return [
            e.getAttribute('Id'),
            { type: e.getAttribute('Type').split('/').pop(), target: t[0] === '/' ? t.slice(1) : new URL(t, 'x:/' + p.slice(0, i + 1)).pathname.slice(1) },
          ];
        }),
    );
  };
  const main = [...rels('').values()].find(r => r.type === 'officeDocument')?.target ?? 'xl/workbook.bin',
    wr = rels(main);
  const s32 = (d, p) => {
    const n = d.readUInt32LE(p);
    return n === 0xffffffff ? ['', p + 4] : [d.toString('utf16le', p + 4, p + 4 + n * 2), p + 4 + n * 2];
  };
  const sheets = [],
    names = [],
    xti = [],
    sup = [];
  let d1904 = false;
  for (const [id, d] of recs(part(main))) {
    if (id === 156) {
      const [rid, p] = s32(d, 8),
        [name] = s32(d, p);
      sheets.push({ name, hidden: d.readUInt32LE(0) !== 0, rid, cells: new Map(), merges: [], notes: [] });
    } else if (id === 153) d1904 = !!(d[0] & 1);
    else if (id === 39) names.push(s32(d, 9)[0]);
    else if (id === 357 || id === 358) sup.push('self');
    else if (id === 355 || id === 359 || id === 360) sup.push('other');
    else if (id === 362) {
      const n = d.readUInt32LE(0);
      for (let k = 0; k < n; k++) xti.push([d.readUInt32LE(4 + k * 12), d.readInt32LE(8 + k * 12), d.readInt32LE(12 + k * 12)]);
    }
  }
  const by = t => [...wr.values()].find(r => r.type === t)?.target;
  const sst = [];
  if (by('sharedStrings')) for (const [id, d] of recs(part(by('sharedStrings')))) if (id === 19) sst.push(s32(d, 1)[0]);
  const fm = new Map(Object.entries(BUILTIN).map(([k, x]) => [Number(k), x])),
    xf = [];
  let inx = false;
  if (by('styles'))
    for (const [id, d] of recs(part(by('styles')))) {
      if (id === 44) fm.set(d.readUInt16LE(0), s32(d, 2)[0]);
      else if (id === 617) inx = true;
      else if (id === 618) inx = false;
      else if (id === 47 && inx) xf.push(d.readUInt16LE(2));
    }
  const ctx = {
    v: 12,
    names,
    sheetOf: i => {
      const q = xti[i];
      if (!q) return '';
      if (sup[q[0]] !== 'self') return `[${q[0]}]`;
      if (q[1] === -1) return null;
      if (q[1] === -2) return '';
      const a = sheets[q[1]]?.name,
        e = sheets[q[2]]?.name;
      return a === undefined ? '' : a === e ? quote(a) : quote(a + ':' + e);
    },
    nameX: (i, n) => names[n - 1] ?? '#NAME?',
  };
  for (const s of sheets) {
    const r = wr.get(s.rid);
    if (r?.type !== 'worksheet') continue;
    let row = 0;
    const shared = new Map(),
      wait = [];
    let lastF;
    for (const [id, d] of recs(part(r.target))) {
      if (id === 0) row = d.readUInt32LE(0);
      else if (id >= 1 && id <= 11) {
        const c = d.readUInt32LE(0),
          fmt = fm.get(xf[d.readUInt32LE(4) & 0xffffff] ?? 0) ?? 'General';
        let v,
          p = 8,
          t;
        if (id === 1) continue;
        if (id === 2) {
          v = rk(d.readInt32LE(8));
          p = 12;
        } else if (id === 3 || id === 11) {
          v = ERR[d[8]] ?? '#ERR';
          t = 'e';
          p = 9;
        } else if (id === 4 || id === 10) {
          v = d[8] !== 0;
          p = 9;
        } else if (id === 5 || id === 9) {
          v = d.readDoubleLE(8);
          p = 16;
        } else if (id === 6 || id === 8) [v, p] = s32(d, 8);
        else v = sst[d.readUInt32LE(8)];
        const cell = { v, z: fmt, w: t ? v : format(fmt, v, d1904), t };
        s.cells.set(colName(c) + (row + 1), cell);
        if (id >= 8) {
          const n = d.readUInt32LE(p + 2),
            g = d.subarray(p + 6, p + 6 + n),
            ex = d.subarray(p + 10 + n);
          lastF = [row, c];
          if (g[0] === 1) wait.push([cell, row, c, g.readUInt32LE(1) + ',' + ex.readUInt32LE(0)]);
          else
            try {
              cell.f = formula(g, ex, { ...ctx, cell: [row, c] }) ?? undefined;
            } catch (e) {
              cell.bad = e.message;
            }
        }
      } else if (id === 427 || id === 426) {
        const r0 = d.readUInt32LE(0),
          c0 = d.readUInt32LE(8),
          o = id === 426 ? 17 : 16,
          n = d.readUInt32LE(o),
          g = [d.subarray(o + 4, o + 4 + n), d.subarray(o + 8 + n)];
        shared.set(r0 + ',' + c0, g);
        if (lastF) shared.set(lastF.join(), g);
      } else if (id === 176) s.merges.push([0, 4, 8, 12].map(p => d.readUInt32LE(p)));
    }
    for (const [cell, r1, c1, k] of wait) {
      const g = shared.get(k);
      if (g)
        try {
          cell.f = formula(g[0], g[1], { ...ctx, cell: [r1, c1] }) ?? undefined;
        } catch (e) {
          cell.bad = e.message;
        }
    }
  }
  return { sheets, d1904 };
}
