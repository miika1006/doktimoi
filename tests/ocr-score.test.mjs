import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../benchmarks/ocr/score-pages.mjs', import.meta.url));

/** Writes the files (name → text) and returns what the script says about the result folder `read`, without its name. */
async function score(t, files, list = '.') {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-score-'));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  for (const [name, text] of Object.entries(files)) {
    await fs.mkdir(path.dirname(path.join(dir, name)), { recursive: true });
    await fs.writeFile(path.join(dir, name), typeof text === 'string' ? text : JSON.stringify(text));
  }
  const { status, stdout, stderr } = spawnSync(process.execPath, [script, path.join(dir, list), path.join(dir, 'read')], { encoding: 'utf8' });
  assert.equal(status, 0, stderr);
  return stdout.trim().replace(/^read: /, '').split(/ {2,}/);
}

test('scans are scored by the words that were read, wherever they stand', async t => {
  assert.deepEqual(await score(t, { 'truth/a.txt': 'Hinta 12,50 €\nalv 25,5 %', 'read/a.txt': 'alv 25,5 %\nHinta 12.50 €' }),
    ['words 75.00 % of 4', 'with a digit 50.00 % of 2', 'words not on the page 1']);
});

test('columns are scored by the lines that follow each other, also when a page prints a line twice', async t => {
  const page = ['one red fox', 'two blue birds', 'same words here', 'three old trees', 'same words here', 'four new roads'];
  const of = async lines => (await score(t, { 'truth.json': { 'two-0': page }, 'read/two-0.txt': lines.join('\n') }))[0];
  assert.equal(await of(page), 'two 100.00 %');
  assert.equal(await of([...page.slice(0, 3), '', ...page.slice(3)]), 'two 100.00 %');
  // Two lines changed places: only the pairs around them are lost.
  assert.equal(await of([page[1], page[0], ...page.slice(2)]), 'two 60.00 %');
});

test('tables are scored by whole rows and by cells, recorded pictures by listed strings', async t => {
  const rows = [['Kahvi', '12', '-252,52'], ['Öljy', '', '25,5'], ['Yhteensä', '19', '']];
  assert.deepEqual(await score(t, { 'truth.json': { 'cells-0': rows }, 'read/cells-0.txt': 'Kahvi | 12 | -252,52\nÖljy | 25,5\nYhteensä 19' }),
    ['whole rows 100.00 %', 'cells 66.67 %']);
  assert.deepEqual(await score(t, { 'known.json': { a: { strings: ['8 400,50', '-20,00'], rows: [['A-001', '12']] } }, 'read/a.txt': 'A-001 | 12\n8 400,50 | 20,00' }, 'known.json'),
    ['strings 1/2', 'rows 1/1']);
});
