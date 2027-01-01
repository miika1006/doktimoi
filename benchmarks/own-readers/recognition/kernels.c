// Kernels of the trial engine. Each works on the share [from, to) of its job, so threads can divide it.
#include <wasm_simd128.h>
typedef v128_t V; typedef float F; typedef int I;
#define LD(p) wasm_v128_load(p)
#define ST(p, v) wasm_v128_store(p, v)
#define SP(x) wasm_f32x4_splat(x)
#define LS(p) wasm_v128_load32_splat(p)
#define MA(a, b, c) wasm_f32x4_relaxed_madd(a, b, c)
#define ADD wasm_f32x4_add
#define MUL wasm_f32x4_mul
#define KERNEL(name) __attribute__((export_name(#name))) void name(I from, I to, const I* a)
#define P(i) ((F*)a[i])
#define FL(i) (((const F*)a)[i])
// 6 rows by 8 columns of a product: p holds k steps of 8 columns, w k steps of 6 rows.
#define ROW(n) V s##n = SP(b && rows > n ? b[n] : 0), a##n = s##n, c##n = s##n;
#define STEP(n) q = LS(w + n); a##n = MA(q, x0, a##n); c##n = MA(q, x1, c##n);
static inline void micro(const F* p, const F* w, I k, const F* b, F* o, I ldo, I rows, I cols) {
  ROW(0) ROW(1) ROW(2) ROW(3) ROW(4) ROW(5)
  for (I i = 0; i < k; i++, p += 8, w += 6) { V x0 = LD(p), x1 = LD(p + 4), q; STEP(0) STEP(1) STEP(2) STEP(3) STEP(4) STEP(5) }
  if (rows == 6 && cols == 8) { ST(o, a0); ST(o + 4, c0); o += ldo; ST(o, a1); ST(o + 4, c1); o += ldo; ST(o, a2); ST(o + 4, c2); o += ldo; ST(o, a3); ST(o + 4, c3); o += ldo; ST(o, a4); ST(o + 4, c4); o += ldo; ST(o, a5); ST(o + 4, c5); return; }
  F t[48]; ST(t, a0); ST(t + 4, c0); ST(t + 8, a1); ST(t + 12, c1); ST(t + 16, a2); ST(t + 20, c2); ST(t + 24, a3); ST(t + 28, c3); ST(t + 32, a4); ST(t + 36, c4); ST(t + 40, a5); ST(t + 44, c5);
  for (I r = 0; r < rows; r++) for (I c = 0; c < cols; c++) o[r * ldo + c] = t[r * 8 + c];
}
// Convolution with a 1x1 kernel: out[m][n] = w[m][k] * x[k][n]; the share counts blocks of 8 columns.
KERNEL(point) { F *out = P(0), *x = P(1), *w = P(2), *b = P(3); I m = a[4], k = a[5], n = a[6]; F panel[k * 8] __attribute__((aligned(16)));
  for (I j = from * 8; j < to * 8 && j < n; j += 8) { I cols = n - j < 8 ? n - j : 8;
    if (cols == 8) for (I i = 0; i < k; i++) { ST(panel + i * 8, LD(x + i * n + j)); ST(panel + i * 8 + 4, LD(x + i * n + j + 4)); }
    else for (I i = 0; i < k; i++) for (I c = 0; c < 8; c++) panel[i * 8 + c] = c < cols ? x[i * n + j + c] : 0;
    for (I r = 0; r < m; r += 6) micro(panel, w + r * k, k, b ? b + r : 0, out + r * n + j, n, m - r < 6 ? m - r : 6, cols); } }
