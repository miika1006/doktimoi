/** Many processes, a killed one, and earlier versions: does the lock hold? */
import { product, workIn } from '../paths.mjs';
import fs from 'node:fs';
import { lock } from './lock.mjs';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const self = fileURLToPath(import.meta.url);
workIn('text');
const f = 'lk/count',
  d = 'lk/write.lock';
if (process.argv[2] === 'w') {
  for (let i = 0; i < 60; i++) {
    const r = await lock(d, { retries: 3000, min: 1, max: 20 });
    const n = Number(fs.readFileSync(f));
    await new Promise(r => setTimeout(r, 1));
    fs.writeFileSync(f, String(n + 1));
    await r();
  }
} else if (process.argv[2] === 'hold') {
  await lock(d, { retries: 300, min: 1 });
  console.log('held');
  setInterval(() => {}, 1000);
} else {
  fs.mkdirSync('lk', { recursive: true });
  fs.writeFileSync(f, '0');
  let t = performance.now();
  await Promise.all(Array.from({ length: 8 }, () => new Promise(r => spawn(process.execPath, [self, 'w'], { stdio: 'inherit' }).on('exit', r))));
  console.log('8 processes × 60 steps:', fs.readFileSync(f, 'utf8'), 'in', Math.round(performance.now() - t), 'ms');
  const c = spawn(process.execPath, [self, 'hold']);
  await new Promise(r => c.stdout.once('data', r));
  c.kill('SIGKILL');
  t = performance.now();
  const r = await lock(d, { stale: 1500, retries: 100 });
  console.log('taken over from a killed process after', Math.round(performance.now() - t), 'ms');
  await r();
  const lib = (await product('node_modules/proper-lockfile/index.js')).default;
  const rel = await lib.lock('lk', { lockfilePath: d, realpath: false });
  console.log(
    'sees the lock of an older version:',
    await lock(d, {}).then(
      () => 'no',
      e => e.code,
    ),
  );
  await rel();
  const mine = await lock(d);
  console.log(
    'an older version sees this lock:',
    await lib.lock('lk', { lockfilePath: d, realpath: false }).then(
      () => 'no',
      e => e.code,
    ),
  );
  await mine();
  process.exit(0);
}
