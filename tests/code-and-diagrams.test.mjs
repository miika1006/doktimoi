import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { deflateSync } from 'node:zlib';
import { convert } from '../plugin/skills/doktimoi/scripts/sources.mjs';
import { cutCode } from '../plugin/skills/doktimoi/scripts/code.mjs';
import { isSequence, sequence } from '../plugin/skills/doktimoi/scripts/sequence.mjs';
import { embeddedDiagram } from '../plugin/skills/doktimoi/scripts/drawio.mjs';
import { openProject, reference } from '../plugin/skills/doktimoi/scripts/doktimoi.mjs';

const SCRIPT = ['if [ -z "$SHED_TOKEN" ]; then', '    exit 3   # no token', 'fi'];
const FENCED = ['```', ...SCRIPT, '```'].join('\n');
const xml = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
const textOf = result => result.chunks.map(chunk => chunk.text).join('\n');
const zip = async files => {
  const { default: JSZip } = await import('../plugin/skills/doktimoi/node_modules/jszip/lib/index.js');
  const archive = new JSZip();
  for (const [name, content] of Object.entries(files)) archive.file(name, content);
  return archive.generateAsync({ type: 'nodebuffer' });
};
/** A project in a temporary folder that holds `files`. */
async function project(t, files) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-code-'));
  for (const [name, content] of Object.entries(files)) await fs.writeFile(path.join(dir, name), content);
  const opened = await openProject(dir);
  t.after(async () => { await opened.close?.(); await fs.rm(dir, { recursive: true, force: true, maxRetries: 5 }); });
  await opened.sync();
  return opened;
}

// ---- SequenceDiagram.org

const ORDER = ['// nightly', 'title Order\\nflow', 'actor "Web <color:#red>customer</color>" as C', 'participant P "Payment service"', 'participant "API" as api', 'participant "Gateway" as api-gateway', '',
  'C->api-gateway:place order\\nwith card', 'api-gateway-[#red;3]->(5)P:charge(card)', 'P-xapi:save fails', '==Settlement==', 'alt#yellow #green card accepted', '  note over P,api #lightblue:kept for 7 years', 'else card refused', '  [->C:e-mail', 'end'].join('\n');

test('a sequence diagram shows the names of its participants in place of their aliases, on its own lines', async () => {
  for (const [name, content] of [['order.sduml', ORDER], ['order.txt', ORDER], ['windows.sduml', ORDER.replaceAll('\n', '\r\n')]]) {
    const { chunks } = await convert(name, Buffer.from(content)), text = textOf({ chunks });
    assert.equal(chunks[0].location, 'lines:1-10', name);
    assert.deepEqual(chunks.map(chunk => chunk.heading), ['Order flow', 'Order flow > Settlement'], name);
    for (const line of ['actor "Web customer" as C', 'Web customer->Gateway:place order with card', 'Gateway-[#red;3]->(5)Payment service:charge(card)', 'Payment service-xAPI:save fails', '  note over Payment service,API #lightblue:kept for 7 years', '  [->Web customer:e-mail']) {
      assert.ok(text.split('\n').includes(line), `${name}: ${line}`);
    }
    assert.equal(text.split('\n').length, ORDER.split('\n').length, name);
  }
});

