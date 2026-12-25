/**
 * Real pages with public checks: the old scans, tiny print, several columns and tables of olmOCR-bench
 * (https://huggingface.co/datasets/allenai/olmOCR-bench, ODC-BY 1.0). The pages stay out of this repository.
 *
 *   node benchmarks/ocr/olmocr-bench.mjs fetch <folder> [part]              300 pages, 121 MB, drawn as pictures at 180 dpi
 *   node benchmarks/ocr/read-pages.mjs . <folder>/<results> <folder>/pages
 *   node benchmarks/ocr/olmocr-bench.mjs score <folder> <folder>/<results>...
 *
 * All old scans and tiny print are used, and every third page of the other two groups in the order of their names. Part 1
 * and part 2 hold the rest of those two groups: pages that a change made after a look at the first 300 has not seen.
 * Text and order are checked as in the benchmark's own tests.py. Its table checks need HTML or Markdown tables;
 * Doktimoi prints a table row as one line, so here a cell must share a line with its neighbour or row heading.
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const COMMIT = '54a96a6fb6a2bd3b297e59869491db4d3625b711';
const DATASET = `https://huggingface.co/datasets/allenai/olmOCR-bench/resolve/${COMMIT}/bench_data`;
/** Check list, folder of its pages, and which pages are used: every nth. */
const GROUPS = [['old_scans', 'old_scans', 1], ['long_tiny_text', 'long_tiny_text', 1], ['multi_column', 'multi_column', 3], ['table_tests', 'tables', 3]];
const [command, folder, ...results] = process.argv.slice(2);
const pageName = pdf => pdf.replace('/', '__').replace(/\.pdf$/, '');
const checksOf = list => fs.readFileSync(path.join(folder, `${list}.jsonl`), 'utf8').split('\n').filter(Boolean).map(line => JSON.parse(line));

async function get(url) {
  for (let attempt = 1; ; attempt++) {
    try {
      const answer = await fetch(url);
      if (!answer.ok) throw new Error(`${answer.status} for ${url}`);
      return Buffer.from(await answer.arrayBuffer());
    } catch (error) { if (attempt === 4) throw error; }
  }
}

/** Draws the page as Doktimoi draws a page of a PDF: at 180 dpi, a very large sheet at less. */
async function drawn(pdfjs, base, data) {
  const task = pdfjs.getDocument({ data: new Uint8Array(data), isEvalSupported: false, verbosity: 0, cMapUrl: `${base}/cmaps/`, cMapPacked: true, standardFontDataUrl: `${base}/standard_fonts/`, wasmUrl: `${base}/wasm/`, useSystemFonts: false });
  try {
    const document = await task.promise, page = await document.getPage(1);
    const wanted = page.getViewport({ scale: 2.5 });
    const viewport = page.getViewport({ scale: 2.5 * Math.min(1, Math.sqrt(39_900_000 / (wanted.width * wanted.height))) });
    const surface = document.canvasFactory.create(Math.ceil(viewport.width), Math.ceil(viewport.height));
    await page.render({ canvasContext: surface.context, viewport }).promise;
    return surface.canvas.toBuffer('image/png');
  } finally { await task.destroy(); }
}

async function fetchPages() {
  const base = path.resolve(import.meta.dirname, '../../plugin/skills/doktimoi/node_modules/pdfjs-dist');
  const pdfjs = await import(pathToFileURL(path.join(base, 'legacy/build/pdf.mjs')).href);
  fs.mkdirSync(path.join(folder, 'pages'), { recursive: true });
  let made = 0;
  for (const [list, group, every] of GROUPS) {
    fs.writeFileSync(path.join(folder, `${list}.jsonl`), await get(`${DATASET}/${list}.jsonl`));
    const pdfs = [...new Set(checksOf(list).map(({ pdf }) => pdf))].filter(pdf => pdf.startsWith(`${group}/`)).sort();
    for (const pdf of pdfs.filter((_, k) => k % every === Number(results[0] ?? 0))) {
      const file = path.join(folder, 'pages', `${pageName(pdf)}.png`);
      if (fs.existsSync(file)) continue;
      fs.writeFileSync(file, await drawn(pdfjs, base.replaceAll('\\', '/'), await get(`${DATASET}/pdfs/${encodeURI(pdf)}`)));
      made++;
    }
  }
  console.log(`${made} pages drawn in ${path.join(folder, 'pages')}`);
}

