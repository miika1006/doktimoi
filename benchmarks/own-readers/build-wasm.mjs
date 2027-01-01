/**
 * Compiles the C files of this folder to WebAssembly with clang 18 and wasm-ld. With --check it changes nothing and fails
 * when a committed file is not what the source gives.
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
const FILES = { 'recognition/kernels': THREADED, 'pictures/jpeg': DECODER, 'pictures/jpeg2000': DECODER };
const check = process.argv.includes('--check'),
  folder = fs.mkdtempSync(path.join(os.tmpdir(), 'own-readers-'));
let failed = false;
for (const [name, options] of Object.entries(FILES)) {
  const out = path.join(folder, path.basename(name) + '.wasm'),
    kept = path.join(HERE, name + '.wasm');
  execFileSync(process.env.CLANG ?? 'clang-18', [...COMMON, ...options, '-o', out, path.join(HERE, name + '.c')], { stdio: 'inherit' });
  const made = fs.readFileSync(out),
    same = fs.existsSync(kept) && made.equals(fs.readFileSync(kept));
  console.log(name, made.length, 'bytes', same ? 'as committed' : 'different from the committed file');
  if (!check && !same) fs.writeFileSync(kept, made);
  failed ||= check && !same;
}
fs.rmSync(folder, { recursive: true });
process.exitCode = failed ? 1 : 0;
