import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { deflateRawSync } from 'node:zlib';
import { openProject } from '../plugin/skills/doktimoi/scripts/doktimoi.mjs';
import { fold, keyFunction, normalizeText } from '../plugin/skills/doktimoi/scripts/stem.mjs';
import { buildFTS5Query, buildNormalizedQuery, termMatch, hasLegacyFiles, indexFormat, openDatabase, openIndex, openIndexReplacingLegacy } from '../plugin/skills/doktimoi/scripts/store.mjs';

const sha256 = value => createHash('sha256').update(value).digest('hex');

/**
 * Creates an empty folder, removed after the test once everything passed to `track` is closed
 * (Windows cannot delete an open database).
 */
async function temp(t, prefix) {
  const dir = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), prefix)));
  const open = [];
  t.after(async () => {
    for (const item of open.reverse()) await item.close();
    await fs.rm(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
  });
  return { dir, track: item => { open.push(item); return item; } };
}

/** Opens a new index in a temporary folder; closed after the test. */
async function newIndex(t) {
  const { dir, track } = await temp(t, 'doktimoi-store-');
  return track(openIndex(path.join(dir, 'index.sqlite')));
}

const ids = rows => rows.map(row => row.id);

test('a new index has its schema, a contentless full-text table, its format marks and WAL', async t => {
  const { dir, track } = await temp(t, 'doktimoi-store-');
  const file = path.join(dir, 'index.sqlite');
  const index = track(openIndex(file));
  const tables = index.db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all().map(row => row.name);
  // No chunks_fts_content table: the full-text index holds terms and positions, not the text.
  assert.deepEqual(tables, ['chunk_norm', 'chunks', 'chunks_fts', 'chunks_fts_config', 'chunks_fts_data', 'chunks_fts_docsize', 'chunks_fts_idx',
    'chunks_norm', 'chunks_norm_config', 'chunks_norm_data', 'chunks_norm_docsize', 'chunks_norm_idx', 'meta', 'ocr', 'passages', 'passages_fts',
    'passages_fts_config', 'passages_fts_data', 'passages_fts_docsize', 'passages_fts_idx', 'pieces_fts', 'pieces_fts_config', 'pieces_fts_data',
    'pieces_fts_docsize', 'pieces_fts_idx', 'pieces_list', 'records', 'vectors']);
  assert.match(index.db.prepare("SELECT sql FROM sqlite_master WHERE name = 'chunks_norm'").get().sql, /content='', contentless_delete=1/);
  assert.match(index.db.prepare("SELECT sql FROM sqlite_master WHERE name = 'chunks_fts'").get().sql, /tokenize='porter unicode61', content='', contentless_delete=1/);
  assert.equal(index.db.prepare('PRAGMA application_id').get().application_id, 0x646b7469);
  assert.equal(index.db.prepare('PRAGMA user_version').get().user_version, 1);
  assert.equal(index.db.prepare('PRAGMA journal_mode').get().journal_mode, 'wal');
  assert.deepEqual(indexFormat(index.db), { kind: 'doktimoi' });
  assert.deepEqual([index.manifest(), index.revision(), index.updated(), index.semantic()], [undefined, 0, undefined, false]);
  index.close();

  for (const options of [{}, { create: false }, { readOnly: true }]) {
    const reopened = track(openIndex(file, options));
    assert.ok(reopened, JSON.stringify(options));
    reopened.close();
  }
  // A blank file is a new index only when the caller may create one.
  const blank = path.join(dir, 'blank.sqlite');
  await fs.writeFile(blank, '');
  assert.equal(openIndex(blank, { create: false }), null);
  assert.equal(openIndex(blank, { readOnly: true }), null);
  // An index from a later doktimoi is refused rather than misread.
  const db = openDatabase(file);
  db.exec('PRAGMA user_version = 2');
  db.close();
  assert.throws(() => openIndex(file), /Index format 2 is newer than this doktimoi supports/);
});

test('an earlier version\'s index is recognized, with or without semantic search, and not opened as this one', async t => {
  const { dir } = await temp(t, 'doktimoi-store-');
  for (const [name, tables, semantic] of [['keyword', ['documents', 'content'], false], ['semantic', ['documents', 'vectors_vec'], true]]) {
    const file = path.join(dir, `${name}.sqlite`);
    const db = openDatabase(file);
    for (const table of tables) db.exec(`CREATE TABLE ${table} (x)`);
    assert.deepEqual(indexFormat(db), { kind: 'legacy', semantic });
    db.close();
    assert.equal(openIndex(file), null);
  }
});

