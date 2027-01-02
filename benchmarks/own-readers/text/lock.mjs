/** The index lock: a folder whose time is renewed, understood by earlier versions too. */
import fs from 'node:fs/promises';
/** Windows refuses a name for a moment while its folder is being removed, and answers the same without write access. */
const REFUSES = process.platform === 'win32' ? 1000 : 0;
export async function lock(dir, { stale = 60000, update = 5000, retries = 0, min = 100, max = 1000, onLost } = {}) {
  let refused;
  for (let n = 0, wait = min; ; n++) {
    try {
      await fs.mkdir(dir);
      break;
    } catch (e) {
      if (!['EEXIST', 'EPERM', 'EACCES'].includes(e.code)) throw e;
      const s = await fs.stat(dir).catch(x => (x.code === 'ENOENT' || (REFUSES && x.code === 'EPERM') ? null : Promise.reject(x)));
      // Only refusals in a row count: many processes that take turns each meet one now and then.
      if (e.code === 'EEXIST' || s) refused = undefined;
      else if (performance.now() - (refused ??= performance.now()) >= REFUSES) throw e;
      if (!s) {
        await new Promise(r => setTimeout(r, 10));
        continue;
      }
      if (Date.now() - s.mtimeMs > stale) {
        const old = `${dir}.${process.pid}.${Math.random().toString(36).slice(2)}`;
        const taken = await fs.rename(dir, old).then(
          () => true,
          () => false,
        );
        if (taken) await fs.rmdir(old).catch(() => {});
        continue;
      }
      if (n >= retries) throw Object.assign(new Error('Lock file is already being held'), { code: 'ELOCKED' });
      await new Promise(r => setTimeout(r, wait));
      wait = Math.min(max, wait * 2);
    }
  }
  let mine = (await fs.stat(dir)).mtimeMs,
    lost = false;
  const timer = setInterval(async () => {
    try {
      const s = await fs.stat(dir);
      if (Math.abs(s.mtimeMs - mine) > 2000 && s.mtimeMs !== mine) throw new Error('taken over');
      const now = new Date();
      await fs.utimes(dir, now, now);
      mine = (await fs.stat(dir)).mtimeMs;
    } catch (e) {
      clearInterval(timer);
      lost = true;
      onLost?.(e);
    }
  }, update);
  timer.unref();
  return async () => {
    clearInterval(timer);
    if (!lost) await fs.rmdir(dir);
  };
}
