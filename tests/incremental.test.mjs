import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import fsSync, { writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire, syncBuiltinESMExports } from 'node:module';
import { openProject, render } from '../plugin/skills/doktimoi/scripts/doktimoi.mjs';
import { openIndex } from '../plugin/skills/doktimoi/scripts/store.mjs';

const require = createRequire(new URL('../plugin/skills/doktimoi/package.json', import.meta.url));
const lockfile = require('proper-lockfile');
const QUERIES = [['ALPHA_TERM'], ['BETA_TERM'], ['shared words'], ['GAMMA_TERM'], ['DELTA_TERM']];
const UPDATING = /Index update in progress; very recent changes may be missing\./;

/** Creates a folder holding `files` and opens it; the folder and project are removed after the test. */
async function folder(t, files, options) {
  const root = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-incr-')));
  await writeFiles(root, files);
  const state = { root, project: await openProject(root, options) };
  t.after(async () => { await state.project.close(); closeDatabases(root); await fs.rm(root, { recursive: true, force: true }); });
  return state;
}

async function writeFiles(root, files) {
  for (const [name, text] of Object.entries(files)) {
    await fs.mkdir(path.dirname(path.join(root, name)), { recursive: true });
    await fs.writeFile(path.join(root, name), text);
  }
}

/** Index connections that `database` opened, by folder. */
const extraConnections = new Map();

/**
 * Opens the folder's index database beside the project's own connection; closed after the test.
 * Windows cannot delete a database file that a connection holds open, so the folder cleanup and
 * `rebuilt` close these first (see `closeDatabases`).
 */
function database(t, root) {
  const index = openIndex(path.join(root, '.doktimoi', 'index.sqlite'));
  extraConnections.set(root, [...extraConnections.get(root) ?? [], index]);
  t.after(() => index.close());
  return index;
}

/** Closes the connections `database` opened on the folder's index. */
function closeDatabases(root) {
  for (const index of extraConnections.get(root) ?? []) index.close();
  extraConnections.delete(root);
}

/**
 * Describes what the index tables hold for the active chunks, down to every indexed term with its
 * column and position, in rowid-independent form.
 */
function tables(root) {
  const index = openIndex(path.join(root, '.doktimoi', 'index.sqlite'));
  const { db } = index;
  try {
    const terms = ['ALPHA_TERM', 'BETA_TERM', 'GAMMA_TERM', 'DELTA_TERM', 'shared'];
    db.exec('CREATE VIRTUAL TABLE IF NOT EXISTS temp.terms USING fts5vocab(main, chunks_fts, instance)');
    return {
      chunks: db.prepare('SELECT name, hash FROM chunks WHERE active = 1 ORDER BY name').all().map(row => ({ ...row })),
      fts: db.prepare('SELECT c.name, v.term, v.col, v.offset FROM temp.terms v JOIN chunks c ON c.id = v.doc ORDER BY c.name, v.col, v.offset, v.term').all().map(row => ({ ...row })),
      ftsRows: db.prepare('SELECT COUNT(*) AS n FROM chunks_fts').get().n,
      hits: terms.map(term => db.prepare('SELECT c.name FROM chunks_fts f JOIN chunks c ON c.id = f.rowid WHERE chunks_fts MATCH ? ORDER BY c.name').all(`"${term.toLowerCase()}"`).map(row => row.name)),
      manifest: index.manifest(),
      records: [...index.recordHashes()].sort(),
    };
  } finally { index.close(); }
}

/** The index tables and what searches return. */
async function snapshot(root, project) {
  const searches = [];
  for (const queries of QUERIES) searches.push(render((await project.search(queries, { limit: 20, budget: 6000 })).payload));
  const { manifest, ...rest } = tables(root);
  // Stamps differ between a folder and its rebuild only in time; the sources are the same.
  return { ...rest, files: Object.keys(JSON.parse(manifest).files), searches };
}

/** Rebuilds the folder's whole index from scratch and returns its snapshot; the project is reopened. */
async function rebuilt(state) {
  await state.project.close();
  closeDatabases(state.root);
  await fs.rm(path.join(state.root, '.doktimoi'), { recursive: true, force: true });
  state.project = await openProject(state.root);
  assert.equal((await state.project.sync()).index, 'full');
  return snapshot(state.root, state.project);
}

