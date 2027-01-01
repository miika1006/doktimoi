/** Tables and headings of tagged PDFs, read from the tags and not guessed from places. */
import { CORPORA } from '../paths.mjs';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { Doc, readPage, Stream } from './pdf.mjs';
const B = CORPORA;
export function structure(d) {
  const cat = d.get(d.trailer?.get('Root') ?? d.root) ?? d.catalog,
    st = d.get(cat?.get('StructTreeRoot'));
  if (!st) return null;
  const roles = d.get(st.get('RoleMap')),
    pages = d.pages(),
    byNum = new Map(pages.map((p, i) => [p.ref?.num ?? p.num ?? p.dict?.num, i]));
  const text = new Map();
  const pageText = i => {
    if (!text.has(i)) {
      const m = new Map();
      try {
        for (const t of readPage(d, pages[i]).items) if (t.mcid !== undefined) m.set(t.mcid, (m.has(t.mcid) ? m.get(t.mcid) + ' ' : '') + t.str);
      } catch {
        /* unreadable page */
      }
      text.set(i, m);
    }
    return text.get(i);
  };
  const role = x => {
    let s = d.get(x.get('S'))?.name;
    for (let i = 0; i < 4 && roles?.get?.(s); i++) {
      const q = d.get(roles.get(s))?.name;
      if (!q || q === s) break;
      s = q;
    }
    return s;
  };
  const seen = new Set();
  const pg = r => (r && 'num' in r ? byNum.get(r.num) : undefined);
  const walk = (x, page, depth) => {
    if (depth > 80) return null;
    if (typeof x === 'number') return { mc: [page, x] };
    if (x && typeof x === 'object' && 'num' in x) {
      if (seen.has(x.num)) return null;
      seen.add(x.num);
    }
    x = d.get(x);
    if (typeof x === 'number') return { mc: [page, x] };
    if (!(x instanceof Map)) return null;
    const p = pg(x.get('Pg')) ?? page;
    if (d.get(x.get('Type'))?.name === 'MCR') return { mc: [p, d.get(x.get('MCID'))] };
    if (d.get(x.get('Type'))?.name === 'OBJR') return null;
    const k = d.get(x.get('K'));
    const a = []
      .concat(d.get(x.get('A')) ?? [])
      .map(q => d.get(q))
      .filter(q => q instanceof Map);
    const at = n => a.map(q => d.get(q.get(n))).find(q => q !== undefined);
    const alt = d.get(x.get('ActualText')) ?? null;
    return {
      s: role(x),
      span: [at('RowSpan') ?? 1, at('ColSpan') ?? 1],
      kids: []
        .concat(Array.isArray(k) ? k : (x.get('K') ?? []))
        .map(q => walk(q, p, depth + 1))
        .filter(Boolean),
    };
  };
  const tree = []
    .concat(d.get(st.get('K')) ?? [])
    .map(q => walk(q, undefined, 0))
    .filter(Boolean);
  const str = n =>
    n.mc
      ? (pageText(n.mc[0] ?? 0)?.get(n.mc[1]) ?? '')
      : n.kids
          .map(str)
          .filter(Boolean)
          .join(n.s === 'Span' ? '' : ' ');
  return { tree, str, pages: text, all: () => pages.map((_, i) => pageText(i)) };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const files = fs
    .readdirSync(B, { recursive: true })
    .filter(f => /\.pdf$/i.test(f))
    .sort();
  let tables = 0,
    rows = 0,
    cells = 0,
    empty = 0,
    heads = 0,
    docs = 0;
  const show = [];
  for (const f of files) {
    let d, s;
    try {
      d = new Doc(fs.readFileSync(B + f));
      s = structure(d);
    } catch (e) {
      console.log('fails', f.slice(-40), e.message);
      continue;
    }
    if (!s) continue;
    docs++;
    const walk = n => {
      if (n.s === 'Table') {
        const r = [];
        const tr = q => {
          if (q.s === 'TR') r.push(q.kids.filter(c => c.s === 'TD' || c.s === 'TH').map(c => [c.s, s.str(c).replace(/\s+/g, ' ').trim(), c.span]));
          else for (const k of q.kids ?? []) tr(k);
        };
        tr(n);
        const real = r.filter(q => q.length);
        if (real.length) {
          tables++;
          rows += real.length;
          for (const q of real)
            for (const c of q) {
              cells++;
              if (!c[1]) empty++;
            }
          if (real.length > 3 && real[0].length > 2) show.push([f, real]);
        }
      } else {
        if (/^H\d?$/.test(n.s ?? '') && s.str(n).trim()) heads++;
        for (const k of n.kids ?? []) walk(k);
      }
    };
    for (const n of s.tree) walk(n);
  }
  console.log({ docs, tables, rows, cells, empty, headingsWithText: heads });
  for (const [f, r] of [show[3], show[Math.floor(show.length / 2)], show.at(-4)].filter(Boolean)) {
    console.log('\n' + f.slice(-70));
    for (const q of r.slice(0, 5))
      console.log(
        '  ' +
          q
            .map(c => (c[0] === 'TH' ? '*' : '') + c[1].slice(0, 26) + (c[2][0] * c[2][1] > 1 ? `(${c[2]})` : ''))
            .join(' | ')
            .slice(0, 230),
      );
  }
}
