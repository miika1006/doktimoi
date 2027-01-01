/** The text Excel shows for a value and its number format. */
const NAMES = new Map();
const LCID = {
  0x40b: 'fi',
  0x41d: 'sv',
  0x409: 'en-US',
  0x809: 'en-GB',
  0x407: 'de',
  0x40c: 'fr',
  0xc0a: 'es',
  0x410: 'it',
  0x413: 'nl',
  0x406: 'da',
  0x414: 'nb',
  0x425: 'et',
  0x415: 'pl',
  0x419: 'ru',
  0x816: 'pt',
  0x416: 'pt-BR',
};
const name = (lang, kind, style, n) => {
  const key = lang + kind + style;
  if (!NAMES.has(key)) {
    const f = new Intl.DateTimeFormat(lang, { [kind]: style, timeZone: 'UTC' });
    NAMES.set(
      key,
      Array.from({ length: kind === 'month' ? 12 : 7 }, (_, i) => f.format(kind === 'month' ? Date.UTC(2023, i, 1) : Date.UTC(2023, 0, 1 + i))),
    );
  }
  return NAMES.get(key)[n];
};
export const BUILTIN = {
  0: 'General',
  1: '0',
  2: '0.00',
  3: '#,##0',
  4: '#,##0.00',
  5: '"$"#,##0_);\\("$"#,##0\\)',
  6: '"$"#,##0_);[Red]\\("$"#,##0\\)',
  7: '"$"#,##0.00_);\\("$"#,##0.00\\)',
  8: '"$"#,##0.00_);[Red]\\("$"#,##0.00\\)',
  9: '0%',
  10: '0.00%',
  11: '0.00E+00',
  12: '# ?/?',
  13: '# ??/??',
  14: 'm/d/yy',
  15: 'd-mmm-yy',
  16: 'd-mmm',
  17: 'mmm-yy',
  18: 'h:mm AM/PM',
  19: 'h:mm:ss AM/PM',
  20: 'h:mm',
  21: 'h:mm:ss',
  22: 'm/d/yy h:mm',
  37: '#,##0 ;(#,##0)',
  38: '#,##0 ;[Red](#,##0)',
  39: '#,##0.00 ;(#,##0.00)',
  40: '#,##0.00 ;[Red](#,##0.00)',
  41: '_(* #,##0_);_(* \\(#,##0\\);_(* "-"_);_(@_)',
  42: '_("$"* #,##0_);_("$"* \\(#,##0\\);_("$"* "-"_);_(@_)',
  43: '_(* #,##0.00_);_(* \\(#,##0.00\\);_(* "-"??_);_(@_)',
  44: '_("$"* #,##0.00_);_("$"* \\(#,##0.00\\);_("$"* "-"??_);_(@_)',
  45: 'mm:ss',
  46: '[h]:mm:ss',
  47: 'mmss.0',
  48: '##0.0E+0',
  49: '@',
};
const cache = new Map();
function parse(f) {
  if (cache.has(f)) return cache.get(f);
  const secs = [[]];
  secs[0].date = false;
  let s = secs[0],
    i = 0;
  const lit = v => {
    if (s.at(-1)?.t === 'lit') s.at(-1).v += v;
    else s.push({ t: 'lit', v });
  };
  while (i < f.length) {
    const c = f[i];
    if (c === ';') {
      s = [];
      s.date = false;
      secs.push(s);
      i++;
      continue;
    }
    if (c === '"') {
      const e = f.indexOf('"', i + 1);
      lit(f.slice(i + 1, e < 0 ? f.length : e));
      i = e < 0 ? f.length : e + 1;
      continue;
    }
    if (c === '\\') {
      lit(f[i + 1] ?? '');
      i += 2;
      continue;
    }
    if (c === '_') {
      lit(' ');
      i += 2;
      continue;
    }
    if (c === '*') {
      i += 2;
      continue;
    }
    if (c === '[') {
      const e = f.indexOf(']', i),
        b = f.slice(i + 1, e < 0 ? f.length : e);
      i = e < 0 ? f.length : e + 1;
      let m;
      if (/^(h+|m+|s+)$/i.test(b)) {
        s.push({ t: 'el', k: b[0].toLowerCase(), n: b.length });
        s.date = true;
      } else if ((m = /^(<=|>=|<>|<|>|=)\s*(-?[\d.]+(?:E[+-]?\d+)?)$/i.exec(b))) s.cond = [m[1], Number(m[2])];
      else if ((m = /^\$([^-]*)(?:-([\da-f]+))?/i.exec(b))) {
        if (m[1]) lit(m[1]);
        if (m[2]) s.lang = LCID[parseInt(m[2], 16) & 0xffff];
      }
      continue;
    }
    if (/^general/i.test(f.slice(i, i + 7))) {
      s.push({ t: 'gen' });
      i += 7;
      continue;
    }
    let m;
    if ((m = /^(?:AM\/PM|A\/P|上午\/下午)/i.exec(f.slice(i)))) {
      s.push({ t: 'ap', v: m[0] });
      s.date = s.half = true;
      i += m[0].length;
      continue;
    }
    if (/[ymdhsebg]/i.test(c) && !(c === 'E' && /[+-]/.test(f[i + 1] ?? ''))) {
      let j = i;
      while (f[j]?.toLowerCase() === c.toLowerCase()) j++;
      s.push({ t: 'd', k: c.toLowerCase(), n: j - i });
      s.date = true;
      i = j;
      continue;
    }
    if (c === 'E' || c === 'e') {
      s.push({ t: 'exp', plus: f[i + 1] === '+' });
      s.exp = true;
      i += 2;
      continue;
    }
    if (/[0#?]/.test(c)) {
      s.push({ t: 'dig', c });
      i++;
      continue;
    }
    if (c === '.') {
      s.push({ t: 'dot' });
      i++;
      continue;
    }
    if (c === ',') {
      s.push({ t: 'sep' });
      i++;
      continue;
    }
    if (c === '%') {
      s.push({ t: 'pct' });
      i++;
      continue;
    }
    if (c === '/') {
      s.push({ t: 'slash' });
      i++;
      continue;
    }
    if (c === '@') {
      s.push({ t: 'text' });
      i++;
      continue;
    }
    lit(c);
    i++;
  }
  for (const x of secs)
    if (x.date) {
      let last = null;
      for (let k = 0; k < x.length; k++) {
        const q = x[k];
        if (q.t === 'd' || q.t === 'el') {
          if (q.k === 'm' && q.t === 'd' && q.n < 3) {
            const nx = x.slice(k + 1).find(z => z.t === 'd' || z.t === 'el');
            if (last === 'h' || nx?.k === 's') q.k = 'M';
          }
          last = q.k;
        }
        if (q.t === 'dot' && last === 's') {
          let n = 0;
          while (x[k + 1 + n]?.t === 'dig') n++;
          if (n) {
            q.t = 'frac';
            q.n = n;
            x.splice(k + 1, n);
            x.sub = n;
          }
        }
      }
    }
  cache.set(f, secs);
  return secs;
}
export function general(v) {
  if (Number.isInteger(v) && Math.abs(v) < 1e11) return String(v);
  const e = v ? Math.floor(Math.log10(Math.abs(v))) : 0;
  let s;
  if (e < -4) {
    const t = v.toFixed(12).replace(/\.?0+$/, '');
    if (t.length <= (v < 0 ? 12 : 11) && Number(t) === v) return t;
  }
  if (e >= -4 && e <= 10) {
    s = e < 0 ? v.toFixed(9) : v.toPrecision(Math.min(15, Math.max(10, e + 1)));
    if (s.includes('e')) s = String(Number(s));
    return s.includes('.') ? s.replace(/\.?0+$/, '') : s;
  }
  s = v.toExponential(5);
  return s
    .replace(/\.?0+e/, 'e')
    .replace(/e([+-])(\d)$/, 'e$10$2')
    .toUpperCase();
}
/** Rounds the 15 significant digits a spreadsheet keeps, not the binary value. */
function fixed(v, n) {
  let [m, e] = v.toExponential(14).split('e');
  m = m.replace('.', '');
  e = Number(e);
  const keep = e + 1 + n;
  if (keep < 0) return n ? '0.' + '0'.repeat(n) : '0';
  let d = keep >= m.length ? m + '0'.repeat(keep - m.length) : m.slice(0, keep);
  if (keep < m.length && m[keep] >= '5') {
    d = d ? String(BigInt('1' + d) + 1n) : '1';
    d = d && keep ? (d[0] === '2' ? '1' + d.slice(1) : d.slice(1)) : d;
  }
  d = d.padStart(n + 1, '0');
  return n ? d.slice(0, -n) + '.' + d.slice(-n) : d;
}
function frac(x, D) {
  let a = 0,
    b = 1,
    c = 1,
    d = 0,
    z = x,
    n = [0, 1];
  for (let i = 0; i < 40; i++) {
    const q = Math.floor(z),
      h = q * c + a,
      k = q * d + b;
    if (k > D) {
      break;
    }
    n = [h, k];
    a = c;
    b = d;
    c = h;
    d = k;
    if (Math.abs(z - q) < 1e-10) break;
    z = 1 / (z - q);
  }
  return n;
}
function date(s, v, d1904) {
  if (v < 0 || v >= 2958466) return null;
  if (d1904) v += 1462;
  const unit = s.sub ? 10 ** s.sub : 1;
  let day = Math.floor(v),
    t = Math.round((v - day) * 86400 * unit) / unit;
  if (t >= 86400) {
    t = 0;
    day++;
  }
  const leap = day === 60 && !d1904,
    u = new Date(Date.UTC(1899, 11, day > 60 || d1904 ? 30 : 31) + (leap ? 59 : day) * 864e5);
  let Y = u.getUTCFullYear(),
    m = u.getUTCMonth(),
    d = u.getUTCDate(),
    w = day < 60 ? (day + 6) % 7 : u.getUTCDay();
  if (day === 0) {
    Y = 1900;
    m = 0;
    d = 0;
    w = 6;
  }
  if (leap) {
    m = 1;
    d = 29;
    w = 3;
  }
  const H = Math.floor(t / 3600),
    M = Math.floor(t / 60) % 60,
    S = Math.floor(t % 60),
    lang = s.lang ?? 'en-US',
    p = (x, n) => String(x).padStart(n, '0');
  let out = '';
  for (const q of s) {
    if (q.t === 'lit') out += q.v;
    else if (q.t === 'ap') out += /^a\/p$/i.test(q.v) ? (H < 12 ? q.v[0] : q.v[2]) : H < 12 ? 'AM' : 'PM';
    else if (q.t === 'el') out += p(q.k === 'h' ? day * 24 + H : q.k === 'm' ? (day * 24 + H) * 60 + M : Math.floor(day * 86400 + t), q.n);
    else if (q.t === 'frac') out += '.' + p(Math.round((t % 1) * 10 ** q.n) % 10 ** q.n, q.n);
    else if (q.t === 'd')
      out +=
        q.k === 'y' || q.k === 'e'
          ? q.k === 'e' || q.n > 2
            ? p(Y, 4)
            : p(Y % 100, 2)
          : q.k === 'b'
            ? p(Y + 543, 4)
            : q.k === 'm'
              ? q.n === 1
                ? m + 1
                : q.n === 2
                  ? p(m + 1, 2)
                  : q.n === 3
                    ? name(lang, 'month', 'short', m)
                    : q.n === 5
                      ? name(lang, 'month', 'narrow', m)
                      : name(lang, 'month', 'long', m)
              : q.k === 'd'
                ? q.n === 1
                  ? d
                  : q.n === 2
                    ? p(d, 2)
                    : name(lang, 'weekday', q.n === 3 ? 'short' : 'long', w)
                : q.k === 'h'
                  ? p(s.half ? ((H + 11) % 12) + 1 : H, Math.min(2, q.n))
                  : q.k === 'M'
                    ? p(M, Math.min(2, q.n))
                    : q.k === 's'
                      ? p(S, Math.min(2, q.n))
                      : '';
    else if (q.t === 'dot') out += '.';
    else if (q.t === 'sep') out += ',';
    else if (q.t === 'slash') out += '/';
    else if (q.t === 'dig') out += q.c === '0' ? '0' : '';
    else if (q.t === 'pct') out += '%';
  }
  return out;
}
function number(s, v) {
  let pct = 0,
    dot = -1,
    exp = -1,
    slash = -1;
  s.forEach((q, i) => {
    if (q.t === 'pct') pct++;
    if (q.t === 'dot' && dot < 0) dot = i;
    if (q.t === 'exp') exp = i;
    if (q.t === 'slash') slash = i;
  });
  const digs = s.map((q, i) => (q.t === 'dig' ? i : -1)).filter(i => i >= 0);
  v *= 100 ** pct;
  if (!digs.length)
    return s
      .map(q =>
        q.t === 'lit'
          ? q.v
          : q.t === 'gen'
            ? general(v)
            : q.t === 'pct'
              ? '%'
              : q.t === 'dot'
                ? '.'
                : q.t === 'sep'
                  ? ','
                  : q.t === 'text'
                    ? general(v)
                    : q.t === 'slash'
                      ? '/'
                      : '',
      )
      .join('');
  if (slash >= 0 && digs.some(i => i < slash)) {
    let a = slash - 1;
    while (a >= 0 && s[a].t === 'dig') a--;
    let b = slash + 1,
      den = '';
    while (b < s.length && (s[b].t === 'dig' || (s[b].t === 'lit' && /^\d+$/.test(s[b].v)))) {
      den += s[b].t === 'dig' ? s[b].c : s[b].v;
      b++;
    }
    const wn = slash - 1 - a,
      whole = digs.some(i => i <= a);
    let I = whole ? Math.floor(v) : 0,
      f = v - I,
      n,
      d;
    if (/^[1-9]\d*$/.test(den)) {
      d = Number(den);
      n = Math.round(f * d);
    } else [n, d] = frac(f, 10 ** den.length - 1);
    if (whole && n === d) {
      I++;
      n = 0;
    }
    const pre = s.slice(0, a + 1),
      zero = whole && n === 0;
    const head = pre.map(q => (q.t === 'lit' ? q.v : '')).join('');
    const W = whole ? (I || zero ? String(I) : '') : '';
    const body = zero ? ' '.repeat(wn + 1 + den.length) : String(n).padStart(wn, ' ') + '/' + String(d).padEnd(den.length, ' ');
    return (
      (whole ? W + (head || ' ') : head) +
      body +
      s
        .slice(b)
        .map(q => (q.t === 'lit' ? q.v : q.t === 'pct' ? '%' : ''))
        .join('')
    );
  }
  const last = exp >= 0 ? exp : s.length,
    intEnd = dot >= 0 ? dot : last,
    ints = digs.filter(i => i < intEnd),
    decs = dot >= 0 ? digs.filter(i => i > dot && i < last) : [];
  let group = false;
  const main = digs.filter(i => i < last),
    tailAt = main.at(-1) ?? -1;
  for (let i = 0; i < last; i++)
    if (s[i].t === 'sep') {
      if (i > tailAt) v /= 1000;
      else if (ints.length && i > ints[0] && i < ints.at(-1)) group = true;
      else if (i > (ints.at(-1) ?? 1e9) && i < intEnd) v /= 1000;
    }
  let E = 0;
  if (exp >= 0) {
    if (v) {
      E = Math.floor(Math.log10(v) + 1e-12);
      const n = ints.length;
      E = n > 1 ? Math.floor(E / n) * n : E;
      if (Number(fixed(v / 10 ** E, decs.length)) >= 10 ** Math.max(1, n)) E += Math.max(1, n);
      v /= 10 ** E;
    }
  }
  let [a, b = ''] = fixed(v, decs.length).split('.');
  if (a === '0') a = '';
  const need = ints.findIndex(i => s[i].c === '0'),
    min = need < 0 ? 0 : ints.length - need;
  const cell = new Map();
  const pad = a.padStart(ints.length, '\0');
  ints.forEach((i, k) => {
    const at = ints.length - 1 - k;
    let t = k === 0 ? pad.slice(0, pad.length - at) : pad[pad.length - 1 - at];
    let o = '';
    [...t].forEach((ch, z) => {
      const pos = t.length - 1 - z + at;
      if (ch === '\0') ch = pos < min ? '0' : s[i].c === '?' ? ' ' : '';
      o += ch;
      if (group && pos && pos % 3 === 0 && /\d/.test(ch)) o += ',';
      else if (group && pos && pos % 3 === 0 && ch === ' ') o += ' ';
    });
    cell.set(i, o);
  });
  let keep = b.length;
  while (keep > 0 && b[keep - 1] === '0' && s[decs[keep - 1]].c !== '0') keep--;
  decs.forEach((i, k) => cell.set(i, k < keep ? b[k] : s[i].c === '?' ? ' ' : ''));
  if (!ints.length && a) cell.set(-1, a);
  let out = '';
  for (let i = 0; i < last; i++) {
    const q = s[i];
    if (q.t === 'dig') out += cell.get(i);
    else if (q.t === 'dot') out += (i === dot ? (cell.get(-1) ?? '') : '') + '.';
    else if (q.t === 'lit') out += q.v;
    else if (q.t === 'pct') out += '%';
    else if (q.t === 'slash') out += '/';
  }
  if (exp >= 0) {
    const ed = digs.filter(i => i > exp);
    out +=
      'E' +
      (E < 0 ? '-' : s[exp].plus ? '+' : '') +
      String(Math.abs(E)).padStart(ed.filter(i => s[i].c === '0').length, '0') +
      s
        .slice(exp + 1)
        .map(q => (q.t === 'lit' ? q.v : ''))
        .join('');
  }
  return out;
}
/** The text shown for a number, text or truth value in this format. */
export function format(f, v, d1904) {
  if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
  const secs = parse(f || 'General');
  if (typeof v === 'string') {
    const t = secs.length > 3 ? secs[3] : secs.find(s => s.some(q => q.t === 'text'));
    if (!t) return v;
    return t.map(q => (q.t === 'text' ? v : q.t === 'lit' ? q.v : '')).join('');
  }
  const num = secs.length > 3 ? secs.slice(0, 3) : secs;
  let s,
    neg = v < 0;
  if (num.some(x => x.cond)) {
    const ok = (c, x) =>
      c[0] === '<' ? x < c[1] : c[0] === '>' ? x > c[1] : c[0] === '<=' ? x <= c[1] : c[0] === '>=' ? x >= c[1] : c[0] === '=' ? x === c[1] : x !== c[1];
    const k = num.findIndex((x, i) => (x.cond ? ok(x.cond, v) : i === 1 && num[0].cond && num.length > 2 ? v < 0 : true));
    s = num[k] ?? num.at(-1);
    if (s.cond && k === 1 && neg && /^</.test(s.cond[0]) && s.cond[1] <= 0) neg = false;
  } else if (num.length === 1) s = num[0];
  else if (num.length === 2) {
    s = v < 0 ? num[1] : num[0];
    if (v < 0) neg = false;
  } else {
    s = v > 0 ? num[0] : v < 0 ? num[1] : num[2];
    neg = false;
  }
  if (!s.length) return num.length === 1 && !f ? general(v) : '';
  if (s.date) return date(s, v, d1904) ?? '#######';
  if (s.length === 1 && s[0].t === 'gen') return general(neg ? v : Math.abs(v));
  if (s.length === 1 && s[0].t === 'text') return general(v);
  const t = number(s, Math.abs(v));
  return neg ? '-' + t : t;
}