const PLAIN = { '\u2018': "'", '\u2019': "'", '\u201a': "'", '\u201c': '"', '\u201d': '"', '\u201e': '"', '\uff3f': '_', '\u2013': '-', '\u2014': '-', '\u2011': '-', '\u2012': '-', '\u2212': '-', '\u00b5': '\u03bc' };
const plain = text => text.normalize('NFC').replace(/\s+/g, ' ').replace(new RegExp(`[${Object.keys(PLAIN).join('')}]`, 'g'), character => PLAIN[character]).trim();

/** Where the wanted text ends in a text, with at most `edits` letters different. */
function ends(wanted, text, edits) {
  const found = [];
  for (let at = text.indexOf(wanted); at >= 0; at = text.indexOf(wanted, at + 1)) found.push(at + wanted.length);
  if (found.length || !edits) return found;
  const row = Uint16Array.from({ length: wanted.length + 1 }, (_, i) => i);
  for (let j = 0; j < text.length; j++) {
    let diagonal = row[0];
    for (let i = 1; i <= wanted.length; i++) {
      const above = row[i];
      row[i] = Math.min(above + 1, row[i - 1] + 1, diagonal + (wanted[i - 1] === text[j] ? 0 : 1));
      diagonal = above;
    }
    if (row[wanted.length] <= edits) found.push(j + 1);
  }
  return found;
}

/** Whether a page's text passes one check, or undefined for kinds that say nothing about reading. */
function passes(check, raw) {
  const edits = check.max_diffs ?? 0;
  if (check.type === 'present' || check.type === 'absent') {
    const lower = text => check.case_sensitive === false ? text.toLowerCase() : text;
    let text = lower(plain(raw));
    if (check.first_n && check.last_n) text = text.slice(0, check.first_n) + text.slice(-check.last_n);
    else if (check.first_n) text = text.slice(0, check.first_n);
    else if (check.last_n) text = text.slice(-check.last_n);
    return ends(lower(plain(check.text)), text, edits).length > 0 === (check.type === 'present');
  }
  if (check.type === 'order') {
    const starts = wanted => ends(plain(wanted), plain(raw), edits).map(end => end - wanted.length);
    const [before, after] = [starts(check.before), starts(check.after)];
    return before.length > 0 && after.length > 0 && Math.min(...before) < Math.max(...after);
  }
  if (check.type !== 'table') return undefined;
  const cell = plain(check.cell), [before, after] = [[check.left, check.left_heading], [check.right]].map(list => list.filter(Boolean).map(plain));
  return raw.split('\n').map(plain).filter(Boolean).some(line => {
    const at = ends(cell, line, edits);
    return at.length > 0
      && before.every(text => { const places = ends(text, line, edits); return places.length > 0 && Math.min(...places) <= Math.max(...at) - cell.length + 1; })
      && after.every(text => { const places = ends(text, line, edits); return places.length > 0 && Math.max(...places) - text.length >= Math.min(...at) - 1; });
  });
}

function score() {
  const table = {}, answers = {};
  for (const result of results) for (const [list] of GROUPS) for (const check of checksOf(list)) {
    const name = pageName(check.pdf);
    if (!fs.existsSync(path.join(folder, 'pages', `${name}.png`))) continue;
    const passed = passes(check, fs.readFileSync(path.join(result, `${name}.txt`), 'utf8'));
    if (passed === undefined) continue;
    const kind = check.type !== 'table' ? check.type : check.left || check.left_heading || check.right ? 'row' : 'cell';
    const sum = (table[`${list}, ${kind}`] ??= {})[path.basename(result)] ??= { passed: 0, all: 0 };
    sum.all++;
    sum.passed += passed;
    (answers[check.id] ??= {})[path.basename(result)] = passed;
  }
  for (const [group, sums] of Object.entries(table)) console.log(group.padEnd(26), Object.entries(sums).map(([name, { passed, all }]) => `${name} ${(100 * passed / all).toFixed(1)} % (${passed}/${all})`).join('   '));
  // Which checks the readers answer differently, for a look at the pages.
  const differ = Object.entries(answers).filter(([, by]) => new Set(Object.values(by)).size > 1);
  fs.writeFileSync(path.join(folder, 'differences.json'), `${JSON.stringify(Object.fromEntries(differ), null, 1)}\n`);
}

if (command === 'fetch' && folder) await fetchPages();
else if (command === 'score' && results.length) score();
else throw new Error('Usage: node olmocr-bench.mjs fetch <folder> [part] | score <folder> <result folder>...');