const sections = (prefix, count) => Array.from({ length: count }, (_, i) => `# ${prefix} ${i}\n\n${prefix} section ${i} has shared words and ${'filler '.repeat(i + 1)}.`).join('\n\n');

test('incremental index updates equal a full rebuild after edits, additions, deletions and renames', async t => {
  const state = await folder(t, {
    'a.md': `${sections('Alpha', 4)}\n\nALPHA_TERM once.`,
    'b.md': '# Beta\n\nBETA_TERM with shared words.',
    'c.md': '# Gamma\n\nGAMMA_TERM before the rename.',
    'sub/d.md': sections('Delta', 3),
  });
  assert.equal((await state.project.sync()).index, 'full');
  const steps = [
    () => fs.writeFile(path.join(state.root, 'a.md'), `${sections('Alpha', 4)}\n\nALPHA_TERM twice, ALPHA_TERM.`),
    () => writeFiles(state.root, { 'e.md': '# Epsilon\n\nDELTA_TERM and ALPHA_TERM appear here.' }),
    () => fs.unlink(path.join(state.root, 'b.md')),
    () => fs.rename(path.join(state.root, 'c.md'), path.join(state.root, 'sub', 'c2.md')),
    () => fs.writeFile(path.join(state.root, 'sub/d.md'), `${sections('Delta', 2)}\n\n# Delta new\n\nDELTA_TERM added.`),
    () => writeFiles(state.root, { 'b.md': '# Beta\n\nBETA_TERM with shared words.' }),
  ];
  for (const step of steps) {
    await step();
    assert.equal((await state.project.sync()).index, 'incremental');
  }
  const incremental = await snapshot(state.root, state.project);
  assert.equal(incremental.chunks.length, incremental.ftsRows);
  assert.deepEqual(incremental, await rebuilt(state));
});

test('an interrupted index update leaves the previous index whole and the next sync redoes it', async t => {
  const state = await folder(t, { 'a.md': '# A\n\nALPHA_TERM first.', 'b.md': '# B\n\nBETA_TERM here.' });
  await state.project.sync();
  const before = tables(state.root);
  await fs.writeFile(path.join(state.root, 'a.md'), '# A\n\nALPHA_TERM second.\n\n# More\n\nGAMMA_TERM new.');
  // Stands in for a crash at the end of the update: its last write fails, so the transaction rolls back.
  const index = database(t, state.root);
  index.db.exec("CREATE TRIGGER crash BEFORE INSERT ON meta WHEN NEW.key = 'manifest' BEGIN SELECT RAISE(ABORT, 'simulated crash'); END");
  await assert.rejects(state.project.sync(), /simulated crash/);
  index.db.exec('DROP TRIGGER crash');
  assert.deepEqual(tables(state.root), before);
  const repaired = await state.project.sync();
  assert.deepEqual([repaired.index, repaired.changed], ['incremental', 1]);
  assert.deepEqual(await snapshot(state.root, state.project), await rebuilt(state));
});

test('chunks missing from the index are converted again, so an index drifted from its manifest repairs itself', async t => {
  const state = await folder(t, { 'a.md': '# A\n\nALPHA_TERM here.', 'b.md': '# B\n\nBETA_TERM here.' });
  await state.project.sync();
  // No committed update leaves a manifest chunk inactive; this stands in for an index changed behind its back.
  const index = database(t, state.root);
  const id = JSON.parse(index.manifest()).files['a.md'].chunks[0].id;
  const { id: row } = index.db.prepare('SELECT id FROM chunks WHERE name = ?').get(id);
  index.db.prepare('UPDATE chunks SET active = 0 WHERE id = ?').run(row);
  index.db.prepare('DELETE FROM chunks_fts WHERE rowid = ?').run(row);
  await fs.writeFile(path.join(state.root, 'b.md'), '# B\n\nBETA_TERM changed.');
  const update = await state.project.sync();
  assert.deepEqual([update.index, update.changed], ['incremental', 2]);
  for (const term of ['ALPHA_TERM', 'BETA_TERM']) assert.equal((await state.project.search([term])).payload.results.length, 1);
  assert.deepEqual(await snapshot(state.root, state.project), await rebuilt(state));
});

