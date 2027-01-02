import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { convert, safePath } from '../plugin/skills/doktimoi/scripts/sources.mjs';
import { officeCandidates, additionalOcrLines, createExtraction, tableCell } from '../plugin/skills/doktimoi/scripts/extraction.mjs';
import { areas, nonsense, places, rowsOfShapes } from '../plugin/skills/doktimoi/scripts/pdfplaces.mjs';
import { documentText, pageLines } from '../plugin/skills/doktimoi/scripts/pdftext.mjs';
import { openProject } from '../plugin/skills/doktimoi/scripts/doktimoi.mjs';
import { openIndex } from '../plugin/skills/doktimoi/scripts/store.mjs';

const fixtures = new URL('../examples/formats/', import.meta.url);

test('a form field does not pull the small line above it into its own line as a raised mark', () => {
  const at = (str, x, y, height, field) => ({ str, transform: [height, 0, 0, height, x, y], width: str.length * height / 2, height, fontName: '', hasEOL: false, field });
  const lines = pageLines([at('Presidential', 36, 624, 7.5), at('Election Campaign', 36, 616, 7.5), at('[ ]', 110, 616, 10, true)]);
  assert.deepEqual(lines.map(line => line.text), ['Presidential', 'Election Campaign [ ]']);
  const raised = pageLines([at('3', 46, 622, 6), at('10', 36, 616, 10), at('[ ]', 70, 616, 10, true)]);
  assert.equal(raised.length, 1);
});

