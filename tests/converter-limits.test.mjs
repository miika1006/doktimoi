import test from 'node:test';
import assert from 'node:assert/strict';
import { convert } from '../plugin/skills/doktimoi/scripts/sources.mjs';
import { codeBlock } from '../plugin/skills/doktimoi/scripts/code.mjs';
import { xml } from '../plugin/skills/doktimoi/scripts/office.mjs';
import { sequence } from '../plugin/skills/doktimoi/scripts/sequence.mjs';
import { textRecords } from '../plugin/skills/doktimoi/scripts/source-records.mjs';

const textOf = result => result.chunks.map(chunk => chunk.text).join('\n');
const nested = (open, close, depth, inner) => open.repeat(depth) + inner + close.repeat(depth);

/** Runs a conversion that must end within two seconds. */
async function quickly(run) {
  const started = performance.now(), result = await run();
  assert.ok(performance.now() - started < 2000);
  return result;
}

/** Packs `files` (name to text) into a ZIP archive. */
async function zip(files) {
  const { default: JSZip } = await import('../plugin/skills/doktimoi/node_modules/jszip/lib/index.js');
  const archive = new JSZip();
  for (const [name, content] of Object.entries(files)) archive.file(name, content);
  return archive.generateAsync({ type: 'nodebuffer' });
}

/** Converts an OpenDocument text that holds one table with the given rows. */
const odtTable = async rows => convert('table.odt', await zip({ 'content.xml': `<office:document-content xmlns:office="o" xmlns:table="t" xmlns:text="x"><office:body><office:text><table:table>${rows}</table:table></office:text></office:body></office:document-content>` }));

test('a long run of = in a wiki line is read quickly, and headings keep their level and title', async () => {
  for (const line of [`${'='.repeat(50000)}x`, `=x${'='.repeat(50000)}x`, '='.repeat(50000)]) {
    assert.equal(textOf(await quickly(() => convert('a.wiki', Buffer.from(line)))), line);
  }
  const { chunks } = await convert('b.wiki', Buffer.from('== Setup ==\nText\n\n=== a = b === \nText\n\n=== Uneven ==\nText\n'));
  assert.deepEqual(chunks.map(chunk => chunk.heading), ['Setup', 'Setup > a = b', '= Uneven']);
});

test('a long run of spaces in a diagram is read quickly, and names keep their places', async () => {
  for (const line of [`a${' '.repeat(50000)}b`, `box "x${' '.repeat(50000)}`, `box a${' '.repeat(50000)}"b"`]) await quickly(() => convert('a.sduml', Buffer.from(`title T\n${line}\n`)));
  const { chunks } = await convert('b.sduml', Buffer.from('participant "Web shop" as s\nmaterialdesignicons F1C0 db "Order store"\nactor c  "Customer"\nc->s:order\ns->db:save\n'));
  assert.match(chunks[0].text, /Customer->Web shop:order\nWeb shop->Order store:save/);
});

test('a long table rule is read quickly, and a rule still names the columns', async () => {
  await quickly(() => textRecords({ location: 'lines:1-1', text: `| ${'-'.repeat(50000)}x` }));
  const records = textRecords({ location: 'lines:1-3', text: '| Name | Port |\n|:---|---:|\n| api | 8080 |' });
  assert.deepEqual(records.at(-1).fields.map(({ label, value }) => [label, value]), [['Name', 'api'], ['Port', '8080']]);
});

test('long runs of spaces in quoted-printable mail and in code are read quickly', async () => {
  const mail = body => convert('a.eml', Buffer.from(`From: a@example.com\nContent-Transfer-Encoding: quoted-printable\n\n${body}`));
  await quickly(() => mail(`a${' '.repeat(100000)}b`));
  assert.match(textOf(await mail('one =\ntwo  \t\nthree=20\nfour  ')), /one two\nthree \nfour$/);
  await quickly(() => codeBlock(`a${' '.repeat(100000)}b`));
  assert.equal(codeBlock('a:\n  b: 1 \n\t\n'), '\n\n```\na:\n  b: 1\n```\n\n');
});

