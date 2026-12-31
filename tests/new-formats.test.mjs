import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { deflateRawSync } from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { convert, documentError } from '../plugin/skills/doktimoi/scripts/sources.mjs';
import { UNREADABLE_IMAGE, createExtraction } from '../plugin/skills/doktimoi/scripts/extraction.mjs';
import { execute, openProject, render, tokens, reference } from '../plugin/skills/doktimoi/scripts/doktimoi.mjs';
import { openIndex } from '../plugin/skills/doktimoi/scripts/store.mjs';

const model = '<mxGraphModel><root><mxCell id="0"/><mxCell id="1" parent="0"/><mxCell id="request" value="Request" vertex="1" parent="1"/><object id="manager" label="&lt;b&gt;Manager&lt;/b&gt;" rule="Not the requester"><mxCell style="html=1" vertex="1" parent="1"/></object><mxCell id="edge" value="requires approval" edge="1" source="request" target="manager" parent="1"/></root></mxGraphModel>';

test('draw.io compressed and plain pages preserve graph endpoints and object metadata', async () => {
  const packed = deflateRawSync(Buffer.from(encodeURIComponent(model))).toString('base64');
  const result = await convert('process.drawio', Buffer.from(`<mxfile><diagram name="Plain">${model}</diagram><diagram name="Packed">${packed}</diagram></mxfile>`));
  for (const page of [1, 2]) {
    const edge = result.chunks.find(c => c.location === `page:${page}:cell:edge`);
    assert.match(edge.text, /source=request "Request"; target=manager "Manager"/);
    assert.match(edge.text, /requires approval/);
    assert.match(result.chunks.find(c => c.location === `page:${page}:cell:manager`).text, /Not the requester/);
  }
  await assert.rejects(convert('bad.drawio', Buffer.from('<!DOCTYPE mxfile [<!ENTITY secret SYSTEM "file:///secret">]><mxfile>&secret;</mxfile>')), /DTD/);
});

test('Mermaid keeps labels on source lines with subgraph titles as headings', async () => {
  const result = await convert('flow.mmd', Buffer.from('graph LR\n    subgraph HQ["Central server"]\n        CADDY["Caddy<br/>TLS gateway"]\n    end\n    APP -->|"OTLP push"| CADDY\n'));
  const node = result.chunks.find(c => c.text.includes('TLS gateway'));
  assert.equal(node.heading, 'Central server');
  assert.equal(node.location, 'lines:2-4');
  const edge = result.chunks.find(c => c.text.includes('OTLP push'));
  assert.equal(edge.location, 'lines:5-6');
  assert.equal(edge.heading, 'Mermaid');
});