test('while another process holds the index lock, queries answer at once and leave out changed sources', async t => {
  const { root, project } = await folder(t, { 'a.md': '# A\n\nBUSY_TERM alpha.', 'b.md': '# B\n\nBUSY_TERM beta.' });
  await project.sync();
  const release = await lockfile.lock(root, { realpath: false, lockfilePath: path.join(root, '.doktimoi', 'write.lock') });
  let released = false;
  t.after(() => !released && release());
  await fs.writeFile(path.join(root, 'a.md'), '# A\n\nBUSY_TERM alpha edited.');
  await fs.writeFile(path.join(root, 'c.md'), '# C\n\nBUSY_TERM gamma.');
  const started = Date.now();
  const { payload, metrics } = await project.search(['BUSY_TERM']);
  assert.ok(Date.now() - started < 5000, `answered in ${Date.now() - started} ms`);
  assert.equal(metrics.stale, true);
  assert.deepEqual(payload.results.map(r => r.source), ['b.md']);
  assert.match(render(payload), UPDATING);
  assert.match(payload.note, /1 match was left out: their sources changed after indexing/);
  assert.match((await project.read('b.md:1-3')).text, /BUSY_TERM beta/);
  // A verified search promises every change, so it waits for the lock.
  let verified = null;
  const waiting = project.search(['BUSY_TERM'], { verify: true }).then(result => { verified = result; });
  await new Promise(resolve => setTimeout(resolve, 2500));
  assert.equal(verified, null);
  await release();
  released = true;
  await waiting;
  assert.equal(verified.payload.note, undefined);
  assert.deepEqual(verified.payload.results.map(r => r.source).sort(), ['a.md', 'b.md', 'c.md']);
});

test('without a built index a query waits for the lock instead of answering from nothing', async t => {
  const { root, project } = await folder(t, { 'a.md': '# A\n\nFIRST_BUSY_TERM here.' });
  const release = await lockfile.lock(root, { realpath: false, lockfilePath: path.join(root, '.doktimoi', 'write.lock') });
  let done = false;
  const search = project.search(['FIRST_BUSY_TERM']).then(result => { done = true; return result; });
  await new Promise(resolve => setTimeout(resolve, 2000));
  assert.equal(done, false);
  await release();
  assert.equal((await search).payload.results.length, 1);
});

test('concurrent queries share one sync, and answer from the index while a long sync runs', async t => {
  const { root, project } = await folder(t, { 'a.md': '# A\n\nSHARED_TERM a.', 'b.md': '# B\n\nSHARED_TERM b.', 'c.md': '# C\n\nSHARED_TERM c.' });
  const first = await Promise.all([1, 2, 3].map(() => project.search(['SHARED_TERM'])));
  // Separate syncs would leave the later queries with nothing changed.
  assert.deepEqual(first.map(result => result.metrics.changed), [3, 3, 3]);
  const readFile = fs.readFile;
  t.after(() => { fs.readFile = readFile; });
  fs.readFile = async (file, ...rest) => {
    if (String(file).endsWith('slow.md')) await new Promise(resolve => setTimeout(resolve, 3000));
    return readFile(file, ...rest);
  };
  await fs.writeFile(path.join(root, 'slow.md'), '# Slow\n\nSHARED_TERM slow.');
  const slow = project.search(['SHARED_TERM'], { limit: 10 });
  await new Promise(resolve => setTimeout(resolve, 100));
  const started = Date.now();
  const quick = await project.search(['SHARED_TERM'], { limit: 10 });
  assert.ok(Date.now() - started < 2500, `answered in ${Date.now() - started} ms`);
  assert.match(render(quick.payload), UPDATING);
  assert.equal(quick.payload.results.length, 3);
  const synced = await slow;
  assert.equal(synced.payload.results.length, 4);
  assert.equal(synced.payload.note, undefined);
});

