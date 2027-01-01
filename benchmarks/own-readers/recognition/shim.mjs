/** The engine behind the part of ONNX Runtime's interface that the product uses. */
import { Engine, Model } from './engine.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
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