test('an index that an earlier version wrote its own tables into after a downgrade is replaced, keeping semantic search on', async t => {
  const { dir } = await temp(t, 'doktimoi-store-');
  const cache = path.join(dir, '.doktimoi');
  await fs.mkdir(cache);
  const file = path.join(cache, 'index.sqlite');
  const index = openIndex(file);
  index.enableSemantic();
  index.update({ writes: [{ id: 'a', body: 'kept words' }], manifest: '{"version":2,"files":{}}' });
  // QMD adds its tables, with the chunk text in plain form, to whatever database it opens.
  index.db.exec("CREATE TABLE content (hash TEXT PRIMARY KEY, doc TEXT); CREATE TABLE documents (id INTEGER PRIMARY KEY); INSERT INTO content VALUES ('h', 'PodDisruptionBudget plain text')");
  assert.deepEqual(indexFormat(index.db), { kind: 'legacy', semantic: true });
  index.close();
  assert.equal(openIndex(file), null);
  await fs.writeFile(path.join(cache, 'manifest.json'), '{"version":2,"files":{}}');

  const replaced = await openIndexReplacingLegacy(cache);
  try {
    assert.deepEqual(indexFormat(replaced.db), { kind: 'doktimoi' });
    assert.equal(replaced.semantic(), true);
    assert.equal(replaced.db.prepare("SELECT COUNT(*) AS n FROM sqlite_master WHERE name IN ('content', 'documents')").get().n, 0);
    assert.deepEqual([replaced.manifest(), replaced.activeNames().size], [undefined, 0]);
  } finally { replaced.close(); }
  assert.equal((await fs.readFile(file)).includes('PodDisruptionBudget'), false);
});

test('queries translate to FTS5 as QMD built them: prefixes, phrases, unicode, flags, and operators as plain words', async t => {
  const cases = {
    'pod disruption': '"pod"* AND "disruption"*',
    '"update strategy" rollout': '"update strategy" AND "rollout"*',
    '"open phrase': '"open phrase"',
    '"Pod Disruption-Budget"': '"pod disruption budget"',
    'multi-agent DEC-0054': '"multi agent" AND "dec 0054"',
    'über-cool': '"über cool"',
    'tool sync -watch': '"tool"* AND "sync"* AND "watch"*',
    '--dry-run=client pods': '"dry run client" AND "pods"*',
    '-"update strategy" pods': '"update strategy" AND "pods"*',
    'x - y': '"x"* AND "y"*',
    'Käyttöönotto ÄÖÅ': '"käyttöönotto"* AND "äöå"*',
    '日本語 test': '"日 本 語" AND "test"*',
    'a日本b': '"a 日 本 b"',
    "don't snake_case": '"don\'t"* AND "snake_case"*',
    'cats AND dogs': '"cats"* AND "and"* AND "dogs"*',
    'NOT NEAR OR': '"not"* AND "near"* AND "or"*',
    'NEAR(a b)': '"near a" AND "b"*',
    'col:value': '"col value"',
    '(pods) ^start pod*': '"pods"* AND "start"* AND "pod"*',
    'C++ c#': '"c"* AND "c"*',
    '"" pods': '"pods"*',
  };
  for (const [query, expected] of Object.entries(cases)) assert.equal(buildFTS5Query(query), expected, query);
  for (const query of ['', '   ', '-', '*', '---', '"-"']) assert.equal(buildFTS5Query(query), null, JSON.stringify(query));

  const index = await newIndex(t);
  const chunks = {
    operators: '# Words\n\nUse NOT and NEAR or AND as plain words.',
    plain: '# Words\n\nUse plain words.',
    phrase: '# Rollout\n\nThe update strategy sets a rolling rollout.',
    reversed: '# Rollout\n\nA strategy for the update of a StatefulSet rolling.',
    compound: '# Agents\n\nA multi-agent setup; see DEC-0054 and col:value.',
    finnish: '# Käyttöönotto\n\nÄÖÅ merkit.',
    cjk: '# 日本語\n\n日本語のテキスト',
  };
  index.update({ writes: Object.entries(chunks).map(([id, body]) => ({ id, body })) });
  // Every translation is valid FTS5, also for input full of its syntax.
  for (const query of [...Object.keys(cases), 'a OR b', 'x NOT', '"unbalanced', 'a:b:c', '{a b}', 'pods)', 'AND', 'NEAR/2']) {
    assert.doesNotThrow(() => index.lexical(query, 10), query);
  }
  assert.deepEqual(ids(index.lexical('NOT NEAR', 10)), ['operators']);
  assert.deepEqual(ids(index.lexical('cats AND dogs', 10)), []);
  assert.deepEqual(ids(index.lexical('"update strategy"', 10)), ['phrase']);
  assert.deepEqual(ids(index.lexical('update strategy', 10)).sort(), ['phrase', 'reversed']);
  assert.deepEqual(ids(index.lexical('rolling -StatefulSet', 10)), ['reversed']);
  assert.deepEqual(ids(index.lexical('multi-agent DEC-0054', 10)), ['compound']);
  assert.deepEqual(ids(index.lexical('col:value', 10)), ['compound']);
  assert.deepEqual(ids(index.lexical('käyttöönotto äöå', 10)), ['finnish']);
  assert.deepEqual(ids(index.lexical('日本語', 10)), ['cjk']);
  assert.deepEqual(ids(index.lexical('roll', 10)).sort(), ['phrase', 'reversed'], 'a plain term matches as a prefix');
});

