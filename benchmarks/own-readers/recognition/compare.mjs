/**
 * The same pictures through the product's reader with one of the engines. Arguments: today|native|wasm|own, threads, output file (in
 * work/recognition), part/parts, folder of pictures. With HALF_WEIGHTS=1 our engine rounds the weights to 16 bits first.
 */
import { PRODUCT, models, workIn } from '../paths.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { shim } from './shim.mjs';
const [kind, threads, out, part = '0/1', dir] = process.argv.slice(2);
const [pi, pn] = part.split('/').map(Number);
const pictures = dir ? path.resolve(dir) : path.join(import.meta.dirname, '../work/recognition/pages');
const settings = { ...models(), threads: Number(threads), runtime: kind === 'own' ? { ort: shim(Number(threads)) } : kind === 'today' ? undefined : kind };
/** The product's reader, in a copy whose runtime can be given from outside. */
async function reader() {
  const url = file => pathToFileURL(path.join(PRODUCT, file)).href;
  let code = fs.readFileSync(path.join(PRODUCT, 'scripts/ocr-reader.mjs'), 'utf8');
  for (const [from, to] of [
    ["'./dependencies.mjs'", JSON.stringify(url('scripts/dependencies.mjs'))],
    ['path.dirname(path.dirname(fileURLToPath(import.meta.url)))', JSON.stringify(path.normalize(PRODUCT))],
    ["import('@napi-rs/canvas')", `import(${JSON.stringify(url('node_modules/@napi-rs/canvas/index.js'))})`],
    ["import('yaml')", `import(${JSON.stringify(url('node_modules/yaml/dist/index.js'))})`],
    ['const reasons = [];', "if (wanted?.ort) return { name: 'own', ort: wanted.ort };\n  const reasons = [];"],
  ]) {
    if (!code.includes(from)) throw new Error(`ocr-reader.mjs has changed: ${from}`);
    code = code.replace(from, to);
  }
  const copy = path.resolve('reader.mjs');
  fs.writeFileSync(copy, code);
  return import(pathToFileURL(copy).href);
}
workIn('recognition');
const { createReader } = await reader();
const r = await createReader(settings);
const res = {};
let total = 0;
for (const f of fs
  .readdirSync(pictures)
  .sort()
  .filter((_, i) => i % pn === pi)) {
  const b = fs.readFileSync(path.join(pictures, f)),
    t = performance.now();
  const x = await r.read(b);
  const ms = performance.now() - t;
  total += ms;
  res[f] = { ms: Math.round(ms), confidence: x.confidence, text: x.lines.map(l => l.text).join('\n') };
}
fs.writeFileSync(out, JSON.stringify(res));
console.log(kind, threads, 'threads', Object.keys(res).length, 'pages', Math.round(total), 'ms', 'peak MB', Math.round(process.resourceUsage().maxRSS / 1024));
process.exit(0);
