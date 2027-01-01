/** Letters for text whose font is not in the PDF: `letter(character)` gives `{ width, path }` in 1/512 em (make-letters.mjs). */
import { workIn } from '../paths.mjs';
import fs from 'node:fs';
import zlib from 'node:zlib';
let table;
function load() {
  const from = process.cwd();
  workIn('pdf');
  const b = zlib.brotliDecompressSync(fs.readFileSync('letters.bin'));
  process.chdir(from);
  table = new Map();
  let p = 0,
    u = 0;
  const get = () => {
    const v = b[p++];
    if (v !== 129) return v > 127 ? v - 256 : v;
    p += 2;
    return ((b[p - 2] | (b[p - 1] << 8)) << 16) >> 16;
  };
  while (p < b.length) {
    u += get();
    const width = get(),
      n = b[p] | (b[p + 1] << 8),
      path = [];
    p += 2;
    for (let i = 0, x = 0, y = 0; i < n; i++) {
      const op = 'MLQZ'[b[p++]],
        c = [op];
      for (let k = op === 'Z' ? 0 : op === 'Q' ? 2 : 1; k > 0; k--) c.push((x += get()), (y += get()));
      path.push(c);
    }
    table.set(u, { width, path });
  }
  // Marks that forms use and the font does not have.
  const line = (...points) => [...points.map(([x, y], i) => [i ? 'L' : 'M', x, y]), ['Z']];
  const tick = line([40, 190], [85, 230], [150, 140], [330, 380], [375, 345], [155, 50]),
    cross = line([60, 90], [100, 50], [210, 160], [320, 50], [360, 90], [250, 200], [360, 310], [320, 350], [210, 240], [100, 350], [60, 310], [170, 200]),
    box = [...line([30, 0], [30, 380], [410, 380], [410, 0]), ...line([60, 30], [380, 30], [380, 350], [60, 350])];
  for (const [codes, path] of [
    ['✓✔', tick],
    ['✗✘✕✖', cross],
    ['☐❏❑□', box],
    ['☑', [...box, ...tick]],
    ['☒', [...box, ...cross]],
  ])
    for (const c of codes) table.has(c.codePointAt(0)) || table.set(c.codePointAt(0), { width: 440, path });
}
export function letter(c) {
  if (!table) load();
  const u = c.codePointAt(0);
  return table.get(u) ?? table.get(c.normalize('NFKD').codePointAt(0));
}
