import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { decide } from '../plugin/hooks/pretooluse.mjs';
import { execute, openProject, render } from '../plugin/skills/doktimoi/scripts/doktimoi.mjs';
import { openIndex } from '../plugin/skills/doktimoi/scripts/store.mjs';
import { remember } from '../plugin/skills/doktimoi/scripts/unread.mjs';
import { createEngine, fingerprint, installCommand, installed, piecesOf } from '../plugin/skills/doktimoi/semantic/index.mjs';

const cli = fileURLToPath(new URL('../plugin/skills/doktimoi/scripts/doktimoi.mjs', import.meta.url));
const run = args => spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8', env: { ...process.env, DOKTIMOI_NO_SERVER: '1' }, timeout: 120000, windowsHide: true });
const AUTO_FALLBACK = /these match some terms or the meaning of the first query/;
const MISSING = 'Semantic search needs its optional package, which is not installed';

// Each word adds to its topic's dimension. "chase" counts as engines, so that keyword and vector ranks disagree for it.
const TOPICS = {
  kitty: 0, kitten: 0, kittens: 0, felines: 0, purr: 0,
  puppies: 1, canines: 1, bark: 1,
  engines: 2, pistons: 2, crankshaft: 2, chase: 2,
  parrot: 3, parrots: 3, squawk: 3,
  trout: 4, salmon: 4,
};

/** A deterministic stand-in for the embedding model, with the interface the semantic engine calls. */
function standIn() {
  let loaded = false, broken;
  const vector = text => {
    const values = new Float32Array(6);
    for (const word of text.toLowerCase().match(/\p{L}+/gu) ?? []) if (word in TOPICS) values[TOPICS[word]] += 1;
    values[5] = 0.01;
    return values;
  };
  return {
    model: 'stand-in-embedder', texts: 0, last: [],
    /** Makes every later call fail, or work again without a message. */
    fail(message) { broken = message; },
    async embed(text) { return (await this.embedBatch([text]))[0]; },
    async embedBatch(texts) { if (broken) throw new Error(broken); loaded = true; this.texts += texts.length; this.last = texts; return texts.map(vector); },
    loaded: () => loaded,
    async close() { loaded = false; },
  };
}

/** Creates a folder of three topics and opens it; closed and removed after the test. */
async function folder(t, options) {
  const root = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-semantic-')));
  await fs.writeFile(path.join(root, 'cats.md'), '# Felines\n\nKittens purr and chase string.');
  await fs.writeFile(path.join(root, 'dogs.md'), '# Canines\n\nPuppies bark at the mail carrier.');
  await fs.writeFile(path.join(root, 'cars.md'), '# Engines\n\nPistons turn the crankshaft.');
  const project = await openProject(root, options);
  t.after(async () => { await project.close(); await fs.rm(root, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }); });
  return { root, project };
}

const sources = result => result.payload.results.map(item => item.source);
const semanticLine = root => run(['status', root]).stdout.split('\n').find(line => line.startsWith('Semantic search:'));

test('text is embedded in pieces of whole lines of about 600 characters', () => {
  const words = count => Array.from({ length: count }, (_, i) => `word${i}`).join(' ');
  const ranges = text => piecesOf(text).map(({ from, to }) => [from, to]);
  assert.deepEqual(piecesOf('Ferries run daily.\n\nBikes are free.'), [{ from: 0, to: 2, text: 'Ferries run daily.\n\nBikes are free.' }]);
  // A piece ends at the last blank line of its second half, and never starts or ends with a blank line.
  assert.deepEqual(ranges(['', words(50), '', words(20), words(20), '', '', words(30)].join('\n')), [[1, 1], [3, 7]]);
  // Without a blank line there it ends at a line break.
  assert.deepEqual(ranges([words(50), words(50), words(50)].join('\n')), [[0, 0], [1, 1], [2, 2]]);
  // The parts of a line longer than a piece all name that line and lose no word.
  const long = piecesOf(`Start.\n\n${words(400)}`);
  assert.deepEqual(new Set(long.slice(1).map(({ from, to }) => `${from}-${to}`)), new Set(['2-2']));
  assert.equal(long.slice(1).map(piece => piece.text).join(''), words(400));
  assert.ok(long.every(piece => piece.text.length <= 601));
  // Text without spaces is cut anywhere, a picture stored in the document is left out, and a chunk without words has one empty piece.
  assert.deepEqual(piecesOf('漢'.repeat(1500)).map(piece => piece.text.length), [600, 600, 300]);
  assert.deepEqual(piecesOf(`![map](data:image/png;base64,${'iVBORw0K'.repeat(400)})`).map(piece => piece.text), ['![map](data:image/png;base64,)']);
  assert.deepEqual(piecesOf('\n\n'), [{ from: 0, to: 0, text: '' }]);
});

