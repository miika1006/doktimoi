/** Counts o200k_base tokens, and cuts a text to a number of them. */
import fs from 'node:fs';
import zlib from 'node:zlib';
const TABLE = new URL('../work/o200k.bin', import.meta.url);
if (!fs.existsSync(TABLE)) await import('./make-token-table.mjs');
const BITS = 18,
  M = 1 << BITS,
  LONGEST = 128;
const f = zlib.brotliDecompressSync(fs.readFileSync(TABLE));
const N = f.readUInt32LE(0),
  len = f.subarray(4, 4 + N),
  from = new Uint32Array(N + 1),
  slots = new Uint32Array(M);
const hash = (b, a, e) => {
  let h = 2166136261;
  for (let i = a; i < e; i++) h = Math.imul(h ^ b[i], 16777619);
  return (h ^ (h >>> 15)) & (M - 1);
};
// Places of the tokens and the hash slots that find them: 6 ms, against 0.5 MB more in the file.
for (let i = 0, p = 4 + N; i < N; i++) {
  const e = p + len[i];
  from[i] = p;
  let h = hash(f, p, e);
  while (slots[h]) h = (h + 1) & (M - 1);
  slots[h] = i + 1;
  p = e;
}
function rank(b, a, e) {
  if (e - a > LONGEST) return -1;
  for (let h = hash(b, a, e); ; h = (h + 1) & (M - 1)) {
    const r = slots[h] - 1;
    if (r < 0) return -1;
    if (len[r] !== e - a) continue;
    let q = from[r],
      i = a;
    while (i < e && f[q] === b[i]) {
      q++;
      i++;
    }
    if (i === e) return r;
  }
}
const split =
  /[^\r\n\p{L}\p{N}]?[\p{Lu}\p{Lt}]*[\p{Ll}\p{Lm}\p{Lo}\p{M}]+(?:'[sS]|'[tT]|'[rR][eE]|'[vV][eE]|'[mM]|'[lL][lL]|'[dD])?|[^\r\n\p{L}\p{N}]?[\p{Lu}\p{Lt}]+[\p{Ll}\p{Lm}\p{Lo}\p{M}]*(?:'[sS]|'[tT]|'[rR][eE]|'[vV][eE]|'[mM]|'[lL][lL]|'[dD])?|\p{N}{1,3}| ?[^\s\p{L}\p{N}]+[\r\n/]*|\s*[\r\n]+|\s+(?!\S)|\s+/gu;
const enc = new TextEncoder(),
  memo = new Map();
let buf = new Uint8Array(4096);
/** Ends of the tokens of a piece, in bytes. */
function merge(b, n) {
  const ends = [];
  if (rank(b, 0, n) >= 0) return [n];
  let next = Array.from({ length: n + 1 }, (_, i) => i + 1),
    prev = Array.from({ length: n + 1 }, (_, i) => i - 1),
    pair = new Int32Array(n + 1).fill(-1);
  for (let i = 0; i + 2 <= n; i++) pair[i] = rank(b, i, i + 2);
  for (;;) {
    let best = -1;
    for (let i = 0; i < n; i = next[i]) if (pair[i] >= 0 && (best < 0 || pair[i] < pair[best])) best = i;
    if (best < 0) break;
    const k = next[best],
      e = next[k];
    next[best] = e;
    if (e <= n) prev[e] = best;
    pair[k] = -1;
    pair[best] = e < n ? rank(b, best, next[e]) : -1;
    const p = prev[best];
    if (p >= 0) pair[p] = rank(b, p, e);
  }
  for (let i = 0; i < n; i = next[i]) ends.push(next[i]);
  return ends;
}
export function count(text) {
  let n = 0;
  for (const [s] of text.matchAll(split)) {
    let c = memo.get(s);
    if (c === undefined) {
      if (s.length * 3 > buf.length) buf = new Uint8Array(s.length * 3);
      const { written } = enc.encodeInto(s, buf);
      c = merge(buf, written).length;
      if (memo.size < 60000) memo.set(s, c);
    }
    n += c;
  }
  return n;
}
