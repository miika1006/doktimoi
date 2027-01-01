/** Excel (.xlsx) to cells: value, shown text, formula and number format. */
import { zip } from '../text/zip.mjs';
import { parse } from '../text/xml.mjs';
import { format, BUILTIN } from './number-format.mjs';
const kids = (e, n) => (e ? e.childNodes.filter(c => c.nodeType === 1 && (!n || c.localName === n)) : []);
const kid = (e, n) => kids(e, n)[0];
const un = s => s.replace(/_x([\da-fA-F]{4})_/g, (m, h) => String.fromCharCode(parseInt(h, 16)));
export const colName = c => {
  let s = '';
  for (c++; c; c = ((c - 1) / 26) | 0) s = String.fromCharCode(65 + ((c - 1) % 26)) + s;
  return s;
};
export const colNum = s => {
  let n = 0;
  for (const c of s) n = n * 26 + c.charCodeAt(0) - 64;
  return n - 1;
};
const rich = e => {
  let s = '';
  for (const c of kids(e)) {
    if (c.localName === 't') s += c.textContent;
    else if (c.localName === 'r') for (const t of kids(c, 't')) s += t.textContent;
  }
  return un(s);
};
/** Moves the relative references of a shared formula. */
export function shift(f, dr, dc) {
  return f.replace(
    /"(?:[^"]|"")*"|'(?:[^']|'')*'!?|(?<![\w.$])(\$?)([A-Z]{1,3})(\$?)([1-9]\d{0,6})(?![\w.(])|(?<![\w.$])(\$?)([A-Z]{1,3}):(\$?)([A-Z]{1,3})(?![\w.(])|(?<![\w.$:])(\$?)([1-9]\d{0,6}):(\$?)([1-9]\d{0,6})(?![\w.(])/g,
    (m, a, c, b, r, a1, c1, a2, c2, b1, r1, b2, r2) =>
      c
        ? a + (a ? c : colName((((colNum(c) + dc) % 16384) + 16384) % 16384)) + b + (b ? r : ((((Number(r) - 1 + dr) % 1048576) + 1048576) % 1048576) + 1)
        : c1
          ? a1 + (a1 ? c1 : colName(colNum(c1) + dc)) + ':' + a2 + (a2 ? c2 : colName(colNum(c2) + dc))
          : r1
            ? b1 + (b1 ? r1 : Number(r1) + dr) + ':' + b2 + (b2 ? r2 : Number(r2) + dr)
            : m,
  );
}
export function read(buffer) {
  const z = zip(buffer),
    xml = p => {
      const k = z.names.find(n => n.toLowerCase() === p.toLowerCase());
      return k ? parse(z.read(k).toString('utf8')).documentElement : null;
    };
  const rels = p => {
    const i = p.lastIndexOf('/'),
      r = xml(`${p.slice(0, i + 1)}_rels/${p.slice(i + 1)}.rels`);
    return new Map(
      kids(r).map(e => {
        let t = e.getAttribute('Target') ?? '';
        if (t[0] === '/') t = t.slice(1);
        else {
          const q = p
            .slice(0, i + 1)
            .split('/')
            .slice(0, -1);
          for (const s of t.split('/'))
            if (s === '..') q.pop();
            else if (s !== '.') q.push(s);
          t = q.join('/');
        }
        return [e.getAttribute('Id'), { type: (e.getAttribute('Type') ?? '').split('/').pop(), target: t }];
      }),
    );
  };
  const main = [...rels('').values()].find(r => r.type === 'officeDocument')?.target ?? 'xl/workbook.xml';
  const wb = xml(main),
    wr = rels(main),
    by = t => [...wr.values()].find(r => r.type === t)?.target;
  const d1904 = /^(1|true)$/.test(kid(wb, 'workbookPr')?.getAttribute('date1904') ?? '');
  const sst = by('sharedStrings') ? kids(xml(by('sharedStrings')), 'si').map(rich) : [];
  const st = by('styles') ? xml(by('styles')) : null,
    nf = new Map(kids(kid(st, 'numFmts')).map(e => [Number(e.getAttribute('numFmtId')), e.getAttribute('formatCode')]));
  const xf = kids(kid(st, 'cellXfs')).map(e => {
    const id = Number(e.getAttribute('numFmtId') ?? 0);
    return nf.get(id) ?? BUILTIN[id] ?? 'General';
  });
  const sheets = [];
  for (const s of kids(kid(wb, 'sheets'))) {
    const rid = s.attributes.find(a => a.localName === 'id' && a.prefix)?.value,
      r = wr.get(rid);
    const out = { name: s.getAttribute('name'), hidden: (s.getAttribute('state') ?? 'visible') !== 'visible', cells: new Map(), merges: [], notes: [] };
    sheets.push(out);
    if (r?.type !== 'worksheet') continue;
    const key = z.names.find(n => n.toLowerCase() === r.target.toLowerCase());
    if (!key) continue;
    const root = parse(z.read(key).toString('utf8')).documentElement;
    const shared = new Map();
    let rn = 0;
    for (const row of kids(kid(root, 'sheetData'), 'row')) {
      rn = Number(row.getAttribute('r') ?? rn + 1);
      let cn = -1;
      for (const c of kids(row, 'c')) {
        const ref = c.getAttribute('r');
        cn = ref ? colNum(ref.replace(/\d+/g, '')) : cn + 1;
        const a = colName(cn) + rn,
          t = c.getAttribute('t') ?? 'n',
          z0 = xf[Number(c.getAttribute('s') ?? 0)] ?? 'General';
        const fe = kid(c, 'f'),
          ve = kid(c, 'v');
        let v, f, w;
        const raw = ve?.textContent;
        if (t === 's') v = raw === undefined || raw === '' ? undefined : sst[Number(raw)];
        else if (t === 'inlineStr') v = rich(kid(c, 'is'));
        else if (t === 'str') v = raw === undefined ? undefined : un(raw);
        else if (t === 'b') v = raw === undefined ? undefined : raw.trim() === '1' || raw.trim() === 'true';
        else if (t === 'e') {
          v = raw;
          w = raw;
        } else if (t === 'd') v = raw;
        else v = raw === undefined || raw.trim() === '' ? undefined : Number(raw);
        if (fe) {
          const k = fe.getAttribute('si'),
            txt = fe.textContent;
          if (fe.getAttribute('t') === 'shared' && k !== null) {
            if (txt) {
              shared.set(k, [txt, rn, cn]);
              f = txt;
            } else if (shared.has(k)) {
              const [x, r0, c0] = shared.get(k);
              f = shift(x, rn - r0, cn - c0);
            }
          } else f = txt || undefined;
          if (f) f = f.replace(/\b_xlfn\.(_xlws\.)?/g, '');
        }
        if (v === undefined && f === undefined) continue;
        out.cells.set(a, { v, w: w ?? (v === undefined ? undefined : t === 'd' ? v : format(z0, v, d1904)), z: z0, f, t });
      }
    }
    for (const m of kids(kid(root, 'mergeCells'))) out.merges.push(m.getAttribute('ref'));
    for (const q of rels(key).values())
      if (q.type === 'comments') {
        const x = xml(q.target);
        for (const c of kids(kid(x, 'commentList'))) out.notes.push([c.getAttribute('ref'), rich(kid(c, 'text'))]);
      }
  }
  return { sheets, d1904 };
}
