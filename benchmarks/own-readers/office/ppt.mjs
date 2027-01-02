/** Old PowerPoint (.ppt) to the texts and notes of each slide. */
import { ole } from './ole.mjs';
export function ppt(buffer) {
  const files = ole(buffer),
    // A file saved for PowerPoint 95 and 97 at once keeps the newer part in a folder of its own.
    part = name => (files?.get(`PP97_DUALSTORAGE/${name}`) ?? files?.get(name))?.data,
    b = part('PowerPoint Document'),
    cu = part('Current User');
  if (!b) throw new Error('no presentation');
  const rec = p =>
    p + 8 <= b.length ? { ver: b[p] & 15, inst: b.readUInt16LE(p) >> 4, type: b.readUInt16LE(p + 2), len: b.readUInt32LE(p + 4), at: p + 8 } : null;
  const kids = function* (r) {
    for (let p = r.at, e = Math.min(b.length, r.at + r.len); p + 8 <= e;) {
      const k = rec(p);
      yield k;
      p = k.at + k.len;
    }
  };
  const live = new Map();
  let doc = null;
  let e = cu && cu.length >= 20 ? cu.readUInt32LE(16) : 0;
  const seen = new Set();
  while (e && !seen.has(e) && rec(e)?.type === 4085) {
    seen.add(e);
    const r = rec(e),
      dir = b.readUInt32LE(r.at + 12),
      ref = b.readUInt32LE(r.at + 16);
    doc ??= ref;
    const d = rec(dir);
    if (d?.type === 6002)
      for (let p = d.at; p + 4 <= d.at + d.len;) {
        const v = b.readUInt32LE(p),
          id = v & 0xfffff,
          n = v >>> 20;
        p += 4;
        for (let i = 0; i < n; i++, p += 4) if (!live.has(id + i)) live.set(id + i, b.readUInt32LE(p));
      }
    e = b.readUInt32LE(r.at + 8);
  }
  const clean = s =>
    s
      .replace(/\r/g, '\n')
      .replace(/\x0b/g, '\n')
      .replace(/[\x00-\x08\x0e-\x1f]/g, '')
      .trim();
  const str = r => (r.type === 4000 ? b.toString('utf16le', r.at, r.at + r.len) : r.type === 4008 ? b.toString('latin1', r.at, r.at + r.len) : null);
  const D = live.get(doc) !== undefined ? rec(live.get(doc)) : null;
  if (D?.type !== 1000) throw new Error('no document');
  const lists = {};
  for (const k of kids(D))
    if (k.type === 4080) {
      const l = (lists[k.inst] = []);
      let cur = null,
        kind = 0;
      for (const x of kids(k)) {
        if (x.type === 1011) l.push((cur = { ref: b.readUInt32LE(x.at), id: b.readInt32LE(x.at + 12), texts: [] }));
        else if (x.type === 3999) {
          kind = b.readUInt32LE(x.at);
          cur?.texts.push({ kind, text: '' });
        } else if (str(x) !== null && cur?.texts.length) cur.texts.at(-1).text = str(x);
      }
    }
  const slide = (ref, outline) => {
    const out = [];
    const r = live.get(ref) !== undefined ? rec(live.get(ref)) : null;
    if (!r) return out;
    const walk = (k, depth) => {
      if (depth > 30) return;
      for (const x of kids(k)) {
        if (x.type === 0xf00d) {
          let kind = -1,
            cs;
          for (const y of kids(x)) {
            if (y.type === 3999) kind = b.readUInt32LE(y.at);
            else if (str(y) !== null) {
              const t = clean(str(y));
              if (t) out.push({ kind, text: t });
            } else if (y.type === 3998) {
              const o = outline?.texts[b.readUInt32LE(y.at)];
              if (o && clean(o.text)) out.push({ kind: o.kind, text: clean(o.text) });
            }
          }
        } else if (x.ver === 15 && x.type !== 1016) walk(x, depth + 1);
      }
    };
    walk(r, 0);
    return out;
  };
  const notes = new Map();
  for (const n of lists[2] ?? []) {
    const r = live.get(n.ref) !== undefined ? rec(live.get(n.ref)) : null;
    if (!r) continue;
    for (const k of kids(r)) if (k.type === 1009) notes.set(b.readInt32LE(k.at), slide(n.ref, n));
  }
  return (lists[0] ?? []).map(s => ({ texts: slide(s.ref, s), notes: (notes.get(s.id) ?? []).filter(x => x.kind === 2 || x.kind === -1 || x.kind === 4) }));
}
