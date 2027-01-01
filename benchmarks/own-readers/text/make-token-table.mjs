/** Packs the vocabulary of o200k_base into one file for tokens.mjs. */
import { PRODUCT } from '../paths.mjs';
import fs from 'node:fs';
import zlib from 'node:zlib';
const o = JSON.parse(fs.readFileSync(PRODUCT + 'node_modules/tiktoken/encoders/o200k_base.json', 'utf8'));
const toks = [];
for (const line of o.bpe_ranks.split('\n')) {
  const p = line.split(' ');
  if (p.length < 3) continue;
  let n = Number(p[1]);
  for (let i = 2; i < p.length; i++) toks[n++] = Buffer.from(p[i], 'base64');
}
const head = Buffer.alloc(4);
head.writeUInt32LE(toks.length);
const table = Buffer.concat([head, Buffer.from(Uint8Array.from(toks, t => t.length)), ...toks]);
const packed = zlib.brotliCompressSync(table, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 11, [zlib.constants.BROTLI_PARAM_LGWIN]: 24 } });
fs.mkdirSync(new URL('../work/', import.meta.url), { recursive: true });
fs.writeFileSync(new URL('../work/o200k.bin', import.meta.url), packed);
console.log(
  toks.length,
  'tokens, the longest',
  toks.reduce((most, t) => Math.max(most, t.length), 0),
  'bytes; table',
  table.length,
  'packed',
  packed.length,
  'bytes',
);