// Any other convolution of all channels; the share counts output rows. x is padded.
KERNEL(conv) { F *out = P(0), *x = P(1), *w = P(2), *b = P(3); I m = a[4], c = a[5], oh = a[6], ow = a[7], ph = a[8], pw = a[9], kh = a[10], kw = a[11], sh = a[12], sw = a[13], k = c * kh * kw;
  F panel[k * 8] __attribute__((aligned(16)));
  for (I y = from; y < to; y++) for (I j = 0; j < ow; j += 8) { I cols = ow - j < 8 ? ow - j : 8; F* q = panel;
    for (I i = 0; i < c; i++) for (I ky = 0; ky < kh; ky++) for (I kx = 0; kx < kw; kx++, q += 8) { const F* s = x + (i * ph + y * sh + ky) * pw + j * sw + kx; for (I e = 0; e < cols; e++) q[e] = s[e * sw]; for (I e = cols; e < 8; e++) q[e] = 0; }
    for (I r = 0; r < m; r += 6) micro(panel, w + r * k, k, b ? b + r : 0, out + (r * oh + y) * ow + j, oh * ow, m - r < 6 ? m - r : 6, cols); } }
// Convolution of each channel by itself; the share counts channels.
KERNEL(depth) { F *out = P(0), *x = P(1), *w = P(2), *b = P(3); I h = a[4], wd = a[5], oh = a[6], ow = a[7], kh = a[8], kw = a[9], sh = a[10], sw = a[11], pt = a[12], pl = a[13], channels = a[14], ph = h + 2 * pt + 1, pw = wd + 2 * pl + 8;
  F pad[ph * pw] __attribute__((aligned(16))); __builtin_memset(pad, 0, sizeof pad);
  for (I c = from; c < to; c++) { const F *in = x + c * h * wd, *f = w + (c % channels) * kh * kw; F* o = out + c * oh * ow; V bias = SP(b ? b[c % channels] : 0);
    for (I y = 0; y < h; y++) __builtin_memcpy(pad + (y + pt) * pw + pl, in + y * wd, wd * 4);
    for (I y = 0; y < oh; y++, o += ow) { const F* s = pad + y * sh * pw; I j = 0;
      if (sw == 1) { for (; j + 8 <= ow; j += 8) { V r0 = bias, r1 = bias; for (I ky = 0; ky < kh; ky++) for (I kx = 0; kx < kw; kx++) { V q = LS(f + ky * kw + kx); const F* t = s + ky * pw + j + kx; r0 = MA(q, LD(t), r0); r1 = MA(q, LD(t + 4), r1); } ST(o + j, r0); ST(o + j + 4, r1); } }
      else if (sw == 2) for (; j + 4 <= ow; j += 4) { V r0 = bias; for (I ky = 0; ky < kh; ky++) for (I kx = 0; kx < kw; kx++) { const F* t = s + ky * pw + j * 2 + kx; r0 = MA(LS(f + ky * kw + kx), wasm_i32x4_shuffle(LD(t), LD(t + 4), 0, 2, 4, 6), r0); } ST(o + j, r0); }
      for (; j < ow; j++) { F r = b ? b[c % channels] : 0; for (I ky = 0; ky < kh; ky++) for (I kx = 0; kx < kw; kx++) r += f[ky * kw + kx] * s[ky * pw + j * sw + kx]; o[j] = r; } } } }
// Product of matrices, the right one packed by 8 columns; the share counts blocks of 6 rows.
KERNEL(product) { F *out = P(0), *x = P(1), *bp = P(2), *b = P(6); I m = a[3], k = a[4], n = a[5]; F w[k * 6] __attribute__((aligned(16)));
  for (I r = from * 6; r < to * 6 && r < m; r += 6) { I rows = m - r < 6 ? m - r : 6;
    for (I i = 0; i < k; i++) for (I e = 0; e < 6; e++) w[i * 6 + e] = e < rows ? x[(r + e) * k + i] : 0;
    for (I j = 0; j < n; j += 8) { micro(bp + j * k, w, k, 0, out + r * n + j, n, rows, n - j < 8 ? n - j : 8); }
    if (b) for (I e = 0; e < rows; e++) { F* o = out + (r + e) * n; I j = 0; for (; j + 4 <= n; j += 4) ST(o + j, ADD(LD(o + j), LD(b + j))); for (; j < n; j++) o[j] += b[j]; } } }
