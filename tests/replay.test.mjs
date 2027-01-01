import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { askedIn, citationChecks, onScreen, words } from '../benchmarks/replay/replay.mjs';
import { primaryOutput } from '../benchmarks/replay/leftovers.mjs';

const repo = fileURLToPath(new URL('..', import.meta.url));
const bench = path.join(repo, 'benchmarks', 'replay');
const readJson = async (...parts) => JSON.parse(await fs.readFile(path.join(...parts), 'utf8'));

test('a later-call replay replaces the recorded addition while preserving the original answer', () => {
  const first = 'E1 hall.md:8-8\nOpen every day.';
  const note = 'Not shown to you before: passages that may answer the questions asked so far.';
  const output = first + '\n\n' + note + '\nU1 hall.md:12-12\nClosed on holidays.';
  const batch = { doktimoi: { command: 'batch' }, output };
  assert.equal(primaryOutput(batch), first);
  assert.equal(primaryOutput({ doktimoi: { command: 'read' }, output: output.replaceAll('\n', '\r\n') }), first.replace('\n', '\r\n'));
  assert.equal(primaryOutput({ ...batch, output: note + '\nExample' }), note + '\nExample');
  assert.equal(primaryOutput({ tool: 'Read', output }), output);
  assert.equal(primaryOutput({ ...batch, incomplete: true }), '');
  assert.equal(primaryOutput({ ...batch, error: true }), '');
});

test('a recorded question that starts with an option name is a question', () => {
  assert.deepEqual(askedIn(['--ask', '--max-old-space-size default', '--ask', 'refund']).questions.map(({ text }) => text), ['--max-old-space-size default', 'refund']);
});

test('converted and file-only citations remain open for review and separate excerpts can cover a key', () => {
  const sources = ['map.html', 'Policy update.md', 'rates.md', 'other.md'];
  const parts = new Map([
    ['a', 'Answer: Compare sample.txt.\\nSources: map.html:extracted-lines:3-4, Policy update.md'],
    ['b', 'Sources: rates.md:3-4, 1-2, other.md:7-8'],
    ['c', 'Sources: rates.md:1-2, 4-6'],
  ]);
  const targets = ['a', 'b', 'c'].map(question => ({ question, source: question === 'a' ? sources[1] : 'rates.md', first: 2, last: 4 }));
  const lines = source => source === 'map.html' ? null : Array(8).fill('Notes.');
  const result = citationChecks(parts, targets, sources, lines, []);
  assert.deepEqual(result.expected.map(t => t.cited), [null, true, false]);
  assert.deepEqual(result.citations.filter(c => c.status === 'unknown').map(c => c.source), sources.slice(0, 2));
  assert.equal(result.citations.find(c => c.source === 'other.md').question, 'b');
});

test('a citation to a read hint gains support only when a later call actually prints the passage', () => {
  const source = 'visits.md', ref = source + ':2-2';
  const hint = { round: 1, doktimoi: { command: 'batch' }, output: 'Q1 partial output_cap read ' + ref };
  const read = { round: 2, doktimoi: { command: 'read' }, output: ref + '\nBook ahead.' };
  const parts = new Map([['q', 'Sources: ' + ref]]);
  const target = { question: 'q', source, first: 2, last: 2 };
  const check = (...calls) => citationChecks(parts, [target], [source], () => ['# Visits', 'Book ahead.'], calls);
  assert.equal(check(hint).citations[0].status, 'absent');
  assert.equal(check(hint, { ...read, error: true }).citations[0].status, 'absent');
  assert.equal(check(hint, read).citations[0].status, 'full');
  assert.equal(check(hint, read).expected[0].initial, 'absent');
  const unknown = { round: 1, unparsed: true, output: '' };
  assert.equal(check(unknown).expected[0].initial, 'unknown');
  assert.equal(check(unknown, { ...hint, round: 2 }).expected[0].initial, 'unknown');
});

test('a needed place counts as seen whatever markup, line numbers or line breaks stand between its words', () => {
  const question = { expected: [{ phrase: 'waits **ten** seconds, then' }, { phrase: 'ten sec' }] };
  assert.deepEqual(onScreen(question, ['    12→The pool waits [ten](pool.md#wait)', '    13→seconds; then it fails.']), [true, false]);
  assert.deepEqual(onScreen(question, ['docs/pool.md-12-The pool waits <b>ten</b>\ndocs/pool.md:13:seconds, then it fails.']), [true, false]);
  assert.equal(words('Älä ylitä 5\u00a0000 €:n rajaa!'), 'älä ylitä 5 000 n rajaa');
});

