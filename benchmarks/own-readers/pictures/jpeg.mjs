/** JPEG through jpeg.wasm. */
import fs from 'node:fs';
const mod = new WebAssembly.Module(fs.readFileSync(new URL('./jpeg.wasm', import.meta.url)));
/**
 * The colour values as they are stored, one after another for each pixel, after the change from brightness and colour
 * difference where the file used it: what a PDF wants, which says itself how they are meant.
 */
export function jpegSamples(bytes, transform) {
  const x = new WebAssembly.Instance(mod).exports,
    at = x.input(bytes.length);
  new Uint8Array(x.memory.buffer).set(bytes, at);
  const r = x.decode(at, bytes.length);
  if (!r) return null;
  const [w, h, n, adobe, o, rgb] = new Int32Array(x.memory.buffer, r, 6),
    d = new Uint8ClampedArray(x.memory.buffer, o >>> 0, w * h * n);
  const change = n < 3 ? false : adobe >= 0 ? adobe !== 0 : n === 3 ? transform !== 0 && !rgb : transform === 1;
  if (change)
    for (let i = 0; i < d.length; i += n) {
      const y = d[i],
        u = d[i + 1] - 128,
        v = d[i + 2] - 128;
      d[i] = y + 1.402 * v;
      d[i + 1] = y - 0.344136 * u - 0.714136 * v;
      d[i + 2] = y + 1.772 * u;
      if (n === 4) {
        d[i] = 255 - d[i];
        d[i + 1] = 255 - d[i + 1];
        d[i + 2] = 255 - d[i + 2];
      }
    }
  return { w, h, n, d };
}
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