test('an architecture diagram keeps its groups, and an SVG export is read from the source it carries', async () => {
  const platform = '@architecture\ntitle Platform\ncloud "Cloud platform" {\n box web "Web app"\n}\nbox "Main database" as db\nweb(e)->(w)db:orders';
  const text = textOf(await convert('platform.sduml', Buffer.from(platform)));
  assert.match(text, /^Web app\(e\)->\(w\)Main database:orders$/m);
  const svg = await convert('order.svg', Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg"><desc>${encodeURIComponent(ORDER)}</desc><g><text>Drawn words</text></g></svg>`));
  assert.equal(svg.chunks[0].location, 'extracted-lines:1-10');
  assert.match(textOf(svg), /Payment service-xAPI:save fails/);
  assert.doesNotMatch(textOf(svg), /Drawn words/);
  const plain = await convert('plain.svg', Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><desc>Grows by 100% a year</desc><text>Drawn words</text></svg>'));
  assert.match(textOf(plain), /Drawn words/);
});

test('ordinary text is not taken for a sequence diagram, and lines of dashes do not slow the check', async () => {
  for (const text of ['Meeting notes\n\nWe agreed that A->B is the way to go.\nNext time: check the title.\n', 'Name: value\nOther: value\n', 'title Something\nend\n',
    '@startuml\nAlice -> Bob: hello\nskinparam x 1\nhide footbox\n@enduml', 'Move from A -> B: first. Then wait.\nCall the office.\n', '']) assert.equal(isSequence(text), false, text);
  assert.equal(isSequence('Shop->Stock:reserve\nStock-->Shop:done'), true);
  const started = performance.now();
  for (const line of ['-'.repeat(1900), `${'-'.repeat(1900)}:`, `${'-'.repeat(190)}:`]) isSequence(`${line}\n`.repeat(3000));
  assert.ok(performance.now() - started < 5000);
});

test('line widths inside an arrow and connections without a head keep their ends and text', () => {
  const text = source => sequence('x.sduml', source).chunks.map(chunk => chunk.text).join('\n').split('\n').slice(2);
  assert.deepEqual(text('participant "Web shop" as s\nparticipant "Bank" as b\ns-:4>b:pay\ns--#red:4>>(5)b:pay\nsx#red:3-b:fails\nb<<#red:3--s:4-5 items\ns->b:3-4 items'),
    ['Web shop-:4>Bank:pay', 'Web shop--#red:4>>(5)Bank:pay', 'Web shopx#red:3-Bank:fails', 'Bank<<#red:3--Web shop:4-5 items', 'Web shop->Bank:3-4 items']);
  assert.equal(isSequence('Web-:4>Bank:pay\nBank-#00ff00:2>Web:done'), true);
  assert.deepEqual(text('@architecture\nbox api "Order API"\nbox db "Database"\napi--db:reads').slice(1), ['Order API--Database:reads']);
});

test('a long sequence diagram is cut to parts that name the open fragment', () => {
  const { chunks } = sequence('long.sduml', `title Retry\nloop every night\n${'Shop->Stock:count the items of the shelf\n'.repeat(80)}end`);
  assert.ok(chunks.length > 2);
  assert.equal(chunks[1].heading, 'Retry > loop every night');
});

// ---- draw.io in other containers

const MODEL = '<mxfile><diagram name="Flow"><mxGraphModel><root><mxCell id="0"/><mxCell id="1" parent="0"/><mxCell id="2" value="Billing" vertex="1" parent="1"/><mxCell id="3" value="Ledger" vertex="1" parent="1"/><mxCell id="4" value="posts daily" edge="1" source="2" target="3" parent="1"/></root></mxGraphModel></diagram></mxfile>';
const EDGE = /source=2 "Billing"; target=3 "Ledger"; label="posts daily"/;
const pngChunk = (type, data) => {
  const chunk = Buffer.alloc(12 + data.length);
  chunk.writeUInt32BE(data.length, 0); chunk.write(type, 4, 'latin1'); data.copy(chunk, 8);
  return chunk;
};
const png = (...chunks) => Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), pngChunk('IHDR', Buffer.alloc(13)), ...chunks]);

test('draw.io diagrams are read from .dio, .xml, a URL-encoded SVG and both kinds of PNG export', async () => {
  const encoded = encodeURIComponent(MODEL);
  for (const [name, content] of [['flow.dio', MODEL], ['flow.xml', `<?xml version="1.0"?>\n${MODEL}`], ['flow.svg', `<svg xmlns="http://www.w3.org/2000/svg" content="${encoded}"><text>Drawn</text></svg>`],
    ['flow.drawio.png', png(pngChunk('tEXt', Buffer.from(`mxfile\0${encoded}`)))],
    ['desktop.png', png(pngChunk('zTXt', Buffer.concat([Buffer.from('mxGraphModel\0\0'), deflateSync(encoded)])))]]) {
    assert.match(textOf(await convert(name, Buffer.from(content))), EDGE, name);
  }
});

test('a PNG without a sound diagram stays a picture', () => {
  for (const [name, image] of Object.entries({
    none: png(pngChunk('IDAT', Buffer.alloc(4))), other: png(pngChunk('tEXt', Buffer.from('Software\0draw'))), damaged: png(pngChunk('zTXt', Buffer.from('mxfile\0\0not zlib'))),
    late: png(pngChunk('IDAT', Buffer.alloc(4)), pngChunk('tEXt', Buffer.from(`mxfile\0${encodeURIComponent(MODEL)}`))), cut: png(pngChunk('tEXt', Buffer.from(`mxfile\0${encodeURIComponent(MODEL)}`)).subarray(0, 40)),
    percent: png(pngChunk('tEXt', Buffer.from('mxfile\0%3Cmxfile%'))), short: Buffer.from('89504e47', 'hex'),
  })) assert.equal(embeddedDiagram(image), undefined, name);
});

