import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openProject, render } from '../plugin/skills/doktimoi/scripts/doktimoi.mjs';
import { openIndex } from '../plugin/skills/doktimoi/scripts/store.mjs';
import { cosineDistance, installCommand, installed } from '../plugin/skills/doktimoi/semantic/index.mjs';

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
};

/** A deterministic stand-in for the embedding model, with the interface the semantic engine calls. */
function standIn() {
  let loaded = false;
  const vector = text => {
    const values = new Float32Array(5);
    for (const word of text.toLowerCase().match(/\p{L}+/gu) ?? []) if (word in TOPICS) values[TOPICS[word]] += 1;
    values[4] = 0.01;
    return values;
  };
  return {
    model: 'stand-in-embedder', texts: 0,
    async embed(text) { loaded = true; this.texts++; return vector(text); },
    async embedBatch(texts) { loaded = true; this.texts += texts.length; return texts.map(vector); },
    async tokenize(text) { return text.split(/\s+/).filter(Boolean); },
    async detokenize(tokens) { return tokens.join(' '); },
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

test('cosine distance is computed in single precision and is 0 for parallel vectors', () => {
  assert.equal(cosineDistance(new Float32Array([1, 2, 3]), new Float32Array([2, 4, 6])), 0);
  assert.equal(cosineDistance(new Float32Array([1, 0]), new Float32Array([0, 1])), 1);
  assert.ok(Number.isNaN(cosineDistance(new Float32Array([0, 0]), new Float32Array([1, 0]))));
});

test('a stand-in model embeds chunks, hybrid search fuses vector and keyword ranks, auto falls back to meaning, and changes are embedded', async t => {
  const embedder = standIn();
  const { root, project } = await folder(t, { embedder });
  await project.sync();
  await assert.rejects(project.search(['kitty'], { mode: 'hybrid' }), /Semantic index missing; run embed before hybrid search/);
  assert.equal(semanticLine(root), 'Semantic search: off (keyword only)');

  const { embeddings } = await project.embed();
  assert.deepEqual([embeddings.docsProcessed, embeddings.chunksEmbedded, embeddings.errors], [3, 3, 0]);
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
  assert.equal(semanticLine(root), `Semantic search: on, 3 chunks not embedded yet (changed since the last hybrid search; the next hybrid search or sync embeds them); its optional package is not installed (with the user's consent: ${installCommand()})`);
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
