/**
 * The same words in EMF and WMF drawings as in the page that LibreOffice makes of them? Takes the drawings out of the
 * test documents and, as further arguments, single files. `--text` prints each drawing's lines.
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { documents, product, workIn } from '../paths.mjs';
import { zip } from '../text/zip.mjs';
import { metafile } from './metafile.mjs';
const single = process.argv
    .slice(2)
    .filter(file => file !== '--text')
    .map(file => path.resolve(file)),
  show = process.argv.includes('--text');
workIn('office/drawings');
process.env.DOKTIMOI_OCR = 'off';
const { pageLines, documentText } = await product('scripts/pdftext.mjs'),
  { createExtraction } = await product('scripts/extraction.mjs');
const drawings = new Map(),
  add = (name, bytes) => drawings.set(createHash('sha256').update(bytes).digest('hex').slice(0, 12), { name, bytes });
for (const file of documents(/\.(docx|docm|pptx|pptm|xlsx|xlsm)$/i)) {
  let archive;
  try {
    archive = zip(fs.readFileSync(file));
  } catch {
    continue;
  }
  for (const part of archive.names.filter(name => /\.(emf|wmf)$/i.test(name))) add(`${path.basename(file)}: ${part}`, archive.read(part));
}
for (const file of single) add(path.basename(file), fs.readFileSync(file));
const ending = name => (/emf$/i.test(name) ? 'emf' : 'wmf'),
  wanted = [...drawings].filter(([id]) => !fs.existsSync(`${id}.pdf`));
for (const [id, { name, bytes }] of wanted) fs.writeFileSync(`${id}.${ending(name)}`, bytes);
if (wanted.length)
  execFileSync(
    'soffice',
    [`-env:UserInstallation=file://${process.cwd()}/profile`, '--headless', '--convert-to', 'pdf', ...wanted.map(([id, { name }]) => `${id}.${ending(name)}`)],
    { stdio: 'ignore', timeout: 300_000 },
  );
const words = text => text.normalize('NFC').match(/[\p{L}\p{N}]{2,}/gu) ?? [],
  missing = (from, other) => {
    const left = new Map();
    for (const word of other) left.set(word, (left.get(word) ?? 0) + 1);
    return from.filter(word => !left.get(word) || !left.set(word, left.get(word) - 1));
  };
const reader = createExtraction();
let all = 0,
  lost = 0,
  added = 0,
  withText = 0;
for (const [id, { name, bytes }] of drawings) {
  const { parts, bitmaps } = metafile(bytes),
    own = parts.flatMap(part => documentText([pageLines(part, font => font === 'bold')])).filter(Boolean),
    pdf = fs.existsSync(`${id}.pdf`) ? await reader.pdf(fs.readFileSync(`${id}.pdf`)) : null,
    there = words(
      pdf
        ? pdf.segments
            .filter(s => /extracted/.test(s.location))
            .map(s => s.text)
            .join('\n')
        : '',
    ),
    here = words(own.join('\n')),
    only = missing(there, here),
    extra = missing(here, there);
  all += there.length;
  lost += only.length;
  added += extra.length;
  if (here.length) withText++;
  console.log(
    `${name.slice(-58).padEnd(58)} ${String(there.length).padStart(4)} there ${String(here.length).padStart(4)} here ${String(bitmaps.length).padStart(3)} bitmaps`,
    pdf ? '' : 'no page from LibreOffice',
    only.length ? `| only there: ${only.slice(0, 8).join(' ')}` : '',
    extra.length ? `| only here: ${extra.slice(0, 8).join(' ')}` : '',
  );
  if (show && own.length) console.log(own.join('\n--\n').replace(/^/gm, '    '));
}
console.log(`${drawings.size} drawings, ${withText} with text; ${all} words there, ${lost} only there, ${added} only here`);
await reader.close();