test('SVG indexes visible text once and draw.io exports reuse the diagram converter', async () => {
  const plain = await convert('plain.svg', Buffer.from('<?xml version="1.0"?>\n<!DOCTYPE svg PUBLIC "-//W3C//DTD SVG 1.1//EN" "http://www.w3.org/Graphics/SVG/1.1/DTD/svg11.dtd">\n<svg xmlns="http://www.w3.org/2000/svg"><title>Network map</title><desc>Firewall zones</desc><script>SCRIPT_MARKER</script><text>Port <tspan>443</tspan></text><switch><foreignObject><div xmlns="http://www.w3.org/1999/xhtml">Only <b>outbound</b><br/>link</div></foreignObject><text>Only outb...</text></switch></svg>'));
  const text = plain.chunks.map(c => c.text).join('\n');
  for (const value of ['Network map', 'Firewall zones', 'Port 443', 'Only outbound link']) assert.ok(text.includes(value), value);
  assert.ok(!text.includes('SCRIPT_MARKER'));
  assert.ok(!text.includes('outb...'));
  const packed = deflateRawSync(Buffer.from(encodeURIComponent(model))).toString('base64');
  const escape = value => value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
  for (const diagram of [model, packed]) {
    const result = await convert('process.drawio.svg', Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" content="${escape(`<mxfile><diagram name="P">${diagram}</diagram></mxfile>`)}"><text>Fallback</text></svg>`));
    assert.match(result.chunks.find(c => c.location === 'page:1:cell:edge').text, /source=request "Request"; target=manager "Manager"/);
    assert.ok(!result.chunks.some(c => c.text.includes('Fallback')));
  }
  await assert.rejects(convert('bad.svg', Buffer.from('<!DOCTYPE svg [<!ENTITY secret SYSTEM "file:///etc/passwd">]><svg xmlns="http://www.w3.org/2000/svg"><text>&secret;</text></svg>')), /DTD/);
  await assert.rejects(convert('bomb.svg', Buffer.from('<?xml version="1.0"?><!DOCTYPE svg PUBLIC "a" "b" [<!ENTITY a "aaaa">]><svg><text>&a;</text></svg>')), /DTD/);
});

test('CSV preserves quoted newlines, leading zeroes, formulas as text and physical line citations', async () => {
  const result = await convert('case.csv', Buffer.from('ID;Note;Amount\r\n0012;"needs; approval\nnot self-approved";"=2+2"\r\n'));
  assert.equal(result.chunks[0].location, 'csv-lines:1-3');
  assert.match(result.chunks[0].text, /"0012"/);
  assert.match(result.chunks[0].text, /needs; approval\\nnot self-approved/);
  assert.match(result.chunks[0].text, /"=2\+2"/);
  const directive = await convert('export.csv', Buffer.from('sep=,\nID,Value\n001,42\n'));
  assert.equal(directive.chunks[0].location, 'csv-lines:2-3');
  await assert.rejects(convert('broken.csv', Buffer.from('ID,Note\n1,"unterminated')));
});

test('CSV keeps quotes inside unquoted fields and build errors name the failing file', async t => {
  const result = await convert('results.csv', Buffer.from('﻿Case;Status;Notes;Images\n002;PARTIAL;Main menu "V1 | TEST" was open;\n'));
  assert.equal(result.chunks[0].location, 'csv-lines:1-2');
  assert.match(result.chunks[0].text, /3="Main menu \\"V1 \| TEST\\" was open"/);
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-csv-error-'));
  const project = await openProject(root);
  t.after(async () => { await project.close(); await fs.rm(root, { recursive: true, force: true }); });
  await fs.mkdir(path.join(root, 'runs'));
  await fs.writeFile(path.join(root, 'runs', 'broken.csv'), 'ID,Note\n1,"unterminated');
  assert.match((await project.search(['unterminated'])).payload.note, /failed runs\/broken\.csv/);
  await assert.rejects(project.sync({ verify: true, explicit: true }), /^Error: runs\/broken\.csv: /);
});

test('CSV reads and exact hits keep physical source ranges after multiline records', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-csv-lines-'));
  const project = await openProject(root);
  t.after(async () => { await project.close(); await fs.rm(root, { recursive: true, force: true }); });
  await fs.writeFile(path.join(root, 'case.csv'), 'ID,Note\n1,"first\nsecond"\n2,AFTER_MULTILINE\n');
  const { payload } = await project.search(['AFTER_MULTILINE'], { mode: 'exact' });
  assert.equal(payload.results[0].lines[0].at, 'csv-lines:1-4');
  const item = await project.read('case.csv:csv-lines:1-4');
  assert.equal(reference(item), 'case.csv:csv-lines:1-4');
  assert.match(item.text, /AFTER_MULTILINE/);
});

test('CSV read of a row range returns exactly those rows under the columns line, across chunks, and names rows it lacks or cuts', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-csv-range-'));
  const project = await openProject(root);
  t.after(async () => { await project.close(); await fs.rm(root, { recursive: true, force: true }); });
  const rows = Array.from({ length: 600 }, (_, i) => `${i + 1},row-${i + 1}`);
  await fs.writeFile(path.join(root, 'big.csv'), `ID,Name\n${rows.join('\n')}\n`);
  const { payload } = await project.search(['row-300'], { mode: 'exact' });
  const [, first, last] = /^csv-lines:(\d+)-(\d+)$/.exec(payload.results[0].lines[0].at);
  assert.ok(Number(last) - Number(first) >= 5);
  const [a, b] = [Number(first) + 2, Number(first) + 4];
  const item = await project.read(`big.csv:csv-lines:${a}-${b}`);
  assert.equal(reference(item), `big.csv:csv-lines:${a}-${b}`);
  assert.equal(item.text, [`columns: 1="ID" | 2="Name"`, ...[a, a + 1, b].map(n => `row ${n}: 1="${n - 1}" | 2="row-${n - 1}"`)].join('\n'));
  assert.equal(item.continuation, undefined);
  assert.equal(reference(await project.read(`big.csv:${a}-${b}`)), `big.csv:csv-lines:${a}-${b}`);
  // A range across the chunk boundary joins both chunks; one row still gives its whole chunk.
  const across = await project.read(`big.csv:${Number(last) - 1}-${Number(last) + 2}`);
  assert.equal(reference(across), `big.csv:csv-lines:${Number(last) - 1}-${Number(last) + 2}`);
  assert.equal(across.text.split('\n').length, 5);
  assert.equal(reference(await project.read(`big.csv:${a}`)), `big.csv:csv-lines:${first}-${last}`);
  // Rows past the end are named; the rendered read prints rows by position under one columns line.
  const end = await project.read('big.csv:600-605');
  assert.equal(reference(end), 'big.csv:csv-lines:600-601');
  assert.equal(end.continuation, 'No rows 602-605 in big.csv.');
  assert.equal((await execute(project, { command: 'read', refs: ['big.csv:600-601'], values: {} })).output, 'big.csv:csv-lines:600-601\nCSV\ncolumns: "ID" | "Name"\nrow 600: "599" | "row-599"\nrow 601: "600" | "row-600"');
  // A budget too small for every row ends on a whole row and names the rest with the read for it.
  const cut = await project.read('big.csv:2-400', 1, undefined, 256);
  const [, , shownLast] = /^csv-lines:(\d+)-(\d+)$/.exec(cut.location).map(Number);
  assert.match(cut.text.split('\n').at(-1), new RegExp(`^row ${shownLast}: 1="${shownLast - 1}" \\| 2="row-${shownLast - 1}"$`));
  assert.equal(cut.continuation, `Rows ${shownLast + 1}-400 not read (output cap): read "big.csv:${shownLast + 1}-400".`);
});