KERNEL(pack8) { F *out = P(0), *x = P(1); I k = a[2], n = a[3]; for (I j = 0; j < n; j += 8) for (I i = 0; i < k; i++) for (I e = 0; e < 8; e++) out[j * k + i * 8 + e] = j + e < n ? x[i * n + j + e] : 0; }
KERNEL(pack4) { F *out = P(0), *x = P(1); I m = a[2], k = a[3]; for (I r = 0; r < m; r += 4) for (I i = 0; i < k; i++) for (I e = 0; e < 4; e++) out[r * k + i * 4 + e] = r + e < m ? x[(r + e) * k + i] : 0; }
static inline V vexp(V x) { // e^x by a power of two and a polynomial, relative error about 1e-7
  x = wasm_f32x4_max(wasm_f32x4_min(x, SP(88.0f)), SP(-87.3f)); V n = wasm_f32x4_nearest(MUL(x, SP(1.44269504f)));
  V r = MA(n, SP(-0.693359375f), x); r = MA(n, SP(2.12194440e-4f), r);
  V p = MA(MA(MA(MA(MA(SP(1.9875691500e-4f), r, SP(1.3981999507e-3f)), r, SP(8.3334519073e-3f)), r, SP(4.1665795894e-2f)), r, SP(1.6666665459e-1f)), r, SP(5.0000001201e-1f));
  p = MA(MUL(r, r), p, ADD(r, SP(1))); return wasm_i32x4_add(p, wasm_i32x4_shl(wasm_i32x4_trunc_sat_f32x4(n), 23)); }
static inline V verf(V x) { V s = wasm_v128_and(x, wasm_i32x4_splat(0x80000000)), y = wasm_f32x4_abs(x), t = wasm_f32x4_div(SP(1), MA(SP(0.3275911f), y, SP(1)));
  V p = MUL(t, MA(MA(MA(MA(SP(1.061405429f), t, SP(-1.453152027f)), t, SP(1.421413741f)), t, SP(-0.284496736f)), t, SP(0.254829592f)));
  return wasm_v128_or(wasm_f32x4_sub(SP(1), MUL(p, vexp(wasm_f32x4_neg(MUL(y, y))))), s); }
// One-number functions; the share counts blocks of 256 numbers.
KERNEL(unary) { F *out = P(0), *x = P(1); I n = a[2], op = a[3]; V al = SP(FL(4)), be = SP(FL(5)), one = SP(1), zero = SP(0), half = SP(0.5f), root = SP(0.70710678118f); I end = to * 256 < n ? to * 256 : n;
  for (I i = from * 256; i < end; i += 4) { V v; F t[4]; I left = end - i; if (left < 4) { for (I e = 0; e < 4; e++) t[e] = e < left ? x[i + e] : 0; v = LD(t); } else v = LD(x + i); V r;
    switch (op) { case 0: r = wasm_f32x4_max(v, zero); break; case 1: r = wasm_f32x4_max(zero, wasm_f32x4_min(one, MA(v, al, be))); break;
      case 2: r = wasm_f32x4_div(one, ADD(one, vexp(wasm_f32x4_neg(v)))); break; case 3: r = verf(v); break; case 4: r = MUL(MUL(v, half), ADD(one, verf(MUL(v, root)))); break;
      case 5: r = wasm_f32x4_sqrt(v); break; case 6: r = MUL(v, v); break; default: r = MA(v, al, be); }
    if (left < 4) { ST(t, r); for (I e = 0; e < left; e++) out[i + e] = t[e]; } else ST(out + i, r); } }
// Two numbers each: rows of n, the second operand a row, one number per row or the same size; the share counts rows.
KERNEL(binary) { F *out = P(0), *x = P(1), *y = P(2); I n = a[3], op = a[4], ystep = a[5], yrow = a[6];
  for (I r = from; r < to; r++) { F *o = out + r * n, *p = x + r * n, *q = y + r * yrow; I i = 0; V k = SP(*q);
#define EACH(f, s) { for (; i + 4 <= n; i += 4) { V u = LD(p + i), v = ystep ? LD(q + i) : k; ST(o + i, f(u, v)); } for (; i < n; i++) { F v = ystep ? q[i] : *q; o[i] = p[i] s v; } } break
    switch (op) { case 0: EACH(wasm_f32x4_add, +); case 1: EACH(wasm_f32x4_mul, *); case 2: EACH(wasm_f32x4_sub, -); default: EACH(wasm_f32x4_div, /); } } }
