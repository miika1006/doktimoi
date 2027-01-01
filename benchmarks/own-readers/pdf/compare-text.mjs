/** Text of every PDF today and here, both through the product's own line and paragraph code. Argument: part/parts; writes r<part>.json for sum-text.mjs. */
import { CORPORA, PRODUCT, documents, product, workIn } from '../paths.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { Doc, readPage } from './pdf.mjs';
workIn('pdf');
const R = PRODUCT;
const { pageLines, documentText, boldFont, monospaced } = await product('scripts/pdftext.mjs');
const pdfjs = await product('node_modules/pdfjs-dist/legacy/build/pdf.mjs');
const base = R + 'node_modules/pdfjs-dist/';
const [pi, pn] = (process.argv[2] ?? '0/1').split('/').map(Number);
const files = documents(/\.pdf$/i).filter(file => file.startsWith(CORPORA));
const rows = [];
const BOLD = /bold|black|heavy|semibold|demibold|extrabold|ultrabold/i;
for (const f of files.filter((_, i) => i % pn === pi)) {
  const buf = fs.readFileSync(f);
  const row = { file: path.basename(f), dir: path.relative(CORPORA, f).split(path.sep)[0] };
  let t = performance.now();
  try {
    const d = new Doc(buf);
    const raw = d.pages().map(p => readPage(d, p));
    const lines = raw.map(p => {
      const byId = new Map(p.fonts.map(x => [x.id, x]));
      return pageLines(
        p.items,
        n => BOLD.test(byId.get(n)?.name ?? ''),
        n => monospaced({ isMonospace: !!((d.get(byId.get(n)?.desc?.get?.('Flags')) ?? 0) & 1), name: byId.get(n)?.name }),
      );
    });
    row.own = documentText(lines);
    row.ownMs = performance.now() - t;
    row.notes = [...d.notes];
    row.rebuilt = d.rebuilt;
    row.missing = raw.reduce((s, p) => s + p.fonts.reduce((q, x) => q + x.missing, 0), 0);
    row.pages = raw.map(p => ({ box: p.box, rot: p.rot, paths: p.paths, shown: p.shown, images: p.images.map(({ stream, ...i }) => i) }));
  } catch (e) {
    row.error = e.stack.split('\n').slice(0, 2).join(' ');
  }
  t = performance.now();
  try {
    const doc = await pdfjs.getDocument({
      data: new Uint8Array(buf),
      isEvalSupported: false,
      fontExtraProperties: true,
      verbosity: 0,
      cMapUrl: base + 'cmaps/',
      cMapPacked: true,
      standardFontDataUrl: base + 'standard_fonts/',
      useSystemFonts: false,
      wasmUrl: base + 'wasm/',
    }).promise;
    const lines = [];
    for (let n = 1; n <= doc.numPages; n++) {
      const p = await doc.getPage(n),
        c = await p.getTextContent();
      await p.getOperatorList();
      const of = test => name => {
        try {
          return test(p.commonObjs.get(name));
        } catch {
          return false;
        }
      };
      lines.push(pageLines(c.items, of(boldFont), of(monospaced)));
      p.cleanup();
    }
    row.js = documentText(lines);
    row.jsMs = performance.now() - t;
    await doc.destroy();
  } catch (e) {
    row.jsError = e.message;
  }
  rows.push(row);
}
fs.writeFileSync(`r${pi}.json`, JSON.stringify(rows));
process.exit(0);
