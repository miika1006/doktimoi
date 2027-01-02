/** Reads an ONNX model file. */
import fs from 'node:fs';
function reader(b) {
  let p = 0;
  const varint = () => {
    let r = 0,
      m = 1,
      x;
    const at = p;
    do {
      x = b[p++];
      r += (x & 127) * m;
      m *= 128;
    } while (x & 128);
    if (p - at > 7) {
      let q = 0n;
      for (let i = at; i < p; i++) q |= BigInt(b[i] & 127) << BigInt(7 * (i - at));
      return Number(BigInt.asIntN(64, q));
    }
    return r;
  };
  return {
    *fields(end = b.length) {
      while (p < end) {
        const k = varint(),
          f = Math.floor(k / 8),
          w = k & 7;
        if (w === 0) yield [f, varint()];
        else if (w === 2) {
          const n = varint(),
            s = b.subarray(p, p + n);
          p += n;
          yield [f, s];
        } else if (w === 5) {
          yield [f, b.readFloatLE(p)];
          p += 4;
        } else if (w === 1) {
          yield [f, b.readDoubleLE(p)];
          p += 8;
        } else throw new Error('wire ' + w);
      }
    },
  };
}
const signed = v => (v >= 2 ** 63 ? v - 2 ** 64 : v);
const packed = s => {
  const out = [];
  let p = 0;
  while (p < s.length) {
    let r = 0n,
      sh = 0n,
      x;
    do {
      x = s[p++];
      r |= BigInt(x & 127) << sh;
      sh += 7n;
    } while (x & 128);
    out.push(Number(BigInt.asIntN(64, r)));
  }
  return out;
};
function tensor(b) {
  const t = { dims: [], type: 0, name: '' };
  let raw,
    fl = [],
    i64 = [];
  for (const [f, v] of reader(b).fields()) {
    if (f === 1) typeof v === 'number' ? t.dims.push(v) : t.dims.push(...packed(v));
    else if (f === 2) t.type = v;
    else if (f === 8) t.name = v.toString();
    else if (f === 9) raw = v;
    else if (f === 4) typeof v === 'number' ? fl.push(v) : fl.push(...new Float32Array(v.buffer.slice(v.byteOffset, v.byteOffset + v.length)));
    else if (f === 7) typeof v === 'number' ? i64.push(signed(v)) : i64.push(...packed(v));
  }
  const copy = () => raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length);
  if (t.type === 1) {
    t.data = raw ? new Float32Array(copy()) : Float32Array.from(fl);
    if (process.env.HALF_WEIGHTS) half(t.data);
  } else if (t.type === 7) t.data = raw ? Array.from(new BigInt64Array(copy()), Number) : i64;
  else if (t.type === 6) t.data = raw ? Array.from(new Int32Array(copy())) : i64;
  else t.data = raw ?? fl;
  return t;
}
function attribute(b) {
  let name,
    v,
    ints = [],
    floats = [];
  for (const [f, x] of reader(b).fields()) {
    if (f === 1) name = x.toString();
    else if (f === 2) v = x;
    else if (f === 3) v = signed(x);
    else if (f === 4) v = x.toString();
    else if (f === 5) v = tensor(x);
    else if (f === 8) typeof x === 'number' ? ints.push(signed(x)) : ints.push(...packed(x));
    else if (f === 7) typeof x === 'number' ? floats.push(x) : floats.push(...new Float32Array(x.buffer.slice(x.byteOffset, x.byteOffset + x.length)));
  }
  return [name, v ?? (ints.length ? ints : floats)];
}
function node(b) {
  const n = { in: [], out: [], op: '', at: {} };
  for (const [f, v] of reader(b).fields()) {
    if (f === 1) n.in.push(v.toString());
    else if (f === 2) n.out.push(v.toString());
    else if (f === 4) n.op = v.toString();
    else if (f === 5) {
      const [k, x] = attribute(v);
      n.at[k] = x;
    }
  }
  return n;
}
export function load(file) {
  const g = { nodes: [], init: new Map(), inputs: [], outputs: [] };
  for (const [f, v] of reader(fs.readFileSync(file)).fields())
    if (f === 7)
      for (const [h, w] of reader(v).fields()) {
        if (h === 1) {
          const n = node(w);
          n.op === 'Constant' ? g.init.set(n.out[0], n.at.value) : g.nodes.push(n);
        } else if (h === 5) {
          const t = tensor(w);
          g.init.set(t.name, t);
        } else if (h === 11 || h === 12) for (const [k, x] of reader(w).fields()) if (k === 1) (h === 11 ? g.inputs : g.outputs).push(x.toString());
      }
  return g;
}

/** Rounds to the nearest 16-bit float, as if the weights had been stored in half the bytes. */
function half(d) {
  const f = new Float32Array(1),
    u = new Uint32Array(f.buffer);
  for (let i = 0; i < d.length; i++) {
    const a = Math.abs(d[i]);
    if (a < 6.103515625e-5) {
      d[i] = Math.round(d[i] / 5.960464477539063e-8) * 5.960464477539063e-8;
      continue;
    }
    f[0] = d[i];
    u[0] = (u[0] + 0x1000 + (((u[0] >> 13) & 1) - 1)) >>> 0;
    u[0] &= 0xffffe000;
    d[i] = f[0];
  }
}