test('the reworded questions and the conditions of a plan name what the documents hold', async () => {
  const corpora = path.join(repo, 'benchmarks', 'corpora'), ids = new Set();
  for (const name of await fs.readdir(corpora)) {
    const set = await readJson(corpora, name, 'questions.json').catch(() => null);
    for (const question of set?.questions ?? []) if (question.kind === 'positive') ids.add(question.id);
  }
  const { questions: reworded } = await readJson(bench, 'reworded.json');
  assert.deepEqual(Object.keys(reworded).filter(id => !ids.has(id)), []);
  const plans = await readJson(bench, 'plans.json');
  for (const { id, stated, expected } of plans.questions) {
    for (const { source, phrase } of expected) assert.ok(` ${words(await fs.readFile(path.join(repo, plans.location, 'docs', source), 'utf8'))} `.includes(` ${words(phrase)} `), id);
    assert.doesNotMatch('A plan about something else.', new RegExp(stated, 'i'));
  }
});

/** A function that runs the bench on the latest recordings of one question set, whose folder is looked up because only those are kept. */
async function bencher(t, corpus, arm) {
  const work = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-replay-'));
  t.after(() => fs.rm(work, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }));
  const claude = path.join(repo, 'benchmarks', 'claude');
  const runs = path.join(claude, (await fs.readdir(claude)).filter(name => name.startsWith(`${corpus}-`) && name.endsWith('-linux')).sort().at(-1), arm);
  return async name => {
    const saved = path.join(work, `${name}.json`);
    const { status, stdout, stderr } = spawnSync(process.execPath, [path.join(bench, 'replay.mjs'), name, '--runs', runs, '--corpus', corpus, '--work', work, '--save', saved], { encoding: 'utf8' });
    assert.equal(status, 0, stderr);
    return { stdout, rows: await readJson(saved) };
  };
}

test('a right answer does not count as wrong for lacking a number that its question does not ask for', async t => {
  const replay = await bencher(t, 'go-docs', 'files'), { rows } = await replay('law');
  assert.deepEqual(rows.filter(row => row.wrong), []);
  // Ordinary file tools name no line ranges, so a distance from what they showed would be wrong.
  const misses = await replay('misses');
  assert.deepEqual(misses.rows, []);
  assert.match(misses.stdout, /^Left out, because they did not use Doktimoi: \d+ runs/);
  assert.deepEqual((await replay('citations')).rows, []);
});

test('recorded runs are replayed with the code of this checkout', async t => {
  const replay = await bencher(t, 'mixed-notes', 'plugin');
  const law = await replay('law');
  const count = new Set(law.rows.map(row => row.run)).size;
  assert.equal(law.rows.length, count * 20);
  assert.match(law.stdout, new RegExp(`^all +${count} `, 'm'));

  const audit = await replay('citations');
  assert.equal(audit.rows.length, count);
  for (const { expected, citations } of audit.rows) {
    assert.ok(expected.some(target => target.cited && target.status === 'full'));
    assert.ok(citations.some(item => item.status === 'full'));
  }

  const first = await replay('first');
  assert.deepEqual(first.rows.map(row => row.mode), Array.from({ length: count }, () => ['recorded', 'lexical']).flat());
  for (const { places, tokens } of first.rows) assert.ok(tokens > 1000 && places.some(place => place.shown.includes(true)), first.stdout);

  // Only batches of one to four questions after the first answer; what was already on screen does not count again.
  const later = await replay('later');
  assert.match(later.stdout, /^new places shown +calls +lexical +tokens/);
  assert.match(later.stdout, new RegExp(`^all +${later.rows.length} `, 'm'));
  for (const { places, tokens } of later.rows) assert.ok(tokens > 0 && places.length === 20 && places.every(place => Array.isArray(place.shown)));

  // Runs that saw every needed place are left out.
  const unread = await replay('unread');
  assert.match(unread.stdout, /^places never on screen +runs +places +named lexical/);
  for (const { places, output } of unread.rows) {
    assert.ok(places.length && places.every(place => typeof place.named === 'boolean'));
    assert.match(output, /^Unread passages that fit/);
  }

  const misses = await replay('misses');
  assert.equal(misses.rows.length, first.rows.filter(row => row.mode === 'lexical').flatMap(row => row.places.flatMap(place => place.shown)).length);
  assert.ok(misses.rows.every(({ seen, place }) => seen === (place === 'seen')));

  // The added passages are what the run had not seen, also when the same work folder is measured again.
  const [extra, again] = [await replay('extra'), await replay('extra')];
  assert.deepEqual(again.rows, extra.rows);
  assert.equal(extra.rows.flatMap(row => row.places).length, misses.rows.filter(row => !row.seen).length);
  assert.ok(extra.rows.every(({ tokens, resent, used }) => tokens > 0 && resent >= tokens && used > tokens));
});