test('pieces are ranked by the direction of their vectors, equal ones in index order, and read again after a change', async () => {
  const index = { rows: [], version: () => index.rows, vectors: () => index.rows };
  const { nearest } = createEngine({ embedder: { model: 'stand-in-embedder', embed: async () => [2, 0] } });
  const near = async wanted => (await nearest(index, 'text', 2, wanted)).map(({ id, pos }) => `${id}:${pos}`);
  index.rows = [{ id: 'long', pos: 0, embedding: [3, 4] }, { id: 'short', pos: 0, embedding: [0.5, 0] }, { id: 'short', pos: 9, embedding: [1, 0] }];
  assert.deepEqual(await near(), ['short:0', 'short:9']);
  assert.deepEqual(await near(({ id }) => id === 'long'), ['long:0']);
  index.rows = index.rows.slice(0, 1);
  assert.deepEqual(await near(), ['long:0']);
});

test('a stand-in model embeds chunks, hybrid search fuses vector and keyword ranks, auto falls back to meaning, and changes are embedded', async t => {
  const embedder = standIn();
  const { root, project } = await folder(t, { embedder });
  await project.sync();
  await assert.rejects(project.search(['kitty'], { mode: 'hybrid' }), /Semantic index missing; run embed before hybrid search/);
  assert.equal(semanticLine(root), 'Semantic search: off (keyword only)');

  const { embeddings } = await project.embed();
  assert.deepEqual([embeddings.docsProcessed, embeddings.chunksEmbedded, embeddings.errors], [3, 3, 0]);
  assert.ok(embedder.last.includes('title: Felines | text: # Felines\n\nKittens purr and chase string.'), 'each piece with its headings');
  assert.equal(project.modelLoaded(), true);
  assert.match(semanticLine(root), /^Semantic search: on(?:;|$)/);

  // Reciprocal rank fusion: cats.md is first by keyword and second by meaning, so it passes
  // cars.md, first by meaning only; dogs.md is third by meaning.
  const hybrid = await project.search(['chase'], { mode: 'hybrid', limit: 3, budget: 4000 });
  assert.deepEqual(sources(hybrid), ['cats.md', 'cars.md', 'dogs.md']);
  assert.equal(hybrid.metrics.vector, true);
  const keyword = await project.search(['chase'], { mode: 'auto', limit: 3 });
  assert.deepEqual(sources(keyword), ['cats.md']);
  assert.equal(keyword.metrics.vector, false);
  const meaning = await project.search(['kitty'], { mode: 'auto', limit: 1 });
  assert.deepEqual(sources(meaning), ['cats.md']);
  assert.match(meaning.payload.note, AUTO_FALLBACK);

  // A new source is indexed by sync and waits for its vectors. An auto search answered by its
  // keywords leaves them pending; the next search that ranks by meaning embeds them first.
  await fs.writeFile(path.join(root, 'birds.md'), '# Birds\n\nParrots squawk at dawn.');
  await project.sync();
  assert.match(semanticLine(root), /^Semantic search: on, 1 chunks not embedded yet/);
  const texts = embedder.texts;
  assert.deepEqual(sources(await project.search(['squawking parrot'], { mode: 'auto', limit: 1 })), ['birds.md']);
  assert.equal(embedder.texts, texts);
  assert.deepEqual(sources(await project.search(['parrot'], { mode: 'hybrid', limit: 1 })), ['birds.md']);
  assert.ok(embedder.texts > texts);
  assert.match(semanticLine(root), /^Semantic search: on(?:;|$)/);

  // refresh embeds what sync left pending; vectors of unchanged texts are kept.
  await fs.writeFile(path.join(root, 'birds.md'), '# Birds\n\nParrots squawk at dusk.');
  const refreshed = await project.refresh();
  assert.deepEqual([refreshed.update.changed, refreshed.embeddings.docsProcessed, refreshed.embeddings.chunksEmbedded], [1, 1, 1]);

  await project.disableSemantic();
  assert.equal(semanticLine(root), 'Semantic search: off (keyword only)');
  await assert.rejects(project.search(['kitty'], { mode: 'hybrid' }), /Semantic index missing/);
  assert.deepEqual(sources(await project.search(['chase'])), ['cats.md']);
});