test('JSON/YAML split large structures with parent paths and preserve exact scalar values', async () => {
  const result = await convert('config.json', Buffer.from('{"padding":"' + 'x'.repeat(1800) + '","production":{"quota":9007199254740993,"allowSelfApproval":false}}'));
  const policy = result.chunks.find(c => c.heading.includes('/production'));
  assert.match(policy.text, /9007199254740993/);
  assert.match(policy.text, /false/);
  const yaml = await convert('config.yaml', Buffer.from('---\nproduction:\n  approval: false\n---\nnotes: |\n  Do not bypass approval.\n'));
  assert.ok(yaml.chunks.some(c => c.location.startsWith('doc:2:') && c.text.includes('Do not bypass approval')));
  await assert.rejects(convert('bad.yaml', Buffer.from('a: 1\na: 2\n')));
  await assert.rejects(convert('bad.json', Buffer.from('{"a":1,}')));
});

test('new text formats are searchable and references survive updates/deletions', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-formats-'));
  const project = await openProject(root);
  t.after(async () => { await project.close(); await fs.rm(root, { recursive: true, force: true }); });
  for (const [name, text] of Object.entries({ 'case.csv': 'ID,Rule\n42,CSV_MARKER\n', 'config.yaml': 'rule: YAML_MARKER\n', 'flags.json': '{"rule":"JSON_MARKER"}', 'process.drawio.xml': model, 'flow.mmd': 'graph LR\n  A["MERMAID_MARKER"] --> B\n', 'map.svg': '<svg xmlns="http://www.w3.org/2000/svg"><text>SVG_MARKER</text></svg>' })) await fs.writeFile(path.join(root, name), text);
  for (const term of ['CSV_MARKER', 'YAML_MARKER', 'JSON_MARKER', 'requires approval', 'MERMAID_MARKER', 'SVG_MARKER']) {
    const { payload } = await project.search([term]);
    assert.ok(payload.results.length);
    assert.ok(tokens(render(payload)) <= 1600);
    assert.ok((await project.read(reference(payload.results[0]))).text);
  }
  await fs.writeFile(path.join(root, 'flags.json'), '{"rule":"UPDATED_MARKER"}');
  assert.ok((await project.search(['UPDATED_MARKER'])).payload.results.length);
  await fs.unlink(path.join(root, 'case.csv'));
  assert.equal((await project.search(['CSV_MARKER'])).payload.results.length, 0);
});

const extended = new URL('../examples/extended/', import.meta.url);
const mockOcr = { ocr: async () => ({ text: 'APPROVAL_CAP 8400 EUR. Do not approve your own request.', confidence: 98 }) };

/** Zips `parts` into an Office package, on top of the `base` package when given; a function rewrites a part's text. */
async function officePackage(parts, base) {
  const { default: JSZip } = await import('../plugin/skills/doktimoi/node_modules/jszip/lib/index.js');
  const zip = base ? await JSZip.loadAsync(base) : new JSZip();
  for (const [name, content] of Object.entries(parts)) zip.file(name, typeof content === 'function' ? content(await zip.file(name).async('string')) : content);
  return zip.generateAsync({ type: 'nodebuffer' });
}
const relationships = (...list) => `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${list.map(([id, type, target, external]) =>
  `<Relationship Id="${id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/${type}" Target="${target}"${external ? ' TargetMode="External"' : ''}/>`).join('')}</Relationships>`;
const drawingNs = 'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
// An EMF header record (type 1, 108 bytes, " EMF" signature): Office's vector format, which the image decoder lacks.
const emf = Buffer.alloc(108);
emf.writeUInt32LE(1, 0); emf.writeUInt32LE(108, 4); emf.write(' EMF', 40, 'latin1');

