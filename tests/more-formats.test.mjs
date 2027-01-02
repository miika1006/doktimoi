import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { convert, documentError, inventory } from '../plugin/skills/doktimoi/scripts/sources.mjs';
import { openProject, reference } from '../plugin/skills/doktimoi/scripts/doktimoi.mjs';
import { UNREADABLE_IMAGE, createExtraction, officeCandidates, unreadableImage } from '../plugin/skills/doktimoi/scripts/extraction.mjs';
import { picture } from '../plugin/skills/doktimoi/scripts/office.mjs';
import { decide } from '../plugin/hooks/pretooluse.mjs';

/** Creates a temporary folder holding `files` (name → string or Buffer) and opens it as a project. */
async function folder(t, files) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-more-'));
  for (const [name, content] of Object.entries(files)) {
    await fs.mkdir(path.dirname(path.join(root, name)), { recursive: true });
    await fs.writeFile(path.join(root, name), content);
  }
  const project = await openProject(root);
  t.after(async () => { await project.close(); await fs.rm(root, { recursive: true, force: true }); });
  return { root, project };
}

const sourceLines = (text, first, last) => text.split(/\r?\n/).slice(first - 1, last).join('\n');
const span = location => /(\d+)-(\d+)$/.exec(location).slice(1).map(Number);

/** Every chunk of a `lines:` source must be the exact source text of the lines its location names. */
function assertExactLines(result, text) {
  for (const chunk of result.chunks) {
    assert.match(chunk.location, /^lines:\d+-\d+$/);
    assert.equal(chunk.text.replace(/\r\n/g, '\n'), sourceLines(text, ...span(chunk.location)), chunk.location);
  }
}

test('reStructuredText titles use every adornment character, overlines and first-seen levels', async () => {
  for (const char of '!"#$%&\'()*+,-./:;<=>?@[\\]^_`{|}~') {
    const text = `Section\n${char.repeat(7)}\n\nBody text.\n`;
    const result = await convert('a.rst', Buffer.from(text));
    assert.deepEqual(result.chunks.map(c => [c.location, c.heading]), [['lines:1-4', 'Section']], char);
    const over = `${char.repeat(12)}\n  Inset title\n${char.repeat(12)}\n\nBody.\n`;
    assert.equal((await convert('b.rst', Buffer.from(over))).chunks[0].heading, 'Inset title', char);
  }
  const text = [
    '=============', ' User Manual', '=============', '', 'Intro.', '',
    '1. Installation', '===============', '', 'Run this::', '', '    pip install tool', '', '    tool --init', '', 'Done.', '',
    'Options', '-------', '', '- bullet', '- list', '', '----------', '', 'Text', '--', '',
    '2. Usage', '========', '', 'Use it.', '',
  ].join('\n');
  const result = await convert('manual.rst', Buffer.from(text));
  assert.deepEqual(result.chunks.map(c => [c.location, c.heading]), [
    ['lines:1-5', 'User Manual'],
    ['lines:7-16', 'User Manual > 1. Installation'],
    ['lines:18-27', 'User Manual > 1. Installation > Options'],
    ['lines:29-32', 'User Manual > 2. Usage'],
  ]);
  assertExactLines(result, text);
  // The literal block keeps its blank lines; a transition and a too-short underline stay text.
  assert.match(result.chunks[1].text, /pip install tool\n\n {4}tool --init/);
  assert.match(result.chunks[2].text, /----------\n\nText\n--/);
  const crlf = 'Policy\r\n======\r\n\r\nNever self approve.\r\n';
  const windows = await convert('crlf.rst', Buffer.from(crlf));
  assert.deepEqual(windows.chunks.map(c => [c.location, c.heading, c.text]), [['lines:1-4', 'Policy', 'Policy\r\n======\r\n\r\nNever self approve.']]);
  for (const notTitle of ['- item\n------\n', '  Indented\n  ========\n', 'Text\n::\n']) {
    assert.equal((await convert('n.rst', Buffer.from(notTitle))).chunks[0].heading, '', notTitle);
  }
});

test('AsciiDoc titles, two-line titles and delimited blocks chunk by the document outline', async () => {
  const text = [
    '= Product Guide', 'Ada Author', ':toc:', '',
    '== Installation', '', '[source,sh]', '----', '== not a section', '', 'npm ci', '----', '',
    '[[configure]]', '=== Configure', 'Set APPROVAL_LIMIT.', '',
    '## Markdown style', '', 'Text.', '',
    'Legacy Title', '~~~~~~~~~~~~', '', 'Old style.', '',
    '====', 'Example block', '', '== also not a section', '====',
  ].join('\n');
  const result = await convert('guide.adoc', Buffer.from(text));
  assert.deepEqual(result.chunks.map(c => [c.location, c.heading]), [
    ['lines:1-3', 'Product Guide'],
    ['lines:5-12', 'Product Guide > Installation'],
    ['lines:14-16', 'Product Guide > Installation > Configure'],
    ['lines:18-20', 'Product Guide > Markdown style'],
    ['lines:22-31', 'Product Guide > Markdown style > Legacy Title'],
  ]);
  assertExactLines(result, text);
  assert.equal(result.unextracted, undefined);
});

test('LaTeX sectioning commands head chunks; verbatim text and includes are kept as source', async () => {
  const text = [
    '\\documentclass{article}', '\\title{Approval \\emph{Policy}}', '\\begin{document}', '\\maketitle', '',
    '\\section{Scope}', 'Applies to all teams.', '',
    '\\begin{verbatim}', '\\section{Not a section}', '', 'literal', '\\end{verbatim}', '',
    '\\subsection*[Limits]{Spending limits for', '  managers}\\label{sec:limits}', 'Managers approve up to 8400 EUR.', '',
    '\\paragraph{Exception} Never approve your own request.', '',
    '\\input{appendix}', '\\includegraphics{figure}', '\\end{document}',
  ].join('\n');
  const result = await convert('policy.tex', Buffer.from(text));
  assert.deepEqual(result.chunks.map(c => [c.location, c.heading]), [
    ['lines:1-1', ''],
    ['lines:2-4', 'Approval Policy'],
    ['lines:6-13', 'Approval Policy > Scope'],
    ['lines:15-17', 'Approval Policy > Scope > Spending limits for managers'],
    ['lines:19-23', 'Approval Policy > Scope > Spending limits for managers > Exception'],
  ]);
  assertExactLines(result, text);
  assert.deepEqual(result.warnings.slice(1), ['Unextracted include: appendix']);
  assert.equal(result.unextracted, true);
});

test('Org headlines, MediaWiki headings and Textile signatures head chunks without losing source lines', async () => {
  const org = ['#+TITLE: Runbook', '', '* TODO Deploy :ops:urgent:', 'Check the queue.', '#+BEGIN_SRC sh', 'deploy --dry-run', '', 'deploy', '#+END_SRC', '** Rollback', 'Revert the release.', ''].join('\n');
  const orgResult = await convert('runbook.org', Buffer.from(org));
  assert.deepEqual(orgResult.chunks.map(c => [c.location, c.heading]), [['lines:1-9', 'Runbook > TODO Deploy'], ['lines:10-11', 'Runbook > TODO Deploy > Rollback']]);
  assertExactLines(orgResult, org);
  const wiki = ['Intro text.', '== Limits ==', 'Up to 8400 EUR.', '{|', '! Role !! Limit', '', '|-', '| Manager || 8400', '|}', '=== Exceptions ===', 'None.', '<pre>', '== not a heading ==', '', '</pre>'].join('\n');
  const wikiResult = await convert('limits.wiki', Buffer.from(wiki));
  assert.deepEqual(wikiResult.chunks.map(c => [c.location, c.heading]), [['lines:1-1', ''], ['lines:2-9', 'Limits'], ['lines:10-15', 'Limits > Exceptions']]);
  assertExactLines(wikiResult, wiki);
  const textile = ['h1. Handbook', '', 'Intro.', '', 'h2(#limits). Limits', '', 'bc.. limit = 8400', '', 'h3 without a period stays code', '', 'p. After the code.', '', 'h3. Exceptions', '', 'None.'].join('\n');
  const textileResult = await convert('handbook.textile', Buffer.from(textile));
  assert.deepEqual(textileResult.chunks.map(c => [c.location, c.heading]), [['lines:1-3', 'Handbook'], ['lines:5-11', 'Handbook > Limits'], ['lines:13-15', 'Handbook > Limits > Exceptions']]);
  assertExactLines(textileResult, textile);
});

test('a Caddyfile chunks by its sites, snippets and global options', async t => {
  const text = [
    '# Shared proxy', '{', '\temail ops@example.com', '}', '',
    '(logging) {', '\tlog {', '\t\toutput file /var/log/access.log', '\t}', '}', '',
    '# Shop and its alias', 'shop.example.com,', 'www.example.com { # public', '\timport logging', '', '\t# old API', '\treverse_proxy /api/* {$BACKEND}', '}', '',
  ].join('\n');
  for (const [name, content] of [['Caddyfile', text], ['proxy/caddyfile', text.replaceAll('\n', '\r\n')], ['dev.caddyfile', text]]) {
    const result = await convert(name, Buffer.from(content));
    assertExactLines(result, content);
    assert.deepEqual(result.chunks.map(c => [c.location, c.heading]),
      [['lines:1-4', 'Global options'], ['lines:6-10', '(logging)'], ['lines:12-19', 'shop.example.com, www.example.com']], name);
  }
  const single = await convert('Caddyfile', Buffer.from('example.com\n\nreverse_proxy localhost:9000\n'));
  assert.deepEqual(single.chunks.map(c => [c.location, c.heading]), [['lines:1-3', '']], 'one site needs no braces');

  const { root, project } = await folder(t, { 'proxy/Caddyfile': text, 'Dockerfile': 'FROM caddy', 'CaddyfileParser.cs': 'class A {}', 'Caddyfile.md': '# Notes\n\nText.' });
  assert.deepEqual(await inventory(root), { files: ['Caddyfile.md', 'proxy/Caddyfile'], unsupported: ['CaddyfileParser.cs', 'Dockerfile'] });
  const hit = (await project.search(['shop reverse proxy backend'])).payload.results[0];
  assert.equal(hit.source, 'proxy/Caddyfile');
  assert.match(hit.text, /reverse_proxy \/api\/\* \{\$BACKEND\}/);

  const counts = await folder(t, { 'a.txt': 'Count: 950', 'proxy/Caddyfile': 'Count: 900', 'dev.caddyfile': 'Count: 7' });
  const { questions: [largest] } = await counts.project.retrieve({ v: 1, questions: [{ ask: 'Largest count?', compare: { in: { formats: ['caddyfile'] }, field: 'Count', op: 'max' } }] });
  assert.ok(largest.value.startsWith('max 900'), largest.value);
});