test('with a watcher, a query during a long sync answers soon, and one after a later change does not reuse that sync', { timeout: 20000 }, async t => {
  // Observe the same OS watcher's event as the project. A second watcher may
  // receive a separately coalesced notification under load, especially on macOS.
  let observedName, observed;
  const watch = fsSync.watch;
  fsSync.watch = (...args) => {
    const watcher = watch(...args);
    watcher.on('change', (_event, name) => { if (name === observedName) observed.resolve(); });
    return watcher;
  };
  syncBuiltinESMExports();
  let state;
  try { state = await folder(t, { 'a.md': '# A\n\nWATCH_TERM a.' }, { watch: true }); }
  finally { fsSync.watch = watch; syncBuiltinESMExports(); }
  const { root, project } = state;
  await project.search(['WATCH_TERM']);
  async function writeAndObserve(name, text) {
    observedName = name;
    observed = Promise.withResolvers();
    await fs.writeFile(path.join(root, name), text);
    await observed.promise;
  }
  const readFile = fs.readFile;
  let reading, release;
  t.after(() => { release?.resolve(); fs.readFile = readFile; });
  fs.readFile = async (file, ...rest) => {
    if (String(file).endsWith('slow.md')) {
      reading.resolve();
      await release.promise;
    }
    return readFile(file, ...rest);
  };
  async function pauseDuringScan(text) {
    reading = Promise.withResolvers(); release = Promise.withResolvers();
    await writeAndObserve('slow.md', text);
    const scan = project.search(['WATCH_TERM']);
    await reading.promise;
    return { scan };
  }
  const { scan: slow } = await pauseDuringScan('# Slow\n\nWATCH_TERM slow.');
  const started = Date.now();
  assert.match(render((await project.search(['WATCH_TERM'])).payload), UPDATING);
  assert.ok(Date.now() - started < 2500, `answered in ${Date.now() - started} ms`);
  release.resolve();
  await slow;

  const { scan: short } = await pauseDuringScan('# Slow\n\nWATCH_TERM slow again.');
  const joined = project.search(['LATER_TERM']);
  await writeAndObserve('new.md', '# New\n\nLATER_TERM here.');
  const later = project.search(['LATER_TERM']);
  release.resolve();
  const shared = (await joined).payload;
  if (!shared.results.length) assert.match(render(shared), UPDATING);
  const current = (await later).payload;
  if (!UPDATING.test(render(current))) assert.deepEqual(current.results.map(r => r.source), ['new.md']);
  await short;
});

test('read of a source created after the last sync syncs and returns it, even without its file event', async t => {
  const root = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-incr-')));
  await fs.writeFile(path.join(root, 'a.md'), '# A\n\nExisting.');
  const project = await openProject(root, { watch: true });
  t.after(async () => { await project.close(); await fs.rm(root, { recursive: true, force: true }); });
  await project.search(['Existing']);
  // Let the events of the folder's own writes pass, then a search without changes must skip the sync.
  await new Promise(resolve => setTimeout(resolve, 300));
  await project.search(['Existing']);
  assert.equal((await project.search(['Existing'])).metrics.updateMs, 0);
  // Written synchronously and read in the same tick, so the watcher has not reported the file yet.
  writeFileSync(path.join(root, 'new.md'), '# New\n\nJUST_CREATED text.');
  assert.match((await project.read('new.md:1-3')).text, /JUST_CREATED/);
  await assert.rejects(project.read('missing.md:1-3'), /Not an indexed source: missing.md/);
});