test('HTML preserves static documentation without scripts, styles or resource loading', async () => {
  const result = await convert('guide.HTML', await fs.readFile(new URL('approval.html', extended)), {
    ocr: async () => { throw new Error('HTML must not fetch images'); },
  });
  const text = result.chunks.map(c => c.text).join('\n');
  assert.match(text, /Approval guide/);
  assert.match(text, /Älä hyväksy omaa pyyntöäsi/);
  assert.match(text, /R&D/);
  assert.match(text, /security rules\]\(\.\.\/product\/security\.md#approval\)/);
  assert.match(text, /if \(amount < 8400\) \{\n  requireManager\(\);/);
  assert.match(text, /cell="Enterprise" cell="8400"/);
  assert.match(text, /cell\(colspan=2\)="Proposal only"/);
  assert.match(text, /~~Self approval allowed~~/);
  assert.match(text, /Manager approval diagram/);
  assert.match(text, /No exception for production/);
  assert.doesNotMatch(text, /SCRIPT_NOISE|STYLE_NOISE|NOT_REAL_IMAGE/);
  assert.ok(result.chunks.every(c => c.location.startsWith('extracted-lines:')));
  assert.ok(result.warnings.some(w => w.includes('dynamic content')));
  await assert.rejects(convert('bad.htm', Buffer.from([0xff, 0xfe, 0x80])), /encoded data/);
});

test('HTML and HTM index, refresh, expand citations and remove deleted evidence', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-html-'));
  await fs.copyFile(new URL('approval.html', extended), path.join(root, 'guide.html'));
  await fs.writeFile(path.join(root, 'legacy.HTM'), '<h1>Legacy guide</h1><p>HTM_MARKER</p>');
  const project = await openProject(root);
  t.after(async () => { await project.close(); await fs.rm(root, { recursive: true, force: true }); });
  for (const [term, source] of [['HTML_POLICY', 'guide.html'], ['HTM_MARKER', 'legacy.HTM']]) {
    const { payload } = await project.search([term]);
    const item = payload.results.find(r => r.source === source);
    assert.ok(item);
    assert.ok(tokens(render(payload)) <= 1600);
    assert.ok((await project.read(reference(item))).text.replace(/\\_/g, '_').includes(term));
  }
  await fs.writeFile(path.join(root, 'guide.html'), '<h1>Changed</h1><p>HTML_REVISED</p>');
  assert.ok((await project.search(['HTML_REVISED'])).payload.results.length);
  assert.equal((await project.search(['HTML_POLICY'])).payload.results.length, 0);
  await fs.unlink(path.join(root, 'legacy.HTM'));
  assert.equal((await project.search(['HTM_MARKER'])).payload.results.length, 0);
});

test('TSV keeps literal quotes and HTML task lists retain checked states', async () => {
  const tsv = await convert('equipment.tsv', Buffer.from('Name\tDescription\nBasic\tSupports 6" displays\nPro\t"Quoted" label\n'));
  assert.match(tsv.chunks[0].text, /Supports 6\\" displays/);
  assert.match(tsv.chunks[0].text, /\\"Quoted\\" label/);
  assert.equal(tsv.chunks[0].location, 'csv-lines:1-3');
  const result = await convert('checklist.html', Buffer.from('<ul><li><input type="checkbox" checked disabled>Reviewed</li><li><input type="checkbox" disabled>Approved</li></ul>'));
  assert.match(result.chunks[0].text, /\[x\] Reviewed/);
  assert.match(result.chunks[0].text, /\[ \] Approved/);
});

test('HTML superscripts and subscripts cannot silently change numerical meaning', async () => {
  const result = await convert('limits.html', Buffer.from('<p>Maximum capacity is 10<sup>3</sup> requests; formula H<sub>2</sub>O.</p>'));
  assert.match(result.chunks[0].text, /10<sup>3<\/sup> requests/);
  assert.match(result.chunks[0].text, /H<sub>2<\/sub>O/);
  const math = '<math><msup><mn>10</mn><mn>3</mn></msup><mo>+</mo><mfrac><mn>1</mn><mn>2</mn></mfrac></math>';
  const formula = await convert('formula.htm', Buffer.from(`<p>Limit: ${math} requests.</p>`));
  assert.ok(formula.chunks[0].text.includes(math));
});

test('HTML ordered lists keep explicit values, reverse order and nested numbering', async () => {
  const result = await convert('codes.html', Buffer.from('<ol start="400"><li>Bad request</li><li value="403">Forbidden</li><li>Not found</li></ol><ol reversed><li>Latest<ol start="0"><li>Nested zero</li></ol></li><li>Previous</li></ol>'));
  const text = result.chunks.map(c => c.text).join('\n');
  for (const expected of ['400. Bad request', '403. Forbidden', '404. Not found', '2. Latest', '1. Previous', '0. Nested zero']) assert.ok(text.includes(expected), expected);
  const typed = await convert('clauses.html', Buffer.from('<p>Clause B requires approval.</p><ol type="A"><li>Routine</li><li>Emergency</li><li value="26">Last letter</li><li>Next label</li></ol><ol type="i" start="4"><li>Roman four</li><li type="I">Upper five</li></ol>'));
  const labels = typed.chunks.map(c => c.text).join('\n');
  for (const expected of ['A. Routine', 'B. Emergency', 'Z. Last letter', 'AA. Next label', 'iv. Roman four', 'V. Upper five']) assert.ok(labels.includes(expected), expected);
});

test('bare HTML pre blocks preserve code and its governing restriction', async () => {
  const code = '#!/bin/sh\n# Remove scratch files\nrm *.tmp\n# literal fence: ```';
  const result = await convert('commands.html', Buffer.from(`<h1>Do not run in production</h1><pre>${code}</pre>`));
  assert.equal(result.chunks.length, 1);
  assert.equal(result.chunks[0].heading, 'Do not run in production');
  assert.ok(result.chunks[0].text.includes(code));
  assert.match(result.chunks[0].text, /````\n#!/);
});

test('plain documentation and TSV refresh additions, changes, deletions and cached chunks', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-text-'));
  const project = await openProject(root);
  t.after(async () => { await project.close(); await fs.rm(root, { recursive: true, force: true }); });
  for (const ext of ['txt', 'text', 'rst', 'adoc', 'asciidoc', 'tsv']) {
    const source = `guide.${ext}`, file = path.join(root, source);
    const content = ext === 'tsv' ? 'Name, label, description\tValue\n0012\tTEXT_MARKER\n' : 'Policy\n======\n\nTEXT_MARKER: never self approve.\n';
    await fs.writeFile(file, content);
    const result = await project.search(['TEXT_MARKER']);
    const item = result.payload.results.find(r => r.source === source);
    assert.ok(item, source);
    const read = await project.read(reference(item));
    assert.match(read.text, /TEXT_MARKER/);
    assert.ok(item.location.startsWith(ext === 'tsv' ? 'csv-lines:' : 'lines:'));
    if (ext === 'tsv') assert.match(read.text, /1="0012" \| 2="TEXT_MARKER"/);
    await fs.writeFile(file, content.replace('TEXT_MARKER', 'CHANGED_MARKER'));
    assert.ok((await project.search(['CHANGED_MARKER'])).payload.results.some(r => r.source === source));
    assert.equal((await project.search(['TEXT_MARKER'])).payload.results.length, 0);
    await fs.unlink(file);
    const deleted = await project.search(['CHANGED_MARKER']);
    assert.equal(deleted.payload.results.length, 0);
    assert.equal(deleted.metrics.removed, 1);
    const index = openIndex(path.join(root, '.doktimoi/index.sqlite'));
    try { assert.equal(index.activeNames().size, 0); } finally { index.close(); }
  }
});

test('PowerPoint follows presentation order, preserves table rows/notes and OCRs embedded images', async () => {
  const result = await convert('policy.pptx', await fs.readFile(new URL('image-policy.pptx', extended)), mockOcr);
  assert.ok(result.chunks.some(c => c.location.startsWith('slide:1:image:') && c.text.includes('8400')));
  assert.ok(result.chunks.some(c => c.location.startsWith('slide:2:extracted-lines:') && c.text.includes('72 hours') && c.text.includes('24000')));
  assert.ok(result.chunks.some(c => c.location.startsWith('slide:2:notes-lines:') && c.text.includes('not yet shipped')));
});

test('an unreadable picture costs a deck only that picture, not its searchable text', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-unreadable-picture-'));
  const project = await openProject(root);
  t.after(async () => { await project.close(); await fs.rm(root, { recursive: true, force: true }); });
  const ns = `xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" ${drawingNs}`;
  // An EMF picture, a picture whose part is gone and a dangling picture reference.
  const pictures = ['rId2', 'rId3', 'rId9'].map(id => `<p:pic><p:blipFill><a:blip r:embed="${id}"/></p:blipFill></p:pic>`).join('');
  await fs.writeFile(path.join(root, 'deck.pptx'), await officePackage({
    'ppt/presentation.xml': `<p:presentation ${ns}><p:sldIdLst><p:sldId id="256" r:id="rId1"/></p:sldIdLst></p:presentation>`,
    'ppt/_rels/presentation.xml.rels': relationships(['rId1', 'slide', 'slides/slide1.xml']),
    'ppt/slides/slide1.xml': `<p:sld ${ns}><p:cSld><p:spTree><p:sp><p:txBody><a:p><a:r><a:t>RETENTION_MARKER: keep audit logs for 400 days</a:t></a:r></a:p></p:txBody></p:sp>${pictures}</p:spTree></p:cSld></p:sld>`,
    'ppt/slides/_rels/slide1.xml.rels': relationships(['rId2', 'image', '../media/image1.emf'], ['rId3', 'image', '../media/gone.png']),
    'ppt/media/image1.emf': emf,
  }));
  const found = await project.search(['RETENTION_MARKER']);
  const item = found.payload.results.find(r => r.source === 'deck.pptx');
  assert.match(item.text, /keep audit logs for 400 days/);
  assert.match(item.warning, /^Extraction: Image not extracted: slide:1:image:1 \(ppt\/media\/image1\.emf\); /);
  assert.match(found.payload.note, /Incomplete coverage: unextracted deck\.pptx/);
  const built = await project.sync({ verify: true, explicit: true });
  const notes = built.warnings.filter(w => w.file === 'deck.pptx').map(w => w.warning);
  assert.equal(notes[1], 'Image not extracted: slide:1:image:2 (ppt/media/gone.png); the image part is missing.');
  assert.equal(notes[2], 'Image not extracted: slide:1:image:3; relationship rId9 is missing.');
  await assert.rejects(project.sync({ verify: true, strict: true }), /unextracted deck\.pptx/);
});

test('Word and Excel keep their text when a picture cannot be read; an unreadable image file fails alone', async t => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-unreadable-office-'));
  const extraction = createExtraction(path.join(dir, 'visuals'));
  t.after(async () => { await extraction.close(); await fs.rm(dir, { recursive: true, force: true }); });
  const wordNs = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"';
  const picture = blip => `<w:p><w:r><w:drawing><wp:inline><wp:docPr id="1" name="Picture"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:blipFill><a:blip ${blip}/></pic:blipFill></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`;
  const word = await convert('policy.docx', await officePackage({
    '[Content_Types].xml': '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="emf" ContentType="image/x-emf"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
    '_rels/.rels': relationships(['rId1', 'officeDocument', 'word/document.xml']),
    'word/document.xml': `<w:document ${wordNs} ${drawingNs}><w:body><w:p><w:r><w:t>Keep audit logs for 400 days.</w:t></w:r></w:p>${picture('r:embed="rId5"')}${picture('r:link="rId6"')}</w:body></w:document>`,
    'word/_rels/document.xml.rels': relationships(['rId5', 'image', 'media/image1.emf'], ['rId6', 'image', 'file:///C:/charts/caps.png', true]),
    'word/media/image1.emf': emf,
  }), extraction);
  assert.equal(word.chunks.length, 1);
  assert.match(word.chunks[0].text, /Keep audit logs for 400 days\.\s+\[Image 1; not extracted\]\s+\[Image 2; not extracted\]/);
  assert.match(word.warnings[0], /^Image not extracted: image:1 \(image\/x-emf\); /);
  assert.match(word.warnings[1], /^Image not extracted: image:2 \(image\/png\); could not read external image/);
  assert.ok(!word.warnings.some(w => /web browsers|OCR may misread/.test(w)));
  assert.equal(word.unextracted, true);

  const { default: XLSX } = await import('../plugin/skills/doktimoi/node_modules/xlsx/xlsx.js');
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet([['Approval cap', 8400]]), 'Caps');
  const sheet = await convert('caps.xlsx', await officePackage({
    'xl/worksheets/sheet1.xml': xml => xml.replace('</worksheet>', '<drawing xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" r:id="rId1"/></worksheet>'),
    'xl/worksheets/_rels/sheet1.xml.rels': relationships(['rId1', 'drawing', '../drawings/drawing1.xml']),
    'xl/drawings/drawing1.xml': `<xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" ${drawingNs}><xdr:oneCellAnchor><xdr:from><xdr:col>3</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>4</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:from><xdr:pic><xdr:blipFill><a:blip r:embed="rId1"/></xdr:blipFill></xdr:pic></xdr:oneCellAnchor></xdr:wsDr>`,
    'xl/drawings/_rels/drawing1.xml.rels': relationships(['rId1', 'image', '../media/image1.emf']),
    'xl/media/image1.emf': emf,
  }, XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' })), extraction);
  assert.ok(sheet.chunks.some(c => /A1="Approval cap" \| B1=8400/.test(c.text)));
  assert.match(sheet.warnings[0], /^Image not extracted: sheet:Caps:drawing:1!D5:image:1 \(xl\/media\/image1\.emf\); /);
  assert.equal(sheet.unextracted, true);

  // A standalone image has no other content: it fails as one document instead of aborting the update.
  for (const [name, bytes] of [['empty.png', Buffer.alloc(0)], ['diagram.png', emf]]) {
    await assert.rejects(convert(name, bytes, extraction), error => error.code === UNREADABLE_IMAGE && documentError(name, error));
  }
});

test('Excel embedded image OCR is cited to its sheet and anchor cell', async () => {
  const raw = await fs.readFile(new URL('image-policy.xlsx', extended));
  const result = await convert('policy.xlsx', raw, mockOcr);
  assert.ok(result.chunks.some(c => c.location.includes('Approval Policy') && c.location.includes('!D5:image:') && c.text.includes('8400')));
  assert.ok(result.chunks.some(c => c.text.includes('NATIVE_XLSX_MARKER')));
  await assert.rejects(convert('policy.xlsx', raw, { ocr: async () => { throw new Error('OCR unavailable'); } }), /OCR unavailable/);
});

test('Office XML BOMs preserve cell, slide and image evidence and allow CLI builds', async t => {
  const { default: JSZip } = await import('../plugin/skills/doktimoi/node_modules/jszip/lib/index.js');
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-office-bom-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  for (const name of ['image-policy.xlsx', 'image-policy.pptx']) {
    const raw = await fs.readFile(new URL(name, extended));
    const zip = await JSZip.loadAsync(raw);
    for (const entry of Object.values(zip.files)) {
      if (!entry.dir && /\.(xml|rels)$/.test(entry.name)) {
        zip.file(entry.name, Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), await entry.async('nodebuffer')]));
      }
    }
    const withBom = await zip.generateAsync({ type: 'nodebuffer' });
    assert.deepEqual(await convert(name, withBom, mockOcr), await convert(name, raw, mockOcr));
    await fs.writeFile(path.join(root, name), withBom);
  }
  const cli = fileURLToPath(new URL('../plugin/skills/doktimoi/scripts/doktimoi.mjs', import.meta.url));
  const options = { encoding: 'utf8', env: { ...process.env, DOKTIMOI_OCR: 'off', DOKTIMOI_NO_SERVER: '1' }, windowsHide: true };
  const built = JSON.parse(execFileSync(process.execPath, [cli, 'build', root], options));
  assert.equal(built.files, 2);
  assert.match(execFileSync(process.execPath, [cli, 'search', root, '--query', 'NATIVE_XLSX_MARKER'], options), /NATIVE_XLSX_MARKER/);
});