test('markup sources read back exact lines, report includes and fail alone when unreadable', async t => {
  const files = {
    'manual.rst': 'Manual\n======\n\nSetup\n-----\n\nRST_MARKER needs approval.\n\n.. include:: legal.rst\n',
    'guide.adoc': '= Guide\n\n== Limits\n\nADOC_MARKER is 8400 EUR.\n',
    'thesis.tex': '\\section{Method}\nTEX_MARKER was measured.\n\\input{results}\n',
    'notes.org': '* Plan\nORG_MARKER first.\n',
    'page.mediawiki': '== Page ==\nWIKI_MARKER here.\n',
    'post.textile': 'h1. Post\n\nTEXTILE_MARKER here.\n',
    'component.mdx': "import Note from './note'\n\n# Component\n\nMDX_MARKER here.\n",
    'report.qmd': '---\ntitle: Report\n---\n\n## Result\n\nQMD_MARKER here.\n',
    'broken.tex': Buffer.from([0x5c, 0x73, 0x65, 0x63, 0xff, 0xfe]),
  };
  const { project } = await folder(t, files);
  for (const [name, term] of [['manual.rst', 'RST_MARKER'], ['guide.adoc', 'ADOC_MARKER'], ['thesis.tex', 'TEX_MARKER'], ['notes.org', 'ORG_MARKER'],
    ['page.mediawiki', 'WIKI_MARKER'], ['post.textile', 'TEXTILE_MARKER'], ['component.mdx', 'MDX_MARKER'], ['report.qmd', 'QMD_MARKER']]) {
    const { payload } = await project.search([term]);
    const item = payload.results.find(result => result.source === name);
    assert.ok(item, name);
    assert.match(item.location, /^lines:\d+-\d+$/, name);
    const read = await project.read(reference(item));
    assert.equal(read.text, sourceLines(files[name], ...span(item.location)), name);
    const exact = await project.search([term], { mode: 'exact' });
    const line = files[name].split('\n').findIndex(text => text.includes(term)) + 1;
    assert.equal(exact.payload.results.find(result => result.source === name).lines[0].at, line, name);
  }
  assert.match((await project.search(['RST_MARKER'])).payload.note, /failed broken\.tex/);
  for (const [name, include] of [['manual.rst', 'legal.rst'], ['thesis.tex', 'results']]) {
    assert.ok((await project.read(name)).warning.includes(`Unextracted include: ${include}`), name);
    await assert.rejects(project.sync({ verify: true, strict: true, paths: [name] }), /unextracted/);
  }
  await assert.rejects(project.read('broken.tex'), /failed/);
});

const notebookFixture = () => ({ nbformat: 4, nbformat_minor: 5, metadata: { kernelspec: { language: 'python' } }, cells: [
  { cell_type: 'markdown', metadata: {}, source: ['# Spending analysis\n', '\n', 'Data from the 2026 ledger.'] },
  { cell_type: 'code', metadata: {}, execution_count: 1, source: ['import pandas as pd\n', 'APPROVAL_CAP = 8400  # NOTEBOOK_CODE_MARKER'], outputs: [
    { output_type: 'stream', name: 'stdout', text: ['loaded 3 rows\n'] },
    { output_type: 'execute_result', execution_count: 1, metadata: {}, data: { 'text/plain': ['   team  total\n', '0  ops   8100'], 'text/html': '<table><tr><td>ops</td></tr></table>' } },
    { output_type: 'display_data', metadata: {}, data: { 'image/png': 'iVBORw0KGgo=', 'text/plain': '<Figure size 640x480 with 1 Axes>' } },
    { output_type: 'error', ename: 'ValueError', evalue: 'negative total', traceback: ['\u001b[0;31mValueError\u001b[0m: negative total'] },
  ] },
  { cell_type: 'markdown', metadata: {}, source: '## Findings\n\nNo team exceeded the cap.' },
  { cell_type: 'code', metadata: {}, execution_count: 2, source: 'show_summary()', outputs: [
    { output_type: 'display_data', metadata: {}, data: { 'text/html': '<p><b>NOTEBOOKHTMLMARKER</b> summary</p>', 'text/plain': '<IPython.core.display.HTML object>' } },
  ] },
] });

test('Jupyter notebooks chunk cells in order with headings, text outputs and notes for images', async () => {
  const result = await convert('analysis.ipynb', Buffer.from(JSON.stringify(notebookFixture())));
  assert.deepEqual(result.chunks.map(c => [c.location, c.heading]), [
    ['cell:1:lines:1-3', 'Spending analysis'],
    ['cell:2:lines:1-2', 'Spending analysis'],
    ['cell:2:output-lines:1-6', 'Spending analysis'],
    ['cell:3:lines:1-3', 'Spending analysis > Findings'],
    ['cell:4:lines:1-1', 'Spending analysis > Findings'],
    ['cell:4:output-lines:1-1', 'Spending analysis > Findings'],
  ]);
  assert.equal(result.chunks[1].text, 'import pandas as pd\nAPPROVAL_CAP = 8400  # NOTEBOOK_CODE_MARKER');
  assert.equal(result.chunks[2].text, 'loaded 3 rows\n\n   team  total\n0  ops   8100\n[image/png output not indexed; open the notebook to inspect it]\nValueError: negative total');
  assert.equal(result.chunks[5].text, '**NOTEBOOKHTMLMARKER** summary');
  assert.ok(result.warnings.includes('Jupyter: 1 image or binary output not indexed (cell 2); inspect the notebook for charts and figures.'));
  const legacy = { nbformat: 3, worksheets: [{ cells: [{ cell_type: 'heading', level: 2, source: 'Old results' }, { cell_type: 'code', input: 'total = 8100', outputs: [{ output_type: 'pyout', text: ['8100'] }] }] }] };
  assert.deepEqual((await convert('legacy.ipynb', Buffer.from(JSON.stringify(legacy)))).chunks.map(c => [c.location, c.heading, c.text]), [
    ['cell:1:lines:1-1', 'Old results', 'Old results'], ['cell:2:lines:1-1', 'Old results', 'total = 8100'], ['cell:2:output-lines:1-1', 'Old results', '8100']]);
  await assert.rejects(convert('broken.ipynb', Buffer.from('{"cells": [')), /^Error: Invalid notebook/);
  await assert.rejects(convert('empty.ipynb', Buffer.from('{"metadata": {}}')), /Invalid notebook: no cells/);
});

test('notebook cells read back by reference and a corrupt notebook fails alone', async t => {
  const { project } = await folder(t, { 'analysis.ipynb': JSON.stringify(notebookFixture(), null, 1), 'broken.ipynb': '{"cells": [', 'note.md': '# Note\n\nNOTE_MARKER\n' });
  const { payload } = await project.search(['NOTEBOOK_CODE_MARKER']);
  const item = payload.results.find(result => result.source === 'analysis.ipynb');
  assert.equal(item.location, 'cell:2:lines:1-2');
  assert.equal(reference(item), 'analysis.ipynb:cell:2:lines:1-2');
  const read = await project.read(reference(item));
  assert.equal(read.text, 'import pandas as pd\nAPPROVAL_CAP = 8400  # NOTEBOOK_CODE_MARKER');
  assert.match(read.warning, /image or binary output not indexed/);
  assert.match((await project.read('analysis.ipynb:cell:4:output-lines:1-1')).text, /NOTEBOOKHTMLMARKER/);
  const other = await project.search(['NOTE_MARKER']);
  assert.ok(other.payload.results.some(result => result.source === 'note.md'));
  assert.match(other.payload.note, /failed broken\.ipynb/);
  await assert.rejects(project.read('broken.ipynb'), /failed: Invalid notebook/);
});

/** Builds an EPUB 3 book; `extra` adds spine entries: a missing chapter and a DRM-encrypted one. */
async function epubFixture({ extra = false, only = null } = {}) {
  const { default: JSZip } = await import('../plugin/skills/doktimoi/node_modules/jszip/lib/index.js');
  const zip = new JSZip();
  zip.file('mimetype', 'application/epub+zip', { compression: 'STORE' });
  zip.file('META-INF/container.xml', '<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>');
  const spine = only ?? ['c1', 'c2', ...(extra ? ['gone', 'drm'] : [])];
  zip.file('OEBPS/content.opf', `<?xml version="1.0"?><package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="id"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>Approval Handbook</dc:title></metadata>
<manifest><item id="c2" href="text/appendix%20a.xhtml" media-type="application/xhtml+xml"/><item id="c1" href="text/ch1.xhtml" media-type="application/xhtml+xml"/><item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/><item id="gone" href="text/missing.xhtml" media-type="application/xhtml+xml"/><item id="drm" href="text/secret.xhtml" media-type="application/xhtml+xml"/></manifest>
<spine>${spine.map(id => `<itemref idref="${id}"/>`).join('')}</spine></package>`);
  zip.file('OEBPS/nav.xhtml', '<!DOCTYPE html><html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops"><body><nav epub:type="toc"><ol><li><a href="text/ch1.xhtml">Approvals</a></li><li><a href="text/appendix%20a.xhtml#top">Appendix A</a></li></ol></nav></body></html>');
  zip.file('OEBPS/text/ch1.xhtml', '<?xml version="1.0" encoding="utf-8"?><!DOCTYPE html><html xmlns="http://www.w3.org/1999/xhtml"><head><title>Approval Handbook</title></head><body><h1>Approvals</h1><p>Managers approve up to 8400 EUR.</p><h2>Exceptions</h2><p>Never approve your own EPUBEXCEPTIONMARKER request.</p><img src="../img/chart.png" alt="Approval chart"/></body></html>');
  zip.file('OEBPS/text/appendix a.xhtml', '<html xmlns="http://www.w3.org/1999/xhtml"><head><title>Approval Handbook</title></head><body><p>Appendix text without headings.</p></body></html>');
  zip.file('OEBPS/text/secret.xhtml', 'ENCRYPTED BYTES');
  zip.file('META-INF/encryption.xml', '<encryption xmlns="urn:oasis:names:tc:opendocument:xmlns:container" xmlns:enc="http://www.w3.org/2001/04/xmlenc#"><enc:EncryptedData><enc:CipherData><enc:CipherReference URI="OEBPS/text/secret.xhtml"/></enc:CipherData></enc:EncryptedData></encryption>');
  return zip.generateAsync({ type: 'nodebuffer' });
}