test('a question with decomposed letters finds composed and decomposed text alike', async t => {
  const index = await newIndex(t);
  const word = 'k\u00e4ryv\u00e4n';
  index.update({ writes: [{ id: 'composed', body: `# A\n\nHinta ${word} laatikon.` }, { id: 'decomposed', body: `# B\n\nHinta ${word} laatikon.`.normalize('NFD') }] });
  for (const query of [word, `"${word} laatikon"`]) {
    assert.deepEqual(ids(index.lexical(query, 10)).sort(), ['composed', 'decomposed'], query);
    assert.deepEqual(ids(index.lexical(query.normalize('NFD'), 10)), ids(index.lexical(query, 10)), query);
  }
  assert.equal(buildNormalizedQuery(word.normalize('NFD'), keyFunction('fi')), buildNormalizedQuery(word, keyFunction('fi')));
});

test('a sign without a letter or digit does not empty the search for the words beside it', async t => {
  const index = await newIndex(t);
  index.update({ writes: [{ id: 'a', body: '# Crates\n\nThe crate size is nine.' }] });
  for (const query of ['crate _ size', "crate ' size", 'crate "_" size', "crate '_' size"]) assert.deepEqual(ids(index.lexical(query, 10)), ['a'], query);
  assert.deepEqual([termMatch('_'), termMatch("'"), buildFTS5Query('_')], [null, null, null]);
  assert.equal(termMatch("'--dry'"), '"\' dry\'"', 'a term with a word stays as it was');
});

test('equal scores rank by chunk name in lexical search and by insertion order for any-term matches', async t => {
  const index = await newIndex(t);
  // Same text and title, file paths of the same length: the bm25 scores tie.
  index.update({ writes: ['c3', 'a1', 'b2'].map(id => ({ id, body: '# Same\n\nIdentical tie text.' })) });
  assert.deepEqual(ids(index.lexical('identical', 10)), ['a1', 'b2', 'c3']);
  assert.deepEqual(ids(index.anyTerm(['identical', 'missing'], 10)), ['c3', 'a1', 'b2']);
  assert.deepEqual(ids(index.lexical('identical', 2)), ['a1', 'b2']);
});

test('any-term matches keep an identifier whole: the phrase of its parts, not each part', async t => {
  const index = await newIndex(t);
  index.update({ writes: [{ id: 'seal', body: '# Kuitti\n\nSinetti 152511-080, ovi 4.' }, { id: 'row', body: '# Rivit\n\nRivi 080 ja 152511 erikseen.' }, { id: 'next', body: '# Kuitti\n\nSinetti 152511-0801.' }] });
  assert.deepEqual(ids(index.anyTerm(['152511-080', 'ovi'], 10)), ['seal']);
  assert.deepEqual(ids(index.anyTerm(['152511', '080'], 10)).sort(), ['next', 'row', 'seal'], 'separate words still match any chunk holding one');
});

