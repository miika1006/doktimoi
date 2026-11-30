import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { openProject, tokens } from '../skills/doktimoi/scripts/doktimoi.mjs';
import { renderRetrieval } from '../skills/doktimoi/scripts/pack-retrieval.mjs';

async function setup(t) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-questions-'));
  const project = await openProject(root);
  t.after(async () => { await project.close(); await fs.rm(root, { recursive: true, force: true }); });
  const write = (source, body) => fs.writeFile(path.join(root, source), body);
  return { root, project, write };
}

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
  const require = createRequire(new URL('../skills/doktimoi/package.json', import.meta.url));
  const Database = require('better-sqlite3');
  const db = new Database(path.join(root, '.doktimoi', 'index.sqlite'));
  try { db.exec('CREATE TABLE vectors_by_collection (id TEXT)'); } finally { db.close(); }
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