test('auto-mode meaning matches are labelled as possibly lacking the fact, beside the lexical absence signal', async t => {
  const { project } = await folder(t, { embedder: standIn() });
  await project.sync();
  await project.embed();
  const meaning = await project.search(['kitty'], { mode: 'auto', limit: 3, budget: 4000 });
  assert.equal(meaning.payload.results.length, 3);
  assert.match(render(meaning.payload), /\[No passage has every term of a query; these match some terms or the meaning of the first query\. All results match only by meaning and may lack the fact\. In no source as typed: kitty\.\]$/);
  // purr is a keyword of cats.md; the other two passages come from meaning alone.
  const mixed = await project.search(['kitty purr'], { mode: 'auto', limit: 3, budget: 4000 });
  // dogs.md and cars.md have the same stand-in vector, so their order is a tie.
  assert.deepEqual([sources(mixed)[0], sources(mixed).slice(1).sort()], ['cats.md', ['cars.md', 'dogs.md']]);
  assert.match(render(mixed.payload), /Results 2, 3 match only by meaning and may lack the fact\. In no source as typed: kitty\. Rare: purr \(1 source\)\.\]$/);
  // With semantic search on, a lexical miss suggests auto, not hybrid.
  assert.equal(render((await project.search(['zebra'])).payload), "No passage matches any query term.\n[No query term is in any passage: try other word forms, synonyms or the documents' language, or --mode auto. In no source as typed: zebra.]");
  assert.match(render((await project.search(['kitty purr'], { limit: 1 })).payload), /these match some terms\. Use fewer or rarer terms, or one --query per phrasing, or --mode auto\. /);
  assert.equal(render((await project.search(['kitty'], { mode: 'hybrid', limit: 1 })).payload).split('\n').at(-1), '[In no source as typed: kitty.]');
});

/** Runs a command on an open project as the command line and the server do; returns its output and notices. */
async function command(project, name, values, input) {
  return execute(project, { command: name, values, input: input ?? (name === 'batch' ? JSON.stringify({ v: 1, questions: values.ask.map(ask => ({ ask })) }) : undefined) });
}

test('a batch searches by words unless a mode asks for meaning, which then brings the nearest piece first', async t => {
  const embedder = standIn();
  const { root, project } = await folder(t, { embedder });
  // The piece about parrots stands deep in a passage that says nothing else of the kind.
  const filler = word => Array.from({ length: 12 }, (_, i) => `The ${word} paragraph ${i} is about nothing in particular and only fills the page.`).join(' ');
  await fs.writeFile(path.join(root, 'zoo.md'), `# Zoo\n\n${filler('first')}\n\nParrots wake up at dawn.\n\n${filler('last')}`);
  await project.sync();
  await project.embed();
  const texts = embedder.texts;
  const plain = await command(project, 'batch', { ask: ['chase string', 'squawk noise'] });
  assert.deepEqual(plain, await command(project, 'batch', { ask: ['chase string', 'squawk noise'], mode: 'lexical' }));
  assert.equal(embedder.texts, texts, 'words only');
  assert.doesNotMatch(plain.output, /Parrots/);

  // Auto leaves a question alone when a passage has all its words. With little room it shows the piece, not the start of its passage.
  const auto = await command(project, 'batch', { ask: ['chase string', 'squawk noise'], mode: 'auto', budget: '300' });
  assert.match(auto.output, /Q1 evidence E1[^]*cats\.md:[^]*chase string/);
  assert.match(auto.output, /zoo\.md:5-5\n[^]*Parrots wake up at dawn\./);
  assert.doesNotMatch(auto.output, /paragraph 3/);
  const { questions } = (await project.retrieve({ v: 1, questions: [{ ask: 'chase string' }, { ask: 'squawk noise' }] }, { mode: 'auto' })).metrics;
  assert.deepEqual(questions.map(question => question.vector), [false, true]);

  // Hybrid searches by meaning for every question: "chase" counts as engines there.
  const hybrid = await command(project, 'batch', { ask: ['chase'], mode: 'hybrid' });
  assert.match(hybrid.output, /cars\.md[^]*Pistons turn/);
  assert.match(hybrid.output, /cats\.md[^]*chase string/);
  // The scope holds for the search by meaning too.
  assert.doesNotMatch((await command(project, 'batch', { ask: ['chase'], mode: 'hybrid', path: ['cats.md'] })).output, /Pistons/);
  assert.deepEqual([auto.notices, hybrid.notices], [[], []]);
});

