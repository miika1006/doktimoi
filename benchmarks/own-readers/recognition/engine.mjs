/** Runs the two recognition models with kernels.wasm on several threads. */
import fs from 'node:fs';
import { Worker, isMainThread, workerData, threadId } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import { load } from './onnx.mjs';
const NAMES = ['point', 'conv', 'depth', 'product', 'pack8', 'pack4', 'unary', 'binary', 'softmax', 'mean', 'enlarge', 'shuffle2', 'maxpool2'];
const STACK = 9 << 20,
  CTRL = 1024; // control words: 0 job number, 1 kernel, 2 next share, 3 end, 4 step, 5 args, 6 done
const instance = (module, memory, stack) => {
  const x = new WebAssembly.Instance(module, { env: { memory } }).exports;
  if (stack) x.__stack_pointer.value = stack;
  return NAMES.map(n => x[n]);
};
const shares = (ctl, run) => {
  const f = run[ctl[1]],
    end = ctl[3],
    step = ctl[4],
    args = ctl[5];
  for (let i; (i = Atomics.add(ctl, 2, step)) < end;) f(i, Math.min(i + step, end), args);
};
if (!isMainThread && workerData?.module) {
  const { module, memory, stack } = workerData,
    run = instance(module, memory, stack),
    ctl = new Int32Array(memory.buffer, CTRL, 16);
  let seen = 0;
  for (;;) {
    Atomics.wait(ctl, 0, seen);
    const now = Atomics.load(ctl, 0);
    if (now === seen) continue;
    seen = now;
    if (ctl[1] < 0) break;
    shares(ctl, run);
    Atomics.add(ctl, 6, 1);
    Atomics.notify(ctl, 6);
  }
}
export class Engine {
  constructor(threads = 1, mb = 64) {
    const bytes = fs.readFileSync(new URL('./kernels.wasm', import.meta.url));
    this.module = new WebAssembly.Module(bytes);
    this.threads = threads;
    this.memory = new WebAssembly.Memory({ initial: mb * 16, maximum: 32768, shared: true });
    this.run = instance(this.module, this.memory);
    const base = new WebAssembly.Instance(this.module, { env: { memory: this.memory } }).exports.__heap_base.value;
    this.views();
    this.ctl = new Int32Array(this.memory.buffer, CTRL, 16);
    this.args = CTRL + 64;
    this.top = ((base + 15) & ~15) + (threads - 1) * STACK;
    this.free = [];
    this.sizes = new Map();
    this.workers = [];
    for (let t = 1; t < threads; t++)
      this.workers.push(
        new Worker(fileURLToPath(import.meta.url), { workerData: { module: this.module, memory: this.memory, stack: ((base + 15) & ~15) + t * STACK } }),
      );
    this.time = {};
  }
  views() {
    this.f = new Float32Array(this.memory.buffer);
    this.i = new Int32Array(this.memory.buffer);
  }
  alloc(n) {
    const size = Math.max(16, (n * 4 + 15) & ~15);
    let best = -1;
    for (let k = 0; k < this.free.length; k++) if (this.free[k][1] >= size && (best < 0 || this.free[k][0] < this.free[best][0])) best = k;
    let at;
    if (best >= 0) {
      const b = this.free[best];
      at = b[0];
      if (b[1] === size) this.free.splice(best, 1);
      else {
        b[0] += size;
        b[1] -= size;
      }
    } else {
      at = this.top;
      this.top += size;
      const need = (this.top + 65535 - this.memory.buffer.byteLength) >> 16;
      if (need > 0) {
        this.memory.grow(need);
        this.views();
        this.ctl = new Int32Array(this.memory.buffer, CTRL, 16);
      }
    }
    this.sizes.set(at, size);
    return at;
  }
  release(at) {
    let size = this.sizes.get(at);
    if (!size) return;
    this.sizes.delete(at);
    for (let k = this.free.length - 1; k >= 0; k--) {
      const b = this.free[k];
      if (b[0] + b[1] === at) {
        at = b[0];
        size += b[1];
        this.free.splice(k, 1);
      } else if (at + size === b[0]) {
        size += b[1];
        this.free.splice(k, 1);
      }
    }
    if (at + size === this.top) this.top = at;
    else this.free.push([at, size]);
  }
  job(name, count, grain, ints, floats = {}) {
    const k = NAMES.indexOf(name),
      a = this.args >> 2;
    ints.forEach((v, n) => {
      this.i[a + n] = v;
    });
    for (const n in floats) this.f[a + Number(n)] = floats[n];
    if (this.threads === 1 || count <= grain) {
      this.run[k](0, count, this.args);
      return;
    }
    const c = this.ctl;
    c[1] = k;
    c[3] = count;
    c[4] = grain;
    c[5] = this.args;
    c[6] = 0;
    Atomics.store(c, 2, 0);
    Atomics.add(c, 0, 1);
    Atomics.notify(c, 0);
    shares(c, this.run);
    for (let d; (d = Atomics.load(c, 6)) < this.threads - 1;) Atomics.wait(c, 6, d);
  }
  close() {
    this.ctl[1] = -1;
    Atomics.add(this.ctl, 0, 1);
    Atomics.notify(this.ctl, 0);
    return Promise.all(this.workers.map(w => w.terminate()));
  }
}
const count = d => d.reduce((a, b) => a * b, 1);
export class Model {
  constructor(engine, file, { classes } = {}) {
    const e = (this.e = engine),
      g = (this.g = load(file));
    this.const = new Map();
    const users = new Map();
    const alias = new Map();
    const real = n => {
      while (alias.has(n)) n = alias.get(n);
      return n;
    };
    let nodes = [];
    for (const n of g.nodes) {
      n.in = n.in.map(real);
      const [fixed, shape] = n.in.map(i => g.init.get(i));
      if (n.op === 'Identity') alias.set(n.out[0], n.in[0]);
      // A stored number in another shape is a stored number; the models for other scripts give the bias of a convolution so.
      else if (n.op === 'Reshape' && fixed && shape)
        g.init.set(n.out[0], { ...fixed, dims: shape.data.map(d => (d < 0 ? fixed.data.length / -count(shape.data) : d)) });
      else nodes.push(n);
    }
    this.output = real(g.outputs[0]);
    this.input = g.inputs.find(i => !g.init.has(i));
    const use = () => {
      users.clear();
      for (const n of nodes) for (const i of n.in) users.set(i, [...(users.get(i) ?? []), n]);
    };
    use();
    const only = n => {
      const u = users.get(n.out[0]);
      return u?.length === 1 && n.out[0] !== this.output ? u[0] : null;
    };
    const c = i => g.init.get(i);
    const gone = new Set();
    for (const n of nodes) {
      if (gone.has(n)) continue;
      if (/^(Conv|ConvTranspose|MatMul)$/.test(n.op) && !n.in[2] && c(n.in[1])) {
        const a = only(n);
        if (a?.op === 'Add' && c(a.in[1])?.type === 1 && c(a.in[1]).data.length === (n.op === 'Conv' ? c(n.in[1]).dims[0] : c(n.in[1]).dims[1])) {
          n.in[2] = a.in[1];
          n.out = a.out;
          gone.add(a);
        }
      }
      if (n.op === 'Div' && c(n.in[1])?.data.length === 1 && Math.abs(c(n.in[1]).data[0] - Math.SQRT2) < 1e-5) {
        const a = only(n),
          b = a?.op === 'Erf' && only(a),
          m = b?.op === 'Add' && only(b),
          h = m?.op === 'Mul' && m.in.includes(n.in[0]) && only(m);
        if (h?.op === 'Mul' && c(h.in[1])?.data[0] === 0.5) {
          n.op = 'Gelu';
          n.in = [n.in[0]];
          n.out = h.out;
          [a, b, m, h].forEach(x => gone.add(x));
        }
      }
    }
    nodes = nodes.filter(n => !gone.has(n));
    use();
    for (const n of nodes)
      if (n.op === 'Concat' && n.at.axis === 1) {
        const u = users.get(n.out[0]);
        if (u?.length === 1 && u[0].op === 'Conv' && (u[0].at.group ?? 1) === 1 && count(c(u[0].in[1]).dims.slice(2)) > 1) {
          u[0].cat = n.in.length;
          u[0].in = [n.in[0], u[0].in[1], u[0].in[2] ?? '', ...n.in.slice(1)];
          gone.add(n);
        }
      }
    nodes = nodes.filter(n => !gone.has(n));
    this.nodes = nodes;
    use();
    this.last = new Map();
    nodes.forEach((n, k) => n.in.forEach(i => this.last.set(i, k)));
    for (const n of nodes) {
      const w = c(n.in[1]);
      if (!w || w.type !== 1) continue;
      if (n.op === 'Conv' || n.op === 'ConvTranspose') {
        const [a, b, kh, kw] = w.dims;
        if (n.op === 'Conv' && (n.at.group ?? 1) > 1) this.keep(n.in[1]);
        else if (n.op === 'Conv') n.w = this.packed4(w.data, a, b * kh * kw);
        else {
          const t = new Float32Array(w.data.length),
            m = b * 4;
          for (let i = 0; i < a; i++) for (let o = 0; o < m; o++) t[o * a + i] = w.data[i * m + o];
          n.w = this.packed4(t, m, a);
        }
        if (n.in[2] && n.op === 'Conv') this.keep(n.in[2]);
      } else if (n.op === 'MatMul') {
        let {
            data,
            dims: [k, m],
          } = w,
          bias = n.in[2] && c(n.in[2]).data;
        if (classes && m > 10000) {
          const d = new Float32Array(k * classes.length),
            s = new Float32Array(classes.length);
          classes.forEach((o, j) => {
            for (let i = 0; i < k; i++) d[i * classes.length + j] = data[i * m + o];
            s[j] = bias[o];
          });
          data = d;
          bias = s;
          m = classes.length;
        }
        n.dims = [k, m];
        n.w = this.packed8(data, k, m);
        if (bias) n.b = this.put(bias);
      }
    }
    this.cache = new Map();
  }
  put(data) {
    const at = this.e.alloc(data.length);
    this.e.f.set(data, at >> 2);
    this.e.sizes.delete(at);
    return at;
  }
  keep(name) {
    if (!this.const.has(name)) {
      const t = this.g.init.get(name);
      this.const.set(name, { at: this.put(t.data), dims: t.dims, keep: true });
    }
    return this.const.get(name);
  }
  packed4(data, m, k) {
    const t = new Float32Array(Math.ceil(m / 6) * 6 * k);
    for (let r = 0; r < m; r += 6) for (let i = 0; i < k; i++) for (let e = 0; e < 6 && r + e < m; e++) t[r * k + i * 6 + e] = data[(r + e) * k + i];
    return this.put(t);
  }
  packed8(data, k, n) {
    const t = new Float32Array(((n + 7) & ~7) * k);
    for (let j = 0; j < n; j += 8) for (let i = 0; i < k; i++) for (let e = 0; e < 8 && j + e < n; e++) t[j * k + i * 8 + e] = data[i * n + j + e];
    return this.put(t);
  }
  async run(input, dims) {
    const e = this.e,
      v = new Map(),
      mk = d => ({ at: e.alloc(count(d)), dims: d }),
      heavy = new Set();
    const x = mk(dims);
    e.f.set(input, x.at >> 2);
    v.set(this.input, x);
    const val = i => {
      if (v.has(i)) return v.get(i);
      const t = this.g.init.get(i);
      return t.type === 1 ? this.keep(i) : { ints: t.data, dims: t.dims };
    };
    let node, at;
    const mine = i => {
      const t = v.get(i);
      if (!t || t.ints || this.const.has(i) || this.last.get(i) !== at) return false;
      const root = t.root ?? i;
      return ![...v.entries()].some(([q, z]) => q !== i && !z.dead && (q === root || z.root === root));
    };
    const unary = (a, op, al = 0, be = 0) => {
      const o = v.get(node.in[0]) === a && mine(node.in[0]) ? { at: a.at, dims: a.dims, of: node.in[0] } : mk(a.dims),
        n = count(a.dims);
      e.job('unary', Math.ceil(n / 256), 32, [o.at, a.at, n, op], { 4: al, 5: be });
      return o;
    };
    const binary = (a, b, op) => {
      if (count(b.dims) > count(a.dims) && op < 2) [a, b] = [b, a];
      const n = count(a.dims),
        nb = count(b.dims),
        who = node.in.find(i => v.get(i) === a),
        o = who && a !== b && mine(who) ? { at: a.at, dims: a.dims, of: who } : mk(a.dims);
      const bd = [...Array(a.dims.length - b.dims.length).fill(1), ...b.dims];
      let k = a.dims.length,
        same = 1;
      while (k && bd[k - 1] === a.dims[k - 1]) same *= a.dims[--k];
      if (nb === n) {
        const whole = Math.floor(n / 4096),
          rest = n % 4096;
        if (whole) e.job('binary', whole, 2, [o.at, a.at, b.at, 4096, op, 1, 4096]);
        if (rest) e.job('binary', 1, 1, [o.at + whole * 16384, a.at + whole * 16384, b.at + whole * 16384, rest, op, 1, rest]);
      } else if (bd.slice(0, k).every(d => d === 1) && same > 1) e.job('binary', n / same, Math.max(1, (4096 / same) | 0), [o.at, a.at, b.at, same, op, 1, 0]);
      else {
        let inner = 1,
          j = a.dims.length;
        while (j && bd[j - 1] === 1) inner *= a.dims[--j];
        if (bd.slice(0, j).every((d, i) => d === a.dims[i])) e.job('binary', n / inner, Math.max(1, (4096 / inner) | 0), [o.at, a.at, b.at, inner, op, 0, 1]);
        else {
          /* N,C,1,1 against 1,C,1,1 and such */ throw new Error(`broadcast ${a.dims} ${b.dims}`);
        }
      }
      return o;
    };
    for (const [k, n] of this.nodes.entries()) {
      node = n;
      at = k;
      const t0 = performance.now();
      const I = n.in.map(i => i && val(i)),
        a = I[0];
      let o;
      const axesOf = () => (n.at.axes ?? I[1]?.ints).map(x => (x < 0 ? x + a.dims.length : x));
      switch (n.op) {
        case 'Conv': {
          const w = this.g.init.get(n.in[1]),
            [m, , kh, kw] = w.dims,
            [N, , H, W] = a.dims,
            from = n.cat ? [a, ...I.slice(3)] : [a],
            C = from.reduce((q, z) => q + z.dims[1], 0),
            place = from.flatMap(z => Array.from({ length: z.dims[1] }, (_, q) => [z, q])),
            [sh, sw] = n.at.strides ?? [1, 1],
            g = n.at.group ?? 1;
          let [pt, pl, pb, pr] = n.at.pads ?? [0, 0, 0, 0];
          if (n.at.auto_pad === 'SAME_UPPER') {
            pt = (kh - 1) >> 1;
            pb = kh - 1 - pt;
            pl = (kw - 1) >> 1;
            pr = kw - 1 - pl;
          }
          const oh = Math.floor((H + pt + pb - kh) / sh) + 1,
            ow = Math.floor((W + pl + pr - kw) / sw) + 1;
          o = mk([N, m, oh, ow]);
          e.macs = (e.macs ?? 0) + N * m * oh * ow * kh * kw * (g > 1 ? 1 : C);
          const b = n.in[2] ? val(n.in[2]).at : 0;
          if (g > 1) e.job('depth', N * C, Math.max(1, (40000 / (oh * ow)) | 0), [o.at, a.at, val(n.in[1]).at, b, H, W, oh, ow, kh, kw, sh, sw, pt, pl, C]);
          else
            for (let s = 0; s < N; s++) {
              const at = o.at + s * m * oh * ow * 4,
                xs = a.at + s * C * H * W * 4;
              if (kh * kw === 1) e.job('point', Math.ceil((oh * ow) / 8), Math.max(1, (200000 / (m * C * 8)) | 0), [at, xs, n.w, b, m, C, oh * ow]);
              else {
                const ph = H + pt + pb,
                  pw = W + pl + pr,
                  p = e.alloc(C * ph * pw);
                e.f.fill(0, p >> 2, (p >> 2) + C * ph * pw);
                for (let c = 0; c < C; c++)
                  for (let y = 0; y < H; y++)
                    e.f.copyWithin(
                      (p >> 2) + (c * ph + y + pt) * pw + pl,
                      (place[c][0].at >> 2) + ((s * place[c][0].dims[1] + place[c][1]) * H + y) * W,
                      (place[c][0].at >> 2) + ((s * place[c][0].dims[1] + place[c][1]) * H + y + 1) * W,
                    );
                e.job('conv', oh, Math.max(1, (200000 / (m * C * kh * kw * ow)) | 0), [at, p, n.w, b, m, C, oh, ow, ph, pw, kh, kw, sh, sw]);
                e.release(p);
              }
            }
          break;
        }
        case 'ConvTranspose': {
          const m = this.g.init.get(n.in[1]).dims[1],
            [N, C, H, W] = a.dims;
          o = mk([N, m, H * 2, W * 2]);
          const t = e.alloc(m * 4 * H * W);
          let bias = 0;
          if (n.in[2]) {
            n.b4 ??= this.put(Float32Array.from({ length: m * 4 }, (_, i) => this.g.init.get(n.in[2]).data[i >> 2]));
            bias = n.b4;
          }
          for (let s = 0; s < N; s++) {
            e.job('point', Math.ceil((H * W) / 8), 64, [t, a.at + s * C * H * W * 4, n.w, bias, m * 4, C, H * W]);
            e.job('shuffle2', m, 1, [o.at + s * m * H * W * 16, t, H, W]);
          }
          e.release(t);
          break;
        }
        case 'Relu':
          o = unary(a, 0);
          break;
        case 'HardSigmoid':
          o = unary(a, 1, n.at.alpha, n.at.beta);
          break;
        case 'Sigmoid':
          o = unary(a, 2);
          break;
        case 'Erf':
          o = unary(a, 3);
          break;
        case 'Gelu':
          o = unary(a, 4);
          break;
        case 'Sqrt':
          o = unary(a, 5);
          break;
        case 'Pow':
          o = unary(a, 6);
          break;
        case 'Add':
        case 'Mul':
        case 'Sub':
        case 'Div': {
          const s = this.g.init.get(n.in[1]);
          if (s && s.data.length === 1) {
            const c = s.data[0];
            o = n.op === 'Add' ? unary(a, 9, 1, c) : n.op === 'Mul' ? unary(a, 9, c, 0) : n.op === 'Div' ? unary(a, 9, 1 / c, 0) : unary(a, 9, 1, -c);
          } else o = binary(a, I[1], { Add: 0, Mul: 1, Sub: 2, Div: 3 }[n.op]);
          break;
        }
        case 'BatchNormalization': {
          if (!n.bn) {
            const [s, b, mu, vr] = n.in.slice(1).map(i => this.g.init.get(i).data);
            n.bn = [
              this.put(s.map((x, i) => x / Math.sqrt(vr[i] + (n.at.epsilon ?? 1e-5)))),
              this.put(b.map((x, i) => x - (mu[i] * s[i]) / Math.sqrt(vr[i] + (n.at.epsilon ?? 1e-5)))),
            ];
          }
          const inner = count(a.dims.slice(2)),
            C = a.dims[1];
          o = mk(a.dims);
          for (let s = 0; s < a.dims[0]; s++) {
            const off = s * C * inner * 4;
            e.job('binary', C, 8, [o.at + off, a.at + off, n.bn[0], inner, 1, 0, 1]);
            e.job('binary', C, 8, [o.at + off, o.at + off, n.bn[1], inner, 0, 0, 1]);
          }
          break;
        }
        case 'GlobalAveragePool':
          o = mk([a.dims[0], a.dims[1], 1, 1]);
          e.job('mean', a.dims[0] * a.dims[1], 8, [o.at, a.at, a.dims[2] * a.dims[3]]);
          break;
        case 'ReduceMean': {
          const ax = axesOf(),
            d = a.dims.map((x, i) => (ax.includes(i) ? 1 : x));
          o = mk(d);
          e.job('mean', count(d), 64, [o.at, a.at, count(a.dims) / count(d)]);
          if (ax[0] !== a.dims.length - ax.length) throw new Error('mean axes ' + ax);
          break;
        }
        case 'MaxPool': {
          const [N, C, H, W] = a.dims;
          o = mk(a.dims);
          e.job('maxpool2', N * C, 4, [o.at, a.at, H, W]);
          break;
        }
        case 'AveragePool': {
          const [N, C, H, W] = a.dims,
            [kh, kw] = n.at.kernel_shape,
            oh = Math.floor(H / kh),
            ow = Math.floor(W / kw);
          o = mk([N, C, oh, ow]);
          const f = e.f;
          for (let c = 0, p = o.at >> 2; c < N * C; c++)
            for (let y = 0; y < oh; y++)
              for (let x = 0; x < ow; x++) {
                let s = 0;
                for (let j = 0; j < kh; j++) for (let i = 0; i < kw; i++) s += f[(a.at >> 2) + (c * H + y * kh + j) * W + x * kw + i];
                f[p++] = s / kh / kw;
              }
          break;
        }
        case 'Resize': {
          const s = this.g.init.get(n.in[2]).data[2],
            [N, C, H, W] = a.dims;
          o = mk([N, C, H * s, W * s]);
          e.job('enlarge', N * C, 4, [o.at, a.at, H, W, s]);
          break;
        }
        case 'Concat': {
          const ax = n.at.axis < 0 ? n.at.axis + a.dims.length : n.at.axis;
          if (a.ints) {
            o = { ints: I.flatMap(x => x.ints), dims: [] };
            break;
          }
          const d = [...a.dims];
          d[ax] = I.reduce((s, x) => s + x.dims[ax], 0);
          o = mk(d);
          const outer = count(d.slice(0, ax)),
            row = count(d.slice(ax));
          let off = 0;
          for (const x of I) {
            const r = count(x.dims.slice(ax));
            for (let s = 0; s < outer; s++) e.f.copyWithin((o.at >> 2) + s * row + off, (x.at >> 2) + s * r, (x.at >> 2) + (s + 1) * r);
            off += r;
          }
          break;
        }
        case 'Shape':
          o = { ints: [...a.dims], dims: [a.dims.length] };
          break;
        case 'Slice': {
          // Older models give the limits as attributes.
          const [[st], [en], [ax]] = [n.at.starts ?? I[1].ints, n.at.ends ?? I[2].ints, n.at.axes ?? I[3]?.ints ?? [0]];
          if (a.ints) {
            o = { ints: a.ints.slice(st, en), dims: [] };
            break;
          }
          if (ax !== 0) throw new Error('slice');
          const r = count(a.dims.slice(1));
          o = { at: a.at + st * r * 4, dims: [en - st, ...a.dims.slice(1)], of: n.in[0] };
          break;
        }
        case 'Squeeze': {
          const ax = axesOf();
          o = a.ints ? a : { at: a.at, dims: a.dims.filter((_, i) => !ax.includes(i)), of: n.in[0] };
          break;
        }
        case 'Unsqueeze': {
          if (a.ints) {
            o = a;
            break;
          }
          const d = [...a.dims];
          for (const x of n.at.axes ?? I[1].ints) d.splice(x, 0, 1);
          o = { at: a.at, dims: d, of: n.in[0] };
          break;
        }
        case 'Reshape': {
          // Sizes are reshaped too, from a list of one to a number; their shape does not matter here.
          if (a.ints) {
            o = a;
            break;
          }
          const s = [...I[1].ints];
          s.forEach((x, i) => {
            if (x === 0) s[i] = a.dims[i];
          });
          const m = s.indexOf(-1);
          if (m >= 0) s[m] = count(a.dims) / count(s.filter(x => x !== -1));
          o = { at: a.at, dims: s, of: n.in[0] };
          break;
        }
        case 'Transpose': {
          const p = n.at.perm,
            d = p.map(i => a.dims[i]);
          o = mk(d);
          const st = a.dims.map((_, i) => count(a.dims.slice(i + 1))),
            s = p.map(i => st[i]),
            f = e.f,
            R = d.length,
            last = d[R - 1],
            ls = s[R - 1];
          const ix = Array(R - 1).fill(0);
          let q = o.at >> 2,
            src = a.at >> 2;
          for (let r = count(d.slice(0, -1)); r--;) {
            for (let i = 0, z = src; i < last; i++, z += ls) f[q++] = f[z];
            for (let i = R - 2; i >= 0; i--) {
              src += s[i];
              if (++ix[i] < d[i]) break;
              src -= s[i] * d[i];
              ix[i] = 0;
            }
          }
          break;
        }
        case 'MatMul': {
          const m = a.dims.at(-2);
          if (n.w) {
            const [kk, nn] = n.dims,
              N = count(a.dims.slice(0, -1));
            o = mk([...a.dims.slice(0, -1), nn]);
            e.job('product', Math.ceil(N / 6), Math.max(1, (100000 / (kk * nn * 6)) | 0), [o.at, a.at, n.w, N, kk, nn, n.b ?? 0]);
          } else {
            const b = I[1],
              kk = a.dims.at(-1),
              nn = b.dims.at(-1),
              N = count(a.dims.slice(0, -2));
            o = mk([...a.dims.slice(0, -1), nn]);
            const t = e.alloc(((nn + 7) & ~7) * kk);
            for (let s = 0; s < N; s++) {
              e.job('pack8', 1, 1, [t, b.at + s * kk * nn * 4, kk, nn]);
              e.job('product', Math.ceil(m / 6), 4, [o.at + s * m * nn * 4, a.at + s * m * kk * 4, t, m, kk, nn, 0]);
            }
            e.release(t);
          }
          break;
        }
        case 'Softmax':
          o = mk(a.dims);
          e.job('softmax', count(a.dims.slice(0, -1)), 4, [o.at, a.at, a.dims.at(-1)]);
          break;
        default:
          throw new Error(n.op);
      }
      if (o.of) {
        o.root = v.get(o.of).root ?? o.of;
        heavy.add(o.root);
      }
      v.set(n.out[0], o);
      for (const i of new Set(n.in))
        if (this.last.get(i) === k && v.has(i)) {
          const t = v.get(i),
            root = t.root ?? i;
          t.dead = true;
          const alive = [...v.entries()].some(([name, q]) => !q.dead && (name === root || q.root === root));
          if (!alive && v.get(root)?.at && !v.get(root).ints) {
            e.release(v.get(root).at);
          }
          if (!alive || t.ints) v.delete(i);
        }
      e.time[n.op] = (e.time[n.op] ?? 0) + performance.now() - t0;
    }
    const r = v.get(this.output),
      data = e.f.slice(r.at >> 2, (r.at >> 2) + count(r.dims));
    for (const [, t] of v) if (t.at && !t.root) e.release(t.at);
    return { data, dims: r.dims };
  }
}