test('Word superscripts and subscripts retain numerical and chemical meaning', async () => {
  const { default: JSZip } = await import('../plugin/skills/doktimoi/node_modules/jszip/lib/index.js');
  const zip = new JSZip();
  zip.file('[Content_Types].xml', '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
  zip.file('_rels/.rels', '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
  zip.file('word/document.xml', '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>Do not exceed 10</w:t></w:r><w:r><w:rPr><w:vertAlign w:val="superscript"/></w:rPr><w:t>3</w:t></w:r><w:r><w:t> requests. Formula H</w:t></w:r><w:r><w:rPr><w:vertAlign w:val="subscript"/></w:rPr><w:t>2</w:t></w:r><w:r><w:t>O.</w:t></w:r></w:p></w:body></w:document>');
  const result = await convert('limits.docx', await zip.generateAsync({ type: 'nodebuffer' }));
  assert.match(result.chunks[0].text, /Do not exceed 10<sup>3<\/sup> requests/);
  assert.match(result.chunks[0].text, /H<sub>2<\/sub>O/);
  assert.match(result.chunks[0].location, /^extracted-lines:/);
});

test('PDF OCR deduplication preserves decimal amounts, signs and partial-line qualifications', () => {
  const native = 'Approval limit: 1000 EUR.\nBalance: 20 EUR.\nDo not approve.';
  const ocr = 'Approval limit: 10.00 EUR.\nBalance: -20 EUR.\napprove.\n  DO NOT   APPROVE.  ';
  assert.equal(additionalOcrLines(ocr, native), 'Approval limit: 10.00 EUR.\nBalance: -20 EUR.\napprove.');
  // The separators of a recognized table row are not new text.
  assert.equal(additionalOcrLines('A | 2 | 7\nB | 3 | 7', 'A 2 7\nB 3 1'), 'B | 3 | 7');
});

test('OCR reads rotated UI labels and refreshes results of an earlier reader', {
  skip: !['1', 'pictures'].includes(process.env.DOKTIMOI_TEST_OCR) && 'Set DOKTIMOI_TEST_OCR=pictures with OCR model access',
  timeout: 60000,
}, async t => {
  const { createCanvas } = await import('../plugin/skills/doktimoi/node_modules/@napi-rs/canvas/index.js');
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-rotated-ocr-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const canvas = createCanvas(400, 800), ctx = canvas.getContext('2d');
  ctx.fillStyle = 'white'; ctx.fillRect(0, 0, 400, 800);
  ctx.translate(400, 0); ctx.rotate(Math.PI / 2);
  ctx.fillStyle = 'black'; ctx.font = '30px sans-serif';
  ctx.fillText('Status: Read only', 40, 80);
  ctx.fillText('Do not send. Limit: 8400 EUR.', 40, 145);
  const buffer = canvas.toBuffer('image/png');
  const assets = path.join(root, 'visuals');
  // Stands in for the index's OCR table.
  const ocrCache = new Map();
  const recognize = async () => {
    const extraction = createExtraction(assets, { get: key => ocrCache.get(key), put: (key, text) => ocrCache.set(key, text) });
    try { return { result: await extraction.ocr(buffer), stats: extraction.stats }; }
    finally { await extraction.close(); }
  };
  const first = await recognize();
  assert.match(first.result.text, /Do not send/);
  assert.match(first.result.text, /8400 EUR/);
  // The box is where the label stands in the picture as given: on the right, from the top down.
  const [left, top, right, bottom] = first.result.regions.find(region => /Status/.test(region.text)).bbox;
  assert.ok(left > 300 && left < 325 && right > 340 && right < 365 && top > 25 && top < 45 && bottom > 250 && bottom < 330, [left, top, right, bottom].join(' '));
  const [[key, text]] = ocrCache;
  assert.match(key, /^[a-f0-9]{64}-[a-z+]+$/);
  const stored = JSON.parse(text);
  assert.equal(stored.version, 4);
  ocrCache.set(key, JSON.stringify({ ...stored, version: 3, text: 'read by an earlier version' }));
  const refreshed = await recognize();
  assert.equal(refreshed.stats.ocrCalls, 1);
  assert.match(refreshed.result.text, /Do not send/);
  assert.match(refreshed.result.text, /8400 EUR/);
  const cached = await recognize();
  assert.equal(cached.stats.ocrCalls, 0);
  assert.equal(cached.stats.ocrCacheHits, 1);
});

test('Word image evidence has its own citation and does not replace native text', async () => {
  let images = 0;
  const result = await convert('policy.docx', await fs.readFile(new URL('image-policy.docx', fixtures)), {
    ocr: async () => { images++; return { text: 'Do not approve your own request. Cap: 8400 EUR.', confidence: 97 }; },
  });
  assert.equal(images, 1);
  assert.ok(result.chunks.some(c => c.location.startsWith('extracted-lines:') && /manager must approve/.test(c.text)));
  assert.ok(result.chunks.some(c => c.location.startsWith('image:1:ocr-lines:') && /Do not approve/.test(c.text)));
});

/** A PDF file with the given objects, the first of them its catalog. */
function pdfOf(objects) {
  const parts = [Buffer.from('%PDF-1.7\n')], offsets = [];
  for (const [index, body] of objects.entries()) {
    offsets.push(Buffer.concat(parts).length);
    parts.push(Buffer.from(`${index + 1} 0 obj\n`), Buffer.from(body), Buffer.from('\nendobj\n'));
  }
  const xref = Buffer.concat(parts).length;
  parts.push(Buffer.from(`xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map(o => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`));
  return Buffer.concat(parts);
}

const stream = (text, entries = '') => `<< /Length ${Buffer.byteLength(text, 'latin1')} ${entries}>>\nstream\n${text}\nendstream`;
const pdfText = async objects => (await convert('doc.pdf', pdfOf(objects))).chunks.map(chunk => chunk.text).join('\n');

/** A page with a tagged table. */
function taggedTable(cells) {
  // Each cell is a marked piece of the page: [role, row, column, text, rows and columns that it covers].
  const content = cells.map(([role, row, column, text], id) => `/${role} << /MCID ${id} >> BDC BT /F1 10 Tf 1 0 0 1 ${72 + 100 * column} ${700 - 20 * row} Tm (${text}) Tj ET EMC`).join('\n');
  const numbers = [...new Set(cells.map(cell => cell[1]))], first = 8, row = n => first + cells.length + n;
  return ['<< /Type /Catalog /Pages 2 0 R /MarkInfo << /Marked true >> /StructTreeRoot 6 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /StructParents 0 /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>', stream(content),
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
    `<< /Type /StructTreeRoot /K 7 0 R /ParentTree << /Nums [0 [${cells.map((_, id) => `${first + id} 0 R`).join(' ')}]] >> >>`,
    `<< /Type /StructElem /S /Table /P 6 0 R /K [${numbers.map(n => `${row(n)} 0 R`).join(' ')}] >>`,
    ...cells.map(([role, n, , , [rows, columns] = [1, 1]], id) => `<< /Type /StructElem /S /${role} /P ${row(n)} 0 R /Pg 3 0 R /K ${id} /A << /O /Table /RowSpan ${rows} /ColSpan ${columns} >> >>`),
    ...numbers.map(n => `<< /Type /StructElem /S /TR /P 7 0 R /K [${cells.flatMap((cell, id) => cell[1] === n ? [`${first + id} 0 R`] : []).join(' ')}] >>`)];
}

test('a row of a tagged PDF table is one line under its headings, with empty cells where a merged cell reaches', async () => {
  const cells = [['TH', 0, 0, 'Region'], ['TH', 0, 1, 'Men'], ['TH', 0, 2, 'Women'], ['TH', 0, 3, 'All'],
    ['TD', 1, 0, 'North', [2, 1]], ['TD', 1, 1, '10'], ['TD', 1, 2, '20'], ['TD', 1, 3, '2015) Tj -30 0 Td (Year'],
    ['TD', 2, 1, 'not known', [2, 2]], ['TD', 2, 3, '31'],
    ['TD', 3, 0, 'South) Tj 0 -9 Td (linja-) Tj 0 -9 Td (auto'], ['TD', 3, 3, '32']];
  assert.equal(await pdfText(taggedTable(cells)), ['| Region | Men | Women | All |', '| --- | --- | --- | --- |', '| North | 10 | 20 | 2015 Year |', '|  | not known |  | 31 |', '| South linja-auto |  |  | 32 |'].join('\n'));
  // A size on the wrong cell makes its row wider than the others: no value may move under another heading.
  const wrong = [...['Region', 'Men', 'All'].map((text, n) => ['TH', 0, n, text]), ['TD', 1, 0, 'North', [1, 3]], ['TD', 1, 1, '10'], ['TD', 1, 2, '30'],
    ['TD', 2, 0, 'South'], ['TD', 2, 1, '11'], ['TD', 2, 2, '31']];
  assert.doesNotMatch(await pdfText(taggedTable(wrong)), /\|/);
});

test('what was filled into a PDF form is read where it stands', async () => {
  const words = [[700, 'Name'], [680, 'Wants a parking place'], [660, 'Wants a key']];
  const text = await pdfText(['<< /Type /Catalog /Pages 2 0 R /AcroForm << /Fields [6 0 R 7 0 R 8 0 R] >> >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R /Annots [6 0 R 7 0 R 8 0 R] >>',
    stream(words.map(([y, line]) => `BT /F1 10 Tf 1 0 0 1 72 ${y} Tm (${line}) Tj ET`).join('\n')), '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
    '<< /Type /Annot /Subtype /Widget /FT /Tx /T (name) /V (Maija Example) /Rect [200 696 400 712] /F 4 >>',
    ...['Yes', 'Off'].map((state, n) => `<< /Type /Annot /Subtype /Widget /FT /Btn /T (box${n}) /V /${state} /AS /${state} /Rect [200 ${676 - 20 * n} 212 ${688 - 20 * n}] /F 4 /AP << /N << /Yes 9 0 R >> >> >>`),
    stream('', '/Type /XObject /Subtype /Form /BBox [0 0 12 12] ')]);
  assert.equal(text, 'Name Maija Example\nWants a parking place [x]\nWants a key [ ]');
});

test('a list in a PDF form gives what it shows, a password stays out, and a turned page keeps each value beside its name', async () => {
  const text = await pdfText(['<< /Type /Catalog /Pages 2 0 R /AcroForm << /Fields [6 0 R 7 0 R] >> >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /Rotate 90 /MediaBox [0 0 612 792] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R /Annots [6 0 R 7 0 R] >>',
    stream([[100, 'City'], [120, 'Code']].map(([x, word]) => `BT /F1 10 Tf 0 1 -1 0 ${x} 72 Tm (${word}) Tj ET`).join('\n')), '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
    '<< /Type /Annot /Subtype /Widget /FT /Ch /Ff 131072 /T (city) /V (091) /Opt [[(091) (Helsinki)] [(092) (Vantaa)]] /Rect [88 200 104 400] /F 4 >>',
    '<< /Type /Annot /Subtype /Widget /FT /Tx /Ff 8192 /T (code) /V (secret123) /Rect [108 200 124 400] /F 4 >>']);
  assert.equal(text, 'City Helsinki\nCode');
});

test('the rows of a table at the top of every PDF page are no running header, and an endless cell costs no time', async () => {
  const pages = [1008, 1015, 1022].map((number, n) => [['TH', 0, 0, 'Invoice'], ['TH', 0, 1, 'Total'], ['TD', 1, 0, number], ['TD', 1, 1, 10 * n + 50]]);
  const line = (rows, k) => ({ text: rows, perp: 700 - 14 * k, size: 10, bold: false, chars: 20, cells: 1, left: 72, column: 0 });
  const blocks = documentText(pages.map(([, , [, , , number], [, , , total]]) => { const table = {};
    return [{ ...line('| Invoice | Total |', 0), table }, { ...line(`| ${number} | ${total} |`, 1), table }, line('Some words below the table.', 6)]; }));
  assert.deepEqual(blocks.map(text => /\| 10\d\d \| \d\d \|/.test(text)), [true, true, true]);
  const start = performance.now();
  assert.equal(await pdfText(taggedTable([['TH', 0, 0, 'A'], ['TH', 0, 1, 'B'], ['TD', 1, 0, 'x', [1, 30_000_000]]])), 'A B\nx');
  assert.ok(performance.now() - start < 5000);
});

test('minus signs and hyphens that a PDF stores as soft hyphens stay', async () => {
  const unicode = '/CIDInit /ProcSet findresource begin 12 dict begin begincmap /CMapName /X def 1 begincodespacerange <00> <FF> endcodespacerange 2 beginbfrange <20> <2C> <0020> <2E> <7E> <002E> endbfrange 1 beginbfchar <2D> <00AD> endbfchar endcmap end end';
  const text = await pdfText(['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>',
    stream(['Change -772 people', 'Ages 60-64 in the ELY-centre', 'Total - all ages', 'Result of it -1250 in 2023', 'Result of it 1250 in 2023'].map((line, n) => `BT /F1 10 Tf 1 0 0 1 72 ${700 - 14 * n} Tm (${line}) Tj ET`).join('\n')),
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding /ToUnicode 6 0 R >>', stream(unicode)]);
  assert.equal(text, 'Change -772 people\nAges 60-64 in the ELY-centre\nTotal - all ages\nResult of it -1250 in 2023\nResult of it 1250 in 2023', 'only the drawn sign, not a number with the same neighbours');
});

test('only the pictures and drawn letters of a PDF page are recognized, with their positions on the page', async () => {
  const say = (y, text, x = 72) => `BT /F1 10 Tf 1 0 0 1 ${x} ${y} Tm (${text}) Tj ET`;
  // Seven slanted shapes side by side are drawn letters, here a logo; one grey picture of 100 x 50 points.
  const logo = Array.from({ length: 7 }, (_, n) => `${400 + 12 * n} 750 m ${404 + 12 * n} 760 l ${408 + 12 * n} 750 l h f`).join('\n');
  const picture = (x, y) => `q 100 0 0 50 ${x} ${y} cm BI /W 1 /H 1 /CS /G /BPC 8 ID \x80 EI Q`;
  const contents = [[say(700, 'First page'), logo], [say(700, 'Second page'), logo], [say(700, 'Third page'), say(495, 'Half in the picture', 80), picture(144, 500), picture(300, 100), logo], [picture(144, 500)]];
  const first = 4, buffer = pdfOf(['<< /Type /Catalog /Pages 2 0 R >>', `<< /Type /Pages /Kids [${contents.map((_, n) => `${first + n} 0 R`).join(' ')}] /Count ${contents.length} >>`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
    ...contents.map((_, n) => `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R >> >> /Contents ${first + contents.length + n} 0 R >>`), ...contents.map(lines => stream(lines.join('\n')))]);
  const sizes = [];
  const extraction = createExtraction(undefined, undefined, async () => ({ running: true, close() {}, read: async png => {
    const size = [png.readUInt32BE(16), png.readUInt32BE(20)];
    sizes.push(size);
    return { lines: [{ text: `read ${size.join(' by ')}`, bbox: [1, 2, 11, 12], confidence: 90 }], confidence: 90 };
  } }));
  const { segments } = await extraction.pdf(buffer);
  const read = Object.fromEntries(segments.filter(segment => segment.location.endsWith('ocr-lines')).map(segment => [segment.location, segment]));
  // The logo is read on the first page, and not again on the second, which has nothing else. The third page is read at three places, the fourth has no text and is read whole.
  assert.deepEqual(Object.keys(read), ['page:1:ocr-lines', 'page:3:ocr-lines', 'page:4:ocr-lines']);
  assert.equal(sizes.length, 5);
  assert.deepEqual(sizes[4], [1530, 1980]);
  const boxes = read['page:3:ocr-lines'].regions.map(region => region.bbox);
  assert.deepEqual(boxes.map(box => [box[2] - box[0], box[3] - box[1]]), [[10, 10], [10, 10], [10, 10]]);
  // Pictures: 2.5 pixels a point, from the top. The second takes in the line that crosses its edge, which starts left of it.
  assert.deepEqual(boxes[2], [751, 1607, 761, 1617]);
  assert.ok(boxes[1][0] < 205 && boxes[1][1] === 607, String(boxes[1]));
  assert.ok(sizes[2][0] > 400 && sizes[2][1] > 125 && sizes[2][1] < 160, String(sizes[2]));
});

test('text in a PDF font without a Unicode table gives way to what the page shows', async () => {
  const buffer = pdfOf(['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> /Contents 4 0 R >>',
    stream('BT /F1 10 Tf 1 0 0 1 72 700 Tm (Issued on) Tj ET BT /F2 10 Tf 1 0 0 1 72 600 Tm (6HSW\\003\\025) Tj ET'), '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /ToUnicode 7 0 R >>',
    stream('/CIDInit /ProcSet findresource begin 12 dict begin begincmap /CMapName /X def 1 begincodespacerange <00> <FF> endcodespacerange 1 beginbfrange <01> <7E> <0001> endbfrange endcmap end end')]);
  const textWith = async read => {
    const extraction = createExtraction(undefined, undefined, async () => { if (!read) throw new Error('No models'); return { running: true, close() {}, read: async () => ({ lines: [{ text: read, confidence: 90 }], confidence: 90 }) }; });
    return (await extraction.pdf(buffer)).segments.map(segment => segment.text).join('\n');
  };
  assert.equal(await textWith('September 2'), 'Issued on\nSeptember 2');
  assert.match(await textWith(''), /6HSW/, 'without recognition the text stays as the file has it');
});

test('one sign without a letter does not condemn a PDF font, small text taken out is still read, and drawn words are told apart', () => {
  const item = (str, fontName) => ({ str, fontName });
  assert.deepEqual([...nonsense([item('\x07 The fee is 120 euros a year for all members.', 'text'), item('\x07', 'signs'), item('6HSW\x03\x15', 'broken')])], ['broken']);
  assert.deepEqual(areas([[500, 500, 510, 510]], [[100, 100, 108, 112]], [], [], 1000, 1000, 2.5), [[100, 100, 108, 112]]);
  // The first letters of a slanted word stand below its row, each at the corner of the next.
  assert.deepEqual(areas([[100, 100, 200, 140]], [], [[90, 138, 102, 150], [80, 148, 92, 160], [300, 300, 312, 312]], [], 1000, 1000, 2.5), [[80, 100, 200, 160]]);
  // Digits have boxes of one size: only their outlines tell the numbers of two invoices apart.
  const number = digits => digits.map((low, n) => Object.assign([20 * n, 0, 20 * n + 15, 25], { points: [20 * n, 0, 20 * n + 15, low, 20 * n + 5, 25] }));
  const key = digits => rowsOfShapes(number(digits))[0].key;
  assert.equal(key([6, 8, 6, 9, 0]), key([6, 8, 6, 9, 0]));
  assert.notEqual(key([6, 8, 6, 9, 0]), key([9, 8, 6, 0, 6]));
  // Letters that are pictures: too low for a place of their own, but a row of them is a word.
  const OPS = { transform: 1, paintImageXObject: 2, save: 3, restore: 4 };
  const letters = Array.from({ length: 9 }, (_, n) => [[3, null], [1, [5, 0, 0, 7, 72 + 6 * n, 600]], [2, ['i', 5, 7]], [4, null]]).flat();
  const { pictures, shapes } = places({ fnArray: letters.map(([op]) => op), argsArray: letters.map(([, args]) => args) }, OPS, { transform: [2.5, 0, 0, -2.5, 0, 1980], scale: 2.5 });
  assert.equal(pictures.length, 9);
  assert.equal(areas([...pictures, ...rowsOfShapes(shapes).map(row => row.box)], [], [], [], 1530, 1980, 2.5).length, 1);
});

test('a PDF page on a very large sheet is drawn smaller instead of failing the file', async t => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-sheet-'));
  const saved = { ...process.env };
  t.after(async () => { process.env = saved; await fs.rm(dir, { recursive: true, force: true }); });
  Object.assign(process.env, { DOKTIMOI_OCR: 'auto', DOKTIMOI_OCR_MODELS: dir, DOKTIMOI_OCR_CACHE: path.join(dir, 'cache') });
  // A0 with a unit of 1/36 inch: 100 megapixels at 180 dpi.
  const content = '0 0 200 200 re f';
  const sheet = pdfOf(['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 2384 1685] /UserUnit 2 /Contents 4 0 R >>', `<< /Length ${content.length} >>\nstream\n${content}\nendstream`]);
  const extraction = createExtraction(path.join(dir, 'visuals'));
  let result;
  try { result = await extraction.pdf(sheet); } finally { await extraction.close(); }
  const { loadImage } = await import('../plugin/skills/doktimoi/node_modules/@napi-rs/canvas/index.js');
  const { width, height } = await loadImage(await fs.readFile(path.join(dir, 'visuals', path.basename(result.segments[0].visual))));
  assert.ok(width * height > 39_000_000 && width * height <= 40_000_000, `${width} x ${height}`);
  assert.ok(Math.abs(width / height - 2384 / 1685) < 0.01, `${width} x ${height}`);
});

test('scanned PDF pages in JPEG 2000 render for OCR instead of as blank pages', async t => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-jpx-'));
  const saved = { ...process.env };
  t.after(async () => { process.env = saved; await fs.rm(dir, { recursive: true, force: true }); });
  // Render pages for OCR while OCR itself stays offline: the model folder is empty.
  Object.assign(process.env, { DOKTIMOI_OCR: 'auto', DOKTIMOI_OCR_MODELS: dir, DOKTIMOI_OCR_CACHE: path.join(dir, 'cache') });
  // An 8x8 white JPEG 2000 codestream with a black 4x4 centre, drawn 400 points wide.
  const jpx = Buffer.from('/0//UQApAAAAAAAIAAAACAAAAAAAAAAAAAAACAAAAAgAAAAAAAAAAAABBwEB/1IADAAAAAEAAwQEAAH/XAANQEBISFBISFBISFD/ZAAlAAFDcmVhdGVkIGJ5IE9wZW5KUEVHIHZlcnNpb24gMi41LjT/kAAKAAAAAABkAAH/k8+0CARxx9oFH2gU/MCACb8JvwdPz8AWfgDR+AKAD07BF94PjkpxWn8QMlkAHc/AMn4BkPtCAAnj+/updMbJsSxOHxz9f+G5FEZpfW4w7xF6/g9Qj8TL/9k=', 'base64');
  const content = 'q 400 0 0 400 100 200 cm /Im1 Do Q';
  const scan = pdfOf(['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /XObject << /Im1 5 0 R >> >> /Contents 4 0 R >>',
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
    Buffer.concat([Buffer.from(`<< /Type /XObject /Subtype /Image /Width 8 /Height 8 /Filter /JPXDecode /Length ${jpx.length} >>\nstream\n`), jpx, Buffer.from('\nendstream')])]);
  const extraction = createExtraction(path.join(dir, 'visuals'));
  let result;
  try { result = await extraction.pdf(scan); } finally { await extraction.close(); }
  const page = result.segments.find(segment => segment.visual);
  const { loadImage, createCanvas } = await import('../plugin/skills/doktimoi/node_modules/@napi-rs/canvas/index.js');
  const image = await loadImage(await fs.readFile(path.join(dir, 'visuals', path.basename(page.visual))));
  const canvas = createCanvas(image.width, image.height), context = canvas.getContext('2d');
  context.drawImage(image, 0, 0);
  const pixels = context.getImageData(0, 0, image.width, image.height).data;
  let dark = 0;
  for (let i = 0; i < pixels.length; i += 4) if (pixels[i] < 128) dark++;
  // The black centre covers about 500x500 pixels of the page rendered at 2.5x; an undecoded image leaves none.
  assert.ok(dark > 100000, `${dark} dark pixels`);
});

test('legacy spreadsheet evidence retains cell addresses and amounts', async () => {
  const result = await convert('pricing.xls', await fs.readFile(new URL('legacy-pricing.xls', fixtures)));
  assert.ok(result.chunks.some(c => /!rows:/.test(c.location) && /D2=.*20400/.test(c.text)));
  assert.ok(result.warnings.some(w => /not recalculated/.test(w)));
});

test('Word OCR errors abort conversion instead of caching missing image evidence', async () => {
  await assert.rejects(convert('policy.docx', await fs.readFile(new URL('image-policy.docx', fixtures)), {
    ocr: async () => { throw new Error('OCR MODEL UNAVAILABLE'); },
  }), /Word image extraction failed: OCR MODEL UNAVAILABLE/);
});

test('Windows LibreOffice detection preserves spaces and rejects drive-relative source paths', async () => {
  assert.deepEqual(officeCandidates('win32', { ProgramFiles: 'C:\\Program Files' }),
    ['C:\\Program Files\\LibreOffice\\program\\soffice.exe', 'soffice.exe']);
  assert.deepEqual(officeCandidates('win32', { DOKTIMOI_SOFFICE: 'D:\\Office\\soffice.exe' }), ['D:\\Office\\soffice.exe']);
  await assert.rejects(safePath(os.tmpdir(), 'C:outside.md'), /relative path/);
});

test('real PDF, Word, legacy DOC and image OCR yields searchable cited evidence', {
  skip: process.env.DOKTIMOI_TEST_OCR !== '1' && 'Set DOKTIMOI_TEST_OCR=1 with LibreOffice and OCR model access',
  timeout: 180000,
}, async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-ocr-test-'));
  await fs.cp(fixtures, root, { recursive: true, filter: file => !file.split(path.sep).includes('.doktimoi') });
  const project = await openProject(root);
  t.after(async () => { await project.close(); await fs.rm(root, { recursive: true, force: true }); });
  const built = await project.sync();
  assert.equal(built.files, 5);
  assert.ok(built.ocrCalls > 0);
  const native = await project.search(['exports expire']);
  assert.ok(native.payload.results.some(r => r.source === 'guide.pdf' && /17 days/.test(r.text)));
  for (const source of ['approval.png', 'guide.pdf', 'image-policy.docx', 'image-policy.doc']) {
    // Asked one by one: a search shows a passage that several files share only once.
    const result = (await project.search(['8400'], { paths: [source] })).payload.results.find(r => /8400/.test(r.text));
    assert.ok(result, `${source} ${JSON.stringify(built.warnings.filter(w => w.file === source))}`);
    assert.match(result.text, /not approve your own request/i);
    assert.match(result.location, /ocr-lines:/);
    assert.match(result.visual, /^\.doktimoi\/visuals\//);
  }
  assert.equal((await project.sync()).ocrCalls, 0);
  for (const name of ['approval.png', 'guide.pdf', 'image-policy.docx', 'image-policy.doc']) await fs.unlink(path.join(root, name));
  await project.sync();
  assert.deepEqual(await fs.readdir(path.join(root, '.doktimoi/visuals')), []);
  const index = openIndex(path.join(root, '.doktimoi/index.sqlite'));
  try { assert.deepEqual(index.ocrKeys(), []); } finally { index.close(); }
});

test('OCR records cite the box of their line and retain uncertainty on ambiguous forms', async () => {
  const result = await convert('sample.png', Buffer.from('fixture'), { ocr: async () => ({
    text: 'Count: 3\nID: 09\nApproved: [x]\nLeft: 4     Right: 9', visual: 'sample-visual', regions: [{ text: 'Count: 3', bbox: [1, 2, 70, 16] }],
  }) });
  const record = result.records[0];
  assert.equal(record.visual, 'sample-visual');
  assert.deepEqual(record.fields[0].region, [1, 2, 70, 16]);
  assert.ok(record.fields.every(f => f.ocr));
  assert.equal(record.fields.find(f => f.label === 'Approved').value, null);
  assert.equal(record.fields.find(f => f.label === 'Left'), undefined);
});

test('spreadsheet records bind display strings, uncached formulas, sparse cells and repeated headers to their coordinates', async () => {
  const { default: xlsx } = await import('../plugin/skills/doktimoi/node_modules/xlsx/xlsx.js');
  const { default: JSZip } = await import('../plugin/skills/doktimoi/node_modules/jszip/lib/index.js');
  const workbook = xlsx.utils.book_new();
  const rows = xlsx.utils.aoa_to_sheet([['ID',, 'Amount'], [7,, 12], ['ID',, 'Amount'], [8,, 0]]);
  rows.A2.z = '0000';
  rows.C4.f = 'SUM(C2)';
  xlsx.utils.book_append_sheet(workbook, rows, 'Inputs');
  xlsx.utils.book_append_sheet(workbook, xlsx.utils.aoa_to_sheet([['Cap', 30]]), 'Caps');
  const zip = await JSZip.loadAsync(xlsx.write(workbook, { type: 'buffer', bookType: 'xlsx' }));
  const part = 'xl/worksheets/sheet1.xml';
  const xml = (await zip.file(part).async('string')).replace(/(<c r="C4"[^>]*><f>SUM\(C2\)<\/f>)<v>0<\/v>/, '$1');
  zip.file(part, xml);
  const { records, chunks } = await convert('limits.xlsx', await zip.generateAsync({ type: 'nodebuffer' }));
  const id = records.find(r => r.row === 2 && r.sheet === 'Inputs').fields[0];
  assert.deepEqual([id.label, id.value, id.raw, id.coordinate, id.header], ['ID', '0007', 7, 'A2', 'A1']);
  const formula = records.find(r => r.row === 4).fields[1];
  assert.deepEqual([formula.header, formula.coordinate, formula.formula, formula.value, formula.cached], ['C3', 'C4', 'SUM(C2)', null, null]);
  assert.match(chunks.find(c => c.location === records.find(r => r.row === 4).location).text, /formula=SUM\(C2\); cached=null/);
  const cap = records.find(r => r.sheet === 'Caps');
  assert.deepEqual([cap.fields[0].label, cap.fields[0].coordinate, cap.fields[0].value], ['Cap', 'B1', '30']);
});

test('a table cell escapes pipes and a backslash before a pipe, and leaves other backslashes', () => {
  assert.equal(tableCell('a|b'), 'a\\|b');
  assert.equal(tableCell('a\\|b'), 'a\\\\\\|b');
  assert.equal(tableCell('C:\\dir\\'), 'C:\\dir\\');
});

test('table tags of raw HTML lines are left out of the search text, other tags and prose stay', async () => {
  const { withoutTableTags } = await import('../plugin/skills/doktimoi/scripts/store.mjs');
  assert.equal(withoutTableTags('<tr>\n<td><b>Olut</b></td>\n<td colspan="2">36,71 senttiä</td>\n</tr>'), ' \n  Olut  \n 36,71 senttiä \n ');
  const prose = 'Use the `<td>` element.\n<div>kept</div>\nA <b>bold</b> word.';
  assert.equal(withoutTableTags(prose), prose);
});