test('the nearest piece gets room before the words, as whole rows with their header, once where two files hold it, and is cut where it has none', async t => {
  const { root, project } = await folder(t, { embedder: standIn() });
  const lines = note => Array.from({ length: 31 }, (_, i) => i === 15 ? note : `Row ${i} of the page has the numbers ${i * 7919}, ${i * 104729} and ${i * 65537}.`);
  await fs.writeFile(path.join(root, 'birds.md'), `# Birds\n\n| Note |\n| --- |\n${lines('Parrots wake up at dawn.').map(line => `| ${line} |`).join('\n')}\n`);
  for (const name of ['river.md', 'copy.md']) await fs.writeFile(path.join(root, name), `# River\n\n${lines('Trout swim upstream.').join('\n')}\n`);
  await project.sync();
  await project.embed();
  const show = async (ask, budget) => (await command(project, 'batch', { ask: [ask], mode: 'hybrid', budget })).output;
  // The words of this question alone would fill the answer with other rows.
  const table = await show('squawk numbers of the page', '500');
  assert.match(table, /\n\| Note \|\n\| --- \|\n[^]*\n\| Parrots wake up at dawn\. \|\n/);
  const paragraph = await show('salmon', '500');
  assert.match(paragraph, /\nTrout swim upstream\.\n/);
  assert.doesNotMatch(table + paragraph, /^Row 29 of|^\| Row 19 of/m, 'only the lines of the piece');
  // Less near pieces follow where there is room.
  const roomy = await show('salmon', '4000');
  assert.equal(roomy.match(/Trout swim upstream/g).length, 1);
  assert.match(roomy, /\| Row 0 of/);
  // An answer without evidence would say that the documents hold nothing.
  assert.match(await show('salmon', '256'), /^Q1 partial output_cap [^]*\nRow 9 of the page/);
});

test('a search by meaning that is not ready costs a batch only that search, says so, and stops hybrid', async t => {
  const embedder = standIn();
  const { root, project } = await folder(t, { embedder });
  await project.sync();
  await assert.rejects(command(project, 'batch', { ask: ['kitty'], mode: 'hybrid' }), /Semantic index missing; run embed before hybrid search/);
  assert.deepEqual((await command(project, 'batch', { ask: ['kitty'], mode: 'auto' })).notices, []);
  await project.embed();

  // A few changed passages are embedded first; many would keep the agent waiting.
  await fs.writeFile(path.join(root, 'birds.md'), '# Birds\n\nParrots squawk at dawn.');
  const few = await command(project, 'batch', { ask: ['squawking kitty'], mode: 'auto' });
  assert.deepEqual(few.notices, []);
  assert.match(few.output, /birds\.md/);
  await Promise.all(Array.from({ length: 60 }, (_, i) => fs.writeFile(path.join(root, `new${i}.md`), `# New ${i}\n\nA bark number ${i}.`)));
  const many = await command(project, 'batch', { ask: ['puppies kitty'], mode: 'auto' });
  assert.deepEqual(many.notices, ['[60 changed passages are searched by their words only; run embed to add them to the search by meaning.]']);
  assert.match(many.output, /cats\.md|dogs\.md/);
  assert.equal((await project.search(['puppies kitty'], { mode: 'auto' })).payload.note, 'Vector fallback failed: 60 changed passages are not embedded yet; run embed.');
  // The vectors that an earlier version made of its own pieces do not stand in for them.
  const index = openIndex(path.join(root, '.doktimoi', 'index.sqlite'));
  try {
    const old = { seq: 0, pos: 9, total: 1, model: embedder.model, fingerprint: 'earlier', embedding: new Float32Array([1, 1, 0, 0, 0, 0]) };
    index.putVectors(index.pendingDocuments(embedder.model, fingerprint(embedder.model)).map(({ hash }) => ({ ...old, hash })));
  } finally { index.close(); }
  assert.deepEqual(await command(project, 'batch', { ask: ['puppies kitty'], mode: 'auto' }), many);

  embedder.fail('no model here');
  const failed = await command(project, 'batch', { ask: ['purr felines loudly'], mode: 'auto' });
  assert.deepEqual(failed.notices, ['[Searched by words only: no model here]']);
  assert.match(failed.output, /cats\.md/);
  await assert.rejects(command(project, 'batch', { ask: ['purr felines loudly'], mode: 'hybrid' }), /no model here/);
  embedder.fail();
  assert.match((await command(project, 'batch', { ask: ['purr felines loudly'], mode: 'hybrid' })).output, /cats\.md/);
});

