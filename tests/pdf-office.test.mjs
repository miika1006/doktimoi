import test from 'node:test';
import assert from 'node:assert/strict';
import { convert } from '../plugin/skills/doktimoi/scripts/sources.mjs';
import { additionalOcrLines } from '../plugin/skills/doktimoi/scripts/extraction.mjs';

/**
 * Builds a text-only PDF. Each page is a list of runs { x, y, text, size?, bold? } drawn in the
 * given order (the content-stream order), with the standard Helvetica fonts.
 */
function textPdf(pages) {
  const escape = text => text.replace(/[\\()]/g, match => `\\${match}`);
  const objects = ['<< /Type /Catalog /Pages 2 0 R >>', null,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'];
  const kids = [];
  for (const runs of pages) {
    const content = runs.map(({ x, y, text, size = 10, bold = false, rotate = false }) =>
      `BT /${bold ? 'F2' : 'F1'} ${size} Tf ${rotate ? `0 1 -1 0 ${x} ${y}` : `1 0 0 1 ${x} ${y}`} Tm (${escape(text)}) Tj ET`).join('\n');
    objects.push(`<< /Length ${Buffer.byteLength(content, 'latin1')} >>\nstream\n${content}\nendstream`);
    const contentId = objects.length;
    objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentId} 0 R >>`);
    kids.push(`${objects.length} 0 R`);
  }
  objects[1] = `<< /Type /Pages /Kids [${kids.join(' ')}] /Count ${kids.length} >>`;
  let body = '%PDF-1.4\n';
  const offsets = [];
  objects.forEach((object, index) => { offsets.push(Buffer.byteLength(body, 'latin1')); body += `${index + 1} 0 obj\n${object}\nendobj\n`; });
  const xref = Buffer.byteLength(body, 'latin1');
  body += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map(o => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}`;
  body += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(body, 'latin1');
}

const pdfText = async pages => {
  const result = await convert('doc.pdf', textPdf(pages));
  return { result, text: result.chunks.map(chunk => chunk.text).join('\n') };
};

/** Body lines of prose top to bottom from y, 14 points apart. */
const prose = (x, y, lines, extra = {}) => lines.map((text, k) => ({ x, y: y - 14 * k, text, ...extra }));

test('PDF running headers and footers repeated on every page are kept once and page numbers dropped', async () => {
  const pages = [1, 2, 3, 4].map(n => [
    { x: 72, y: 750, text: 'Acme Corporation Annual Safety Report' },
    ...prose(72, 700, [`Section ${n} explains the inspection rules that apply to site ${n}.`, `Every inspector records the findings of site ${n} in the log.`]),
    { x: 300, y: 40, text: `Page ${n} of 4` },
  ]);
  const { text, result } = await pdfText(pages);
  assert.equal(text.match(/Acme Corporation Annual Safety Report/g).length, 1);
  assert.match(result.chunks.find(chunk => chunk.location.startsWith('page:1:')).text, /Acme Corporation/);
  assert.doesNotMatch(text, /Page \d of 4/);
  for (const n of [1, 2, 3, 4]) assert.match(text, new RegExp(`findings of site ${n}`));
});

test('PDF prose columns drawn line by line across the page read column by column', async () => {
  const left = Array.from({ length: 10 }, (_, k) => `Left column sentence number ${k + 1} goes on.`);
  const right = Array.from({ length: 10 }, (_, k) => `Right column sentence number ${k + 1} goes on.`);
  // Interleaved stream: each left line is followed by the right line on the same baseline.
  const runs = left.flatMap((text, k) => [{ x: 50, y: 700 - 14 * k, text }, { x: 320, y: 700 - 14 * k, text: right[k] }]);
  const { text } = await pdfText([runs]);
  const lines = text.split('\n').filter(Boolean);
  assert.equal(lines[0], left[0]);
  assert.equal(lines.indexOf(right[0]), 10, text);
  assert.ok(lines.indexOf(left[9]) < lines.indexOf(right[0]));
});

test('PDF words hyphenated at line ends are joined unless the document hyphenates them', async () => {
  const { text } = await pdfText([prose(72, 700, [
    'The agency made a firm commit-',
    'ment to publish the well-',
    'known rules. A well-known rule applies.',
  ])]);
  assert.match(text, /firm commitment\nto publish the well-known\nrules\./);
});

test('PDF table rows stay whole when cells are drawn column by column', async () => {
  const rows = [['State', 'Permit', 'Total'], ['Ohio', '9,338', '81,616'], ['Texas', '21,550', '146,982'], ['Utah', '10,429', '21,772']];
  const runs = [0, 1, 2].flatMap(column => rows.map((row, k) => ({ x: 72 + 120 * column, y: 700 - 12 * k, text: row[column] })));
  // A totals row set off by an indent and a wider gap still belongs to the table.
  runs.push({ x: 90, y: 700 - 12 * 4 - 6, text: 'Totals' }, { x: 192, y: 700 - 12 * 4 - 6, text: '41,317' }, { x: 312, y: 700 - 12 * 4 - 6, text: '250,370' });
  const { text, result } = await pdfText([runs]);
  assert.match(text, /^State Permit Total\nOhio 9,338 81,616\nTexas 21,550 146,982\nUtah 10,429 21,772\nTotals 41,317 250,370$/m);
  assert.equal(result.chunks.length, 1);
});

test('PDF bold lines become headings that name the chunks after them, also on later pages', async () => {
  const { result } = await pdfText([
    [{ x: 72, y: 720, text: 'Action One - Identify a Contact', bold: true }, ...prose(72, 696, ['Agencies name a lead point of contact within seven days.', 'The contact coordinates assessments.'])],
    prose(72, 720, ['Backup contacts are encouraged but not required by the directive.']),
  ]);
  assert.match(result.chunks[0].text, /^# Action One - Identify a Contact\n\nAgencies name/);
  assert.equal(result.chunks.at(-1).heading, 'Page 2 > Action One - Identify a Contact');
});

test('PDF rotated table pages read each row in order', async () => {
  // A landscape table drawn on a portrait page: text runs upwards, cells in reverse order.
  const runs = [['Smith, A', 'Clerk', '21,000.00'], ['Jones, B', 'Intern', '1,260.00']].flatMap((row, k) =>
    [...row.entries()].reverse().map(([column, text]) => ({ x: 140 + 10 * k, y: 100 + 150 * column, text, rotate: true })));
  const { text } = await pdfText([runs]);
  assert.match(text, /^Smith, A Clerk 21,000\.00\nJones, B Intern 1,260\.00$/m);
});

test('OCR lines repeating the text layer with other breaks and typography are dropped', () => {
  const native = 'The FAA invites you to participate in this\nrulemaking by submitting written “comments”\nCritical issues must be fixed within 15 days.';
  const ocr = 'The FAA invites you to participate in this rulemaking\nby submitting written "comments"\nCritical issues must be fixed within 30 days.\nA new sentence only OCR saw.';
  assert.equal(additionalOcrLines(ocr, native), 'Critical issues must be fixed within 30 days.\nA new sentence only OCR saw.');
});

async function wordDocument(body, extra = {}) {
  const { default: JSZip } = await import('../plugin/skills/doktimoi/node_modules/jszip/lib/index.js');
  const zip = new JSZip();
  const w = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
  zip.file('[Content_Types].xml', `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>${extra.comments ? '<Override PartName="/word/comments.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.comments+xml"/>' : ''}</Types>`);
  zip.file('_rels/.rels', '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
  zip.file('word/document.xml', `<w:document ${w}><w:body>${body}</w:body></w:document>`);
  if (extra.comments) {
    zip.file('word/_rels/document.xml.rels', '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId9" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/comments" Target="comments.xml"/></Relationships>');
    zip.file('word/comments.xml', `<w:comments ${w}>${extra.comments}</w:comments>`);
  }
  return zip.generateAsync({ type: 'nodebuffer' });
}
const run = (text, props = '') => `<w:r>${props ? `<w:rPr>${props}</w:rPr>` : ''}<w:t xml:space="preserve">${text}</w:t></w:r>`;
const para = (...runs) => `<w:p>${runs.join('')}</w:p>`;

test('Word tables without a header row become pipe tables with one row per line', async () => {
  const cell = (...paragraphs) => `<w:tc>${paragraphs.map(text => para(run(text))).join('')}</w:tc>`;
  const buffer = await wordDocument(`${para(run('Change history'))}<w:tbl>
    <w:tr>${cell('Version')}${cell('Date')}${cell('Description')}</w:tr>
    <w:tr>${cell('1.0')}${cell('May 1, 2020')}${cell('First issuance.', 'Approved by the board.')}</w:tr>
    <w:tr>${cell('1.1')}${cell('June 2, 2020')}${cell('Pipe | escaped')}</w:tr></w:tbl>`);
  const { chunks } = await convert('history.docx', buffer);
  assert.match(chunks[0].text, /\| Version \| Date \| Description \|\n\| --- \| --- \| --- \|\n\| 1\.0 \| May 1, 2020 \| First issuance\. Approved by the board\. \|\n\| 1\.1 \| June 2, 2020 \| Pipe \\\| escaped \|/);
  assert.doesNotMatch(chunks[0].text, /<t[dr]|<table/);
});

test('Word italics are plain text, bold stays, Title is a heading and comments are kept', async () => {
  const buffer = await wordDocument([
    `<w:p><w:pPr><w:pStyle w:val="Title"/></w:pPr>${run('Disclosure Policy')}</w:p>`,
    para(run('Instructions are ', '<w:i/>'), run('strongly recommended', '<w:b/><w:i/>'), run(' for agencies.', '<w:i/>')),
    para('<w:commentRangeStart w:id="0"/>', run('Reports are acknowledged within 3 days.'), '<w:commentRangeEnd w:id="0"/>', '<w:r><w:commentReference w:id="0"/></w:r>'),
  ].join(''), { comments: `<w:comment w:id="0" w:author="Reviewer" w:initials="RV">${para(run('Legal asked for 5 business days.'))}</w:comment>` });
  const result = await convert('policy.docx', buffer);
  const text = result.chunks.map(chunk => chunk.text).join('\n');
  assert.match(text, /^# Disclosure Policy/m);
  assert.match(text, /Instructions are \*\*strongly recommended\*\* for agencies\./);
  assert.match(text, /Legal asked for 5 business days\./);
  assert.ok(!result.warnings.some(warning => /Unrecognised paragraph style: 'Title'/.test(warning)));
});

test('spreadsheet cells padded with spaces show one space and keep their record value', async () => {
  const XLSX = await import('../plugin/skills/doktimoi/node_modules/xlsx/xlsx.mjs');
  const sheet = XLSX.utils.aoa_to_sheet([[`Purpose:${' '.repeat(300)}`], ['Risk  per   data action']]);
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, sheet, 'Intro');
  const result = await convert('risk.xlsx', XLSX.write(book, { type: 'buffer', bookType: 'xlsx' }));
  assert.match(result.chunks[0].text, /^A1="Purpose:"\nA2="Risk per data action"$/);
});