test('EPUB chapters follow the spine with XHTML headings, table-of-contents titles and reported gaps', async () => {
  const result = await convert('handbook.epub', await epubFixture({ extra: true }));
  assert.deepEqual(result.chunks.map(c => [c.location, c.heading, c.text]), [
    ['chapter:1:extracted-lines:1-3', 'Approvals', '# Approvals\n\nManagers approve up to 8400 EUR.'],
    ['chapter:1:extracted-lines:5-9', 'Approvals > Exceptions', '## Exceptions\n\nNever approve your own EPUBEXCEPTIONMARKER request.\n\n[image: "Approval chart"; "../img/chart.png"]'],
    ['chapter:2:extracted-lines:1-1', 'Appendix A', 'Appendix text without headings.'],
  ]);
  assert.ok(!result.chunks.some(c => c.text.includes('Approval Handbook')), 'the repeated <title> is dropped');
  assert.deepEqual(result.warnings.slice(1), ['EPUB chapter 3 (OEBPS/text/missing.xhtml): missing from the archive; not indexed.',
    'EPUB chapter 4 (OEBPS/text/secret.xhtml): encrypted (DRM); not indexed.', 'Image not extracted: chapter:1:image:1 (OEBPS/img/chart.png); the image part is missing.']);
  assert.equal(result.unextracted, true);
  await assert.rejects(convert('drm.epub', await epubFixture({ only: ['drm'] })), /Invalid EPUB: no readable chapter \(chapter 1 encrypted/);
  await assert.rejects(convert('bad.epub', Buffer.from('not a zip archive')), /end of central directory/);
});

test('a Word file whose link table is damaged fails alone', async t => {
  const word = links => zipFile({
    '[Content_Types].xml': '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
    '_rels/.rels': '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
    'word/document.xml': '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>WORD_MARKER</w:t></w:r></w:p></w:body></w:document>',
    'word/_rels/document.xml.rels': `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${links}</Relationships>`,
  });
  const link = '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="https://example.invalid/" TargetMode="External"';
  const { project } = await folder(t, { 'good.docx': await word(`${link}/>`), 'broken.docx': await word(link) });
  const { payload } = await project.search(['WORD_MARKER']);
  assert.match(JSON.stringify(payload), /good\.docx/);
  assert.match(payload.note, /failed broken\.docx/);
  await assert.rejects(project.read('broken.docx'), /failed/);
});

test('EPUB passages read back by reference, report skipped chapters and a corrupt book fails alone', async t => {
  const { project } = await folder(t, { 'handbook.epub': await epubFixture({ extra: true }), 'broken.epub': Buffer.from('PK\u0003\u0004 truncated') });
  const { payload } = await project.search(['EPUBEXCEPTIONMARKER']);
  const item = payload.results.find(result => result.source === 'handbook.epub');
  assert.equal(reference(item), 'handbook.epub:chapter:1:extracted-lines:5-9');
  const read = await project.read(reference(item));
  assert.match(read.text, /^## Exceptions\n\nNever approve your own EPUBEXCEPTIONMARKER request\./);
  assert.match(read.warning, /chapter 3 .*missing from the archive/);
  assert.match(payload.note, /failed broken\.epub/);
  await assert.rejects(project.sync({ verify: true, strict: true, paths: ['handbook.epub'] }), /unextracted handbook\.epub/);
});

const crlf = text => text.replace(/\n/g, '\r\n');
const mimeMessage = crlf(`Return-Path: <alice@example.com>
From: =?UTF-8?Q?Al=C3=ADce_Example?= <alice@example.com>
To: Bob <bob@example.com>,
 Carol <carol@example.com>
Cc: =?ISO-8859-1?B?Suly9G1l?= <jerome@example.com>
Date: Tue, 01 Dec 2026 09:30:00 +0200
Subject: =?UTF-8?B?QXBwcm92YWwgbGltaXQg4oKs?=
 =?UTF-8?Q?_for_Q1?=
MIME-Version: 1.0
Content-Type: multipart/mixed; boundary="outer"

This is a multi-part message.
--outer
Content-Type: multipart/alternative; boundary="alt"

--alt
Content-Type: text/plain; charset="iso-8859-1"
Content-Transfer-Encoding: quoted-printable

The approval limit is 8400 EUR. Caf=E9 receipts need a MAILBODYMARKER manager.
This line is soft=
 wrapped.
--alt
Content-Type: text/html; charset=utf-8

<p>HTML_ALTERNATIVE_ONLY</p>
--alt--
--outer
Content-Type: application/pdf; name="report.pdf"
Content-Disposition: attachment; filename*=UTF-8''%E2%82%AC%20rates.pdf; filename="rates.pdf"
Content-Transfer-Encoding: base64

JVBERi0xLjQKJcfsj6IKMSAwIG9iago8PC9UeXBlL0NhdGFsb2c+PgplbmRvYmoK
--outer
Content-Type: image/png
Content-ID: <logo@example.com>
Content-Transfer-Encoding: base64

iVBORw0KGgo=
--outer
Content-Type: text/plain; name="notes.txt"
Content-Disposition: attachment; filename="notes.txt"

Attached note text.
--outer
Content-Type: message/rfc822

From: Dave <dave@example.com>
Subject: Original request
Date: Mon, 30 Nov 2026 08:00:00 +0200

Please approve my FORWARDEDMARKER request.
--outer--
`);

test('email headers, decoded text bodies, forwarded messages and listed attachments', async () => {
  const result = await convert('limit.eml', Buffer.from(mimeMessage, 'latin1'));
  assert.equal(result.chunks.length, 1);
  assert.equal(result.chunks[0].location, 'extracted-lines:1-22');
  assert.equal(result.chunks[0].heading, 'Approval limit € for Q1');
  assert.equal(result.chunks[0].text, [
    'From: Alíce Example <alice@example.com>', 'To: Bob <bob@example.com>, Carol <carol@example.com>', 'Cc: Jérôme <jerome@example.com>',
    'Date: Tue, 01 Dec 2026 09:30:00 +0200', 'Subject: Approval limit € for Q1', '',
    'The approval limit is 8400 EUR. Café receipts need a MAILBODYMARKER manager.', 'This line is soft wrapped.', '',
    '---------- Attachment notes.txt (text/plain) ----------', 'Attached note text.', '',
    'Attachments:', '- € rates.pdf (application/pdf, 48 B)', '- logo@example.com (image/png, 8 B, inline)', '',
    '---------- Attached message ----------', 'From: Dave <dave@example.com>', 'Date: Mon, 30 Nov 2026 08:00:00 +0200', 'Subject: Original request', '',
    'Please approve my FORWARDEDMARKER request.'].join('\n'));
  assert.deepEqual([result.warnings[0], ...result.warnings.slice(2)], ['€ rates.pdf: not extracted; Invalid PDF structure.', 'Email: 1 inline image not extracted.']);
  assert.equal(result.unextracted, true);
  const htmlOnly = await convert('news.eml', Buffer.from('From: a@example.com\nSubject: News\nContent-Type: text/html; charset=utf-8\nContent-Transfer-Encoding: base64\n\n' +
    Buffer.from('<html><head><title>Ignored</title></head><body><h1>Release</h1><p>Version 2 ships <b>today</b>.</p></body></html>').toString('base64')));
  assert.equal(htmlOnly.chunks[0].text, 'From: a@example.com\nSubject: News\n\n# Release\n\nVersion 2 ships **today**.');
  assert.ok(htmlOnly.warnings.includes('Email: HTML bodies are indexed as converted text.'));
  assert.equal(htmlOnly.unextracted, undefined);
});

test('email decoding problems and truncated MIME bodies are reported, unreadable messages fail', async () => {
  const damaged = await convert('damaged.eml', Buffer.from(crlf('From: a@example.com\nSubject: Damaged\nContent-Type: multipart/mixed; boundary=b\n\n--b\nContent-Type: text/plain; charset=x-made-up\n\nFirst part.\n--b\nContent-Type: text/plain; charset=utf-8\n\nBad byte \xff here.\n'), 'latin1'));
  assert.match(damaged.chunks[0].text, /First part\.\n\nBad byte ÿ here\./);
  for (const note of ['unknown charset x-made-up decoded as UTF-8', 'text invalid in utf-8 decoded as Windows-1252', 'a multipart body ends without its closing boundary; the message may be truncated']) {
    assert.ok(damaged.warnings.includes(`Email: ${note}.`), note);
  }
  const encrypted = await convert('secret.eml', Buffer.from('From: a@example.com\nSubject: Secret\nContent-Type: application/pkcs7-mime; smime-type=enveloped-data; name=smime.p7m\nContent-Transfer-Encoding: base64\n\nMIAGCSqGSIb3DQEHA6CAMIACAQAx\n'));
  assert.ok(encrypted.warnings.includes('Email: the message body is encrypted or S/MIME-wrapped and was not indexed.'));
  assert.equal(encrypted.unextracted, true);
  await assert.rejects(convert('plain.eml', Buffer.from('Just some text\nwithout any headers\n')), /^Error: Invalid email/);
});

test('mbox messages are cited by number, undo From escapes and report unreadable entries', async () => {
  const box = 'From alice@example.com Tue Dec  1 09:30:00 2026\nFrom: Alice <alice@example.com>\nSubject: First\n\nHello one.\n>From the archive.\n\n' +
    'From bob@example.com Tue Dec  1 10:00:00 2026\nFrom: Bob <bob@example.com>\nSubject: Second\n\nMBOXMARKER two.\n\nFrom x Tue Dec  1 10:00:00 2026\nnot a header line\n';
  const result = await convert('archive.mbox', Buffer.from(box));
  assert.deepEqual(result.chunks.map(c => [c.location, c.heading, c.text]), [
    ['message:1:extracted-lines:1-5', 'First', 'From: Alice <alice@example.com>\nSubject: First\n\nHello one.\nFrom the archive.'],
    ['message:2:extracted-lines:1-4', 'Second', 'From: Bob <bob@example.com>\nSubject: Second\n\nMBOXMARKER two.']]);
  assert.ok(result.warnings.includes('mbox: message 3 had no readable headers; not indexed.'));
  assert.equal(result.unextracted, true);
  await assert.rejects(convert('bad.mbox', Buffer.from('Subject: no separator\n\nx')), /^Error: Invalid mbox/);
});

test('email and mbox passages read back by reference and an unreadable message fails alone', async t => {
  const { project } = await folder(t, { 'limit.eml': Buffer.from(mimeMessage, 'latin1'), 'archive.mbox': 'From a Tue Dec  1 09:30:00 2026\nFrom: Bob <bob@example.com>\nSubject: Second\n\nMBOXMARKER two.\n', 'plain.eml': 'no headers here\n' });
  for (const [term, source, ref] of [['MAILBODYMARKER', 'limit.eml', 'limit.eml:extracted-lines:1-22'], ['FORWARDEDMARKER', 'limit.eml', 'limit.eml:extracted-lines:1-22'],
    ['MBOXMARKER', 'archive.mbox', 'archive.mbox:message:1:extracted-lines:1-4']]) {
    const { payload } = await project.search([term]);
    const item = payload.results.find(result => result.source === source);
    assert.equal(reference(item), ref);
    const read = await project.read(ref);
    assert.ok(read.text.includes(term), term);
    assert.equal(read.location, ref.slice(source.length + 1));
  }
  assert.match((await project.read('limit.eml')).warning, /rates\.pdf: not extracted/);
  assert.match((await project.search(['MBOXMARKER'])).payload.note, /Incomplete coverage: unextracted limit\.eml \(\+1 other sources\)/);
  await assert.rejects(project.read('plain.eml'), /failed: Invalid email/);
});

const srtCue = (n, text) => {
  const time = seconds => `00:${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')},000`;
  return `${n}\n${time(n * 5)} --> ${time(n * 5 + 4)}\n${text}\n`;
};

test('subtitles keep whole cues with their timings as exact source lines headed by time ranges', async () => {
  const vtt = 'WEBVTT\nKind: captions\n\nSTYLE\n::cue { color: yellow }\n\nNOTE recorded at the town hall\n\nintro\n00:00:01.000 --> 00:00:04.000 align:start\n<v Mayor>Welcome everyone.\n\n00:00:04.500 --> 00:00:08.000\nThe budget cap is 8400 euros.\n';
  const result = await convert('town-hall.vtt', Buffer.from(vtt));
  assert.deepEqual(result.chunks.map(c => [c.location, c.heading]), [['lines:7-14', '00:00:01.000 – 00:00:08.000']]);
  assertExactLines(result, vtt);
  assert.ok(!result.chunks[0].text.includes('::cue'), 'style definitions are left out');
  assert.deepEqual(result.warnings.slice(1), []);
  const srt = Array.from({ length: 120 }, (_, i) => srtCue(i + 1, `Line ${i + 1} of the hearing transcript, spoken slowly.`)).join('\n');
  const long = await convert('hearing.srt', Buffer.from(srt.replace(/\n/g, '\r\n')));
  assert.ok(long.chunks.length > 2);
  assertExactLines(long, srt);
  assert.equal(long.chunks[0].heading, '00:00:05,000 – ' + /(\d\d:\d\d:\d\d,\d{3})\r?\n[^\n]*$/.exec(long.chunks[0].text)[1]);
  for (const chunk of long.chunks) assert.match(chunk.text, /^\d+\r\n\d\d:\d\d:\d\d,\d{3} --> /, 'chunks start at a cue');
  const utf16 = Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(srtCue(1, 'Köln café'), 'utf16le')]);
  assert.match((await convert('utf16.srt', utf16)).chunks[0].text, /Köln café/);
});

