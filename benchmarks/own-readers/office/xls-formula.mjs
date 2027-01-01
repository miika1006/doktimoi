/** Formulas of .xls and .xlsb, written out from their stored form. */
import { PRODUCT } from '../paths.mjs';
import fs from 'node:fs';
import { colName } from './xlsx.mjs';
const src = fs.readFileSync(PRODUCT + 'node_modules/xlsx/xlsx.mjs', 'utf8');
const grab = n =>
  new Function(
    'return ' + src.slice(src.indexOf('{', src.indexOf(`var ${n} = `)), src.indexOf('\n};', src.indexOf(`var ${n} = `)) + 2).replace(/\/\*:.*?\*\//g, ''),
  )();
const FN = grab('Ftab'),
  ARGC = grab('FtabArgc');
export const ERR = { 0: '#NULL!', 7: '#DIV/0!', 15: '#VALUE!', 23: '#REF!', 29: '#NAME?', 36: '#NUM!', 42: '#N/A', 43: '#GETTING_DATA' };
const BIN = { 3: '+', 4: '-', 5: '*', 6: '/', 7: '^', 8: '&', 9: '<', 10: '<=', 11: '=', 12: '>=', 13: '>', 14: '<>', 15: ' ', 16: ',', 17: ':' };
export const quote = n => (/[^\w\u00c0-\uffff]/.test(n) || /^\d/.test(n) ? `'${n.replace(/'/g, "''")}'` : n);
export function formula(d, extra, { v, cell, names = [], sheetOf = () => '', nameX = () => '', text }) {
  const b12 = v === 12,
    old = v < 8,
    s = [];
  let p = 0,
    x = 0;
  const u16 = () => {
      const r = d.readUInt16LE(p);
      p += 2;
      return r;
    },
    u32 = () => {
      const r = d.readUInt32LE(p);
      p += 4;
      return r;
    };
  const ref = rel => {
    let r, c, rr, cr;
    if (b12) {
      r = u32();
      c = u16();
    } else if (old) {
      const q = u16();
      r = q & 0x3fff;
      c = d[p++];
      rr = (q >> 15) & 1;
      cr = (q >> 14) & 1;
    } else {
      r = u16();
      c = u16();
    }
    if (!old) {
      rr = (c >> 15) & 1;
      cr = (c >> 14) & 1;
      c &= 0x3fff;
      if (!b12) c &= 255;
    }
    return [r, c, rr, cr, rel];
  };
  const wrap = ([r, c, rr, cr, rel]) => {
    const R = b12 ? 1048576 : old ? 16384 : 65536,
      C = b12 ? 16384 : 256;
    if (rel) {
      if (rr) r = (r + cell[0]) % R;
      if (cr) c = (c + cell[1]) % C;
    }
    return (cr ? '' : '$') + colName(c) + (rr ? '' : '$') + (r + 1);
  };
  const area = rel => {
    let a, z;
    if (old) {
      const r1 = u16(),
        r2 = u16(),
        c1 = d[p++],
        c2 = d[p++];
      a = [r1 & 0x3fff, c1, (r1 >> 15) & 1, (r1 >> 14) & 1, rel];
      z = [r2 & 0x3fff, c2, (r2 >> 15) & 1, (r2 >> 14) & 1, rel];
    } else {
      const r1 = b12 ? u32() : u16(),
        r2 = b12 ? u32() : u16(),
        c1 = u16(),
        c2 = u16(),
        m = b12 ? 0x3fff : 255;
      a = [r1, c1 & m, (c1 >> 15) & 1, (c1 >> 14) & 1, rel];
      z = [r2, c2 & m, (c2 >> 15) & 1, (c2 >> 14) & 1, rel];
    }
    const R = b12 ? 1048575 : old ? 16383 : 65535,
      C = b12 ? 16383 : 255;
    if (!rel && a[0] === 0 && z[0] === R) return (a[3] ? '' : '$') + colName(a[1]) + ':' + (z[3] ? '' : '$') + colName(z[1]);
    if (!rel && a[1] === 0 && z[1] === C) return (a[2] ? '' : '$') + (a[0] + 1) + ':' + (z[2] ? '' : '$') + (z[0] + 1);
    return wrap(a) + ':' + wrap(z);
  };
  const args = n => (n ? s.splice(-n).join(',') : '');
  while (p < d.length) {
    const t = d[p++],
      k = t < 0x20 ? t : (t & 0x1f) | 0x20;
    if (k in BIN && t < 0x12) {
      const b = s.pop(),
        a = s.pop();
      s.push(a + BIN[k] + b);
      continue;
    }
    switch (k) {
      case 0x01:
        p += b12 ? 4 : old ? 4 : 4;
        return null;
      case 0x02:
        p += 4;
        return null;
      case 0x12:
        s.push('+' + s.pop());
        break;
      case 0x13:
        s.push('-' + s.pop());
        break;
      case 0x14:
        s.push(s.pop() + '%');
        break;
      case 0x15:
        s.push(`(${s.pop()})`);
        break;
      case 0x16:
        s.push('');
        break;
      case 0x17: {
        let n, w;
        if (b12) {
          n = u16();
          w = true;
        } else {
          n = d[p++];
          w = old ? false : d[p++] & 1;
        }
        const e = p + (w ? n * 2 : n);
        s.push('"' + (w ? d.toString('utf16le', p, e) : text ? text(d.subarray(p, e)) : d.toString('latin1', p, e)).replace(/"/g, '""') + '"');
        p = e;
        break;
      }
      case 0x18: {
        const e = d[p++];
        if (e === 0x19) {
          p += 12;
        } else p += 4;
        s.push('#REF!');
        break;
      }
      case 0x19: {
        const f = d[p++],
          w = u16();
        if (f & 4) p += (w + 1) * 2;
        else if (f & 16) s.push(`SUM(${s.pop()})`);
        break;
      }
      case 0x1c:
        s.push(ERR[d[p++]] ?? '#ERR');
        break;
      case 0x1d:
        s.push(d[p++] ? 'TRUE' : 'FALSE');
        break;
      case 0x1e:
        s.push(String(u16()));
        break;
      case 0x1f:
        s.push(String(d.readDoubleLE(p)));
        p += 8;
        break;
      case 0x20: {
        p += b12 ? 14 : 7;
        const o = [];
        if (extra) {
          let C, R;
          if (b12) {
            C = extra.readUInt32LE(x + 4);
            R = extra.readUInt32LE(x);
            [C, R] = [extra.readUInt32LE(x), extra.readUInt32LE(x + 4)];
            x += 8;
          } else {
            C = extra[x] + (old ? 0 : 1) || 256;
            R = extra.readUInt16LE(x + 1) + (old ? 0 : 1);
            x += 3;
          }
          for (let r = 0; r < R; r++) {
            const q = [];
            for (let c = 0; c < C && x < extra.length; c++) {
              const ty = extra[x++];
              if (ty === 1 || (b12 && ty === 0)) {
                q.push(String(extra.readDoubleLE(x)));
                x += 8;
              } else if (ty === 2 || (b12 && ty === 1)) {
                let n, w;
                if (b12 || !old) {
                  n = extra.readUInt16LE(x);
                  x += 2;
                  w = b12 ? 1 : extra[x++] & 1;
                } else {
                  n = extra[x++];
                  w = 0;
                }
                q.push('"' + extra.toString(w ? 'utf16le' : 'latin1', x, (x += w ? n * 2 : n)) + '"');
              } else if (ty === 4) {
                q.push(extra[x] ? 'TRUE' : 'FALSE');
                x += b12 ? 1 : 8;
              } else if (ty === 16) {
                q.push(ERR[extra[x]] ?? '#ERR');
                x += b12 ? 4 : 8;
              } else {
                q.push('');
                x += 8;
              }
            }
            o.push(q.join(','));
          }
        }
        s.push(`{${o.join(';')}}`);
        break;
      }
      case 0x21: {
        const i = u16();
        s.push(`${FN[i] ?? 'FUNC' + i}(${args(ARGC[i] ?? 0)})`);
        break;
      }
      case 0x22: {
        const n = d[p++] & 127,
          i = u16() & 0x7fff;
        if (i === 255) {
          const a = s.splice(-n);
          s.push(`${(a.shift() ?? '').replace(/^_xlfn\.(_xlws\.)?/, '')}(${a.join(',')})`);
        } else s.push(`${FN[i] ?? 'FUNC' + i}(${args(n)})`);
        break;
      }
      case 0x23: {
        const i = b12 ? u32() : u16();
        if (!b12) p += old ? 12 : 2;
        s.push(names[i - 1] ?? '#NAME?');
        break;
      }
      case 0x24:
        s.push(wrap(ref(false)));
        break;
      case 0x25:
        s.push(area(false));
        break;
      case 0x26:
      case 0x27:
      case 0x28:
        p += 6;
        if (k === 0x26) {
          /* the parts follow as ordinary tokens */
        }
        break;
      case 0x29:
        p += 2;
        break;
      case 0x2a:
        p += b12 ? 6 : old ? 3 : 4;
        s.push('#REF!');
        break;
      case 0x2b:
        p += b12 ? 12 : old ? 6 : 8;
        s.push('#REF!');
        break;
      case 0x2c: {
        if (b12 || old) s.push(wrap(ref(true)));
        else {
          const r = u16(),
            c = u16(),
            rr = (c >> 15) & 1,
            cr = (c >> 14) & 1;
          s.push(wrap([r, c & 255, rr, cr, true]));
        }
        break;
      }
      case 0x2d:
        s.push(area(true));
        break;
      case 0x39: {
        if (old) {
          const i = d.readInt16LE(p);
          p += 10;
          const n = u16();
          p += 12;
          s.push(nameX(i, n));
        } else {
          const i = u16(),
            n = b12 ? u32() : u32();
          s.push(nameX(i, n));
        }
        break;
      }
      case 0x3a:
      case 0x3b:
      case 0x3c:
      case 0x3d: {
        let sh;
        if (old) {
          const i = d.readInt16LE(p);
          p += 10;
          const a = d.readInt16LE(p),
            z = d.readInt16LE(p + 2);
          p += 4;
          sh = sheetOf(i, a, z);
        } else sh = sheetOf(u16());
        let r;
        if (k === 0x3a) r = wrap(ref(false));
        else if (k === 0x3b) r = area(false);
        else {
          p += k === 0x3c ? (b12 ? 6 : old ? 3 : 4) : b12 ? 12 : old ? 6 : 8;
          r = '#REF!';
        }
        s.push(sh === null ? '#REF!' : sh ? sh + '!' + r : r);
        break;
      }
      default:
        throw new Error('token ' + t.toString(16));
    }
  }
  return s.join('');
}