test('term lookups for absence signals match as lexical search does and see only active chunks', async t => {
  const index = await newIndex(t);
  assert.deepEqual([termMatch('Updates'), termMatch('PIO-1384'), termMatch('日本'), termMatch('--')], ['"updates"*', '"pio 1384"', '"日 本"', null]);
  index.update({ writes: [{ id: 'a', body: '# A\n\nRolling updates of Pods.' }, { id: 'b', body: '# B\n\nKäsittely PIO-1384.' }] });
  assert.deepEqual(index.termChunks('update'), ['a'], 'a prefix of a stemmed word');
  assert.deepEqual(index.termChunks('kasittely'), ['b'], 'diacritics are folded');
  assert.deepEqual(index.termChunks('pio-1384'), ['b']);
  assert.deepEqual(index.termChunks('zebra'), []);
  assert.equal(index.chunkHasTerm('a', 'rolling'), true);
  assert.equal(index.chunkHasTerm('a', 'pio'), false);
  index.update({ obsolete: ['a'] });
  assert.deepEqual(index.termChunks('update'), []);
  assert.equal(index.chunkHasTerm('a', 'rolling'), false);
});

test('stem keys join inflected and graded forms of Finnish words and leave other languages to their stemmers', () => {
  const fi = keyFunction('fi');
  for (const forms of [['tarjous', 'tarjouksen', 'tarjouksia'], ['kauppa', 'kaupan', 'kauppojen'], ['päätös', 'päätöksen'],
    ['palkka', 'palkan', 'palkkaa'], ['lupa', 'luvan'], ['katu', 'kadun'], ['kunta', 'kunnan'], ['helsinki', 'helsingin']]) {
    assert.equal(new Set(forms.map(fi)).size, 1, forms.join(' '));
  }
  // -si nouns with -de- in their other cases, also at the end of a compound.
  for (const forms of [['vuosi', 'vuoden', 'vuodelta', 'vuotena', 'vuoteen', 'vuosina'],
    ['lomanmääräytymisvuosi', 'lomanmääräytymisvuoden'], ['vesi', 'veden', 'veteen', 'vesien'], ['käsi', 'käden', 'käteen'],
    ['reisi', 'reiden'], ['kuukausi', 'kuukauden']]) {
    assert.equal(new Set(forms.map(fi)).size, 1, forms.join(' '));
  }
  // The rule matches the -de-/-te- stem only, so words sharing the letters keep their own keys,
  // and type 27 words data/kotus/si-nouns.mjs leaves out (liesi, tosi, viisi) are not joined.
  for (const [a, b] of [['vuosi', 'vuoto'], ['vuoden', 'vuotaa'], ['vesi', 'veto'], ['veden', 'vetää'], ['vesi', 'vety'],
    ['reisi', 'reitti'], ['liesi', 'liete'], ['tosi', 'todeta'], ['viisi', 'viite'], ['lasi', 'lato'], ['media', 'messu']]) {
    assert.notEqual(fi(a), fi(b), `${a} ${b}`);
  }
  assert.deepEqual([fold('kaupa'), fold('tarjouks'), fold('ab')], ['kaup', 'tarjous', 'ab']);
  assert.equal(keyFunction('sv')('tjänsterna'), keyFunction('sv')('tjänst'));
  assert.equal(keyFunction('de')('Häuser'), keyFunction('de')('Haus'.replace('a', 'ä') + 'er'));
  assert.equal(keyFunction('en'), undefined, 'porter already stems English in the main index');
  assert.equal(normalizeText('Kaupan 12 tarjoukset', 'fi'), 'kaup 12 tarjous');
  assert.equal(buildNormalizedQuery('kaupan "uudet tarjoukset" märälle-erälle 日本', fi), '"kaup"* AND "ude tarjous" AND "mär erä"');
  assert.equal(buildNormalizedQuery('日本', fi), null);
});

