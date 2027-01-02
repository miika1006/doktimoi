/** WebP through webp.wasm. */
import fs from 'node:fs';
const mod = new WebAssembly.Module(fs.readFileSync(new URL('./webp.wasm', import.meta.url)));
/** Pixels as RGBA, or null for a file it cannot read. */
export function webp(bytes) {
  const x = new WebAssembly.Instance(mod).exports,
    at = x.input(bytes.length);
  new Uint8Array(x.memory.buffer).set(bytes, at);
  const r = x.decode(at, bytes.length);
  return r ? { w: x.w(), h: x.h(), d: new Uint8Array(x.memory.buffer, r >>> 0, x.w() * x.h() * 4) } : null;
}