test('long runs of blanks in AsciiDoc and Org titles and in XML listings are read quickly', async () => {
  const blanks = ' \t'.repeat(50000);
  for (const [name, text] of [['a.adoc', `== a${blanks}b`], ['a.org', `* a${blanks}b`], ['b.org', `#+title: a${blanks}b`],
    ['a.dbk', `<article xmlns="http://docbook.org/ns/docbook"><programlisting>a${blanks}b</programlisting></article>`]]) {
    assert.match(textOf(await quickly(() => convert(name, Buffer.from(text)))), /a\s+b/, name);
  }
  const headings = async (name, text) => (await convert(name, Buffer.from(text))).chunks.map(chunk => chunk.heading);
  assert.deepEqual(await headings('b.adoc', '== Setup ==\n\nText\n\n=== a = b\t=== \n\nText\n\n== Uneven ===\n\nText\n'), ['Setup', 'Setup > a = b', 'Uneven ===']);
  assert.deepEqual(await headings('c.org', '* Setup  :a:b: \nText\n** At 10:30:\nText\n'), ['Setup', 'Setup > At 10:30:']);
});

test('an archive that states false sizes is refused before it is unpacked whole', async () => {
  const { default: JSZip } = await import('../plugin/skills/doktimoi/node_modules/jszip/lib/index.js');
  const size = 65 * 1024 * 1024;
  for (const [name, part, message] of [['a.docx', 'word/document.xml', /Office archive exceeds extraction size limit/],
    ['a.xlsx', 'xl/workbook.xml', /Office archive exceeds extraction size limit/], ['a.pptx', 'ppt/presentation.xml', /Office part is too large/],
    ['a.epub', 'META-INF/container.xml', /EPUB part is too large/]]) {
    const archive = new JSZip();
    archive.file(part, Buffer.alloc(size));
    const buffer = await archive.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
    for (let at = buffer.indexOf('PK'); at >= 0; at = buffer.indexOf('PK', at + 1)) {
      for (const field of [at + 22, at + 24]) if (field + 4 <= buffer.length && buffer.readUInt32LE(field) === size) buffer.writeUInt32LE(100, field);
    }
    await assert.rejects(convert(name, buffer), message, name);
  }
});

test('repeated OpenDocument cells and rows are written up to a limit, and the cut is reported', async () => {
  const cell = (text, repeat = 1) => `<table:table-cell table:number-columns-repeated="${repeat}"><text:p>${text}</text:p></table:table-cell>`;
  const row = (cells, repeat = 1) => `<table:table-row table:number-rows-repeated="${repeat}">${cells}</table:table-row>`;
  const large = await quickly(() => odtTable(row(cell('word '.repeat(90), 1000000), 1000000)));
  assert.ok(textOf(large).length < 1100000);
  assert.ok(large.warnings.some(warning => /repeats a cell or row more often/.test(warning)));
  const small = await odtTable(row(cell('a', 2) + cell('', 2) + cell('b') + cell('', 16000), 2) + row(cell('', 16000), 1000000));
  assert.equal(textOf(small), '| a | a |  |  | b |\n| --- | --- | --- | --- | --- |\n| a | a |  |  | b |');
  assert.ok(!small.warnings.some(warning => /repeats/.test(warning)));
});

test('a table of very many rows does not overflow the call stack', async () => {
  const count = 150000;
  assert.ok(textOf(await odtTable('<table:table-row><table:table-cell><text:p>x</text:p></table:table-cell></table:table-row>'.repeat(count))).length > count);
  const docbook = `<article xmlns="http://docbook.org/ns/docbook"><informaltable><tgroup><tbody>${'<row><entry>x</entry></row>'.repeat(count)}</tbody></tgroup></informaltable></article>`;
  assert.ok(textOf(await convert('table.dbk', Buffer.from(docbook))).length > count);
});