test('CLI runs when Windows invokes it with differently cased directories', { skip: process.platform !== 'win32' && 'Windows paths are case-insensitive' }, async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-cli-case-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  await fs.writeFile(path.join(root, 'note.md'), '# Note\n\nCASE_MARKER\n');
  const cli = fileURLToPath(new URL('../plugin/skills/doktimoi/scripts/doktimoi.mjs', import.meta.url));
  const recased = path.join(path.dirname(cli).toUpperCase(), path.basename(cli));
  assert.equal(JSON.parse(execFileSync(process.execPath, [recased, 'build', root], { encoding: 'utf8', windowsHide: true })).files, 1);
});

test('XML strips only the leading BOM and still rejects malformed or unsafe XML', async () => {
  const { xml } = await import('../plugin/skills/doktimoi/scripts/office.mjs');
  assert.equal(xml('\uFEFF<?xml version="1.0"?><root>keep\uFEFFinside</root>').documentElement.textContent, 'keep\uFEFFinside');
  assert.throws(() => xml('\uFEFFjunk<root/>'));
  assert.throws(() => xml('\uFEFF<!DOCTYPE root><root/>'), /DTD/);
});

test('real PowerPoint and XLS/XLSX image evidence refreshes and remains source-backed', {
  skip: process.env.DOKTIMOI_TEST_OCR !== '1' && 'Set DOKTIMOI_TEST_OCR=1 with LibreOffice and OCR models', timeout: 180000,
}, async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-office-images-'));
  for (const name of ['image-policy.pptx', 'image-policy.xlsx', 'image-policy.xls']) await fs.copyFile(new URL(name, extended), path.join(root, name));
  const project = await openProject(root);
  t.after(async () => { await project.close(); await fs.rm(root, { recursive: true, force: true }); });
  const built = await project.sync();
  for (const source of ['image-policy.pptx', 'image-policy.xlsx', 'image-policy.xls']) {
    // Asked one by one: a search shows a passage that several files share only once.
    const item = (await project.search(['8400'], { paths: [source] })).payload.results.find(r => /8400/.test(r.text));
    assert.ok(item, `${source} ${JSON.stringify(built.warnings.filter(w => w.file === source))}`);
    assert.match(item.text, /not approve your own request/i);
    assert.ok(item.visual);
    assert.match((await project.read(reference(item))).text, /8400/);
  }
  assert.equal((await project.sync()).ocrCalls, 0);
  await fs.unlink(path.join(root, 'image-policy.pptx'));
  assert.ok((await project.search(['8400'], { budget: 6000 })).payload.results.every(r => r.source !== 'image-policy.pptx'));
});