test('subtitle cues without valid timings are reported and files without cues fail alone', async t => {
  const partial = await convert('partial.vtt', Buffer.from('00:00:01.000 --> 00:00:02.000\nTimed.\n\n00:00:03.000 -> 00:00:04.000\nArrow typo.\n'));
  assert.deepEqual(partial.warnings.slice(1), ['WebVTT: the file does not start with WEBVTT; its cues were read anyway.', 'WebVTT: 1 block without a valid cue timing indexed as plain text.']);
  assert.match(partial.chunks[0].text, /Arrow typo\./);
  await assert.rejects(convert('notes.srt', Buffer.from('just text\n\nno timings at all\n')), /^Error: Invalid subtitles: no SubRip cue timings found/);
  const srt = [srtCue(1, 'Opening remarks.'), srtCue(2, 'The SUBTITLEMARKER vote passed.'), srtCue(3, 'Closing.')].join('\n');
  const { project } = await folder(t, { 'meeting.srt': srt, 'broken.vtt': 'WEBVTT\n\nno cues here\n' });
  const { payload } = await project.search(['SUBTITLEMARKER']);
  const item = payload.results.find(result => result.source === 'meeting.srt');
  assert.equal(reference(item), 'meeting.srt:1-11');
  assert.equal((await project.read(reference(item))).text, srt.trimEnd());
  assert.equal((await project.read('meeting.srt:5-7')).text, '2\n00:00:10,000 --> 00:00:14,000\nThe SUBTITLEMARKER vote passed.');
  assert.match(payload.note, /failed broken\.vtt/);
  await assert.rejects(project.read('broken.vtt'), /failed: Invalid subtitles/);
});

const zipFile = async (files, base) => {
  const { default: JSZip } = await import('../plugin/skills/doktimoi/node_modules/jszip/lib/index.js');
  const zip = base ? await JSZip.loadAsync(base) : new JSZip();
  for (const [name, content] of Object.entries(files)) {
    zip.file(name, typeof content === 'function' ? content(await zip.file(name).async('string')) : content, name === 'mimetype' ? { compression: 'STORE' } : {});
  }
  return zip.generateAsync({ type: 'nodebuffer' });
};
const ODF_NS = ['office:office:1.0', 'style:style:1.0', 'text:text:1.0', 'table:table:1.0', 'draw:drawing:1.0', 'svg:svg-compatible:1.0', 'presentation:presentation:1.0']
  .map(entry => entry.split(':')).map(([prefix, name, version]) => `xmlns:${prefix}="urn:oasis:names:tc:opendocument:xmlns:${name}:${version}"`).join(' ') + ' xmlns:xlink="http://www.w3.org/1999/xlink"';
/** Builds an OpenDocument package from the body of its content.xml and further parts. */
const odfPackage = (type, content, parts = {}) => zipFile({ mimetype: `application/vnd.oasis.opendocument.${type}`,
  'content.xml': `<?xml version="1.0" encoding="UTF-8"?><office:document-content ${ODF_NS} office:version="1.3">${content}</office:document-content>`,
  'META-INF/manifest.xml': '<manifest:manifest xmlns:manifest="urn:oasis:names:tc:opendocument:xmlns:manifest:1.0"><manifest:file-entry manifest:full-path="content.xml"/></manifest:manifest>', ...parts });
// An EMF header record: Office's vector format, which the image decoder lacks.
const emf = Buffer.alloc(108);
emf.writeUInt32LE(1, 0); emf.writeUInt32LE(108, 4); emf.write(' EMF', 40, 'latin1');
/** OCR that reads every picture as the approval cap, except EMF pictures, which it cannot decode, like the real decoder. */
const ocrStub = { ocr: async buffer => {
  if (buffer.subarray(40, 44).toString('latin1') === ' EMF') throw unreadableImage('Unsupported image type');
  return { text: `APPROVAL_CAP ${buffer.length < 64 ? buffer.toString('latin1') : 'image'}`, confidence: 88 };
} };

const odtFixture = () => odfPackage('text', `<office:automatic-styles><text:list-style style:name="L1">
<text:list-level-style-number text:level="1" style:num-format="1" style:num-suffix="."/><text:list-level-style-number text:level="2" style:num-format="a" style:num-suffix=")"/>
</text:list-style></office:automatic-styles><office:body><office:text>
<text:tracked-changes><text:changed-region text:id="c1"><text:deletion><text:p>REMOVEDCLAUSE</text:p></text:deletion></text:changed-region></text:tracked-changes>
<text:table-of-content><text:index-body><text:p>Expense policy 1</text:p></text:index-body></text:table-of-content>
<text:h text:outline-level="1">Expense policy</text:h>
<text:p>Managers approve up to 8400 EUR.<text:note text:note-class="footnote"><text:note-citation>1</text:note-citation><text:note-body><text:p>Amounts include VAT.</text:p></text:note-body></text:note><text:change text:change-id="c1"/> Code:<text:tab/>A1<text:s text:c="3"/>B2<text:line-break/>Second line<office:annotation><text:p>Reviewer comment</text:p></office:annotation></text:p>
<text:h text:outline-level="2">Steps</text:h>
<text:list text:style-name="L1"><text:list-item><text:p>Submit the claim</text:p><text:list><text:list-item><text:p>Attach receipts</text:p></text:list-item></text:list></text:list-item><text:list-item><text:p>Wait for approval</text:p></text:list-item></text:list>
<text:p>ODTMARKER interlude.</text:p>
<text:list text:style-name="L1" text:continue-numbering="true"><text:list-item><text:p>Archive the receipts</text:p></text:list-item></text:list>
<table:table table:name="Limits"><table:table-header-rows><table:table-row><table:table-cell><text:p>Role</text:p></table:table-cell><table:table-cell><text:p>Cap | EUR</text:p></table:table-cell></table:table-row></table:table-header-rows>
<table:table-row><table:table-cell><text:p>Manager</text:p></table:table-cell><table:table-cell><text:p>8400</text:p><text:p>per claim</text:p></table:table-cell></table:table-row></table:table>
<text:p><draw:frame draw:name="Chart"><draw:image xlink:href="Pictures/chart.png"/><svg:title>Approval chart</svg:title></draw:frame></text:p>
<text:p><draw:frame><draw:image xlink:href="Pictures/logo.emf"/></draw:frame></text:p>
</office:text></office:body>`, {
  'styles.xml': `<office:document-styles ${ODF_NS}><office:styles><text:outline-style style:name="Outline"><text:outline-level-style text:level="1" style:num-format="1" style:num-suffix="."/>
<text:outline-level-style text:level="2" style:num-format="1" text:display-levels="2" style:num-suffix="."/></text:outline-style></office:styles></office:document-styles>`,
  'Pictures/chart.png': 'chart.png', 'Pictures/logo.emf': emf,
});

test('OpenDocument text keeps numbered headings, lists, tables, footnotes and image evidence', async () => {
  const result = await convert('policy.odt', await odtFixture(), ocrStub);
  const text = result.chunks.filter(c => c.location.startsWith('extracted-lines:')).map(c => c.text).join('\n\n');
  assert.equal(text, `# 1. Expense policy

Managers approve up to 8400 EUR.[^1] Code:\tA1   B2
Second line

[^1]: Amounts include VAT.

## 1.1. Steps

1. Submit the claim
   a) Attach receipts
2. Wait for approval

ODTMARKER interlude.

3. Archive the receipts

| Role | Cap \\| EUR |
| --- | --- |
| Manager | 8400<br>per claim |

[Image 1: "Approval chart"; OCR indexed separately]

[Image 2; not extracted]`);
  assert.deepEqual(result.chunks.map(c => [c.location, c.heading]), [['extracted-lines:1-6', '1. Expense policy'], ['extracted-lines:8-24', '1. Expense policy > 1.1. Steps'],
    ['image:1:ocr-lines:1-1', 'Image 1 OCR (confidence 88)']]);
  assert.equal(result.chunks[2].text, 'APPROVAL_CAP chart.png');
  assert.equal(result.warnings[0], 'Image not extracted: image:2 (Pictures/logo.emf); Unsupported image type.');
  assert.ok(result.warnings.includes('OpenDocument: tracked changes are shown as accepted; deleted text is not indexed.'));
  assert.equal(result.unextracted, true);
  assert.ok(!/REMOVEDCLAUSE|Reviewer comment|Expense policy 1/.test(text), 'deleted text, comments and generated indexes are left out');
});

test('OpenDocument presentations cite slides, notes and pictures; spreadsheets cite cells', async () => {
  const frame = (body, extra = '') => `<draw:frame${extra}>${body}</draw:frame>`;
  const box = text => frame(`<draw:text-box><text:p>${text}</text:p></draw:text-box>`);
  const odp = await odfPackage('presentation', `<office:automatic-styles><style:style style:name="dp2" style:family="drawing-page"><style:drawing-page-properties presentation:visibility="hidden"/></style:style></office:automatic-styles>
<office:body><office:presentation>
<draw:page draw:name="Intro">${box('Approval rules')}${frame('<table:table><table:table-row><table:table-cell><text:p>Product</text:p></table:table-cell><table:table-cell><text:p>Annual EUR</text:p></table:table-cell></table:table-row><table:table-row><table:table-cell><text:p>Enterprise</text:p></table:table-cell><table:table-cell><text:p>24000</text:p></table:table-cell></table:table-row></table:table>')}
${frame('<draw:image xlink:href="Pictures/cap.svm"/><draw:image xlink:href="Pictures/cap.png"/>')}
<presentation:notes><draw:page-thumbnail/>${box('ODPNOTEMARKER: proposal only.')}${frame('<draw:text-box><text:p><text:page-number>&lt;number&gt;</text:page-number></text:p></draw:text-box>', ' presentation:class="page-number"')}</presentation:notes></draw:page>
<draw:page draw:name="Backup" draw:style-name="dp2"><draw:custom-shape><text:p>Hidden backup slide</text:p></draw:custom-shape>${frame('<draw:image xlink:href="Pictures/old.emf"/>')}</draw:page>
</office:presentation></office:body>`, { 'Pictures/cap.png': 'cap.png', 'Pictures/old.emf': emf });
  const deck = await convert('deck.odp', odp, ocrStub);
  assert.deepEqual(deck.chunks.map(c => [c.location, c.heading, c.text]), [
    ['slide:1:extracted-lines:1-7', 'Slide 1', 'Approval rules\n\n| Product | Annual EUR |\n| --- | --- |\n| Enterprise | 24000 |\n\n[Image 1; OCR indexed separately]'],
    ['slide:1:image:1:ocr-lines:1-1', 'Slide 1 image 1 OCR (confidence 88)', 'APPROVAL_CAP cap.png'],
    ['slide:1:notes-lines:1-1', 'Slide 1 speaker notes', 'ODPNOTEMARKER: proposal only.'],
    ['slide:2:extracted-lines:1-3', 'Slide 2 (hidden)', 'Hidden backup slide\n\n[Image 1; not extracted]']]);
  assert.equal(deck.warnings[0], 'Image not extracted: slide:2:image:1 (Pictures/old.emf); Unsupported image type.');
  assert.equal(deck.unextracted, true);

  const ods = await odfPackage('spreadsheet', `<office:body><office:spreadsheet><table:table table:name="Caps">
<table:table-row><table:table-cell office:value-type="string"><text:p>Role</text:p></table:table-cell><table:table-cell office:value-type="string"><text:p>Cap</text:p></table:table-cell></table:table-row>
<table:table-row table:number-rows-repeated="2"><table:table-cell table:number-columns-repeated="3"/></table:table-row>
<table:table-row><table:table-cell office:value-type="string"><text:p>Manager</text:p></table:table-cell><table:table-cell office:value-type="float" office:value="8400"><text:p>8400</text:p></table:table-cell>
<table:table-cell table:number-columns-repeated="2"/><table:table-cell>${frame('<draw:image xlink:href="Pictures/cap.png"/>')}</table:table-cell></table:table-row>
</table:table></office:spreadsheet></office:body>`, { 'Pictures/cap.png': 'cap.png', 'styles.xml': `<office:document-styles ${ODF_NS}/>` });
  const sheet = await convert('caps.ods', ods, ocrStub);
  assert.deepEqual(sheet.chunks.map(c => [c.location, c.text]), [['Caps!rows:1-4', 'A1="Role" | B1="Cap"\nA4="Manager" | B4=8400'],
    ['sheet:Caps!E4:image:1:ocr-lines:1-1', 'APPROVAL_CAP cap.png']]);
  assert.match(sheet.warnings[0], /^OpenDocument spreadsheet: formulas are not recalculated/);
});