test('old converters rebuild, missing records regenerate and altered records fail verification', async t => {
  const { root, project } = await folder(t, { 'orders.csv': 'Order,Amount\n001,17\n', '.doktimoiignore': 'ignored.bin\n' });
  await project.sync();
  const index = database(t, root);
  const read = () => JSON.parse(index.manifest());
  const before = read();
  assert.equal(JSON.parse(before.converter).version, 45);
  const previous = { ...JSON.parse(before.converter), version: 27 };
  // Written as another process writes it, so the project sees a new revision.
  index.update({ manifest: JSON.stringify({ ...before, converter: JSON.stringify(previous) }) });
  assert.equal((await project.sync()).changed, 1);
  const { recordsHash } = read().files['orders.csv'];
  const data = index.record(recordsHash).toString('utf8');
  assert.equal(JSON.parse(data).records[0].fields[0].value, '001');
  index.update({ records: { remove: [recordsHash] } });
  assert.equal((await project.sync()).changed, 1);
  assert.equal(index.record(recordsHash).toString('utf8'), data);
  index.update({ records: { put: new Map([[recordsHash, Buffer.from(`${data} `)]]) } });
  await assert.rejects(project.sync({ verify: true }), /records.*modified/);
  await fs.unlink(path.join(root, 'orders.csv'));
  await project.sync();
  assert.deepEqual([...index.recordHashes()], []);
  assert.equal(await fs.readFile(path.join(root, '.doktimoiignore'), 'utf8'), 'ignored.bin\n');
});

test('incomplete source outcomes persist independently of chunk updates and clear after repair', async t => {
  const { root, project } = await folder(t, { 'ok.txt': 'Safe published clause', 'other/record.json': '{"id":"OldMarker"}' });
  assert.equal((await project.search(['OldMarker'])).payload.results.length, 1);
  await writeFiles(root, { 'other/record.json': '{', 'other/raw.bin': 'opaque' });
  const missing = (await project.search(['OldMarker'])).payload;
  assert.deepEqual(missing.results, []);
  assert.match(missing.note, /failed other\/record.json/);
  assert.equal((await project.search(['published'], { paths: ['ok.txt'] })).payload.note, undefined);
  await assert.rejects(project.refresh({ explicit: true }), /other\/record.json/);
  await assert.rejects(project.read('other/record.json'), /failed/);
  await writeFiles(root, { 'other/record.json': '{"id":"RestoredMarker"}' });
  assert.equal((await project.search(['RestoredMarker'])).payload.results.length, 1);
  await assert.rejects(project.sync({ verify: true, strict: true }), /unsupported other\/raw.bin/);
  await project.sync({ verify: true, strict: true, paths: ['ok.txt'] });
  await fs.unlink(path.join(root, 'other/raw.bin'));
  assert.equal((await project.sync()).changed, 0);
  assert.deepEqual(JSON.parse(tables(root).manifest).unsupported, []);
});

test('a later question cannot publish an earlier comparison after a losing file changes or membership changes', async t => {
  const { root, project } = await folder(t, { 'parts/a.txt': 'Count: 3', 'parts/b.txt': 'Count: 7', 'guide.txt': 'Read this note.' });
  await project.sync();
  const readFile = fs.readFile;
  t.after(() => { fs.readFile = readFile; });
  let change;
  // Inject the change after the first comparison verified its files and the
  // second question starts reading its independent, known source.
  fs.readFile = async (file, ...args) => {
    if (file === path.join(root, 'guide.txt') && change) {
      const apply = change;
      change = null;
      await apply();
    }
    return readFile(file, ...args);
  };
  const request = { v: 1, questions: [
    { ask: 'Largest count?', compare: { in: { paths: ['parts'] }, field: 'Count', op: 'max' } },
    { ask: 'Known note?', refs: ['guide.txt'] },
  ] };
  for (const [apply, value] of [
    [() => fs.writeFile(path.join(root, 'parts/a.txt'), 'Count: 8'), 'max 8'],
    [() => fs.writeFile(path.join(root, 'parts/c.txt'), 'Count: 9'), 'max 9'],
    [() => fs.unlink(path.join(root, 'parts/c.txt')), 'max 8'],
  ]) {
    change = apply;
    const { questions } = await project.retrieve(request);
    assert.equal(change, null, 'change occurred during the request');
    assert.equal(questions[0].status, 'complete');
    assert.ok(questions[0].value.startsWith(value), questions[0].value);
  }
});

