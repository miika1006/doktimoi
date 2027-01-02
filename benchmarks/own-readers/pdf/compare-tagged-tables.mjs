/**
 * Branch 1 of the plan, tried in the product's own line code: which rows and words of the test PDFs change?
 * First: git apply benchmarks/own-readers/pdf/tagged-tables.patch. Argument: part/parts. Writes both texts of files with such tables to work/pdf/tables/.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { CORPORA, PRODUCT, documents, product, workIn } from '../paths.mjs';
const scripts = path.join(PRODUCT, 'scripts');
const committed = execFileSync('git', ['show', 'HEAD:./pdftext.mjs'], { cwd: scripts, encoding: 'utf8' });
workIn('pdf');
fs.mkdirSync('tables', { recursive: true });
const [part, parts] = (process.argv[2] ?? '0/1').split('/').map(Number);
fs.writeFileSync(`pdftext-${part}.mjs`, committed.replace("'./code.mjs'", JSON.stringify(pathToFileURL(path.join(scripts, 'code.mjs')).href)));
const before = await import(pathToFileURL(path.resolve(`pdftext-${part}.mjs`)).href);
const after = await product('scripts/pdftext.mjs');
const pdfjs = await product('node_modules/pdfjs-dist/legacy/build/pdf.mjs');
const base = `${PRODUCT}node_modules/pdfjs-dist/`.replaceAll('\\', '/');
const flat = text => text.replace(/[\s\v\u00ad\u2010-]+/g, '');
const count = text => {
  const words = new Map();
  for (const word of text.match(/[\p{L}\p{N}]+/gu) ?? []) words.set(word, (words.get(word) ?? 0) + 1);
  return words;
};
const more = (a, b) => [...a].filter(([word, n]) => (b.get(word) ?? 0) < n).map(([word]) => word);
const sum = { files: 0, withTables: 0, rows: 0, whole: 0, otherFilesChanged: 0 };
for (const file of documents(/\.pdf$/i).filter((_, i) => i % parts === part)) {
  const task = pdfjs.getDocument({
    data: new Uint8Array(fs.readFileSync(file)),
    fontExtraProperties: true,
    verbosity: 0,
    cMapUrl: `${base}cmaps/`,
    cMapPacked: true,
    standardFontDataUrl: `${base}standard_fonts/`,
    wasmUrl: `${base}wasm/`,
  });
  const doc = await task.promise;
  const old = [],
    now = [],
    rows = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const page = await doc.getPage(n);
    const items = after.tableItems((await page.getTextContent({ includeMarkedContent: true })).items, await page.getStructTree());
    // Fonts are known only after the operator list.
    await page.getOperatorList();
    const font = test => name => page.commonObjs.has(name) && test(page.commonObjs.get(name));
    rows.push(...items.filter(item => item.table).map(item => item.str.split('\n')[0]));
    old.push(before.pageLines((await page.getTextContent()).items, font(before.boldFont), font(before.monospaced)));
    now.push(after.pageLines(items, font(after.boldFont), font(after.monospaced)));
    page.cleanup();
  }
  const [a, b] = [before.documentText(old).join('\n\n'), after.documentText(now).join('\n\n')];
  sum.files++;
  if (!rows.length) sum.otherFilesChanged += a !== b;
  else {
    const filled = rows.filter(row => row.split('|').filter(cell => /[\p{L}\p{N}]/u.test(cell)).length > 1);
    sum.withTables++;
    sum.rows += filled.length;
    sum.whole += filled.filter(row => flat(b).includes(flat(row))).length;
    const name = path.basename(file, '.pdf');
    fs.writeFileSync(`tables/${name}.before.md`, a);
    fs.writeFileSync(`tables/${name}.after.md`, b);
    const [x, y] = [count(a), count(b)];
    console.log(path.relative(CORPORA, file), '| fewer:', more(x, y).join(' '), '| more:', more(y, x).join(' '));
  }
  await task.destroy();
}
console.log(JSON.stringify(sum));
process.exit(0);
