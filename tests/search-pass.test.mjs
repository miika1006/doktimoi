import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { openProject } from '../plugin/skills/doktimoi/scripts/doktimoi.mjs';
import { renderRetrieval } from '../plugin/skills/doktimoi/scripts/pack-retrieval.mjs';

const cli = fileURLToPath(new URL('../plugin/skills/doktimoi/scripts/doktimoi.mjs', import.meta.url));
const run = (...args) => execFileSync(process.execPath, [cli, ...args], { encoding: 'utf8', env: { ...process.env, DOKTIMOI_NO_SERVER: '1' }, timeout: 60000, windowsHide: true }).replace(/\n$/, '');

/** Writes `files` (path -> text) into a new folder and indexes it. */
async function folder(t, files) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-pass-'));
  t.after(() => fs.rm(root, { recursive: true, force: true, maxRetries: 5 }));
  for (const [name, text] of Object.entries(files)) {
    await fs.mkdir(path.dirname(path.join(root, name)), { recursive: true });
    await fs.writeFile(path.join(root, name), text);
  }
  run('build', root);
  return root;
}

test('a tiny folder prints every indexed line once per call; questions point into it, exact listings stay', async t => {
  const root = await folder(t, {
    'guide.md': '# Install\n\nThe QUOKKA agent needs port 8443.\n\n## Upgrade\n\nRun the upgrade script.\n',
    'notes.md': '# Notes\n\nNothing about agents here.\n',
  });
  const ranked = run('search', root, '--query', 'quokka port', '--next', '--query', 'zebra');
  assert.equal(ranked.match(/QUOKKA agent needs/g).length, 1);
  assert.match(ranked, /^guide\.md:1-7\n# Install\n[\s\S]*\nnotes\.md:1-3\n# Notes\n\nNothing about agents here\.\n\[Every indexed line of the 2 sources is shown above; search answers below point into it\.\]\n\nQ1\nBest matches: guide\.md:1-3\n\nQ2\nNo passage matches any query term\.\n\[[^\n]*In no source as typed: zebra\.\]$/);
  const exact = run('search', root, '--mode', 'exact', '--query', 'port 8443');
  assert.match(exact, /search answers below point into it\.\]\n\nguide\.md\n {2}3: The QUOKKA agent needs port 8443\.$/);
  // Brief output lists matches as before.
  assert.doesNotMatch(run('search', root, '--brief', '--query', 'quokka'), /Every indexed line/);
  // One source is no folder overview: its search shows the passage as before.
  const single = await folder(t, { 'guide.md': '# Install\n\nThe QUOKKA agent needs port 8443.\n' });
  assert.doesNotMatch(run('search', single, '--query', 'quokka'), /Every indexed line/);
});

test('a passage under a dated heading names its sibling editions in the same file', async t => {
  const filler = Array.from({ length: 60 }, (_, i) => `Muu säännös ${i} koskee tavallisia asioita ja menettelyjä.`).join('\n\n');
  const root = await folder(t, { 'laki.md': `# Laki alkoholiverosta\n\n${filler}\n\n## Liite (16.12.2021/1179)\n\nOluen vero on 38,05 euroa senttilitralta.\n\n## Liite (5.12.2025/1099)\n\nOluen vero on 36,71 euroa senttilitralta.\n` });
  const old = run('search', root, '--query', '38,05');
  assert.match(old, /Oluen vero on 38,05 euroa senttilitralta\.\n\[Other versions in this file: lines 127-129 "Liite \(5\.12\.2025\/1099\)"\]/);
  // When both editions are shown, no pointer repeats one of them.
  const both = run('search', root, '--query', 'oluen vero');
  assert.match(both, /36,71/);
  assert.doesNotMatch(both, /Other versions/);
});

async function csvFolder(t) {
  const rows = ['Country,Code,Year,Population'];
  for (const [country, code] of [['Fiji', 'FJI'], ['Finland', 'FIN'], ['France', 'FRA']]) for (let year = 1960; year <= 2025; year++) rows.push(`${country},${code},${year},${1000 + year}`);
  return folder(t, { 'pop.csv': `${rows.join('\n')}\n`, 'readme.md': '# Population data\n\nWorld Bank population by country and year.\n' });
}

test('CSV output prints narrow rows by position, matches exact phrases cell by cell and labels the word fallback', async t => {
  const root = await csvFolder(t);
  const exact = run('search', root, '--mode', 'exact', '--query', 'Finland,FIN,2024', '--query', 'Finland 2024', '--query', 'Finland 2030');
  assert.equal(exact, [
    'pop.csv', '  csv-lines:128-158:', '    row 132: "Finland" | "FIN" | "2024" | "3024"',
    '[No row holds "Finland 2024" as typed; rows with its words in order:]',
    'pop.csv', '  csv-lines:128-158:', '    row 132: "Finland" | "FIN" | "2024" | "3024"',
    '[No line contains "Finland 2030".]',
  ].join('\n'));
  // Quotes and spaces around separators do not matter.
  assert.match(run('search', root, '--mode', 'exact', '--query', '"Finland", "FIN", "2024"'), /row 132: "Finland" \| "FIN" \| "2024" \| "3024"/);
  const ranked = run('search', root, '--query', 'Finland');
  assert.match(ranked, /^pop\.csv:csv-lines:[\d-]+\nCSV\ncolumns: "Country" \| "Code" \| "Year" \| "Population"\nrow \d+: "Finland" \| "FIN"/);
  assert.equal(ranked.match(/^columns:/gm).length, 1);
});