// A model file with one damaged sector answers every text with numbers that are none, and nothing is near those.
for (const [name, nothing] of [['no vector, as after an inference error,', null], ['no numbers, as with a damaged file,', new Float32Array(6).fill(NaN)]]) test(`a model that returns ${name} is reported like one that fails`, async t => {
  const embedder = standIn(), { embedBatch } = embedder;
  const { root, project } = await folder(t, { embedder });
  let calls;
  const fail = async texts => { calls++; return texts.map(() => nothing); };
  const broken = /returned no vector; check model\/GPU availability/;
  embedder.embedBatch = fail;
  await assert.rejects(project.embed(), broken);
  assert.equal(semanticLine(root), 'Semantic search: off (keyword only)');
  embedder.embedBatch = embedBatch;
  await project.embed();
  embedder.embedBatch = fail;
  for (const [name, mode] of [['batch', 'auto'], ['unread']]) {
    calls = 0;
    const { notices: [notice] } = await command(project, name, { ask: ['Which animal is a kitty?', 'Do puppies bark?', 'What is a parrot?'], mode });
    assert.equal(calls, 2, 'all texts at once and one alone, not every text');
    assert.match(notice ?? '', /^\[Searched by words only: /, name);
    assert.match(notice, broken);
    await assert.rejects(command(project, name, { ask: ['Do puppies bark?'], mode: 'hybrid' }), broken, name);
  }
  await assert.rejects(project.search(['kitty'], { mode: 'hybrid' }), broken);
  assert.match((await project.search(['kitty'], { mode: 'auto' })).payload.note, /^Vector fallback failed: /);
});

test('only embed fetches a missing model, also when nothing is left to embed; everything else goes on without it and names embed', async t => {
  const embedder = standIn(), missing = 'The embedding model is not on this computer';
  const { root, project } = await folder(t, { embedder });
  // Why the model does not load must reach the reader, not only that the first piece has no vector.
  embedder.fail('Failed to create any embedding context');
  await assert.rejects(project.embed(), /^Error: Failed to create any embedding context$/);
  let fetched = 0;
  embedder.fetchModel = async () => { fetched++; embedder.fail(); };
  await project.embed();
  assert.equal(fetched, 1);

  // The same folder on another computer: the vectors are here, the model is not.
  embedder.fail(missing);
  await project.warm().catch(() => {});
  const byWords = `[Searched by words only: ${missing}]`;
  assert.deepEqual((await command(project, 'batch', { ask: ['purr felines loudly'], mode: 'auto' })).notices, [byWords]);
  assert.deepEqual((await command(project, 'unread', { ask: ['Do puppies bark?'] })).notices, [byWords]);
  assert.match((await project.search(['felines loudly'], { mode: 'auto' })).payload.note, new RegExp(`^Vector fallback failed: ${missing}`));
  await assert.rejects(command(project, 'batch', { ask: ['purr felines loudly'], mode: 'hybrid' }), new RegExp(`^Error: ${missing}`));
  await fs.writeFile(path.join(root, 'birds.md'), '# Birds\n\nParrots squawk at dawn.');
  await assert.rejects(project.refresh(), new RegExp(`^Error: Keyword index updated; ${missing}`));
  assert.deepEqual(sources(await project.search(['parrots'])), ['birds.md']);
  await fs.rm(path.join(root, 'birds.md'));
  await project.refresh();
  assert.equal(fetched, 1);

  // Nothing is left to embed, yet embed is what every message names: it fetches the model.
  assert.equal((await project.embed()).embeddings.nothingToDo, true);
  assert.equal(fetched, 2);
  assert.deepEqual((await command(project, 'batch', { ask: ['purr felines loudly'], mode: 'auto' })).notices, []);
});

test('the unread list also names passages near in meaning in a folder with vectors', async t => {
  const embedder = standIn();
  const { root, project } = await folder(t, { embedder });
  await project.sync();
  const ask = ['Which animal is a kitty?'];
  assert.match((await command(project, 'unread', { ask })).output, /^Nothing unread fits the statements\./);
  await project.embed();
  const { output, notices } = await command(project, 'unread', { ask });
  assert.match(output, /\ncats\.md\n1-3 — Felines \[1\]/);
  assert.deepEqual(notices, []);
  assert.match((await command(project, 'unread', { ask, mode: 'lexical' })).output, /^Nothing unread fits the statements\./);
  // Both rankings share the titles of a statement, also when more passages than that hold its words.
  for (let i = 0; i < 8; i++) await fs.writeFile(path.join(root, `zoo${i}.md`), `# Zoo ${i}\n\nWhich animal number ${i} is asleep?`);
  await project.sync();
  assert.doesNotMatch((await command(project, 'unread', { ask, mode: 'lexical', limit: '6' })).output, /cats\.md/);
  const mixed = await command(project, 'unread', { ask, limit: '6' });
  assert.match(mixed.output, /\ncats\.md\n1-3 — Felines \[1\]/);
  assert.match(mixed.output, /\nzoo\d\.md\n/);
  embedder.fail('no model here');
  assert.deepEqual((await command(project, 'unread', { ask: ['Do puppies bark?'] })).notices, ['[Searched by words only: no model here]']);
  await assert.rejects(command(project, 'unread', { ask: ['Do puppies bark?'], mode: 'hybrid' }), /no model here/);
});

test('the unread list looks past every near piece of what was read, also in a small folder', async t => {
  const { root, project } = await folder(t, { embedder: standIn() });
  // A few passages of many pieces, all nearer to the statement than the passage nobody read.
  const naps = `# Naps\n\n${`${'Kittens sleep here, and nothing else is said of them.\n'.repeat(10)}\n`.repeat(24)}`;
  await fs.writeFile(path.join(root, 'naps.md'), naps);
  await project.sync();
  await project.embed();
  await remember(root, 's', naps, {});
  const { titles } = await project.unread([{ label: '1', text: 'Which animal is a kitty?' }], { session: 's', limit: 1, budget: 1000 });
  assert.deepEqual(titles.map(title => title.ref), ['cats.md:1-3']);
});

test('an unread list that meets an index update of another process starts again', async t => {
  const embedder = standIn(), embedBatch = embedder.embedBatch;
  const { root, project } = await folder(t, { embedder });
  await project.sync();
  await project.embed();
  // The passage found by its words is replaced while the model reads the statement.
  embedder.embedBatch = async function (texts) {
    embedder.embedBatch = embedBatch;
    await fs.writeFile(path.join(root, 'cats.md'), '# Felines\n\nKittens purr and chase string at night.');
    const other = await openProject(root);
    try { await other.sync(); } finally { await other.close(); }
    return embedBatch.call(this, texts);
  };
  assert.match((await command(project, 'unread', { ask: ['Who will chase string?'] })).output, /\ncats\.md\n1-3 — Felines \[1\]/);
});

test('a folder that an earlier version embedded awaits its vectors, and one embed makes them', async t => {
  const { root, project } = await folder(t, { embedder: standIn() });
  await project.sync();
  const index = openIndex(path.join(root, '.doktimoi', 'index.sqlite'));
  try {
    const parts = hash => [0, 1, 2].map(seq => ({ hash, seq, pos: 0, total: 3, model: 'stand-in-embedder', fingerprint: 'earlier', embedding: new Float32Array(5) }));
    for (const { hash } of index.pendingDocuments('stand-in-embedder', 'any')) index.putVectors(parts(hash));
  } finally { index.close(); }
  assert.match(semanticLine(root), /^Semantic search: on, 3 chunks not embedded yet/);
  assert.equal((await project.embed()).embeddings.docsProcessed, 3);
  assert.match(semanticLine(root), /^Semantic search: on(?:;|$)/);
  assert.deepEqual(sources(await project.search(['kitty'], { mode: 'hybrid', limit: 1 })), ['cats.md']);
});

test('a session is asked to check its drafts only in a folder with vectors', async t => {
  const { root, project } = await folder(t, { embedder: standIn() });
  const plugin = fileURLToPath(new URL('../plugin', import.meta.url));
  // No note at all is given above the folder when the temporary folder holds more folders than the hook looks at.
  const asked = cwd => decide({ hook_event_name: 'SessionStart', cwd }, plugin)?.hookSpecificOutput.additionalContext.includes(` unread "${root}" --draft "plan.md" once`) ?? false;
  // Too long for the one call that reads a small folder whole, which leaves nothing unread.
  await fs.writeFile(path.join(root, 'log.md'), '# Log\n\n' + 'The mail carrier came at nine and left at ten.\n'.repeat(1000));
  await project.sync();
  assert.deepEqual([asked(root), asked(path.dirname(root))], [false, false]);
  await project.embed();
  assert.equal(asked(root), true);
  await project.disableSemantic();
  assert.equal(asked(root), false);
  // A folder embedded by an earlier version gets its new vectors from a sync or a search, without a new `embed`.
  const index = openIndex(path.join(root, '.doktimoi', 'index.sqlite'));
  try { index.enableSemantic(); } finally { index.close(); }
  await project.refresh();
  assert.equal(asked(root), true);
});

test('without its optional package, semantic search names the install that needs the user\'s consent, and keyword search keeps working', {
  skip: installed() && 'the optional semantic package is installed here',
}, async t => {
  const { root, project } = await folder(t);
  await project.sync();
  // embed is how semantic search is turned on: without the package it explains, and enables nothing.
  await assert.rejects(project.embed(), error => error.code === 'SEMANTIC_PACKAGE_MISSING' && error.message.includes(installCommand()) && /user's consent/.test(error.message));
  assert.equal(semanticLine(root), 'Semantic search: off (keyword only)');
  const cliEmbed = run(['embed', root]);
  assert.equal(cliEmbed.status, 1);
  assert.ok(cliEmbed.stderr.includes(`${MISSING}. With the user's consent`), cliEmbed.stderr);

  // A folder whose semantic search was turned on elsewhere, e.g. where the package is installed.
  const index = openIndex(path.join(root, '.doktimoi', 'index.sqlite'));
  try { index.enableSemantic(); } finally { index.close(); }
  assert.equal(semanticLine(root), `Semantic search: on, 3 chunks not embedded yet (changed since the last hybrid search or embedded by an earlier version; the next hybrid search or sync embeds them); its optional package is not installed (with the user's consent: ${installCommand()})`);
  await assert.rejects(project.search(['kitty'], { mode: 'hybrid' }), error => error.code === 'SEMANTIC_PACKAGE_MISSING' && error.message.startsWith(MISSING));
  assert.deepEqual(sources(await project.search(['chase'], { mode: 'auto' })), ['cats.md']);
  const fallback = await project.search(['kitty'], { mode: 'auto' });
  assert.deepEqual(fallback.payload.results, []);
  assert.match(fallback.payload.note, new RegExp(`^Vector fallback failed: ${MISSING}`));

  // refresh updates the keyword index before it reports the missing package.
  await fs.writeFile(path.join(root, 'birds.md'), '# Birds\n\nParrots squawk at dawn.');
  await assert.rejects(project.refresh(), error => error.code === 'SEMANTIC_PACKAGE_MISSING' && error.message.startsWith(`Keyword index updated; ${MISSING}`));
  assert.deepEqual(sources(await project.search(['parrots'])), ['birds.md']);
});
