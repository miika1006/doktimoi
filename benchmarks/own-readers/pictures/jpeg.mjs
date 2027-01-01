/** JPEG through jpeg.wasm. */
import fs from 'node:fs';
const mod = new WebAssembly.Module(fs.readFileSync(new URL('./jpeg.wasm', import.meta.url)));
/** Pixels as RGBA. CMYK of Adobe files is stored inverted. */
export function jpeg(bytes) {
  const x = new WebAssembly.Instance(mod).exports,
    at = x.input(bytes.length);
  new Uint8Array(x.memory.buffer).set(bytes, at);
  const r = x.decode(at, bytes.length);
  if (!r) return null;
  const [w, h, n, adobe, o, rgb] = new Int32Array(x.memory.buffer, r, 6),
    s = new Uint8Array(x.memory.buffer, o >>> 0, w * h * n),
    d = new Uint8ClampedArray(w * h * 4);
  const ycc = n === 3 ? adobe !== 0 && !rgb : n === 4 && adobe === 2;
  for (let i = 0, j = 0; j < d.length; i += n, j += 4) {
    d[j + 3] = 255;
    if (n === 1) {
      d[j] = d[j + 1] = d[j + 2] = s[i];
      continue;
    }
    let a = s[i],
      b = s[i + 1],
      c = s[i + 2];
    if (ycc) {
      const y = a,
        u = b - 128,
        v = c - 128;
      a = y + 1.402 * v;
      b = y - 0.344136 * u - 0.714136 * v;
      c = y + 1.772 * u;
      a = a < 0 ? 0 : a > 255 ? 255 : a;
      b = b < 0 ? 0 : b > 255 ? 255 : b;
      c = c < 0 ? 0 : c > 255 ? 255 : c;
    }
    if (n === 4) {
      if (ycc) {
        a = 255 - a;
        b = 255 - b;
        c = 255 - c;
      }
      const k = s[i + 3] / 255;
      a = a * k;
      b = b * k;
      c = c * k;
      if (adobe < 0) {
        a = (255 - s[i]) * (1 - k);
        b = (255 - s[i + 1]) * (1 - k);
        c = (255 - s[i + 2]) * (1 - k);
      }
    }
    d[j] = a;
    d[j + 1] = b;
    d[j + 2] = c;
  }
  return { w, h, n, adobe, d };
}
