import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { convert, inventory } from '../plugin/skills/doktimoi/scripts/sources.mjs';
import { execute, openProject } from '../plugin/skills/doktimoi/scripts/doktimoi.mjs';

const BOM = '﻿';
const LINES = ['# Title', '', 'First paragraph line.', 'Second ALPHA line.', '', '## Part two', '', 'Third BETA line.', 'Fourth line.', ''];

// The same document in each format, as lines to join with a line ending. A file's citations must not
// depend on the ending its author's editor wrote, so every ending must give the LF result.
const SAMPLES = {
  'Markdown with front matter': ['a.md', ['---', 'title: Handbook', '---', '# Intro', '', 'text', 'more', '', '## Next', 'tail']],
  'plain text': ['a.txt', ['line one', 'line two', '', 'line four']],
  'reStructuredText': ['a.rst', ['Policy', '======', '', 'Never self approve.', 'More text.']],
  'AsciiDoc': ['a.adoc', ['= Guide', '', 'text', '== Section', 'body']],
  'SubRip subtitles': ['a.srt', ['1', '00:00:01,000 --> 00:00:02,000', 'hello', '', '2', '00:00:03,000 --> 00:00:04,000', 'bye', '']],
  'WebVTT subtitles': ['a.vtt', ['WEBVTT', '', '00:00:01.000 --> 00:00:02.000', 'hello', '', '00:00:03.000 --> 00:00:04.000', 'bye', '']],
  'YAML': ['a.yaml', ['a: 1', 'b:', '  - x', '  - y']],
  'JSON': ['a.json', ['{', '"a": 1,', '"b": "x"', '}']],
  'CSV': ['a.csv', ['id;note', '1;first', '2;second']],
};

/** Converts a sample joined with `eol` and returns what a citation depends on: each chunk's location and heading. */
async function cited([name, lines], eol, prefix = '') {
  const result = await convert(name, Buffer.from(prefix + lines.join(eol)));
  return result.chunks.map(chunk => [chunk.location, chunk.heading]);
}

/** A text in UTF-16 with a byte order mark, as Windows PowerShell 5.1 writes a redirected file; `swap` for the other byte order. */
const utf16 = (text, swap) => { const bytes = Buffer.from(BOM + text, 'utf16le'); return swap ? bytes.swap16() : bytes; };

/** Runs `check(project, root)` against a folder holding a.md written with the line ending, in UTF-8 unless `encode` does it otherwise. */
async function withDocument(t, eol, check, encode = Buffer.from) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-lines-'));
  const project = await openProject(root);
  t.after(async () => { await project.close(); await fs.rm(root, { recursive: true, force: true }); });
  await fs.writeFile(path.join(root, 'a.md'), encode(LINES.join(eol)));
  await check(project, root);
}

/** The lines of a text whatever ending separates them. */
const linesOf = text => text.split(/\r\n|\r|\n/);

/** Search, read, exact mode and references must all name the original line numbers of a.md. */
async function assertCitesOriginalLines(project) {
  const hit = (await project.search(['BETA'])).payload.results[0];
  assert.equal(hit.location, 'lines:6-9');
  const read = await project.read('a.md:8-9');
  assert.equal(read.location, 'lines:8-9');
  assert.deepEqual(linesOf(read.text), ['Third BETA line.', 'Fourth line.']);
  const exact = (await execute(project, { command: 'search', values: { query: ['BETA'], mode: 'exact' } })).output;
  assert.match(exact, /^a\.md\n {2}8: Third BETA line\.$/);
  const refs = await project.retrieve({ v: 1, questions: ['a.md:8-10', 'a.md:8-11'].map(ref => ({ ask: 'x', refs: [ref] })) });
  assert.deepEqual(refs.questions.map(question => question.reason), [undefined, 'obsolete_ref a.md:8-11']);
}

test('a Markdown file cites the same lines and reads the same ranges with LF and CRLF endings', async t => {
  for (const eol of ['\n', '\r\n']) await withDocument(t, eol, assertCitesOriginalLines);
});

test('a Markdown file with a lone CR (classic Mac) line ending cites and reads the original lines', async t => {
  await withDocument(t, '\r', assertCitesOriginalLines);
});

