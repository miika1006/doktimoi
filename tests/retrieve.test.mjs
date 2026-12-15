import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { execute, openProject, tokens } from '../skills/doktimoi/scripts/doktimoi.mjs';
import { renderRetrieval } from '../skills/doktimoi/scripts/pack-retrieval.mjs';
import { openIndex } from '../skills/doktimoi/scripts/store.mjs';

async function setup(t) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-questions-'));
  const project = await openProject(root);
  t.after(async () => { await project.close(); await fs.rm(root, { recursive: true, force: true }); });
  const write = (source, body) => fs.writeFile(path.join(root, source), body);
  return { root, project, write };
}

test('v1 rejects reversed, zero and past-end lines without losing valid blank-line ends', async t => {
  const { project, write } = await setup(t);
  await write('demo.md', '# Heading\n\nTax rate is five.\nAnother line.\nFinal line.');
  const questions = ['4-3', '0-3', '3-8', '3-6', '3-5'].map(range => ({ ask: 'Read', refs: ['demo.md:' + range] }));
  const result = await project.retrieve({ v: 1, questions });
  assert.deepEqual(result.questions.map(q => q.status), ['partial', 'partial', 'partial', 'partial', 'evidence']);
  assert.equal(result.evidence.length, 1);
  assert.equal(result.evidence[0].ref, 'demo.md:3-5');
});

test('v1 clips CSV refs to requested rows across chunks and flags omitted rows', async t => {
  const { project, write } = await setup(t);
  await write('rows.csv', 'ID,Name\n' + Array.from({ length: 300 }, (_, i) => i + ',ExampleProductNumber' + i).join('\n'));
  const questions = ['3-4', 'csv-lines:30-90', '301-301'].map(range => ({ ask: 'Read', refs: ['rows.csv:' + range] }));
  const result = await project.retrieve({ v: 1, questions }, { budget: 6000 });
  for (const [i, [start, end]] of [[3, 4], [30, 90], [301, 301]].entries()) {
    const q = result.questions[i];
    assert.equal(q.status, 'evidence');
    const rows = result.evidence.filter(e => q.evidence.includes(e.id)).flatMap(e => [...e.text.matchAll(/^row (\d+):/gm)].map(m => Number(m[1])));
    assert.deepEqual(rows, Array.from({ length: end - start + 1 }, (_, n) => start + n));
  }
  const single = await project.retrieve({ v: 1, questions: [{ ask: 'Read', refs: ['rows.csv:301'] }] });
  assert.match(single.evidence[0].text, /^row 300: .*\nrow 301: /m);
  const capped = await project.retrieve({ v: 1, questions: [{ ask: 'Read', refs: ['rows.csv:2-301'] }] });
  assert.equal(capped.questions[0].status, 'partial');
  assert.match(capped.questions[0].continuation, /read/);
});

test('v1 keeps physical CSV references when a quoted field spans lines', async t => {
  const { project, write } = await setup(t);
  await write('notes.csv', 'ID,Name\n1,"two\nlines"\n2,last');
  const questions = ['2-3', '1-4'].map(range => ({ ask: 'Read', refs: ['notes.csv:csv-lines:' + range] }));
  const result = await project.retrieve({ v: 1, questions });
  assert.equal(result.questions[0].reason, 'ambiguous_rows');
  assert.equal(result.questions[0].continuation, 'read notes.csv:csv-lines:1-4');
  assert.equal(result.questions[1].status, 'evidence');
});

test('v1 mixed refs and queries account for unindexed sources in the search scope', async t => {
  const { project, write } = await setup(t);
  await write('note.md', 'Tax rate is five.');
  await write('other.unsupported', 'Tax rate is six.');
  const result = await project.retrieve({ v: 1, questions: [{ ask: 'Tax', refs: ['note.md:1'], queries: ['tax rate'] }] });
  assert.equal(result.questions[0].status, 'partial');
  assert.match(result.questions[0].reason, /unsupported other.unsupported/);
  const missing = { ask: 'Tax', refs: ['missing.md:3-5'], queries: ['tax rate'] };
  for (const questions of [[missing], [missing, missing], [missing, { ask: 'Tax', paths: ['note.md'] }]]) {
    const mixed = await project.retrieve({ v: 1, questions });
    assert.equal(mixed.questions[0].reason, 'unknown_path missing.md');
    assert.match(mixed.questions[0].continuation, /use an indexed path/);
    assert.match(renderRetrieval(mixed), /unsupported other.unsupported/);
  }
});