test('a JSON object of very many keys is read in seconds, and a key named twice is still refused', async () => {
  const started = performance.now();
  const { records } = await convert('keys.json', Buffer.from(JSON.stringify(Object.fromEntries(Array.from({ length: 40000 }, (_, i) => [`key${i}`, i])))));
  // Comparing each key with all before it takes about twenty seconds.
  assert.ok(performance.now() - started < 10000);
  assert.equal(records.length, 40000);
  await assert.rejects(convert('twice.json', Buffer.from('{\n"a": 1,\n"a": 2}')), /^Error: Invalid structured document: Map keys must be unique at line 3, column 1: "a"$/);
  await assert.rejects(convert('twice.yaml', Buffer.from(`list:\n  - b: 1\n    b: 2\ntext: ${'word '.repeat(400)}\n`)), /Map keys must be unique at line 3/);
  await assert.rejects(convert('long.yaml', Buffer.from(`b: ${'word '.repeat(400)}\nb: 2\n`)), /Map keys must be unique at line 2/);
  assert.equal((await convert('types.yaml', Buffer.from('1: number\n"1": text\n'))).records[0].fields.length, 2);
});

test('a colon in a message of a sequence diagram stays as the source writes it', () => {
  const text = source => sequence('x.sduml', `participant "Web shop" as s\nparticipant "Stock" as b\n${source}`).chunks[0].text.split('\n')[2];
  assert.equal(text('s->b:move box:10-20 to the shelf'), 'Web shop->Stock:move box:10-20 to the shelf');
  assert.equal(text('s-#red:4>b:move box:10-20'), 'Web shop-#red:4>Stock:move box:10-20');
  assert.equal(text('note over s,b:box:10-20'), 'note over Web shop,Stock:box:10-20');
});

test('a document type declaration is refused, but not the words of one in CDATA or a comment', async () => {
  const example = '<article xmlns="http://docbook.org/ns/docbook"><!-- <!DOCTYPE a> --><programlisting><![CDATA[<!DOCTYPE html>\n<p>]]></programlisting></article>';
  assert.match(textOf(await convert('example.dbk', Buffer.from(example))), /<!DOCTYPE html>\n<p>/);
  const declared = '<!DOCTYPE r [<!ENTITY e "boom">]>';
  for (const text of [`${declared}<r>&e;</r>`, `<?xml version="1.0"?>\n<!-- a --><!doctype r><r/>`, `<!-- <![CDATA[ -->${declared}<!-- ]]> --><r>&e;</r>`, `<?x <!-- ?>${declared}<!-- --><r>&e;</r>`, `<r/>${declared}`]) {
    assert.throws(() => xml(text), /DTD/, text);
  }
  // Openings that only look like whole comments must not hide a declaration either.
  for (const start of ['<!-->', '<!--->']) assert.throws(() => xml(`${start}${declared}<!-- --><r>&e;</r>`), undefined, start);
});

test('damaged parts and links give a result or an error that names them', async () => {
  const slides = await zip({ 'ppt/presentation.xml': '<p xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sldId r:id="r1"/></p>',
    'ppt/_rels/presentation.xml.rels': '<Relationships><Relationship Id="r1" Type="t/slide" Target="50%.xml"/></Relationships>', 'ppt/50%.xml': '<sld xmlns:a="a"><a:p><a:t>Slide words</a:t></a:p></sld>' });
  assert.equal(textOf(await convert('deck.pptx', slides)), 'Slide words');
  for (const packed of ['not deflated', 'S1UFAA==']) {
    await assert.rejects(convert('flow.drawio', Buffer.from(`<mxfile><diagram>${packed}</diagram></mxfile>`)), /^Error: Invalid compressed draw\.io page 1: /);
  }
});

test('deeply nested HTML is read, an SVG nested too deep gives a clear error, and a mail keeps what stands above it', async () => {
  assert.equal(textOf(await convert('deep.html', Buffer.from(nested('<div>', '</div>', 20000, 'x')))), 'x');
  await assert.rejects(convert('deep.svg', Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg">${nested('<g>', '</g>', 20000, '<text>x</text>')}</svg>`)), /^Error: Invalid SVG: elements are nested too deeply/);
  let body = 'Content-Type: text/plain\n\nInnermost words';
  for (let i = 5000; i; i--) body = `Content-Type: multipart/mixed; boundary=b${i}\n\n--b${i}\n${i === 1 ? `\nOuter words\n--b1\n` : ''}${body}\n--b${i}--`;
  const mail = await convert('deep.eml', Buffer.from(`From: a@example.com\n${body}`));
  assert.match(textOf(mail), /Outer words/);
  assert.equal(mail.unextracted, true);
  assert.ok(mail.warnings.some(warning => /nested deeper than 100 levels/.test(warning)));
});