test('normalized search finds inflected words in chunks of a stemmed language, and absence lookups see them', async t => {
  const index = await newIndex(t);
  index.update({ writes: [
    { id: 'a', body: '# Hinnat\n\nKaupan tarjouksen voimassaolo päättyy.', lang: 'fi' },
    { id: 'b', body: '# Muuta\n\nTarjous ilman kauppaa.', lang: 'fi' },
    { id: 'c', body: '# Prices\n\nThe offer of the shop ends.', lang: '' },
  ] });
  assert.deepEqual(index.normLanguages(), ['fi']);
  assert.deepEqual(ids(index.lexical('tarjous kauppa', 10)), ['b'], 'prefixes miss consonant gradation in a');
  assert.deepEqual(ids(index.normalized('tarjous kauppa', 10)).sort(), ['a', 'b']);
  assert.deepEqual(ids(index.normalized('tarjous -voimassaolo', 10)), ['a']);
  assert.deepEqual(ids(index.normalized('offer shop', 10)), [], 'chunks without a key language are not in the normalized index');
  assert.deepEqual(ids(index.normalizedAnyTerm(['kaupan', 'voimassaoloaika'], 10)).sort(), ['a', 'b']);
  // A word that occurs only inflected is never reported absent.
  assert.deepEqual(index.termChunks('tarjouksia').sort(), ['a', 'b']);
  assert.equal(index.chunkHasTerm('b', 'kaupan'), true);
  assert.equal(index.chunkHasTerm('c', 'kaupan'), false);
  // Unchanged text with a new key language is written again; obsolete chunks leave the normalized index.
  index.update({ writes: [{ id: 'b', body: '# Muuta\n\nTarjous ilman kauppaa.', lang: '' }], obsolete: ['a'] });
  assert.deepEqual(ids(index.normalized('tarjous kauppa', 10)), []);
  assert.deepEqual(index.normLanguages(), []);
});

test('a few chunks in another language do not turn on normalized search, and an index without its tables gains them', async t => {
  const { dir, track } = await temp(t, 'doktimoi-store-');
  const file = path.join(dir, 'index.sqlite');
  const index = track(openIndex(file));
  const writes = Array.from({ length: 30 }, (_, i) => ({ id: `e${i}`, body: `# E\n\nEnglish text ${i}.`, lang: '' }));
  index.update({ writes: [...writes, { id: 'f', body: '# F\n\nKaupan tarjous.', lang: 'fi' }] });
  assert.deepEqual(index.normLanguages(), [], 'one Finnish chunk in 31 is below the share');
  assert.deepEqual(index.normLanguages(0), ['fi']);
  assert.deepEqual(index.termChunks('kauppa'), ['f'], 'absence lookups use every language');
  // An index written before the normalized tables existed opens with them, empty until the next writes.
  index.db.exec('DROP TABLE chunks_norm; DROP TABLE chunk_norm');
  index.close();
  const reopened = track(openIndex(file));
  assert.deepEqual(reopened.normLanguages(0), []);
  reopened.update({ writes: [{ id: 'f', body: '# F\n\nKaupan tarjous.', lang: 'fi' }] });
  assert.deepEqual(reopened.normLanguages(0), ['fi']);
  reopened.close();
  // A read-only open of an index without the tables searches lexically only.
  const old = openDatabase(file);
  old.exec('DROP TABLE chunks_norm; DROP TABLE chunk_norm');
  old.close();
  const readOnly = track(openIndex(file, { readOnly: true }));
  assert.deepEqual([readOnly.normLanguages(0), readOnly.normalized('kauppa', 5), readOnly.termChunks('kauppa')], [[], [], []]);
});

