/** ZIP archives through Node's zlib. */
import zlib from 'node:zlib';
export function zip(b) {
  let e = b.length - 22;
  while (e >= 0 && b.readUInt32LE(e) !== 0x06054b50) e--;
  if (e < 0) throw new Error('not a zip');
  let n = b.readUInt16LE(e + 10),
    p = b.readUInt32LE(e + 16);
  const m = new Map();
  for (let i = 0; i < n; i++) {
    const nl = b.readUInt16LE(p + 28),
      name = b.toString('utf8', p + 46, p + 46 + nl);
    m.set(name, { method: b.readUInt16LE(p + 10), size: b.readUInt32LE(p + 20), at: b.readUInt32LE(p + 42) });
    p += 46 + nl + b.readUInt16LE(p + 30) + b.readUInt16LE(p + 32);
  }
  return {
    names: [...m.keys()],
    read: k => {
      const x = m.get(k);
      if (!x) return null;
      const s = x.at + 30 + b.readUInt16LE(x.at + 26) + b.readUInt16LE(x.at + 28),
        d = b.subarray(s, s + x.size);
      return x.method ? zlib.inflateRawSync(d) : d;
    },
  };
}