test('an indexed folder takes draw.io .xml files but no configuration, and searches the new diagrams', async t => {
  const opened = await project(t, { 'flow.xml': MODEL, 'pom.xml': '<project><name>QUOKKA</name></project>', 'order.sduml': ORDER });
  assert.deepEqual((await opened.sync()).unsupported, ['pom.xml']);
  const found = await opened.search(['Payment service Gateway charge']);
  assert.equal(found.payload.results[0].source, 'order.sduml');
  assert.match((await opened.read('order.sduml:9-9')).text, /Gateway-\[#red;3\]->\(5\)Payment service:charge/);
  assert.equal((await opened.search(['Billing Ledger'])).payload.results[0].source, 'flow.xml');
});

// ---- Code inside documents

const word = paragraphs => zip({
  '[Content_Types].xml': '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
  '_rels/.rels': '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
  'word/document.xml': `<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${paragraphs}</w:body></w:document>`,
});
const wordLine = (text, font) => `<w:p><w:r>${font ? `<w:rPr><w:rFonts w:ascii="${font}" w:hAnsi="${font}"/></w:rPr>` : ''}<w:t xml:space="preserve">${xml(text)}</w:t></w:r></w:p>`;

test('code in a Word document keeps its lines, indentation and names', async () => {
  const code = SCRIPT.map(line => wordLine(line, 'Consolas')).join('');
  const text = textOf(await convert('guide.docx', await word(wordLine('Run the script first.') + code + wordLine('Then wait for it.'))));
  assert.ok(text.includes(FENCED), text);
  assert.match(text, /Run the script first\.\n\n```/);
  // One cell around code is a frame, not a table.
  const framed = textOf(await convert('frame.docx', await word(wordLine('Run it.') + `<w:tbl><w:tr><w:tc>${code}</w:tc></w:tr></w:tbl>` + wordLine('Done.'))));
  assert.ok(framed.includes(FENCED), framed);
  // Typed in such a font throughout, a document is prose.
  const typed = textOf(await convert('typed.docx', await word(wordLine('The council met on Monday.', 'Courier New') + wordLine('It adjourned at noon.', 'Courier New'))));
  assert.doesNotMatch(typed, /```/);
});

test('code in an OpenDocument text keeps its lines and indentation', async () => {
  const names = ['office:office', 'style:style', 'text:text', 'table:table'].map(entry => entry.split(':')).map(([prefix, name]) => `xmlns:${prefix}="urn:oasis:names:tc:opendocument:xmlns:${name}:1.0"`).join(' ');
  const line = text => `<text:p text:style-name="P1">${xml(text).replace(/ {2,}/g, run => `<text:s text:c="${run.length}"/>`)}</text:p>`;
  const odt = await zip({ mimetype: 'application/vnd.oasis.opendocument.text',
    'content.xml': `<office:document-content ${names} office:version="1.3"><office:automatic-styles><style:style style:name="P1" style:family="paragraph" style:parent-style-name="Preformatted_20_Text"/></office:automatic-styles><office:body><office:text><text:p>Run the script first.</text:p>${SCRIPT.map(line).join('')}<text:p>Then wait.</text:p></office:text></office:body></office:document-content>` });
  const text = textOf(await convert('guide.odt', odt));
  assert.ok(text.includes(FENCED), text);
});

/** A PDF of one page; each line is `[text, x, font]` with `F1` Helvetica and `F2` Courier. */
function pdf(lines) {
  const escape = text => text.replace(/[\\()]/g, match => `\\${match}`);
  const content = lines.map(([text, x, font], k) => `BT /${font} 10 Tf 1 0 0 1 ${x} ${740 - 14 * k} Tm (${escape(text)}) Tj ET`).join('\n');
  const objects = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [6 0 R] /Count 1 >>', ...['Helvetica', 'Courier'].map(name => `<< /Type /Font /Subtype /Type1 /BaseFont /${name} /Encoding /WinAnsiEncoding >>`),
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents 5 0 R >>'];
  let body = '%PDF-1.4\n';
  const offsets = objects.map((object, k) => { const at = body.length; body += `${k + 1} 0 obj\n${object}\nendobj\n`; return at; });
  return Buffer.from(`${body}xref\n0 7\n0000000000 65535 f \n${offsets.map(at => `${String(at).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size 7 /Root 1 0 R >>\nstartxref\n${body.length}\n%%EOF\n`, 'latin1');
}

test('code in a PDF keeps its indentation, whether drawn as spaces or as an offset', async () => {
  const before = ['Run the script before the first start of the service.', 72, 'F1'], after = ['Then wait until the service answers on its port.', 72, 'F1'];
  const spaces = SCRIPT.map(line => [line, 72, 'F2']), offsets = SCRIPT.map(line => [line.trimStart(), 72 + 6 * (line.length - line.trimStart().length), 'F2']);
  for (const [name, lines] of Object.entries({ spaces, offsets })) {
    const text = textOf(await convert('guide.pdf', pdf([before, ...lines, after])));
    assert.ok(text.includes(FENCED), `${name}: ${text}`);
    assert.match(text, /Then wait until the service answers/, name);
  }
  const typed = textOf(await convert('typed.pdf', pdf([['The council met on Monday.', 72, 'F2'], ['It adjourned at noon.', 72, 'F2']])));
  assert.doesNotMatch(typed, /```/);
});

test('an HTML table of line numbers beside code becomes the code alone', async () => {
  const one = `<table><tr><td><pre>1\n2\n3</pre></td><td><pre>${xml(SCRIPT.join('\n'))}</pre></td></tr></table>`;
  const rows = `<table>${SCRIPT.map((line, k) => `<tr><td>${k + 1}</td><td><pre>${xml(line)}</pre></td></tr>`).join('')}</table>`;
  for (const table of [one, rows]) assert.ok(textOf(await convert('page.html', Buffer.from(`<h1>Guide</h1>${table}`))).includes(FENCED), table);
  const data = textOf(await convert('data.html', Buffer.from('<table><tr><td>7</td><td>uses <code>retry</code> once</td></tr><tr><td>limit</td><td><code>retryLimit</code></td></tr></table>')));
  assert.match(data, /limit/);
});

test('a cell with several lines keeps the indentation of its later lines', async () => {
  const XLSX = (await import('../plugin/skills/doktimoi/node_modules/xlsx/xlsx.mjs'));
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet([['Setting', 'Example'], ['limits    padded', 'delivery:\n  retry:\n    limit: 7']]), 'S');
  const text = textOf(await convert('settings.xlsx', XLSX.write(book, { type: 'buffer', bookType: 'xlsx' })));
  assert.ok(text.includes('delivery:\\n  retry:\\n    limit: 7'), text);
  assert.ok(text.includes('limits padded'), text);
});

test('long code is cut before a line that starts something, with its comment, and whole lines are kept', () => {
  assert.deepEqual(cutCode(['a:', '  x: 1', 'b:', '  y: 2'], 14), [{ start: 0, end: 1 }, { start: 2, end: 3 }]);
  const script = Array.from({ length: 60 }, (_, k) => [`# step ${k}`, `rotate_${k}() {`, `  curl "https://vault.local/${k}?wait=${'x'.repeat(40)}"`, '}', '']).flat();
  const parts = cutCode(script);
  assert.ok(parts.length > 1);
  assert.ok(parts.slice(1).every(part => script[part.start].startsWith('# step')));
  for (const lines of [script, Array.from({ length: 400 }, () => '# only comments'), ['x'.repeat(9000), 'y'], ['}'.repeat(3000), '}']]) {
    const cuts = cutCode(lines);
    assert.deepEqual(cuts.flatMap(({ start, end }) => lines.slice(start, end + 1)), lines);
    assert.ok(cuts.length <= 1 + lines.join('\n').length / 1000);
  }
});

test('a long block of a glossary or script in line markup is searchable in parts', async () => {
  const terms = Array.from({ length: 120 }, (_, k) => `    term ${k}\n        The shed rule number ${k} applies to every shed of the northern yard.`).join('\n');
  const { chunks } = await convert('glossary.rst', Buffer.from(`Glossary\n========\n\n.. glossary::\n${terms}\n`));
  assert.ok(chunks.length > 3 && chunks.every(chunk => chunk.text.length <= 4800 && chunk.heading === 'Glossary'), String(chunks.length));
  assert.ok(chunks.slice(1).every(chunk => /^ {4}term \d+\n/.test(chunk.text)));
});

test('a search in long code of Markdown shows the right part, and a comment in it is no heading', async t => {
  const services = Array.from({ length: 160 }, (_, k) => `  shed${k}:\n    # owner team${k % 7}\n    replicas: ${k % 5 + 1}\n    timeoutSeconds: ${300 + k}`).join('\n');
  const opened = await project(t, { 'guide.md': `# Deployment\n\n## Compose file\n\n\`\`\`yaml\nservices:\n${services}\n\`\`\`\n\n## After\n\nDone.\n` });
  const [first] = (await opened.search(['shed137 timeoutSeconds'])).payload.results;
  assert.match(first.text, /shed137:\n {4}# owner team4\n {4}replicas: 3\n {4}timeoutSeconds: 437/);
  assert.ok(first.text.length < 4800);
  assert.match(first.heading, /^Deployment > Compose file \(continued\)$/);
  assert.match((await opened.read(`${reference(first).split(':')[0]}:555-558`)).text, /shed137:[^]*timeoutSeconds: 437/);
});