test('an update indexes new text, skips unchanged text, replaces changed text and deactivates obsolete chunks, all or nothing', async t => {
  const index = await newIndex(t);
  const rows = () => Object.fromEntries(index.db.prepare('SELECT name, id, active FROM chunks ORDER BY name').all().map(row => [row.name, [row.id, row.active]]));
  const ftsRows = () => index.db.prepare('SELECT COUNT(*) AS n FROM chunks_fts').get().n;
  const record = Buffer.from(JSON.stringify({ records: [{ kind: 'row', text: 'Limit 3' }] }));
  const recordHash = sha256(record);

  const before = Date.now();
  assert.equal(index.update({ writes: [{ id: 'a', body: '# A\n\nalpha words' }, { id: 'b', body: '# B\n\nbeta words' }], expected: 2,
    manifest: '{"files":1}', records: { put: new Map([[recordHash, record]]) } }), 1);
  assert.deepEqual([...index.activeNames()].sort(), ['a', 'b']);
  assert.equal(index.body('a'), '# A\n\nalpha words');
  assert.deepEqual(index.bodies(['a', 'b', 'missing']), new Map([['a', '# A\n\nalpha words'], ['b', '# B\n\nbeta words']]));
  assert.deepEqual(ids(index.lexical('alpha', 10)), ['a']);
  assert.deepEqual(index.snapshot(), { manifest: '{"files":1}', revision: 1 });
  assert.ok(index.updated() >= before && index.updated() <= Date.now());
  assert.deepEqual(index.record(recordHash), record);
  const first = rows();

  // Unchanged text keeps its row; changed text keeps the chunk's row and is indexed anew.
  index.update({ writes: [{ id: 'a', body: '# A\n\nalpha words' }, { id: 'b', body: '# B\n\ngamma words' }], expected: 2, manifest: '{"files":2}' });
  assert.deepEqual(rows(), first);
  assert.deepEqual(ids(index.lexical('beta', 10)), []);
  assert.deepEqual(ids(index.lexical('gamma', 10)), ['b']);
  assert.equal(ftsRows(), 2);

  index.update({ obsolete: ['a'], expected: 1, manifest: '{"files":3}', records: { remove: [recordHash] } });
  assert.deepEqual([...index.activeNames()], ['b']);
  assert.equal(index.body('a'), undefined);
  assert.deepEqual(ids(index.lexical('alpha', 10)), []);
  assert.equal(ftsRows(), 1);
  assert.equal(index.record(recordHash), undefined);
  assert.equal(index.revision(), 3);

  // A chunk that returns gets its old row back, as QMD kept it.
  index.update({ writes: [{ id: 'a', body: '# A\n\nalpha words' }], expected: 2 });
  assert.deepEqual(rows(), first);
  assert.deepEqual(ids(index.lexical('alpha', 10)), ['a']);
  assert.equal(index.revision(), 3, 'only a manifest write counts as a revision');

  // An update that would leave the wrong number of chunks changes nothing.
  index.update({ records: { put: new Map([[recordHash, record]]) } });
  const snapshot = { rows: rows(), fts: ftsRows(), revision: index.revision(), manifest: index.manifest() };
  assert.throws(() => index.update({ writes: [{ id: 'c', body: 'delta words' }], obsolete: ['b'], expected: 5, manifest: '{"files":9}', records: { remove: [recordHash] } }),
    /Index update left 2 active chunks instead of 5/);
  assert.deepEqual({ rows: rows(), fts: ftsRows(), revision: index.revision(), manifest: index.manifest() }, snapshot);
  assert.deepEqual(ids(index.lexical('delta', 10)), []);
  assert.deepEqual(ids(index.lexical('gamma', 10)), ['b']);
  assert.deepEqual(index.record(recordHash), record);

  // Lone surrogates are indexed as the UTF-8 chunk files of earlier versions read back.
  index.update({ writes: [{ id: 'd', body: 'broken \ud800 text' }] });
  assert.equal(index.body('d'), 'broken � text');
});

test('replacing an earlier version\'s index keeps semantic search on and removes its files', async t => {
  const cache = path.join((await temp(t, 'doktimoi-store-')).dir, '.doktimoi');
  await fs.mkdir(cache);
  const db = openDatabase(path.join(cache, 'index.sqlite'));
  db.exec('CREATE TABLE documents (x); CREATE TABLE vectors_vec (x)');
  db.close();
  const image = 'a'.repeat(64);
  const files = {
    [`chunks/${'b'.repeat(32)}.md`]: 'PodDisruptionBudget chunk copy',
    [`records/${'c'.repeat(64)}.json`]: '{"records":[]}',
    [`ocr/${image}-eng.json`]: JSON.stringify({ version: 3, text: 'read by the text recognition of that time' }),
    'manifest.json': '{"version":2,"files":{}}',
    dirty: 'updating\n',
    [`visuals/${image}.png`]: 'image bytes',
  };
  for (const [name, text] of Object.entries(files)) {
    await fs.mkdir(path.dirname(path.join(cache, name)), { recursive: true });
    await fs.writeFile(path.join(cache, name), text);
  }
  assert.equal(await hasLegacyFiles(cache), true);

  const index = await openIndexReplacingLegacy(cache);
  try {
    assert.deepEqual(indexFormat(index.db), { kind: 'doktimoi' });
    assert.equal(index.semantic(), true);
    // Pictures are read again: what an earlier text recognition saw is not carried over.
    assert.deepEqual(index.ocrKeys(), []);
    assert.equal(index.manifest(), undefined);
    assert.deepEqual((await fs.readdir(cache)).sort(), ['index.sqlite', 'index.sqlite-shm', 'index.sqlite-wal', 'visuals']);
    assert.equal(await hasLegacyFiles(cache), false);
  } finally { index.close(); }

  // A keyword-only folder stays keyword-only.
  await fs.rm(cache, { recursive: true });
  await fs.mkdir(cache);
  const keyword = openDatabase(path.join(cache, 'index.sqlite'));
  keyword.exec('CREATE TABLE documents (x)');
  keyword.close();
  await fs.writeFile(path.join(cache, 'manifest.json'), '{"version":2,"files":{}}');
  const replaced = await openIndexReplacingLegacy(cache);
  try { assert.equal(replaced.semantic(), false); } finally { replaced.close(); }
});

