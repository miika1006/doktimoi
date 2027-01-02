/**
 * Compiles the C files of this folder to WebAssembly with clang 18 and wasm-ld. With --check it changes nothing and fails
 * when a committed file is not what the source gives. Fetches the sources of libwebp, whose decoder reads WebP.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url));
// Names are left out: the linker would write the output file's own name into the module.
const COMMON = ['--target=wasm32', '-O3', '-msimd128', '-mbulk-memory', '-nostdlib', '-ffreestanding', '-fno-builtin-memset', '-Wl,--strip-all'];
const DECODER = ['-fno-builtin-memcpy', '-Wl,--no-entry,--export=__heap_base,--max-memory=4294967296'];
// Several threads share one memory, and each needs a stack of its own in it.
const THREADED = [
  '-mrelaxed-simd',
  '-matomics',
  '-Wl,--no-entry,--import-memory,--shared-memory,--max-memory=2147483648,--export=__stack_pointer,--export=__heap_base,-z,stack-size=8388608',
];
const check = process.argv.includes('--check'),
  folder = fs.mkdtempSync(path.join(os.tmpdir(), 'own-readers-'));
const CLANG = process.env.CLANG ?? 'clang-18';
const FILES = {
  'recognition/kernels': THREADED,
  'pictures/jpeg': DECODER,
  'pictures/jpeg2000': DECODER,
  'pictures/webp': libwebp('v1.5.0', 'a4d7a715337ded4451fec90ff8ce79728e04126c'),
};
/** The decoder's sources and options. Its headers ask for a C library, of which webp.c has the few functions it uses. */
function libwebp(tag, commit) {
  const git = (...args) => execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(),
    from = path.join(folder, 'libwebp'),
    headers = path.join(folder, 'include');
  git('clone', '--depth', '1', '--branch', tag, 'https://github.com/webmproject/libwebp.git', from);
  if (git('-C', from, 'rev-parse', 'HEAD') !== commit) throw new Error(`libwebp ${tag} is not ${commit}`);
  fs.mkdirSync(headers);
  const functions = {
    stdlib: 'void *malloc(size_t n); void *calloc(size_t n, size_t s); void free(void *p); int abs(int x); void abort(void);',
    string:
      'void *memcpy(void *d, const void *s, size_t n); void *memset(void *d, int c, size_t n); void *memmove(void *d, const void *s, size_t n); int memcmp(const void *a, const void *b, size_t n);',
    assert: '#define assert(x) ((void)0)',
    inttypes: '#include <stdint.h>',
    stdio: '',
    math: '',
  };
  for (const [name, text] of Object.entries(functions)) fs.writeFileSync(path.join(headers, `${name}.h`), `#pragma once\n#include <stddef.h>\n${text}\n`);
  const own = execFileSync(CLANG, ['-print-resource-dir'], { encoding: 'utf8' }).trim();
  const sources = [
    ...fs
      .readdirSync(path.join(from, 'src/dec'))
      .filter(file => file.endsWith('.c'))
      .sort()
      .map(file => `dec/${file}`),
    ...['alpha_processing', 'cpu', 'dec', 'dec_clip_tables', 'filters', 'lossless', 'rescaler', 'upsampling', 'yuv'].map(name => `dsp/${name}.c`),
    ...['bit_reader', 'color_cache', 'filters', 'huffman', 'quant_levels_dec', 'rescaler', 'random', 'thread'].map(name => `utils/${name}_utils.c`),
    'utils/utils.c',
  ];
  return [
    ...DECODER,
    '-Os',
    '-mno-simd128',
    '-nostdlibinc',
    '-isystem',
    headers,
    '-isystem',
    path.join(own, 'include'),
    '-I',
    from,
    '-DNDEBUG',
    '-ffunction-sections',
    '-Wl,--gc-sections',
    ...sources.map(file => path.join(from, 'src', file)),
  ];
}
let failed = false;
for (const [name, options] of Object.entries(FILES)) {
  const out = path.join(folder, path.basename(name) + '.wasm'),
    kept = path.join(HERE, name + '.wasm');
  execFileSync(CLANG, [...COMMON, ...options, '-o', out, path.join(HERE, name + '.c')], { stdio: 'inherit' });
  const made = fs.readFileSync(out),
    same = fs.existsSync(kept) && made.equals(fs.readFileSync(kept));
  console.log(name, made.length, 'bytes', same ? 'as committed' : 'different from the committed file');
  if (!check && !same) fs.writeFileSync(kept, made);
  failed ||= check && !same;
}
fs.rmSync(folder, { recursive: true });
process.exitCode = failed ? 1 : 0;