test('ranked search hides CSV rows without a query term behind a marker naming them', async t => {
  const root = await csvFolder(t);
  const ranked = run('search', root, '--query', 'Fiji 2025');
  assert.match(ranked, /row 67: "Fiji" \| "FJI" \| "2025" \| "3025"/);
  assert.match(ranked, /\[… rows? \d+(?:-\d+)?: no query term\]/);
  assert.doesNotMatch(ranked, /"France"/);
  // A term that names a column keeps every row; a read never hides rows.
  assert.doesNotMatch(run('search', root, '--query', 'Fiji population 2025'), /no query term/);
  const read = run('read', root, 'pop.csv:66-69');
  assert.equal(read, 'pop.csv:csv-lines:66-69\nCSV\ncolumns: "Country" | "Code" | "Year" | "Population"\nrow 66: "Fiji" | "FJI" | "2024" | "3024"\nrow 67: "Fiji" | "FJI" | "2025" | "3025"\nrow 68: "Finland" | "FIN" | "1960" | "2960"\nrow 69: "Finland" | "FIN" | "1961" | "2961"');
});

test('a later question of one call points to lines an earlier one printed', async t => {
  const steps = Array.from({ length: 6 }, (_, i) => `Step ${i + 1}: configure the QUOKKA agent option number ${i + 1} carefully.`).join('\n');
  const filler = Array.from({ length: 200 }, (_, i) => `Unrelated paragraph ${i} about other routine maintenance.`).join('\n\n');
  const root = await folder(t, { 'guide.md': `# Agent setup\n\n${steps}\n\n${filler}\n`, 'other.md': `# Other\n\n${filler}\n` });
  const output = run('search', root, '--query', 'quokka agent option', '--next', '--query', 'configure quokka carefully');
  const [first, second] = output.split(/^Q2$/m);
  assert.match(first, /Step 1: configure the QUOKKA agent/);
  assert.match(second, /\[… lines \d+-\d+: see Q1\]/);
  assert.doesNotMatch(second, /Step 3: configure/);
});

test('an all-empty ranked search names the indexed language, and record fields only when two questions find no term', async t => {
  const files = {};
  for (const dir of ['forms', 'forms2']) { files[`${dir}/a.txt`] = 'Cases: 3\nTag: 0011'; files[`${dir}/b.txt`] = 'Cases: 6\nTag: 0010'; }
  for (let i = 0; i < 45; i++) files[`logs/${i}.md`] = `# Log ${i}\n\nShipment ${i} left the depot on time.\n`;
  const root = await folder(t, files);
  const two = run('search', root, '--query', 'largest crate count', '--next', '--query', 'heaviest pallet');
  assert.match(two, /\n\[Language: en 100%\]\n {2}forms\/ fields: Cases, Tag\n {2}forms2\/ fields: Cases, Tag\nRecord questions [^\n]*\n<doktimoi> batch "[^"]+" --requests '\{"v":1,/);
  const one = run('search', root, '--query', 'largest crate count');
  assert.match(one, /\n\[Language: en 100%\]$/);
  assert.doesNotMatch(one, /fields:/);
  // No hint when any question found a passage.
  assert.doesNotMatch(run('search', root, '--query', 'zzqx', '--next', '--query', 'shipment'), /Language:/);
  // A v1 request whose prose questions all come back empty gets the same hint.
  const v1 = questions => run('batch', root, '--requests', JSON.stringify({ v: 1, questions }));
  assert.match(v1([{ ask: 'a', queries: ['largest crate count'] }, { ask: 'b', queries: ['heaviest pallet'] }]),
    /\n\[Language: en 100%\]\n {2}forms\/ fields: Cases, Tag\n {2}forms2\/ fields: Cases, Tag\nRecord questions /);
  assert.doesNotMatch(v1([{ ask: 'a', queries: ['zzqx'] }, { ask: 'b', queries: ['shipment'] }]), /Language:/);
  assert.doesNotMatch(v1([{ ask: 'a', queries: ['zzqx'] }, { ask: 'b', refs: ['logs/1.md:1-3'] }]), /Language:/);
});

test('a v1 batch prints coverage shared by every question once, before the answers', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-pass-'));
  t.after(() => fs.rm(root, { recursive: true, force: true, maxRetries: 5 }));
  await fs.writeFile(path.join(root, 'guide.md'), '# Install\n\nThe QUOKKA agent needs port 8443.\n\n## Limits\n\nThe agent accepts 40 requests per minute.\n');
  await fs.writeFile(path.join(root, 'LICENSE'), 'binary');
  run('build', root);
  const project = await openProject(root);
  try {
    const result = await project.retrieve({ v: 1, questions: [{ ask: 'quokka port' }, { ask: 'agent requests per minute' }] }, { mode: 'lexical' });
    const output = renderRetrieval(result);
    assert.match(output, /^All questions: partial unsupported LICENSE[^\n]*\nQ1 evidence/);
    assert.equal(output.match(/unsupported LICENSE/g).length, 1);
    assert.match(output, /unsupported LICENSE \(source not fully indexed\)/);
    const single = await project.retrieve({ v: 1, questions: [{ ask: 'quokka port' }] }, { mode: 'lexical' });
    assert.match(renderRetrieval(single), /partial unsupported LICENSE E1 \(source not fully indexed\)/);
    assert.match(output, /\nQ2 evidence/);
  } finally { await project.close?.(); }
});