test('v1 cites a repeated matching passage under both headings without printing it twice', async t => {
  const { project, write } = await setup(t);
  const statement = 'The countdown begins before the shutdown hook runs and includes the handler time.';
  await write('guide.md', ['# Service', '', statement, '', '# Sidecar', '', statement].join('\n'));
  const request = { v: 1, questions: [{ ask: 'When?', queries: ['countdown begins'] }] };
  const result = await project.retrieve(request);
  const output = renderRetrieval(result);
  assert.equal(output.split(statement).length, 2);
  assert.match(output, /guide\.md:3-3/);
  assert.match(output, /guide\.md:7-7/);
  assert.match(output, /Service/);
  assert.match(output, /Sidecar/);
  const parallel = result.evidence.find(item => item.parallel).parallel;
  assert.equal((await project.read(parallel.ref)).text.trim(), statement);
});

test('tight batches keep exceptions, reuse repeated questions and fall back for weak matches', async t => {
  const { project, write } = await setup(t);
  await write('guide.md', '# Delivery\n\nThis feature is deprecated.\n\nShipping cost limit is 75.\n\nExcept for islands.\n\nContact reception for overnight delivery.');
  const q = { ask: 'Price?', queries: ['shipping cost limit'] };
  const request = { v: 1, questions: [q, q, q] };
  const focused = await project.retrieve(request, { budget: 1600 });
  assert.match(renderRetrieval(focused), /Except for islands/);
  assert.match(renderRetrieval(focused), /This feature is deprecated/);
  assert.match(renderRetrieval(focused), /Contact reception/);
  assert.ok(focused.questions.every(question => question.evidence.length));
  request.questions[2] = { ask: 'Other?', queries: ['unlisted service'] };
  const mixed = await project.retrieve(request, { budget: 1600 });
  assert.match(renderRetrieval(mixed), /Contact reception/);
  assert.equal(mixed.questions[2].status, 'no_evidence');
});

test('tight batches keep each language, table header and section scope with its own question', async t => {
  const { root, project, write } = await setup(t);
  await fs.mkdir(path.join(root, 'shipping'), { recursive: true });
  await write('shipping/rules.md', '# Keräily\n\nHuomio: ei sunnuntaisin.\n\nPikatilaus lähtee tänään kello 15.');
  await write('archive.md', 'Pikatilaus lähtee tänään kello 13.');
  await write('rates.md', '# Delivery\n\n| Class | Service | EUR |\n|---|---|---|\n| Air | Express parcel | 47 |\n| Sea | Standard | 10 |');
  await write('rooms.md', '# Accès\n\nLa salle reste ouverte lundi.\n\nEntrée par la cour.');
  const questions = [
    { ask: 'Dispatch?', queries: ['pikatilaus lähtee tänään'], paths: ['shipping'] },
    { ask: 'Price?', queries: ['air express parcel'] },
    { ask: 'Access?', queries: ['salle reste ouverte'] },
  ];
  for (const order of [questions, [...questions].reverse()]) {
    const result = await project.retrieve({ v: 1, questions: order }, { budget: 1600 });
    const texts = result.questions.map(q => result.evidence.filter(item => q.evidence.includes(item.id)).map(item => item.text).join('\n'));
    const [dispatch, price, access] = order === questions ? texts : texts.reverse();
    assert.match(dispatch, /ei sunnuntaisin[\s\S]*kello 15/);
    assert.doesNotMatch(dispatch, /kello 13/);
    assert.match(price, /EUR[\s\S]*47/);
    assert.match(access, /lundi[\s\S]*cour/);
    assert.ok(tokens(renderRetrieval(result)) <= 1600);
  }
});

test('a long literal match cannot crowd out a shorter answer in a tight batch', async t => {
  const { project, write } = await setup(t);
  await write('small.md', 'Shipping has a cost with a limit of 75.');
  await write('pickup.md', 'The pickup deadline is Friday.');
  const questions = [{ ask: 'Price?', queries: ['shipping cost limit'] }, { ask: 'Pickup?', queries: ['pickup deadline Friday'] }];
  for (const size of [400, 2000]) {
    await write('large.md', 'Shipping cost limit ' + 'extra '.repeat(size));
    const response = await project.retrieve({ v: 1, questions }, { budget: 512 });
    const output = renderRetrieval(response);
    assert.match(output, /limit of 75/);
    assert.match(output, /deadline is Friday/);
    assert.ok(tokens(output) <= 512);
  }
});

