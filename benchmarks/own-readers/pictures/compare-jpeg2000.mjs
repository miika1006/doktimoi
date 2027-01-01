/** Our JPEG 2000 against OpenJPEG (reference-jpeg2000.py). */
import { workIn } from '../paths.mjs';
import fs from 'node:fs';
workIn('pictures');
const mod = new WebAssembly.Module(fs.readFileSync(new URL('./jpeg2000.wasm', import.meta.url)));
const ref = JSON.parse(fs.readFileSync('jpxref.json'));
let ms = 0,
  mp = 0,
  n = 0,
  exact = 0;
const bad = [],
  kinds = {};
for (const [f, r] of Object.entries(ref)) {
  const b = fs.readFileSync(f);
  const t = performance.now();
  let w, h, c, d, o;
  try {
    const x = new WebAssembly.Instance(mod).exports,
      at = x.input(b.length);
    new Uint8Array(x.memory.buffer).set(b, at);
    const q = x.decode(at, b.length);
    if (!q) {
      bad.push(f + ' refused; reference ' + JSON.stringify(r));
      continue;
    }
    o = [...new Int32Array(x.memory.buffer, q, 9)];
    [w, h, c] = o;
    d = new Uint8Array(x.memory.buffer, o[4] >>> 0, w * h * c);
  } catch (e) {
    bad.push(f + ' ' + e.message);
    continue;
  }
  ms += performance.now() - t;
  mp += (w * h) / 1e6;
  n++;
  if (typeof r === 'string') {
    console.log('only own reads', f, w, h, c);
    continue;
  }
  kinds[c + '/' + o[3] + '/' + r[3]] = (kinds[c + '/' + o[3] + '/' + r[3]] ?? 0) + 1;
  const ro = new Uint8Array(fs.readFileSync(f + '.raw'));
  if (w !== r[0] || h !== r[1]) {
    bad.push(f + ' size ' + [w, h, r]);
    continue;
  }
  let s = 0,
    mx = 0;
  const rc = r[2];
  for (let i = 0, k = w * h; i < k; i++)
    for (let j = 0; j < Math.min(c, rc); j++) {
      const e = Math.abs(d[i * c + j] - ro[i * rc + j]);
      s += e;
      if (e > mx) mx = e;
    }
  if (mx === 0) exact++;
  if (mx > 1) bad.push(`${f} ${w}×${h}×${c} mean ${(s / (w * h * Math.min(c, rc))).toFixed(2)} max ${mx} colour space ${o[3]} ${r[3]}`);
}
console.log(n, 'decoded', mp.toFixed(1), 'MP in', Math.round(ms), 'ms; exactly equal', exact, '; more than 1 level apart', bad.length, kinds);
console.log(bad.slice(0, 14).join('\n'));