test('Office macro-enabled files, templates, slide shows and binary workbooks use their format converters', async () => {
  const docx = await fs.readFile(new URL('../examples/formats/image-policy.docx', import.meta.url));
  const xlsx = await fs.readFile(new URL('../examples/extended/image-policy.xlsx', import.meta.url));
  const pptx = await fs.readFile(new URL('../examples/extended/image-policy.pptx', import.meta.url));
  const contentType = (from, to) => ({ '[Content_Types].xml': types => types.replace(from, to) });
  for (const [name, base, type] of [['policy.docm', docx, 'ms-word.document.macroEnabled.main'], ['policy.dotx', docx, 'openxmlformats-officedocument.wordprocessingml.template.main']]) {
    const result = await convert(name, await zipFile(contentType('openxmlformats-officedocument.wordprocessingml.document.main', type), base), ocrStub);
    assert.ok(result.chunks.some(c => c.location.startsWith('extracted-lines:') && /manager must approve/.test(c.text)), name);
    assert.ok(result.chunks.some(c => c.location === 'image:1:ocr-lines:1-1'), name);
    assert.equal(result.warnings.includes('Macros are neither run nor indexed.'), name.endsWith('m'), name);
  }
  for (const name of ['caps.xlsm', 'caps.xltx', 'caps.xltm']) {
    const result = await convert(name, xlsx, ocrStub);
    assert.ok(result.chunks.some(c => /!rows:/.test(c.location) && /NATIVE_XLSX_MARKER/.test(c.text)), name);
    assert.ok(result.chunks.some(c => /^sheet:Approval Policy:drawing:1!D5:image:1:ocr-lines:/.test(c.location)), name);
  }
  for (const name of ['deck.pptm', 'deck.potx', 'deck.ppsx', 'deck.ppsm', 'deck.potm']) {
    const result = await convert(name, pptx, ocrStub);
    assert.ok(result.chunks.some(c => c.location.startsWith('slide:2:extracted-lines:') && c.text.includes('72 hours') && c.text.includes('24000')), name);
    assert.ok(result.chunks.some(c => c.location.startsWith('slide:2:notes-lines:') && c.text.includes('not yet shipped')), name);
  }
  const { default: XLSX } = await import('../plugin/skills/doktimoi/node_modules/xlsx/xlsx.js');
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet([['Role', 'Cap'], ['Manager', 8400]]), 'Caps');
  const binary = await convert('caps.xlsb', XLSX.write(workbook, { type: 'buffer', bookType: 'xlsb' }), ocrStub);
  assert.deepEqual(binary.chunks.map(c => [c.location, c.text]), [['Caps!rows:1-2', 'A1="Role" | B1="Cap"\nA2="Manager" | B2=8400']]);
  for (const [name, bytes, message] of [['caps.xlsm', Buffer.from('not a zip'), /^Invalid XLSM archive$/], ['policy.rtf', Buffer.from('plain text'), /^Invalid RTF document$/],
    ['deck.ppt', Buffer.from('not a compound file'), /^Invalid PPT presentation$/], ['policy.odt', await zipFile({ mimetype: 'application/vnd.oasis.opendocument.text' }), /^Invalid OpenDocument: content.xml is missing$/],
    ['locked.odt', await odfPackage('text', '<office:body><office:text/></office:body>', { 'META-INF/manifest.xml': '<manifest:manifest xmlns:manifest="urn:oasis:names:tc:opendocument:xmlns:manifest:1.0"><manifest:file-entry manifest:full-path="content.xml"><manifest:encryption-data/></manifest:file-entry></manifest:manifest>' }), /password-protected/]]) {
    await assert.rejects(convert(name, bytes, ocrStub), error => message.test(error.message) && documentError(name, error), name);
  }
});

test('OpenDocument passages read back by reference; unreadable pictures and files fail alone; RTF and PPT wait for LibreOffice', async t => {
  const previous = process.env.DOKTIMOI_SOFFICE;
  process.env.DOKTIMOI_SOFFICE = path.join(os.tmpdir(), 'missing-libreoffice', 'soffice.exe');
  t.after(() => { if (previous === undefined) delete process.env.DOKTIMOI_SOFFICE; else process.env.DOKTIMOI_SOFFICE = previous; });
  const odt = await odfPackage('text', `<office:body><office:text><text:h text:outline-level="1">Retention</text:h><text:p>ODTREADMARKER: keep audit logs for 400 days.</text:p>
<text:p><draw:frame><draw:image xlink:href="Pictures/logo.emf"/></draw:frame></text:p></office:text></office:body>`, { 'Pictures/logo.emf': emf });
  const cfb = Buffer.concat([Buffer.from('d0cf11e0a1b11ae1', 'hex'), Buffer.alloc(504)]);
  const { default: XLSX } = await import('../plugin/skills/doktimoi/node_modules/xlsx/xlsx.js');
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet([['Cap', 8400]]), 'Caps');
  // Only LibreOffice maps the drawings of a binary workbook to its sheets.
  const pictures = await zipFile({ 'xl/drawings/drawing1.xml': '<xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing"/>' }, XLSX.write(workbook, { type: 'buffer', bookType: 'xlsb' }));
  const { project } = await folder(t, { 'retention.odt': odt, 'broken.odp': Buffer.from('PK\u0003\u0004 truncated'), 'broken.ods': 'not a zip', 'policy.rtf': '{\\rtf1\\ansi RTFMARKER}', 'deck.ppt': cfb, 'pictures.xlsb': pictures });
  const { payload } = await project.search(['ODTREADMARKER']);
  const item = payload.results.find(result => result.source === 'retention.odt');
  assert.equal(reference(item), 'retention.odt:extracted-lines:1-5');
  const read = await project.read(reference(item));
  assert.equal(read.text, '# Retention\n\nODTREADMARKER: keep audit logs for 400 days.\n\n[Image 1; not extracted]');
  assert.match(read.warning, /Image not extracted: image:1 \(Pictures\/logo\.emf\)/);
  assert.match(payload.note, /Incomplete coverage: failed broken\.odp \(\+5 other sources\)/);
  await assert.rejects(project.read('broken.odp'), /broken\.odp: failed: Corrupted zip/);
  await assert.rejects(project.read('broken.ods'), /broken\.ods: failed: Invalid ODS archive/);
  await assert.rejects(project.read('policy.rtf'), /policy\.rtf: skipped: RTF requires LibreOffice/);
  await assert.rejects(project.read('deck.ppt'), /deck\.ppt: skipped: Legacy \.ppt requires LibreOffice/);
  await assert.rejects(project.read('pictures.xlsb'), /pictures\.xlsb: skipped: An \.xlsb with images requires LibreOffice/);
  await assert.rejects(project.sync({ verify: true, strict: true, paths: ['retention.odt'] }), /unextracted retention\.odt/);
  // An attachment that waits for LibreOffice is tried again by build, like a file of its own.
  const mail = await folder(t, { 'mail.eml': 'From: a@example.com\nSubject: Rules\nContent-Type: multipart/mixed; boundary="b"\n\n--b\nContent-Type: application/rtf; name="a.rtf"\nContent-Disposition: attachment; filename="a.rtf"\n\n{\\rtf1\\ansi X}\n--b--\n', 'a.md': 'Plain.' });
  await mail.project.sync();
  assert.equal((await mail.project.sync({ verify: true })).changed, 1);
});

test('RTF and legacy PPT convert through LibreOffice', {
  skip: process.env.DOKTIMOI_TEST_OCR !== '1' && 'Set DOKTIMOI_TEST_OCR=1 with LibreOffice', timeout: 300000,
}, async t => {
  // Found as the conversion finds it: an installed copy first, else the executable on PATH.
  const candidates = officeCandidates();
  const soffice = candidates.slice(0, -1).find(candidate => existsSync(candidate)) ?? candidates.at(-1);
  if (spawnSync(soffice, ['--version'], { stdio: 'ignore', timeout: 120000, windowsHide: true }).error?.code === 'ENOENT') {
    t.skip(`LibreOffice not found (${soffice}); install it or set DOKTIMOI_SOFFICE`);
    return;
  }
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-libreoffice-'));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  const rtf = await convert('policy.rtf', Buffer.from('{\\rtf1\\ansi{\\fonttbl\\f0\\fswiss Helvetica;}\\f0\\pard\n{\\b Approval policy}\\par\nManagers approve up to 8400 EUR.\\par\n}'), ocrStub);
  assert.deepEqual(rtf.chunks.map(c => [c.location, c.text]), [['extracted-lines:1-3', '**Approval policy**\n\nManagers approve up to 8400 EUR.']]);
  // A legacy deck is made from the PowerPoint example, as a binary .ppt is too large to keep in the repository.
  await fs.copyFile(new URL('../examples/extended/image-policy.pptx', import.meta.url), path.join(dir, 'deck.pptx'));
  const makeDeck = () => spawnSync(soffice, [`-env:UserInstallation=${pathToFileURL(path.join(dir, 'profile')).href}`, '--headless', '--nologo', '--nodefault', '--norestore',
    '--convert-to', 'ppt', '--outdir', dir, path.join(dir, 'deck.pptx')], { encoding: 'utf8', timeout: 120000, windowsHide: true });
  // As in the conversion itself, a fresh profile can make LibreOffice exit after creating it, so retry once.
  let made = makeDeck();
  if (!existsSync(path.join(dir, 'deck.ppt'))) made = makeDeck();
  if (!existsSync(path.join(dir, 'deck.ppt'))) {
    // Impress opens and writes decks; Writer and Calc alone (as some Linux packages install) cannot.
    const reason = `LibreOffice made no deck.ppt (status ${made.status}${made.error ? `, ${made.error.message}` : ''}): ${`${made.stderr ?? ''}${made.stdout ?? ''}`.trim() || 'no output'}; is LibreOffice Impress installed?`;
    if (process.env.CI) assert.fail(reason);
    t.skip(reason);
    return;
  }
  const deck = await convert('deck.ppt', await fs.readFile(path.join(dir, 'deck.ppt')), ocrStub);
  assert.deepEqual(deck.chunks.filter(c => !c.location.includes(':image:')).map(c => [c.location, c.text]), [
    ['slide:1:extracted-lines:1-1', 'Image-only approval rule'],
    ['slide:2:extracted-lines:1-4', 'NATIVE_PPTX_MARKER: escalation within 72 hours\nTable 1\nrow 1: 1="Product" | 2="Annual EUR"\nrow 2: 1="Enterprise" | 2="24000"'],
    ['slide:2:notes-lines:1-1', 'SPEAKER_NOTES_MARKER: proposal only, not yet shipped.']]);
});

