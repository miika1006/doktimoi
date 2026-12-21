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

/** Runs `check(project)` against a folder holding a.md written with the line ending. */
async function withDocument(t, eol, check) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-lines-'));
  const project = await openProject(root);
  t.after(async () => { await project.close(); await fs.rm(root, { recursive: true, force: true }); });
  await fs.writeFile(path.join(root, 'a.md'), LINES.join(eol));
  await check(project);
}

/** The lines of a text whatever ending separates them. */
const linesOf = text => text.split(/\r\n|\r|\n/);

/** Search, read and exact mode must all name the original line numbers of a.md. */
async function assertCitesOriginalLines(project) {
  const hit = (await project.search(['BETA'])).payload.results[0];
  assert.equal(hit.location, 'lines:6-9');
  const read = await project.read('a.md:8-9');
  assert.equal(read.location, 'lines:8-9');
  assert.deepEqual(linesOf(read.text), ['Third BETA line.', 'Fourth line.']);
  const exact = (await execute(project, { command: 'search', values: { query: ['BETA'], mode: 'exact' } })).output;
  assert.match(exact, /^a\.md\n {2}8: Third BETA line\.$/);
}

test('a Markdown file cites the same lines and reads the same ranges with LF and CRLF endings', async t => {
  for (const eol of ['\n', '\r\n']) await withDocument(t, eol, assertCitesOriginalLines);
});

test('a Markdown file with a lone CR (classic Mac) line ending cites and reads the original lines', async t => {
  await withDocument(t, '\r', assertCitesOriginalLines);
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

test('ignore files with CRLF endings or a BOM exclude their patterns outside a Git repository', async t => {
  for (const [name, text] of [['crlf', 'drafts/\r\n*.tmp.md\r\n'], ['bom', `${BOM}drafts/\r\n*.tmp.md\r\n`]]) {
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