test('stored text never appears verbatim in the index file, also where deflate leaves it uncompressed', async t => {
  const { dir, track } = await temp(t, 'doktimoi-store-');
  const file = path.join(dir, 'index.sqlite');
  const samples = ['Käyttöönotto äöå ÄÖÅ', 'ñandú über straße ÆØÅ æøå ÄÖÜ äöü', '漢字仮名交じり文は日本語の表記法です。', 'Отключение узла приводит к выселению подов'];
  // Deflate keeps these short texts as they are, in a stored block.
  assert.ok(samples.slice(0, 3).every(text => deflateRawSync(Buffer.from(text)).includes(Buffer.from(text))));
  const index = track(openIndex(file));
  const record = Buffer.from(samples[1]);
  index.update({ writes: samples.map((body, i) => ({ id: `c${i}`, body })), manifest: JSON.stringify({ samples }), records: { put: new Map([[sha256(record), record]]) } });
  index.putOcr([['d'.repeat(64) + '-eng', JSON.stringify({ version: 3, text: samples[2] })]]);
  assert.deepEqual(samples.map((_, i) => index.body(`c${i}`)), samples);
  assert.deepEqual(index.record(sha256(record)), record);
  assert.equal(JSON.parse(index.ocr('d'.repeat(64) + '-eng')).text, samples[2]);
  assert.deepEqual(JSON.parse(index.manifest()).samples, samples);
  for (const state of ['open', 'closed']) {
    if (state === 'closed') index.close();
    for (const name of await fs.readdir(dir)) {
      const bytes = await fs.readFile(path.join(dir, name));
      for (const text of samples) assert.equal(bytes.includes(Buffer.from(text)), false, `${state}: ${name} holds ${text}`);
    }
  }
});

/** Lists every file under `dir`, relative to it, with forward slashes. */
async function listTree(dir) {
  const entries = await fs.readdir(dir, { recursive: true, withFileTypes: true });
  return entries.filter(entry => entry.isFile()).map(entry => path.relative(dir, path.join(entry.parentPath, entry.name)).split(path.sep).join('/')).sort();
}

test('chunk text, records and OCR results leave no text copies for grep or file listings to find', async t => {
  const { dir: root, track } = await temp(t, 'doktimoi-grep-');
  await fs.writeFile(path.join(root, 'guide.md'), '# Disruptions\n\nA PodDisruptionBudget limits voluntary disruptions of a replicated application.');
  await fs.writeFile(path.join(root, 'limits.csv'), 'Kind,MaxUnavailable\nPodDisruptionBudget,1\n');
  const project = track(await openProject(root));
  await project.sync();
  assert.equal((await project.search(['PodDisruptionBudget'], { limit: 2 })).payload.results.length, 2);

  const cache = path.join(root, '.doktimoi');
  const unseen = ['PodDisruptionBudget', 'limits voluntary disruptions', 'MaxUnavailable'];
  /** Checks that no index file holds the source text as written, which a case-sensitive grep would find. */
  async function assertNoCopies(state) {
    const names = await listTree(cache);
    assert.ok(names.every(name => /^(?:index\.sqlite(?:-wal|-shm)?|small-v1)$/.test(name)), `${state}: ${names.join(', ')}`);
    assert.equal((await fs.stat(path.join(cache, 'small-v1'))).size, 0);
    for (const name of names) {
      const bytes = await fs.readFile(path.join(cache, name));
      for (const text of unseen) assert.equal(bytes.includes(text), false, `${state}: ${name} holds ${text}`);
    }
  }
  // While the project is open the latest pages sit in the write-ahead log; after closing, in the database.
  await assertNoCopies('open');
  await project.close();
  await assertNoCopies('closed');
  for (const name of ['guide.md', 'limits.csv']) assert.ok((await fs.readFile(path.join(root, name))).includes('PodDisruptionBudget'));
});