test('whole reads of the new binary document formats get the doktimoi reminder', async t => {
  const base = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-more-hook-'));
  t.after(() => fs.rm(base, { recursive: true, force: true }));
  await fs.mkdir(path.join(base, 'docs', '.doktimoi'), { recursive: true });
  const reminded = file => /indexed by doktimoi/.test(decide({ tool_name: 'Read', tool_input: { file_path: path.join(base, 'docs', file) }, cwd: base },
    path.resolve(import.meta.dirname, '..'))?.hookSpecificOutput?.additionalContext ?? '');
  for (const file of ['a.docm', 'a.dotx', 'a.xlsm', 'a.xlsb', 'a.xltx', 'a.pptm', 'a.potx', 'a.ppsx', 'a.ppt', 'a.odt', 'a.ods', 'a.odp', 'a.rtf', 'a.epub']) {
    await fs.writeFile(path.join(base, 'docs', file), 'stub');
    assert.ok(reminded(file), file);
  }
  await fs.writeFile(path.join(base, 'docs', 'small.srt'), 'stub');
  assert.ok(!reminded('small.srt'), 'small text formats can be read directly');
});

// Two 64x32 CCITT Group 4 pages, the usual encoding of scanned documents: a black square on the left, then on the right.
const faxTiff = () => Buffer.from('SUkqACAAAAAmoHhv/LUf//////////////+P8AEAEAAJAAABAwABAAAAQAAAAAEBAwABAAAAIAAAAAIBAwABAAAAAQAAAAMBAwABAAAABAAAAAYBAwABAAAAAQAAABEBBAABAAAACAAAABYBAwABAAAAIAAAABcBBAABAAAAFwAAABwBAwABAAAAAQAAAMAAAAAAAAAAAAAAAAAAAAAAAElJKgAgAAAAJqB4b/yGoo///////////////8f4AIAICQAAAQMAAQAAAEAAAAABAQMAAQAAACAAAAACAQMAAQAAAAEAAAADAQMAAQAAAAQAAAAGAQMAAQAAAAEAAAARAQQAAQAAAKgAAAAWAQMAAQAAACAAAAAXAQQAAQAAABgAAAAcAQMAAQAAAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAA=', 'base64');

test('scanned TIFF pages render and cite page by page; BMP and GIF images decode for OCR', async t => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-tiff-'));
  const saved = { ...process.env };
  t.after(async () => { process.env = saved; await fs.rm(dir, { recursive: true, force: true }); });
  // Render pages for OCR while OCR itself stays offline: the model folder is empty.
  Object.assign(process.env, { DOKTIMOI_OCR: 'auto', DOKTIMOI_OCR_MODELS: dir, DOKTIMOI_OCR_CACHE: path.join(dir, 'cache') });
  const { loadImage, createCanvas } = await import('../plugin/skills/doktimoi/node_modules/@napi-rs/canvas/index.js');
  /** Counts dark pixels in the left and right halves of a page image the conversion saved. */
  const dark = async visual => {
    const image = await loadImage(await fs.readFile(path.join(dir, 'visuals', path.basename(visual))));
    const context = createCanvas(image.width, image.height).getContext('2d');
    context.drawImage(image, 0, 0);
    const pixels = context.getImageData(0, 0, image.width, image.height).data, halves = [0, 0];
    for (let i = 0; i < pixels.length; i += 4) if (pixels[i] < 128) halves[(i / 4) % image.width < image.width / 2 ? 0 : 1]++;
    return [image.width, image.height, ...halves];
  };
  const extraction = createExtraction(path.join(dir, 'visuals'));
  try {
    const scan = await convert('scan.tiff', faxTiff(), extraction);
    assert.deepEqual(scan.chunks.map(c => [c.location, c.heading]), [['page:1:ocr-lines:1-1', 'Page 1 OCR (unavailable)'], ['page:2:ocr-lines:1-1', 'Page 2 OCR (unavailable)']]);
    // Each page renders at its own pixel size with the square where the scan has it.
    assert.deepEqual(await dark(scan.chunks[0].visual), [64, 32, 576, 0]);
    assert.deepEqual(await dark(scan.chunks[1].visual), [64, 32, 0, 576]);
    assert.match(scan.warnings[0], /^TIFF page 1: OCR unavailable; /);
    assert.equal(scan.warnings.at(-1), 'TIFF: pages are OCRed as images; layout and diagrams need visual inspection.');

    // A 24-bit BMP, stored bottom-up: black left half, white right half.
    const bmp = Buffer.alloc(54 + 8 * 8 * 3);
    bmp.fill(0xff, 54);
    bmp.write('BM', 0, 'latin1'); bmp.writeUInt32LE(bmp.length, 2); bmp.writeUInt32LE(54, 10); bmp.writeUInt32LE(40, 14);
    bmp.writeInt32LE(8, 18); bmp.writeInt32LE(8, 22); bmp.writeUInt16LE(1, 26); bmp.writeUInt16LE(24, 28);
    for (let row = 0; row < 8; row++) bmp.fill(0, 54 + row * 24, 54 + row * 24 + 12);
    const gif = Buffer.from('R0lGODdhQAAgAIEAAAAAAP///wAAAAAAACwAAAAAQAAgAEAIgwADCBxIsKDBgwgTKlwoEIDDhxAjSnzIsKLFABMzarzIMaHGjxE7iiwIsiSAkSgxmvyYcuRKli1jypxJsybKlxttLsSZUedOnhJ9KgQaVChCoiGNHkQKUanTp1CjSnXJ1OFUlVWvVrU6devJrlu1hgWblSxTsWWlekV71izSq3Djwg0IADs=', 'base64');
    for (const [name, bytes, expected] of [['chart.bmp', bmp, [8, 8, 32, 0]], ['chart.gif', gif, [64, 32, 576, 0]]]) {
      const image = await convert(name, bytes, extraction);
      assert.deepEqual(image.chunks.map(c => c.location), ['ocr-lines:1-1'], name);
      assert.deepEqual(await dark(image.chunks[0].visual), expected, name);
      assert.match(image.warnings[0], /^Image OCR unavailable; /, name);
    }
    assert.ok((await convert('anim.gif', gif, extraction)).warnings.includes('GIF: only the first frame is OCRed.'));
  } finally { await extraction.close(); }

  // Encodings pdf.js cannot decode and broken directories fail as one unreadable image.
  const jpeg2000 = faxTiff();
  for (let entry = 0x20 + 2; entry < 0x20 + 2 + jpeg2000.readUInt16LE(0x20) * 12; entry += 12) if (jpeg2000.readUInt16LE(entry) === 259) jpeg2000.writeUInt16LE(34712, entry + 8);
  for (const [bytes, message] of [[jpeg2000, /^TIFF compression 34712 is not supported$/], [Buffer.from('II*\0\xff\xff\0\0', 'latin1'), /^corrupt TIFF directory$/],
    [Buffer.from('MM\0+\0\b\0\0\0\0\0\0\0\0\0\0', 'latin1'), /^TIFF BigTIFF is not supported$/], [Buffer.from('not a tiff'), /^not a TIFF file$/]]) {
    await assert.rejects(convert('scan.tif', bytes, ocrStub), error => error.code === UNREADABLE_IMAGE && message.test(error.message) && documentError('scan.tif', error), message);
  }
  const { project } = await folder(t, { 'scan.tiff': faxTiff(), 'broken.tif': Buffer.from('II*\0\xff\xff\0\0', 'latin1'), 'notes.md': '# Notes\n\nTIFFNOTEMARKER\n' });
  assert.match((await project.search(['TIFFNOTEMARKER'])).payload.note, /Incomplete coverage: failed broken\.tif \(\+1 other sources\)/);
  const page = await project.read('scan.tiff:page:2:ocr-lines:1-1');
  assert.equal(page.location, 'page:2:ocr-lines:1-1');
  assert.match(page.warning, /TIFF page 1: OCR unavailable/);
  await assert.rejects(project.read('broken.tif'), /broken\.tif: failed: corrupt TIFF directory/);
});

const docbook = `<?xml version="1.0" encoding="UTF-8"?>
<!-- Approval guide -->
<book xmlns="http://docbook.org/ns/docbook" xmlns:xi="http://www.w3.org/2001/XInclude" xmlns:xlink="http://www.w3.org/1999/xlink" version="5.0">
  <info><title>Approval Guide</title><author><personname>Ann</personname></author></info>
  <chapter><title>Limits</title>
    <para>Managers approve up to 8400&nbsp;EUR.<footnote><para>Amounts include VAT.</para></footnote> See <link xlink:href="https://example.com">the site</link>.</para>
    <itemizedlist><listitem><para>Never approve your own DOCBOOKMARKER request.</para></listitem><listitem><para>Escalate within 72 hours.</para></listitem></itemizedlist>
    <section><title>Caps</title>
      <table><title>Caps by role</title><tgroup cols="2"><thead><row><entry>Role</entry><entry>Cap</entry></row></thead><tbody><row><entry>Manager</entry><entry>8400</entry></row></tbody></tgroup></table>
      <programlisting>approve --cap 8400
  --role manager</programlisting>
      <warning><para>Caps change yearly.</para></warning>
      <mediaobject><imageobject><imagedata fileref="caps.png"/></imageobject><textobject><phrase>Cap chart</phrase></textobject></mediaobject>
      <indexterm><primary>caps</primary></indexterm>
    </section>
  </chapter>
  <xi:include href="appendix.xml"/>
</book>
`;