test('large YAML keeps inline policy qualifiers with their values', async () => {
  const result = await convert('rules.yaml', Buffer.from('padding: ' + 'x'.repeat(1700) + '\nallow: # Only for sandbox, never production\n  true\n'));
  const item = result.chunks.find(c => c.heading.endsWith('/allow'));
  assert.match(item.text, /Only for sandbox, never production/);
  assert.match(item.text, /true/);
  const nested = await convert('rules.yaml', Buffer.from('policy: # Do not deploy this draft\n  padding: ' + 'x'.repeat(1700) + '\n  allow: true\n'));
  assert.ok(nested.chunks.filter(c => c.heading.startsWith('Document 1 /policy/')).every(c => c.text.includes('Do not deploy this draft')));
});

test('plain draw.io labels retain angle-bracket placeholders', async () => {
  const result = await convert('plain.drawio', Buffer.from('<mxGraphModel><root><mxCell id="token" vertex="1" style="text;html=0" value="Send &lt;secret-token&gt; to the gateway"/></root></mxGraphModel>'));
  assert.match(result.chunks[0].text, /<secret-token>/);
});

test('PowerPoint hidden state covers XML booleans and image evidence', async () => {
  const { default: JSZip } = await import('../plugin/skills/doktimoi/node_modules/jszip/lib/index.js');
  for (const value of ['0', 'false']) {
    const zip = await JSZip.loadAsync(await fs.readFile(new URL('image-policy.pptx', extended)));
    const part = 'ppt/slides/slide2.xml';
    zip.file(part, (await zip.file(part).async('string')).replace('<p:sld ', `<p:sld show="${value}" `));
    const result = await convert('policy.pptx', await zip.generateAsync({ type: 'nodebuffer' }), mockOcr);
    assert.ok(result.chunks.filter(c => c.location.startsWith('slide:1:')).every(c => c.heading.includes('(hidden)')));
  }
});

