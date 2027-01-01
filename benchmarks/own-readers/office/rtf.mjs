/** Rich text (.rtf) to paragraphs and table rows. */
const CP = {
  0: 1252,
  1: null,
  77: 'macintosh',
  128: 'shift_jis',
  129: 'euc-kr',
  134: 'gbk',
  136: 'big5',
  161: 1253,
  162: 1254,
  163: 1258,
  177: 1255,
  178: 1256,
  186: 1257,
  204: 1251,
  222: 'windows-874',
  238: 1250,
};
const decs = new Map();
const decoder = c => {
  if (!decs.has(c)) {
    let d;
    try {
      d = new TextDecoder(
        typeof c === 'string'
          ? c
          : c === 10000
            ? 'macintosh'
            : c === 65001
              ? 'utf-8'
              : c === 932
                ? 'shift_jis'
                : c === 936
                  ? 'gbk'
                  : c === 949
                    ? 'euc-kr'
                    : c === 950
                      ? 'big5'
                      : 'windows-' + c,
      );
    } catch {
      d = new TextDecoder('windows-1252');
    }
    decs.set(c, d);
  }
  return decs.get(c);
};
const SKIP = new Set(
  'fonttbl colortbl stylesheet info pict object filetbl listtable listoverridetable revtbl rsidtbl generator themedata colorschememapping latentstyles datastore xmlnstbl mmathPr wgrffmtfilter template fldinst pntext pntxta pntxtb bkmkstart bkmkend atnid atnauthor atnref atndate atrfstart atrfend shpinst panose falt leveltext levelnumbers listname do nonshppict objdata objclass passwordhash userprops docvar formfield ffname ffdeftext sp sn sv tc xe ftnsep ftnsepc aftnsep aftnsepc ftncn aftncn'.split(
    ' ',
  ),
);
const CHARS = {
  tab: '\t',
  line: '\n',
  emdash: '—',
  endash: '–',
  bullet: '•',
  lquote: '‘',
  rquote: '’',
  ldblquote: '“',
  rdblquote: '”',
  emspace: ' ',
  enspace: ' ',
  qmspace: ' ',
  '~': ' ',
  _: '-',
  '-': '',
  zwj: '',
  zwnj: '',
};
export function rtf(buffer) {
  const s = buffer.toString('latin1');
  if (!s.startsWith('{\\rtf')) throw new Error('not RTF');
  let p = 0,
    ansi = 1252;
  const fonts = new Map(),
    styles = new Map(),
    out = [];
  let g = { skip: false, dest: 'body', font: null, uc: 1, del: false, h: 0, tbl: false };
  const st = [];
  const B = { body: { t: '', row: [], cells: [] } };
  const buf = () => (B[g.dest] ??= { t: '', row: [], cells: [] });
  let bytes = [];
  const flush = () => {
    if (bytes.length) {
      const f = fonts.get(g.font);
      add(decoder(f ?? ansi).decode(Uint8Array.from(bytes)));
      bytes = [];
    }
  };
  const add = t => {
    if (!g.skip && !g.del) buf().t += t;
  };
  const para = () => {
    const b = buf(),
      t = b.t.trim();
    b.t = '';
    if (g.tbl) {
      if (t) b.cells.push(t);
    } else if (t) out.push({ h: g.h, text: t, dest: g.dest });
  };
  let star = false,
    skipN = 0;
  while (p < s.length) {
    const c = s[p];
    if (c === '{') {
      flush();
      st.push(g);
      g = { ...g };
      p++;
      star = false;
      continue;
    }
    if (c === '}') {
      flush();
      const was = g;
      g = st.pop() ?? g;
      if (was.dest !== g.dest && B[was.dest]?.t.trim()) {
        const k = g;
        g = { ...was, tbl: false };
        para();
        g = k;
      }
      p++;
      continue;
    }
    if (c === '\\') {
      const n = s[p + 1];
      if (n === "'") {
        if (skipN > 0) skipN--;
        else if (!g.skip) bytes.push(parseInt(s.slice(p + 2, p + 4), 16) || 32);
        p += 4;
        continue;
      }
      if (/[a-zA-Z]/.test(n ?? '')) {
        let q = p + 1;
        while (/[a-zA-Z]/.test(s[q] ?? '')) q++;
        const w = s.slice(p + 1, q);
        let v = null;
        const a = q;
        if (s[q] === '-') q++;
        while (/\d/.test(s[q] ?? '')) q++;
        if (q > a && s.slice(a, q) !== '-') v = Number(s.slice(a, q));
        else q = a;
        if (s[q] === ' ') q++;
        p = q;
        if (w === 'u') {
          flush();
          add(String.fromCharCode(v < 0 ? v + 65536 : v));
          skipN = g.uc;
          while (skipN > 0 && p < s.length) {
            if (s[p] === '\\' && s[p + 1] === "'") {
              p += 4;
              skipN--;
            } else if (s[p] === '\\' || s[p] === '{' || s[p] === '}') {
              skipN = 0;
            } else if (s[p] === '\r' || s[p] === '\n') p++;
            else {
              p++;
              skipN--;
            }
          }
          skipN = 0;
          continue;
        }
        flush();
        if (w === 'bin') {
          p += v ?? 0;
          continue;
        }
        if (w === 'fonttbl') {
          const r = font(p);
          p = r;
          continue;
        }
        if (w === 'stylesheet') {
          p = sheet(p);
          continue;
        }
        if (star || SKIP.has(w)) {
          const known = /^(shptxt|footnote|annotation|listtext|pntext|nesttableprops|nestcell|nestrow)$/.test(w);
          star = false;
          if (!known) {
            g.skip = true;
            continue;
          }
        }
        if (w === 'nonesttables') {
          g.skip = true;
          continue;
        }
        switch (w) {
          case 'ansicpg':
            ansi = v || 1252;
            break;
          case 'mac':
            ansi = 10000;
            break;
          case 'uc':
            g.uc = v;
            break;
          case 'f':
            g.font = v;
            break;
          case 'plain':
            g.font = null;
            g.del = false;
            break;
          case 'deleted':
            g.del = v !== 0;
            break;
          case 'pard':
            g.h = 0;
            g.tbl = false;
            break;
          case 'intbl':
            g.tbl = true;
            break;
          case 'outlinelevel':
            if (v < 9) g.h = v + 1;
            break;
          case 's':
            g.h = styles.get(v) ?? 0;
            break;
          case 'par':
          case 'sect':
          case 'page':
            para();
            break;
          case 'cell':
          case 'nestcell': {
            const b = buf();
            b.cells.push(b.t.trim());
            b.t = '';
            b.row.push(b.cells.filter(Boolean).join(' '));
            b.cells = [];
            break;
          }
          case 'row':
          case 'nestrow': {
            const b = buf();
            if (b.row.length) out.push({ row: b.row, dest: g.dest });
            b.row = [];
            break;
          }
          case 'footnote':
          case 'annotation':
          case 'header':
          case 'footer':
          case 'headerl':
          case 'headerr':
          case 'headerf':
          case 'footerl':
          case 'footerr':
          case 'footerf':
          case 'shptxt':
            g.dest = w + p;
            g.skip = false;
            g.tbl = false;
            g.h = 0;
            break;
          default:
            if (Object.hasOwn(CHARS, w)) add(CHARS[w]);
        }
        continue;
      }
      if (n === '*') {
        star = true;
        p += 2;
        continue;
      }
      if (n === '\n' || n === '\r') {
        flush();
        para();
        p += 2;
        continue;
      }
      flush();
      if (Object.hasOwn(CHARS, n ?? '')) add(CHARS[n]);
      else if (n === '\\' || n === '{' || n === '}') add(n);
      p += 2;
      continue;
    }
    if (c === '\r' || c === '\n') {
      p++;
      continue;
    }
    if (!g.skip) {
      if (bytes.length) bytes.push(c.charCodeAt(0));
      else {
        let q = p;
        while (q < s.length && !'\\{}\r\n'.includes(s[q])) q++;
        const part = s.slice(p, q);
        if (/[\x80-\xff]/.test(part)) for (const x of part) bytes.push(x.charCodeAt(0));
        else add(part);
        p = q;
        continue;
      }
    }
    p++;
  }
  flush();
  para();
  function group(q) {
    let d = 1,
      a = q;
    while (q < s.length && d) {
      const c = s[q];
      if (c === '\\') q++;
      else if (c === '{') d++;
      else if (c === '}') d--;
      q++;
    }
    return [s.slice(a, q - 1), q - 1];
  }
  function font(q) {
    const [t, e] = group(q);
    for (const m of t.matchAll(/\\f(\d+)(?:(?!\\f\d).)*?\\fcharset(\d+)/gs)) {
      const c = CP[m[2]];
      if (c !== undefined) fonts.set(Number(m[1]), c);
    }
    return e;
  }
  function sheet(q) {
    const [t, e] = group(q);
    for (const m of t.matchAll(/\{(?:\\\*)?\\s(\d+)((?:[^{}]|\{[^{}]*\})*)\}/g)) {
      const o = /\\outlinelevel(\d)/.exec(m[2]),
        nm = m[2]
          .replace(/\{[^{}]*\}|\\[a-z]+-?\d* ?/gi, '')
          .replace(/;$/, '')
          .trim(),
        k = /^(?:heading|otsikko|rubrik|überschrift) ?(\d)$/i.exec(nm);
      if (k) styles.set(Number(m[1]), Number(k[1]));
      else if (o && Number(o[1]) < 9) styles.set(Number(m[1]), Number(o[1]) + 1);
    }
    return e;
  }
  return out;
}
