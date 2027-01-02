/** The engine behind the part of ONNX Runtime's interface that the product uses. */
import { Engine, Model } from './engine.mjs';
import { PRODUCT } from '../paths.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
let engine;
export const shim = (threads, opts = {}) => ({
  Tensor: class {
    constructor(type, data, dims) {
      this.data = data;
      this.dims = dims;
    }
  },
  InferenceSession: {
    async create(bytes) {
      if (!engine) {
        engine = new Engine(threads);
        await new Promise(r => setTimeout(r, 100));
      }
      const f = path.join(os.tmpdir(), `m-${process.pid}-${bytes.length}.onnx`);
      fs.writeFileSync(f, bytes);
      const m = new Model(engine, f, bytes.length > 5e6 ? opts : {});
      fs.rmSync(f);
      return { inputNames: ['x'], outputNames: ['y'], run: async ({ x }) => ({ y: await m.run(x.data, x.dims) }), engine };
    },
  },
});
/** The product's reader, in a copy in the current folder whose runtime can be given from outside. */
export async function productReader() {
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
