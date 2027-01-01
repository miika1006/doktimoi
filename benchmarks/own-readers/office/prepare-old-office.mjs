/** Copies the .doc and .ppt files of Apache POI's tests to `work/office/in/` under short names for LibreOffice. */
import fs from 'node:fs';
import path from 'node:path';
import { workIn } from '../paths.mjs';
workIn('office');
const names = {};
for (const [ending, folder] of [
  ['doc', 'document'],
  ['ppt', 'slideshow'],
]) {
  fs.mkdirSync(`in/${ending}`, { recursive: true });
  const from = `poi/test-data/${folder}`;
  // Files made by fuzzers are for the damage tests, not for comparing words.
  const files = fs
    .readdirSync(from)
    .filter(file => file.endsWith(`.${ending}`))
    .sort();
  for (const [i, file] of files.entries()) {
    if (/clusterfuzz|crash-/.test(file)) continue;
    const id = ending + String(i).padStart(3, '0');
    names[id] = file;
    fs.copyFileSync(path.join(from, file), `in/${ending}/${id}.${ending}`);
  }
}
fs.writeFileSync('names.json', JSON.stringify(names));
console.log(Object.keys(names).length, 'files');