KERNEL(softmax) { F *out = P(0), *x = P(1); I n = a[2]; for (I r = from; r < to; r++) { F *p = x + r * n, *o = out + r * n, top = p[0], sum = 0; I i; for (i = 1; i < n; i++) if (p[i] > top) top = p[i];
    V t = SP(top), s = SP(0); for (i = 0; i + 4 <= n; i += 4) { V v = vexp(wasm_f32x4_sub(LD(p + i), t)); ST(o + i, v); s = ADD(s, v); } sum = wasm_f32x4_extract_lane(s, 0) + wasm_f32x4_extract_lane(s, 1) + wasm_f32x4_extract_lane(s, 2) + wasm_f32x4_extract_lane(s, 3);
    for (; i < n; i++) { V v = vexp(SP(p[i] - top)); o[i] = wasm_f32x4_extract_lane(v, 0); sum += o[i]; } V d = SP(1 / sum); for (i = 0; i + 4 <= n; i += 4) ST(o + i, MUL(LD(o + i), d)); for (; i < n; i++) o[i] /= sum; } }
KERNEL(mean) { F *out = P(0), *x = P(1); I n = a[2]; for (I r = from; r < to; r++) { V s = SP(0); F t = 0; I i = 0; const F* p = x + r * n; for (; i + 4 <= n; i += 4) s = ADD(s, LD(p + i)); for (; i < n; i++) t += p[i]; out[r] = (t + wasm_f32x4_extract_lane(s, 0) + wasm_f32x4_extract_lane(s, 1) + wasm_f32x4_extract_lane(s, 2) + wasm_f32x4_extract_lane(s, 3)) / n; } }
KERNEL(enlarge) { F *out = P(0), *x = P(1); I h = a[2], w = a[3], s = a[4]; for (I c = from; c < to; c++) for (I y = 0; y < h; y++) { F* o = out + (c * h * s + y * s) * w * s; const F* p = x + (c * h + y) * w; for (I i = 0; i < w; i++) for (I e = 0; e < s; e++) o[i * s + e] = p[i]; for (I e = 1; e < s; e++) __builtin_memcpy(o + e * w * s, o, w * s * 4); } }
KERNEL(shuffle2) { F *out = P(0), *x = P(1); I h = a[2], w = a[3]; for (I c = from; c < to; c++) for (I y = 0; y < h; y++) for (I ky = 0; ky < 2; ky++) { const F *p = x + ((c * 4 + ky * 2) * h + y) * w, *q = p + h * w; F* o = out + (c * h * 2 + y * 2 + ky) * w * 2; I i = 0; for (; i + 4 <= w; i += 4) { V u = LD(p + i), v = LD(q + i); ST(o + i * 2, wasm_i32x4_shuffle(u, v, 0, 4, 1, 5)); ST(o + i * 2 + 4, wasm_i32x4_shuffle(u, v, 2, 6, 3, 7)); } for (; i < w; i++) { o[i * 2] = p[i]; o[i * 2 + 1] = q[i]; } } }
KERNEL(maxpool2) { F *out = P(0), *x = P(1); I h = a[2], w = a[3]; for (I c = from; c < to; c++) for (I y = 0; y < h; y++) { const F *p = x + (c * h + y) * w, *q = y + 1 < h ? p + w : p; F* o = out + (c * h + y) * w; I i = 0; for (; i + 5 <= w; i += 4) ST(o + i, wasm_f32x4_max(wasm_f32x4_max(LD(p + i), LD(p + i + 1)), wasm_f32x4_max(LD(q + i), LD(q + i + 1)))); for (; i < w; i++) { F m = p[i] > q[i] ? p[i] : q[i]; if (i + 1 < w) { if (p[i + 1] > m) m = p[i + 1]; if (q[i + 1] > m) m = q[i + 1]; } o[i] = m; } } }