test('DocBook, DITA, JATS and Akoma Ntoso documents chunk by their own sections', async () => {
  const book = await convert('guide.xml', Buffer.from(docbook));
  assert.deepEqual(book.chunks.map(c => [c.location, c.heading, c.text]), [
    ['extracted-lines:1-8', 'Approval Guide > Limits', '# Approval Guide\n\n## Limits\n\nManagers approve up to 8400 EUR. [note: Amounts include VAT.] See [the site](https://example.com).\n\n- Never approve your own DOCBOOKMARKER request.\n- Escalate within 72 hours.'],
    ['extracted-lines:10-25', 'Approval Guide > Limits > Caps', '### Caps\n\nCaps by role\n\n| Role | Cap |\n| --- | --- |\n| Manager | 8400 |\n\n```\napprove --cap 8400\n  --role manager\n```\n\nWarning: Caps change yearly.\n\n[image: "Cap chart"; "caps.png"]']]);
  assert.deepEqual(book.warnings, ['DocBook: indexed from its XML structure; metadata, DTD entities and conditional processing are not applied, and 1 referenced image is not OCRed.', 'Unextracted include: appendix.xml']);
  assert.equal(book.unextracted, true);

  const task = await convert('approve.dita', Buffer.from(`<?xml version="1.0"?><!DOCTYPE task PUBLIC "-//OASIS//DTD DITA Task//EN" "task.dtd">
<task id="approve"><title>Approving a request</title><shortdesc>Managers approve requests up to the cap.</shortdesc><prolog><author>Ann</author></prolog>
<taskbody><steps><step><cmd>Open the request.</cmd><info><p>Check the amount.</p></info></step><step><cmd>Click <uicontrol>Approve</uicontrol>.</cmd></step></steps>
<result><p>The request is approved.</p><note conref="shared.dita#notes/cap"/></result></taskbody></task>`));
  assert.equal(task.chunks[0].text, '# Approving a request\n\nManagers approve requests up to the cap.\n\n1. Open the request.\n   Check the amount.\n2. Click Approve.\n\nThe request is approved.');
  assert.equal(task.warnings[1], 'DITA: 1 conref not resolved; the referenced content is not indexed here.');

  const article = await convert('caps.xml', Buffer.from(`<?xml version="1.0"?><!DOCTYPE article PUBLIC "-//NLM//DTD JATS (Z39.96) Journal Archiving and Interchange DTD v1.2 20190208//EN" "JATS-archivearticle1.dtd">
<article xmlns:xlink="http://www.w3.org/1999/xlink" article-type="research-article" dtd-version="1.2"><front><journal-meta><journal-title-group><journal-title>Journal</journal-title></journal-title-group></journal-meta>
<article-meta><title-group><article-title>Approval caps in practice</article-title></title-group><contrib-group><contrib><name><surname>Smith</surname></name></contrib></contrib-group><abstract><p>We study caps.</p></abstract></article-meta></front>
<body><sec><label>1.</label><title>Introduction</title><p>Caps limit spending <xref ref-type="bibr" rid="r1">[1]</xref>.</p></sec></body>
<back><ref-list><title>References</title><ref id="r1"><label>1</label><mixed-citation>Doe J. Caps. 2020.</mixed-citation></ref></ref-list></back></article>`));
  assert.deepEqual(article.chunks.map(c => [c.heading, c.text]), [['Approval caps in practice > Abstract', '# Approval caps in practice\n\n## Abstract\n\nWe study caps.'],
    ['Approval caps in practice > 1. Introduction', '## 1. Introduction\n\nCaps limit spending [1].'], ['Approval caps in practice > References', '## References\n\n1 Doe J. Caps. 2020.']]);

  const act = await convert('act.xml', Buffer.from(`<akomaNtoso xmlns="http://docs.oasis-open.org/legaldocml/ns/akn/3.0"><act name="act"><meta><identification source="#s"/></meta>
<body><chapter><num>Chapter 1</num><heading>Approvals</heading><section><num>1.</num><heading>Caps</heading>
<subsection><num>(1)</num><content><p>A manager may approve up to 8400 euros.</p></content></subsection>
<subsection><num>(2)</num><intro><p>Exceptions:</p></intro><paragraph><num>(a)</num><content><p>emergencies;</p></content></paragraph></subsection></section></chapter></body></act></akomaNtoso>`));
  assert.deepEqual(act.chunks.map(c => [c.heading, c.text]), [['Chapter 1 Approvals > 1. Caps',
    '# Chapter 1 Approvals\n\n## 1. Caps\n\n(1) A manager may approve up to 8400 euros.\n\n(2) Exceptions:\n\n(a) emergencies;']]);
});

