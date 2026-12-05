import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { convert } from '../skills/doktimoi/scripts/sources.mjs';
import { openProject, reference } from '../skills/doktimoi/scripts/doktimoi.mjs';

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
  const { default: JSZip } = await import('../skills/doktimoi/node_modules/jszip/lib/index.js');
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
    'EPUB chapter 4 (OEBPS/text/secret.xhtml): encrypted (DRM); not indexed.']);
  assert.equal(result.unextracted, true);
  await assert.rejects(convert('drm.epub', await epubFixture({ only: ['drm'] })), /Invalid EPUB: no readable chapter \(chapter 1 encrypted/);
  await assert.rejects(convert('bad.epub', Buffer.from('not a zip archive')), /end of central directory/);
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