test('v1 counts hints and keeps all question lines within the output budget', async t => {
  const { project, write } = await setup(t);
  await write('rows.csv', 'ID,Name\n1,Alpha\n2,Beta');
  for (const count of [2, 20]) {
    const questions = Array.from({ length: count }, (_, i) => ({ ask: 'Find', queries: ['nothingmatcheslongquery' + i] }));
    for (const budget of [256, 1600]) {
      const values = { requests: JSON.stringify({ v: 1, questions }), budget: String(budget), metrics: true };
      const { output, notices } = await execute(project, { command: 'batch', values });
      assert.equal(JSON.parse(notices[0]).resultTokens, tokens(output));
      assert.ok(tokens(output) <= budget);
      assert.equal(output.match(/^Q\d+ /gm).length, count);
      if (count === 2) assert.match(output, budget === 256 ? /Run files/ : /Record questions/);
    }
  }
});

test('rechecks strict source-line locators, reuses shared evidence and respects all scopes', async t => {
  const { root, project, write } = await setup(t);
  await fs.mkdir(path.join(root, 'approved'));
  await write('approved/rules.md', '# Policy\n\nException requires a signed permit.');
  await write('elsewhere.md', 'Exception is unconditional.');
  const questions = [{ ask: 'Where?', refs: ['approved/rules.md:3'] }, { ask: 'Read again', refs: ['approved/rules.md:3'] },
    { ask: 'Check', refs: ['elsewhere.md:1'] }, { ask: 'A missing include', paths: ['missing'] }];
  const options = { paths: ['approved'] };
  const first = await project.retrieve({ v: 1, questions, fingerprints: true }, options);
  assert.deepEqual(first.questions.map(q => q.status), ['evidence', 'evidence', 'partial', 'partial']);
  assert.equal(first.questions[3].reason, 'unknown_path missing');
  assert.equal(first.evidence.length, 1);
  assert.deepEqual(first.questions[0].evidence, first.questions[1].evidence);
  const known = first.evidence.map(e => e.fingerprint);
  const repeat = await project.retrieve({ v: 1, questions, known }, options);
  assert.equal(repeat.evidence[0].known, true);
  assert.ok(!renderRetrieval(repeat).includes('signed permit'));
  await write('approved/rules.md', '# Policy\n\nException requires two signed permits.');
  const changed = await project.retrieve({ v: 1, questions, known }, options);
  assert.equal(changed.evidence[0].change, 'source_changed');
  assert.match(changed.evidence[0].text, /two signed/);
  await write('approved/rules.md', 'Policy withdrawn.');
  assert.match((await project.retrieve({ v: 1, questions, known }, options)).questions[0].reason, /obsolete_ref/);
});

test('linked exceptions, missing links, heading provenance and shared limits', async t => {
  const { project, write } = await setup(t);
  await write('export.md', '# Released export\n\nGuest export requires a [permit](access.md#permits).');
  await write('access.md', '# Permits\n\nOnly operators may issue permits.');
  const q = { ask: 'Is guest export available?', queries: ['Guest export'] };
  const found = await project.retrieve({ v: 1, questions: [q] });
  assert.equal(found.questions[0].status, 'evidence');
  assert.match(renderRetrieval(found), /Only operators/);
  const clause = found.evidence.find(e => e.ref.startsWith('export.md'));
  assert.deepEqual(clause.context, [{ ref: 'export.md:1', text: '# Released export' }]);
  const scoped = await project.retrieve({ v: 1, questions: [{ ...q, exclude: ['access.md'] }] });
  assert.equal(scoped.questions[0].status, 'partial');
  assert.match(scoped.questions[0].reason, /missing_link/);
  assert.doesNotMatch(renderRetrieval(scoped), /Only operators/);
  const questions = Array.from({ length: 4 }, (_, i) => ({ ask: 'Query ' + i, refs: ['export.md:3'] }));
  const capped = await project.retrieve({ v: 1, questions, fingerprints: true }, { budget: 256 });
  assert.equal(capped.questions.length, 4);
  assert.ok(tokens(renderRetrieval(capped)) <= 256);
});

