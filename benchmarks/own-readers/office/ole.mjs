/** The container of old Office files (OLE2): its streams by name. */
export function ole(b) {
  if (b.length < 512 || b.readUInt32LE(0) !== 0xe011cfd0) return null;
  const u = p => (p + 4 <= b.length ? b.readUInt32LE(p) : 0xfffffffe),
    size = 1 << b.readUInt16LE(30),
    mini = 1 << b.readUInt16LE(32),
    at = s => (s + 1) * size,
    per = size >> 2;
  const fat = [];
  const sect = [];
  for (let i = 0; i < 109; i++) sect.push(u(76 + i * 4));
  let d = u(68);
  for (let n = 0; d < 0xfffffffa && n < 10000; n++) {
    for (let i = 0; i < per - 1; i++) sect.push(u(at(d) + i * 4));
    d = u(at(d) + size - 4);
  }
  for (const s of sect) if (s < 0xfffffffa) for (let i = 0; i < per; i++) fat.push(u(at(s) + i * 4));
  const chain = (s, table, limit = Infinity) => {
    const o = [];
    const seen = new Set();
    while (s < 0xfffffffa && !seen.has(s) && o.length < limit) {
      seen.add(s);
      o.push(s);
      s = table[s] ?? 0xfffffffe;
    }
    return o;
  };
  const big = (s, len = Infinity) => Buffer.concat(chain(s, fat, Math.ceil(len / size)).map(x => b.subarray(at(x), at(x) + size))).subarray(0, len);
  const dir = big(u(48)),
    small = [];
  for (const s of chain(u(60), fat)) for (let i = 0; i < per; i++) small.push(u(at(s) + i * 4));
  const ent = [];
  for (let p = 0; p + 128 <= dir.length; p += 128) {
    const n = dir.readUInt16LE(p + 64);
    ent.push({
      name: dir.toString('utf16le', p, p + Math.max(0, n - 2)),
      type: dir[p + 66],
      left: dir.readUInt32LE(p + 68),
      right: dir.readUInt32LE(p + 72),
      child: dir.readUInt32LE(p + 76),
      start: dir.readUInt32LE(p + 116),
      size: dir.readUInt32LE(p + 120),
    });
  }
  const root = ent[0],
    ms = root ? big(root.start, root.size) : Buffer.alloc(0);
  const out = new Map();
  const data = e =>
    e.size < u(56)
      ? Buffer.concat(chain(e.start, small, Math.ceil(e.size / mini)).map(x => ms.subarray(x * mini, (x + 1) * mini))).subarray(0, e.size)
      : big(e.start, e.size);
  const walk = (i, path, seen) => {
    if (i >= ent.length || seen.has(i)) return;
    seen.add(i);
    const e = ent[i];
    walk(e.left, path, seen);
    if (e.type === 2) {
      if (!out.has(path + e.name))
        out.set(path + e.name, {
          get data() {
            return data(e);
          },
          size: e.size,
        });
    } else if (e.type === 1) walk(e.child, path + e.name + '/', seen);
    walk(e.right, path, seen);
  };
  if (root) walk(root.child, '', new Set([0]));
  return out;
}