test('a comparison under an outstanding writer returns partial when an old losing revision disappears', async t => {
  const { root, project } = await folder(t, { 'a.txt': 'Count: 3', 'b.txt': 'Count: 7' });
  await project.sync();
  const release = await lockfile.lock(root, { realpath: false, lockfilePath: path.join(root, '.doktimoi', 'write.lock') });
  try {
    await fs.unlink(path.join(root, 'a.txt'));
    const { questions: [q] } = await project.retrieve({ v: 1, questions: [
      { ask: 'Largest count?', compare: { in: { formats: ['txt'] }, field: 'Count', op: 'max' } },
    ] });
    assert.equal(q.status, 'partial');
    assert.equal(q.reason, 'stale_inventory');
  } finally { await release(); }
});

test('a source that cannot be read is a failed source until it can be, and the others stay searchable', async t => {
  const { root, project } = await folder(t, { 'a.md': '# A\n\nALPHA_TERM here.', 'b.md': '# B\n\nBETA_TERM here.', 'z.csv': 'Order,Amount\n001,17\n' });
  await project.sync();
  await writeFiles(root, { 'b.md': '# B\n\nBETA_TERM was changed.', 'c.md': '# C\n\nGAMMA_TERM is new.' });
  const read = fs.readFile, locked = ['b.md', 'c.md'].map(name => path.join(root, name)), tried = [];
  try {
    // Stands in for a program that holds the files open, which only Windows can refuse.
    fs.readFile = async (file, ...args) => {
      if (!locked.includes(file)) return read(file, ...args);
      tried.push(path.basename(file));
      throw Object.assign(new Error('resource busy or locked'), { code: 'EBUSY' });
    };
    const first = await project.search(['ALPHA_TERM']);
    assert.match(render(first.payload), /ALPHA_TERM here\.[^]*Incomplete coverage: failed b\.md \(\+1 other sources\)/);
    assert.equal(first.metrics.changed, 2);
    assert.equal((await project.search(['ALPHA_TERM'])).metrics.changed, 0);
    assert.deepEqual(tried, ['b.md', 'c.md', 'b.md', 'c.md']);
    // A record question reads all sources in its scope, the unreadable ones as well.
    const compared = await project.retrieve({ v: 1, questions: [{ ask: 'most', compare: { op: 'max', in: { paths: ['b.md', 'z.csv'] }, field: 'Amount' } }] });
    assert.match(JSON.stringify(compared.questions), /failed b\.md/);
    await assert.rejects(project.read('c.md'), /^Error: c\.md: failed: Could not be read \(EBUSY\)/);
  } finally { fs.readFile = read; }
  assert.match(render((await project.search(['GAMMA_TERM'])).payload), /GAMMA_TERM is new\.$/);
  assert.match(render((await project.search(['BETA_TERM'])).payload), /BETA_TERM was changed\.$/);
});

test('an unchanged source that cannot be read any more leaves the others searchable', async t => {
  const { root, project } = await folder(t, { 'a.md': '# A\n\nALPHA_TERM in shared words.', 'b.md': '# B\n\nBETA_TERM in shared words.' }, { watch: true });
  await project.sync();
  const read = fs.readFile;
  try {
    fs.readFile = async (file, ...args) => {
      if (file === path.join(root, 'b.md')) throw Object.assign(new Error('resource busy or locked'), { code: 'EBUSY' });
      return read(file, ...args);
    };
    // Showing the whole folder gives up on such a source, and the search after it must know of it.
    assert.equal(await project.wholeFolder({ budget: 1500 }), null);
    assert.match(render((await project.search(['shared words'])).payload), /ALPHA_TERM[^]*Incomplete coverage: failed b\.md/);
  } finally { fs.readFile = read; }
  // Freeing a file is no change of it, so a watching project tries it again only with its next sync.
  await project.sync();
  assert.match(render((await project.search(['BETA_TERM'])).payload), /BETA_TERM in shared words\.$/);
  const batch = { v: 1, questions: [{ ask: 'shared words', queries: ['shared words'] }] };
  try {
    fs.readFile = async (file, ...args) => {
      if (file === path.join(root, 'b.md')) throw Object.assign(new Error('operation not permitted'), { code: 'EPERM' });
      return read(file, ...args);
    };
    const { evidence } = await project.retrieve(batch);
    assert.ok(evidence.length && evidence.every(item => item.ref.startsWith('a.md:')), JSON.stringify(evidence));
  } finally { fs.readFile = read; }
});
