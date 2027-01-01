/** JPEG 2000 through jpeg2000.wasm. */
import fs from 'node:fs';
const mod = new WebAssembly.Module(fs.readFileSync(new URL('./jpeg2000.wasm', import.meta.url)));
/** Samples of 8 bits, one after another for each pixel: `{ w, h, n, d }`, or null for a file it cannot read. */
export function jpeg2000(bytes) {
  const x = new WebAssembly.Instance(mod).exports,
    at = x.input(bytes.length);
  new Uint8Array(x.memory.buffer).set(bytes, at);
  const r = x.decode(at, bytes.length);
  if (!r) return null;
  const [w, h, n, , data] = new Int32Array(x.memory.buffer, r, 9);
  return { w, h, n, d: new Uint8Array(x.memory.buffer, data >>> 0, w * h * n) };
}