test('a Markdown file in UTF-16 cites and reads the original lines, and its front matter counts', async t => {
  await withDocument(t, '\r\n', async (project, root) => {
    await assertCitesOriginalLines(project);
    await fs.writeFile(path.join(root, 'b.md'), utf16('---\r\nstatus: accepted\r\n---\r\nBETA too.'));
    assert.match((await execute(project, { command: 'search', values: { query: ['BETA'], where: ['status=accepted'] } })).output, /^b\.md:/);
  }, utf16);
});

test('a Markdown file in neither UTF-8 nor marked UTF-16 fails alone', async t => {
  await withDocument(t, '\n', async (project, root) => {
    await fs.writeFile(path.join(root, 'ansi.md'), '---\nstatus: gelöscht\n---\n# Straße\n', 'latin1');
    await fs.writeFile(path.join(root, 'cut.md'), utf16('# Cut').subarray(0, -1));
    const { payload } = await project.search(['BETA']);
    assert.equal(payload.results[0].location, 'lines:6-9');
    assert.match(payload.note, /Incomplete coverage: failed ansi\.md \(\+1 other sources\)/);
  });
});

test('every text format gets the same citations in UTF-16 as in UTF-8', async () => {
  for (const [format, [name, lines]] of Object.entries(SAMPLES)) for (const swap of [false, true]) {
    const { chunks } = await convert(name, utf16(lines.join('\r\n'), swap));
    assert.deepEqual(chunks.map(chunk => [chunk.location, chunk.heading]), await cited([name, lines], '\n'), format);
  }
});

for (const [format, sample] of Object.entries(SAMPLES)) {
  test(`${format} gets the same citations with CRLF and with a UTF-8 BOM as with LF`, async () => {
    const lf = await cited(sample, '\n');
    assert.ok(lf.length > 0);
    assert.deepEqual(await cited(sample, '\r\n'), lf, 'CRLF');
    assert.deepEqual(await cited(sample, '\n', BOM), lf, 'BOM');
  });
}

test('every text format gets the same citations with lone CR line endings as with LF', async () => {
  const differing = [];
  for (const [format, sample] of Object.entries(SAMPLES)) {
    const lf = await cited(sample, '\n');
    const cr = await cited(sample, '\r').catch(error => error.message);
    if (JSON.stringify(cr) !== JSON.stringify(lf)) differing.push(`${format}: ${JSON.stringify(cr)}`);
  }
  assert.deepEqual(differing, []);
});

test('a CSV field with an embedded line break names the same physical lines with LF and CRLF', async () => {
  const rows = ['id;note', '1;"first', 'second"', '2;third'];
  const [lf, crlf, cr] = await Promise.all(['\n', '\r\n', '\r'].map(eol => cited(['a.csv', rows], eol)));
  assert.deepEqual(lf, [['csv-lines:1-4', 'CSV']]);
  assert.deepEqual(crlf, lf);
  assert.deepEqual(cr, lf);
  const embeddedCrlf = await cited(['a.csv', ['id;note', '1;"first\r\nsecond"', '2;third']], '\n');
  assert.deepEqual(embeddedCrlf, lf, 'a CRLF inside a quoted field in an LF file');
});

test('ignore files with CRLF endings, a BOM or in UTF-16 exclude their patterns outside a Git repository', async t => {
  const rules = 'drafts/\r\n*.tmp.md\r\n';
  for (const [name, text] of [['crlf', rules], ['bom', BOM + rules], ['UTF-16', utf16(rules)]]) {
    for (const ignoreFile of ['.gitignore', '.doktimoiignore']) {
      const root = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-ignore-'));
      t.after(() => fs.rm(root, { recursive: true, force: true }));
      await fs.mkdir(path.join(root, 'drafts'));
      for (const file of ['a.md', 'a.tmp.md', 'drafts/x.md']) await fs.writeFile(path.join(root, file), 'x');
      await fs.writeFile(path.join(root, ignoreFile), text);
      assert.deepEqual((await inventory(root)).files, ['a.md'], `${ignoreFile} with ${name}`);
    }
  }
});