test('auto mode with pending vector work answers a full-term lexical query without loading a model', async t => {
  const { project, root, write } = await setup(t);
  await write('catalog.md', '# Catalog\n\nCATALOG_TERM qualifies.');
  await project.sync();
  // Semantic search on with every chunk still to embed: a model would load to embed them.
  const index = openIndex(path.join(root, '.doktimoi', 'index.sqlite'));
  try { index.enableSemantic(); } finally { index.close(); }
  const result = await project.retrieve({ v: 1, questions: [{ ask: 'CATALOG_TERM' }] }, { mode: 'auto' });
  assert.equal(result.metrics.questions[0].vector, false);
  assert.equal(project.modelLoaded(), false);
  assert.equal(result.questions[0].status, 'evidence');
  const search = await project.search(['CATALOG_TERM'], { mode: 'auto' });
  assert.equal(search.payload.results.length, 1);
  assert.equal(project.modelLoaded(), false);
});

test('an unknown path names the nearest indexed paths, at the root and inside a folder, for Windows-style input too', async t => {
  const { root, project, write } = await setup(t);
  await fs.mkdir(path.join(root, 'plans'));
  await write('plans/rates-2026.csv', 'Key,Qty\nA,1');
  await write('plans/notes.md', 'Notes about plans.');
  await write('other.md', 'Other text.');
  const ask = async paths => (await project.retrieve({ v: 1, questions: [{ ask: 'Where?', paths: [paths] }] })).questions[0];
  assert.equal((await ask('plans/rate')).continuation, 'use an indexed path: plans/rates-2026.csv, plans/notes.md');
  const cli = await project.retrieve({ v: 1, questions: [{ ask: 'Where?' }] }, { paths: ['plans\\rate'] });
  assert.equal(cli.questions[0].continuation, 'use an indexed path: plans/rates-2026.csv, plans/notes.md');
  assert.equal((await ask('plan')).continuation, 'use an indexed path: plans, other.md');
  assert.equal((await ask('missing/deeper/file.md')).continuation, 'use an indexed path: other.md, plans');
});

test('the heading breadcrumb cites the nearest preceding heading, also for repeated titles and fenced comments', async t => {
  const { root, project, write } = await setup(t);
  const fill = word => Array.from({ length: 40 }, (_, i) => `${word} sentence number ${i} describes routine matters at length.`).join(' ');
  const ask = async query => (await project.retrieve({ v: 1, questions: [{ ask: query, queries: [query] }] })).evidence[0].context.map(heading => heading.ref + ' ' + heading.text);
  await write('repeat.md', ['# Guide', '', '## Setup', '', 'First ' + fill('alpha'), '', '## Usage', '', fill('beta'), '', '## Setup', '', 'Second zebra ' + fill('gamma')].join('\n'));
  assert.deepEqual(await ask('zebra'), ['repeat.md:1 # Guide', 'repeat.md:11 ## Setup']);
  await write('fenced.md', ['# Manual', '', '## Setup', '', fill('delta'), '', '```sh', '# Setup', '```', '', 'Quokka ' + fill('epsilon')].join('\n'));
  assert.deepEqual(await ask('quokka'), ['fenced.md:1 # Manual', 'fenced.md:3 ## Setup']);
});

test('a v1 question reads refs and searches together, tolerates blank-line range ends, names unindexed files and points at other editions', async t => {
  const { project, write } = await setup(t);
  await write('rates.md', '# Tax\n\n## Annex (2025)\n\nBeer rate 36.71 cents.\n\nSecond line of 2025.\n\n## Annex (2023)\n\nBeer rate 36.20 cents.\n');
  await write('guide.md', '# Guide\n\nStartup probes delay liveness checks.\n');
  const result = await project.retrieve({ v: 1, questions: [
    { ask: 'Old rate and probes', refs: ['rates.md:9-12'], queries: ['startup probes'] },
    { ask: 'Range past a blank line', refs: ['rates.md:5-8'] },
    { ask: 'Guessed file', refs: ['missing/rates.md:1-5'], queries: ['beer rate'] },
  ] });
  assert.deepEqual(result.questions.map(q => q.status), ['evidence', 'evidence', 'partial']);
  const refs = id => result.questions[id].evidence.map(e => result.evidence.find(x => x.id === e).ref);
  assert.ok(refs(0).some(ref => ref.startsWith('rates.md:')) && refs(0).some(ref => ref.startsWith('guide.md:')), refs(0).join());
  // The ref's own status wins over the question's search.
  assert.match(result.questions[2].reason, /^unknown_path missing\/rates\.md/);
  assert.match(result.questions[2].continuation, /use an indexed path: .*rates\.md/);
  const text = renderRetrieval(result);
  assert.match(text, /\[Other versions in this file: lines \d+-\d+ "Annex \(2025\)"\]/);
  assert.equal(text.match(/Other versions in this file: lines \d+-\d+ "Annex \(2025\)"/g).length, 1, 'printed once per output');
});