test('only XML in a document vocabulary is indexed; passages read back and broken documents fail alone', async t => {
  const { root, project } = await folder(t, { 'guide.xml': docbook, 'pom.xml': '<?xml version="1.0"?><project xmlns="http://maven.apache.org/POM/4.0.0"><modelVersion>4.0.0</modelVersion></project>',
    'config/app.xml': '<configuration><appSettings/></configuration>', 'broken.dita': '<topic><title>Broken</title>', 'entities.xml': '<!DOCTYPE book PUBLIC "-//OASIS//DTD DocBook XML V4.5//EN" "docbookx.dtd" [<!ENTITY product "Doktimoi">]><book><title>&product;</title></book>' });
  assert.deepEqual(await inventory(root), { files: ['broken.dita', 'entities.xml', 'guide.xml'], unsupported: ['config/app.xml', 'pom.xml'] });
  const { payload } = await project.search(['DOCBOOKMARKER']);
  const item = payload.results.find(result => result.source === 'guide.xml');
  assert.equal(reference(item), 'guide.xml:extracted-lines:1-8');
  assert.match((await project.read(reference(item))).text, /^# Approval Guide\n\n## Limits\n\nManagers approve up to 8400/);
  await assert.rejects(project.read('broken.dita'), /broken\.dita: failed: .*Invalid XML: unclosed xml tag/);
  await assert.rejects(project.read('entities.xml'), /entities\.xml: failed: XML DTDs\/entities are not allowed/);
  await assert.rejects(project.sync({ verify: true, strict: true, paths: ['guide.xml'] }), /unextracted guide\.xml/);
});

// ---- Headings, boxes, comments, attachments and pictures that the libraries leave out

const sheetFile = async (rows, change = () => {}) => {
  const XLSX = await import('../plugin/skills/doktimoi/node_modules/xlsx/xlsx.mjs');
  const sheet = XLSX.utils.aoa_to_sheet(rows), book = XLSX.utils.book_new();
  change(sheet, XLSX);
  XLSX.utils.book_append_sheet(book, sheet, 'Fees');
  return XLSX.write(book, { type: 'buffer', bookType: 'xlsx' });
};
const relations = (...list) => `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${list.map(([id, type, target]) =>
  `<Relationship Id="${id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/${type}" Target="${target}"/>`).join('')}</Relationships>`;
const joined = result => result.chunks.map(chunk => chunk.text).join('\n');

test('the columns of a sheet take their names from the row of headings, not from a title above it', async () => {
  const rows = Array.from({ length: 40 }, (_, n) => [`Permit ${n + 1}`, 100 + n, `Valid for ${'long '.repeat(12)}time`]);
  const result = await convert('fees.xlsx', await sheetFile([['Fees of the city 2026'], ['Draft'], ['Permit', 'Fee (€)', 'Note'], ...rows]));
  const last = result.chunks.at(-1);
  assert.match(last.text, /^context: A3="Permit" \| B3="Fee \(€\)" \| C3="Note"\nA\d+="Permit/);
  assert.deepEqual(result.records.at(-1).fields.slice(0, 2).map(field => [field.label, field.value]), [['Permit', 'Permit 40'], ['Fee (€)', '139']]);
  assert.deepEqual(result.records[0].fields.map(field => [field.label, field.value]), [['', 'Fees of the city 2026']]);
  assert.match(result.chunks[0].text, /Fees of the city 2026/);
  // Without a row of headings the first row stays the context.
  const numbers = await convert('numbers.xlsx', await sheetFile(Array.from({ length: 300 }, (_, n) => [n, n + 1])));
  assert.match(numbers.chunks.at(-1).text, /^context: A1=0 \| B1=1\n/);
  // Nor is a row of data that holds only text taken for the headings above it, which can hold years or leave cells empty.
  const labels = async rows => (await convert('years.xlsx', await sheetFile(rows))).records.at(-1).fields.map(field => `${field.label}=${field.value}`);
  assert.deepEqual(await labels([['Region', 2019, 2020], ['North', 5, 6], ['South', 'n/a', 'n/a'], ['West', 7, 8]]), ['Region=West', '2019=7', '2020=8']);
  assert.deepEqual(await labels([['Name', 'City', null, null, null], ['Ann', 'Oulu', 'x', 'y', 'z'], ['Bob', 'Turku', 'x', 'y', 'z']]), ['Name=Bob', 'City=Turku', '=x', '=y', '=z']);
  // Every passage shows the title, and all rows of headings that take two or three rows.
  assert.equal(last.heading, 'Fees > Fees of the city 2026');
  const wide = await convert('wide.xlsx', await sheetFile([['Visitors by port'], [null, 'Arrivals', null, 'Departures'], ['Port', 'By sea', 'By air', 'By sea'],
    [null, '(pcs)', '(pcs)', '(pcs)'], ...rows.map(([name], n) => [name.repeat(9), n, n + 1, n + 2])]));
  assert.equal(wide.chunks.at(-1).heading, 'Fees > Visitors by port');
  assert.match(wide.chunks.at(-1).text, /^context: B2="Arrivals" \| D2="Departures" \| A3="Port" \| B3="By sea" \| C3="By air" \| D3="By sea" \| B4="\(pcs\)"/);
});

test('a comment follows its cell, and a date in the form of the computer shows its year first', async () => {
  const text = joined(await convert('dates.xlsx', await sheetFile([['Due', 'Sum'], [46022, 5]], sheet => {
    sheet.A2.z = 'm/d/yy';
    sheet.B2.c = [{ a: 'Maija', t: 'Agreed by phone' }];
    sheet.C2 = { t: 'z', c: [{ a: 'Maija', t: 'Still open' }] };
    sheet['!ref'] = 'A1:C2';
  })));
  assert.match(text, /A2=46022 \[m\/d\/yy\] display="2025-12-31"/);
  assert.match(text, /B2=5 comment="Maija: Agreed by phone"/);
  assert.match(text, /C2="" comment="Maija: Still open"/);
  const { records } = await convert('note.xlsx', await sheetFile([['Name', 'Ann'], ['City', 'Oulu']], sheet => { sheet.C2 = { t: 'z', c: [{ a: 'Z', t: 'ask' }] }; sheet['!ref'] = 'A1:C2'; }));
  assert.ok(records.every(record => record.fields.length === 2), 'a comment alone is no value');
});

test('Word: ticked boxes, cells merged over rows and headings in a style of the template', async () => {
  const w = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:w14="http://schemas.microsoft.com/office/word/2010/wordml"';
  const line = (text, style) => `<w:p>${style ? `<w:pPr><w:pStyle w:val="${style}"/></w:pPr>` : ''}<w:r><w:t xml:space="preserve">${text}</w:t></w:r></w:p>`;
  const box = (on, text) => `<w:sdt><w:sdtPr><w14:checkbox><w14:checked w14:val="${on}"/></w14:checkbox></w:sdtPr><w:sdtContent><w:r><w:t>${on ? '☒' : '☐'}</w:t></w:r></w:sdtContent></w:sdt><w:r><w:t xml:space="preserve"> ${text} </w:t></w:r>`;
  const cell = (text, merge = '') => `<w:tc><w:tcPr>${merge}</w:tcPr>${line(text)}</w:tc>`;
  const rows = [[cell('Site'), cell('Year'), cell('Sum')], [cell('North', '<w:vMerge w:val="restart"/>'), cell('2025'), cell('10')], [cell('', '<w:vMerge/>'), cell('2026'), cell('20')]];
  const styles = `<w:styles ${w}><w:style w:type="paragraph" w:styleId="Base"><w:name w:val="Base"/><w:pPr><w:outlineLvl w:val="1"/></w:pPr></w:style>
    <w:style w:type="paragraph" w:styleId="Own"><w:name w:val="City's heading"/><w:basedOn w:val="Base"/></w:style></w:styles>`;
  const long = `Long ${'text '.repeat(50)}end.`;
  const text = joined(await convert('form.docx', await zipFile({
    '[Content_Types].xml': '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
    '_rels/.rels': relations(['rId1', 'officeDocument', 'word/document.xml']), 'word/_rels/document.xml.rels': relations(['rId1', 'styles', 'styles.xml']), 'word/styles.xml': styles,
    'word/document.xml': `<w:document ${w}><w:body>${line('Parking', 'Own')}<w:p>${box(1, 'Yes')}${box(0, 'No')}</w:p><w:tbl>${rows.map(cells => `<w:tr>${cells.join('')}</w:tr>`).join('')}</w:tbl>${line(long, 'Own')}</w:body></w:document>` })));
  assert.match(text, /^## Parking$/m);
  assert.match(text, /^\[x\] +Yes +\[ \] +No$/m);
  assert.match(text, /^\| North \| 2025 \| 10 \|\n\| \| 2026 \| 20 \|$/m);
  assert.match(text, /^Long text/m);
  // A style sheet that cannot be read costs the headings, not the file; a cell over millions of columns costs no time.
  const broken = await zipFile({ '[Content_Types].xml': '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
    '_rels/.rels': relations(['rId1', 'officeDocument', 'word/document.xml']), 'word/styles.xml': `<!DOCTYPE x><w:styles ${w}/>`,
    'word/document.xml': `<w:document ${w}><w:body><w:tbl><w:tr>${cell('Wide', '<w:gridSpan w:val="300000000"/>')}${cell('End')}</w:tr></w:tbl></w:body></w:document>` });
  assert.match(joined(await convert('broken.docx', broken)), /^\| Wide \|[ |]+\| End \|/);
});

test('a CSV file with a title and uneven rows is read under its own headings', async () => {
  const result = await convert('fees.csv', Buffer.from('Fees, draft\n\nPermit;Fee;Note\nFishing;12,50;\nHunting;40,00;from 1,5 km;extra\nBoat;7\n'));
  assert.deepEqual(result.records.map(record => record.fields.map(field => [field.label, field.value])), [
    [['Permit', 'Fishing'], ['Fee', '12,50'], ['Note', '']], [['Permit', 'Hunting'], ['Fee', '40,00'], ['Note', 'from 1,5 km'], ['', 'extra']], [['Permit', 'Boat'], ['Fee', '7']]]);
  assert.match(joined(result), /Fees, draft/);
  assert.deepEqual(result.warnings, ['CSV: rows of uneven length, the first ends at line 5; values beyond the columns have no name.']);
  const first = async text => (await convert('a.csv', Buffer.from(text))).records[0].fields.map(field => `${field.label}=${field.value}`);
  assert.deepEqual(await first('Sales, 2024\nRegion,Jan,Feb\nNorth,1,2\nSouth,3,4\n'), ['Region=North', 'Jan=1', 'Feb=2']);
  assert.deepEqual(await first('Country,Capitals;notes,Pop\nFI,Helsinki;x,5\n'), ['Country=FI', 'Capitals;notes=Helsinki;x', 'Pop=5']);
  assert.deepEqual(await first('a,b,c\n1,2,3,\n4,5,6,\n'), ['a=1', 'b=2', 'c=3', '=']);
  const old = await convert('c.csv', Buffer.from('Päivä;Määrä\n1.2.2026;5\n', 'latin1'));
  assert.deepEqual([old.records[0].fields.map(field => field.label), old.warnings.length], [['Päivä', 'Määrä'], 1]);
  // A sheet saved as CSV: every row has all separators, also the title, the unit and the empty rows at the end.
  const saved = await convert('b.csv', Buffer.from('Berths by harbour,,,\n,(pieces),,\n,2023,2024,\nNorth,10,12,\nSouth,7,9,\nSource: a,,,\nNote: b,,,\nNote: c,,,\nNote: d,,,\n,,,\n,,,\n'));
  assert.deepEqual(saved.records[0].fields.map(field => `${field.label}=${field.value}`), ['=North', '2023=10', '2024=12', '=']);
  assert.equal(saved.chunks[0].heading, 'CSV > Berths by harbour');
  assert.ok(joined(saved).endsWith('row 9: 1="Note: d" | 2="" | 3="" | 4=""'));
});

test('an HTML table whose first row names its columns is a pipe table', async () => {
  const table = body => convert('page.html', Buffer.from(`<table>${body}</table>`)).then(joined);
  assert.equal(await table('<tr><th>Permit</th><th>Fee</th></tr><tr><td>Fishing | boat</td><td>12</td></tr><tr><th>Hunting</th><td></td></tr>'),
    '| Permit | Fee |\n| --- | --- |\n| Fishing \\| boat | 12 |\n| Hunting |  |');
  assert.match(await table('<tr><th>Permit</th><th>Fee</th></tr><tr><td colspan="2">None</td></tr>'), /cell\(colspan=2\)="None"/);
  const start = performance.now();
  await table('<tr><th>A</th><th>B</th></tr>' + '<tr><td>1</td><td>2</td></tr>'.repeat(3000));
  assert.ok(performance.now() - start < 10_000, 'the time does not grow with the square of the rows');
});

test('e-mail attachments of a known kind are read like files, also those of a forwarded message', async () => {
  const part = (name, content) => `Content-Type: application/octet-stream; name="${name}"\nContent-Disposition: attachment; filename="${name}"\nContent-Transfer-Encoding: base64\n\n${Buffer.from(content).toString('base64')}\n`;
  const fees = await sheetFile([['Permit', 'Fee'], ['Fishing', 12]]);
  const inner = `From: c@example.com\nSubject: First\nContent-Type: multipart/mixed; boundary="in"\n\n--in\n${part('rules.html', '<h1>Rules</h1><p>No fires.</p>')}--in--\n`;
  const result = await convert('mail.eml', Buffer.from(crlf(`From: a@example.com\nSubject: Fees\nContent-Type: multipart/mixed; boundary="out"\n\n--out\nContent-Type: text/plain\n\nSee the files.\n--out\n${part('tool.exe', 'MZ')}--out\n${part('fees.xlsx', fees)}--out\nContent-Type: message/rfc822\n\n${inner}--out\n${part('broken.pdf', 'no')}--out--\n`), 'latin1'));
  const at = Object.fromEntries(result.chunks.map(chunk => [chunk.location, [chunk.source, chunk.heading]]));
  assert.deepEqual(at['attachment:2:Fees!rows:1-2'], ['mail.eml', 'fees.xlsx > Fees']);
  assert.deepEqual(at['attachment:3:extracted-lines:1-3'], ['mail.eml', 'rules.html > Rules']);
  assert.ok(result.records.some(record => record.location === 'attachment:2:Fees!rows:1-2' && record.fields[1].label === 'Fee' && record.fields[1].value === '12'));
  assert.ok(result.warnings.includes('Email: 1 attachment not extracted; open the original for its content.'));
  assert.ok(result.warnings.some(warning => /^broken\.pdf: not extracted; /.test(warning)));
  assert.equal(result.unextracted, true);
});

test('an attached table keeps its column names, a file shown inline is read, and a fault of the computer is not put on the mail', async () => {
  const mail = (...parts) => Buffer.from(crlf(`From: a@example.com\nSubject: Fees\nContent-Type: multipart/mixed; boundary="out"\n\n${parts.map(([head, body]) => `--out\n${head}\n\n${body}\n`).join('')}--out--\n`), 'latin1');
  const result = await convert('mail.eml', mail(['Content-Type: text/csv; charset=iso-8859-1\nContent-Disposition: attachment; filename="fees.csv"', 'Määrä,Fee\nkaksi,12'],
    ['Content-Type: application/json; name="a.json"\nContent-Disposition: inline; filename="a.json"', '{"limit": 7}']));
  assert.ok(result.records.some(record => record.location === 'attachment:1:csv-lines:1-2' && record.fields[0].label === 'Määrä'));
  assert.ok(result.chunks.some(chunk => chunk.location.startsWith('attachment:2:') && chunk.text.includes('"limit"')));
  const many = await convert('mail.eml', mail(['Content-Type: text/csv\nContent-Disposition: attachment; filename="many.csv"', 'n,m\n' + '1,2\n'.repeat(150_000)]));
  assert.equal(many.unextracted, undefined);
  assert.equal(many.records.filter(record => record.location.startsWith('attachment:1:')).length, 150_000);
  const full = { ...ocrStub, ocr: async () => { throw Object.assign(new Error('no space left on device'), { code: 'ENOSPC' }); } };
  await assert.rejects(convert('mail.eml', mail(['Content-Type: application/octet-stream\nContent-Disposition: attachment; filename="a.jpg"', 'x']), full), /no space left/);
});

test('the texts of SmartArt and the comments of a slide follow the slide', async () => {
  const ns = 'xmlns:p="p" xmlns:a="a" xmlns:dgm="d" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"', words = text => `<a:p><a:r><a:t>${text}</a:t></a:r></a:p>`;
  const result = await convert('plan.pptx', await zipFile({
    'ppt/presentation.xml': `<p:presentation ${ns}><p:sldIdLst><p:sldId id="256" r:id="rId1"/></p:sldIdLst></p:presentation>`, 'ppt/_rels/presentation.xml.rels': relations(['rId1', 'slide', 'slides/slide1.xml']),
    'ppt/slides/slide1.xml': `<p:sld ${ns}>${words('The plan')}</p:sld>`,
    'ppt/slides/_rels/slide1.xml.rels': relations(['rId1', 'diagramData', '../diagrams/data1.xml'], ['rId2', 'comments', '../comments/comment1.xml'], ['rId3', 'comments', '../comments/new.xml'], ['rId4', 'comments', '../comments/broken.xml']),
    'ppt/diagrams/data1.xml': `<dgm:dataModel ${ns}><dgm:ptLst><dgm:pt>${words('Apply')}</dgm:pt><dgm:pt/><dgm:pt>${words('Pay')}</dgm:pt></dgm:ptLst></dgm:dataModel>`,
    'ppt/comments/comment1.xml': `<p:cmLst ${ns}><p:cm><p:text>Check\n# the fee</p:text></p:cm></p:cmLst>`, 'ppt/comments/broken.xml': '<p:cmLst', 'ppt/comments/new.xml': `<p:cmLst ${ns}><p:cm><p:txBody>${words('Ask Maija')}</p:txBody></p:cm></p:cmLst>` }));
  assert.deepEqual(result.chunks.map(chunk => [chunk.heading, chunk.text]), [['Slide 1', 'The plan'], ['Slide 1 SmartArt', '- Apply\n- Pay'], ['Slide 1 comments', '- Check # the fee'], ['Slide 1 comments', '- Ask Maija']]);
  assert.match(result.warnings[0], /^Slide 1 comments not extracted \(ppt\/comments\/broken\.xml\); /);
  assert.equal(result.unextracted, true);
});

test('pictures in an EPUB book go to recognition once, and one that is gone is reported', async () => {
  const book = await zipFile({ 'OEBPS/img/fees.png': 'PICTURE', 'OEBPS/text/appendix a.xhtml': '<p>More.<br><img src="../img/fees.png"><img src="../img/fees.png"><img src="https://example.com/x.png"></p>' }, await epubFixture());
  const result = await convert('handbook.epub', book, ocrStub);
  const pictures = result.chunks.filter(chunk => chunk.location.includes(':image:'));
  assert.deepEqual(pictures.map(chunk => [chunk.location, chunk.heading, chunk.text]), [['chapter:2:image:1:ocr-lines:1-1', 'chapter:2 image 1 OCR (confidence 88) in Appendix A', 'APPROVAL_CAP PICTURE']]);
  assert.equal(result.warnings[1], 'Image not extracted: chapter:1:image:1 (OEBPS/img/chart.png); the image part is missing.');
  const report = { warnings: [], skippedImages: [] };
  assert.deepEqual(await picture({ has: () => true, read: async () => { throw new Error('size mismatch'); } }, 'a.png', { location: 'chapter:1', number: 1 }, ocrStub, report), []);
  assert.deepEqual(report.skippedImages, ['Image not extracted: chapter:1:image:1 (a.png); size mismatch.'], 'a damaged picture costs itself alone');
  assert.equal(result.unextracted, true);
});
