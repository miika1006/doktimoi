/**
 * Every Word file of the test documents, today and here. Writes `work/office/word/`: both texts (`today/`, `own/`), the
 * files under short names for LibreOffice (`in/`) and the list of names, all for compare-word.py.
 */
import fs from 'node:fs';
import path from 'node:path';
import { documents, CORPORA, product, workIn } from '../paths.mjs';
import { word } from './docx.mjs';
process.env.DOKTIMOI_OCR = 'off';
const { convert } = await product('scripts/sources.mjs');
const noPictures = { ocr: async () => ({ text: '', confidence: 0, disabled: true }) };
workIn('office/word');
for (const folder of ['in', 'today', 'own']) fs.mkdirSync(folder, { recursive: true });
const names = {},
  ms = { today: 0, own: 0 };
for (const [i, file] of documents(/\.doc[xm]$/i)
  .filter(file => file.startsWith(CORPORA))
  .entries()) {
  const id = `d${String(i).padStart(3, '0')}`,
    bytes = fs.readFileSync(file);
  names[id] = path.relative(CORPORA, file);
  fs.writeFileSync(`in/${id}.docx`, bytes);
  for (const [kind, read] of [
    ['today', async () => (await convert(file, bytes, noPictures)).chunks.map(chunk => chunk.text).join('\n')],
    ['own', async () => word(bytes)],
  ]) {
    const start = performance.now();
    try {
      const text = await read();
      ms[kind] += performance.now() - start;
      fs.writeFileSync(`${kind}/${id}.txt`, text);
    } catch (error) {
      console.log(kind, 'fails on', names[id], error.message.slice(0, 120));
    }
  }
}
fs.writeFileSync('names.json', JSON.stringify(names));
console.log(Object.keys(names).length, 'files; ms today', Math.round(ms.today), 'own', Math.round(ms.own));