test('record locators preserve field boundaries, one standalone date, distinct forms and nested scalar paths', async () => {
  const ledger = await convert('ledger.txt', Buffer.from('008. 2026-01-02 | Package count 14 | Seal 001-04\n009. 2026-01-03 | Previous: 2025-12-30 | Seal 002-04'));
  assert.deepEqual(ledger.records.map(r => r.line), [1, 2]);
  assert.equal(ledger.records[0].fields.find(f => f.label === '@date').value, '2026-01-02');
  assert.equal(ledger.records[1].fields.find(f => f.label === '@date'), undefined);
  assert.equal(ledger.records[0].fields.find(f => f.label === 'Package').segment, 'Package count 14');
  const form = await convert('forms.txt', Buffer.from('ID: 0001\nCount: 4\n\nID: 0002\nCount: 9'));
  assert.equal(form.records.length, 2);
  assert.equal(form.records[0].fields[0].value, '0001');
  const nested = await convert('data.json', Buffer.from('{"items":[{"code":"0007","note":"do not release"}]}'));
  const field = nested.records[0].fields[0];
  const typed = await convert('ids.yaml', Buffer.from('ID: 0007\nLong: 123456789123456789\nAmount: 4.10'));
  assert.deepEqual(typed.records[0].fields.map(f => f.value), ['0007', '123456789123456789', '4.10']);
  assert.equal(field.path, '/items/0/code');
  assert.equal(nested.chunks[0].text.slice(...field.span), '"0007"');
  const csv = await convert('table.csv', Buffer.from('ID,Value\n001,"two\nlines"'));
  assert.equal(csv.records[0].fields[1].value, 'two\nlines');
  assert.equal(csv.records[0].location, 'csv-lines:1-3');
});

test('unexpanded source includes name the missing evidence and fail a strict build', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-static-include-'));
  const project = await openProject(root);
  t.after(async () => { await project.close(); await fs.rm(root, { recursive: true, force: true }); });
  for (const [file, directive] of [['guide.rst', '.. include:: absent.rst'], ['extra.adoc', 'include::absent.adoc[]']]) {
    await fs.writeFile(path.join(root, file), 'This clause depends on the following.\n' + directive);
    const result = await project.read(file);
    assert.match(result.warning, /Unextracted include: absent/);
    assert.ok(result.text.includes(directive));
    await assert.rejects(project.sync({ verify: true, strict: true, paths: [file] }), /unextracted/);
  }
});
