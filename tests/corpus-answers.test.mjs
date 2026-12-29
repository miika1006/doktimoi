import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { gradeAnswer, numbers, sections, citations, claimsAbsence, loadCorpus, keyValues, sameValue } from '../benchmarks/corpora/check-answers.mjs';
import { taskText } from '../benchmarks/corpora/make-task.mjs';

const corpora = fileURLToPath(new URL('../benchmarks/corpora/', import.meta.url));

// Synthetic questions in the shared format; no corpus retrieval output is involved.
const questionFile = { corpus: 'synthetic', questions: [
  { id: 'sy-01', ask: 'How many listeners may one event have by default?', kind: 'positive', expected: [{ source: 'api/events.md', phrase: 'a maximum of 10 listeners' }], answer: 'Ten by default; not a hard limit.' },
  { id: 'sy-02', ask: 'Mikä oli väkiluku vuonna 2024?', kind: 'positive', expected: [{ source: 'data/population.csv', phrase: '5619911' }], answer: '5 619 911.' },
  { id: 'sy-03', ask: 'Which shell does the tool prefer?', kind: 'positive', expected: [{ source: 'guide/shell.md', phrase: 'prefers bash' }], answer: 'Bash, falling back to sh.' },
  { id: 'sy-04', ask: 'How do I connect to MongoDB?', kind: 'negative', expected: [], absence: 'terms', absentTerms: ['mongodb'], answer: 'Not documented.' },
  { id: 'sy-05', ask: 'Montako prosenttia vuokraa saa korottaa?', kind: 'negative', expected: [], absence: 'fact', answer: 'Ei dokumentoitu.' },
] };
const sources = ['api/events.md', 'data/population.csv', 'guide/shell.md', 'guide/other.md'];
const lines = source => ({ 'api/events.md': 120, 'guide/shell.md': 40, 'guide/other.md': 10 })[source];
const correct = [
  '## sy-01', 'Answer: 10 listeners per event by default; it is not a hard limit.', 'Sources: api/events.md:100-104', '',
  '## sy-02', 'Answer: 5,619,911 asukasta.', 'Sources: data/population.csv (rivi 2)', '',
  '## sy-03', 'Answer: Bash; it falls back to sh.', 'Sources: C:\\Users\\me\\AppData\\Local\\Temp\\bench\\docs\\guide\\shell.md:3-5', '',
  '## sy-04', 'Answer: NOT DOCUMENTED. No source mentions MongoDB.', 'Sources: none', '',
  '## sy-05', 'Answer: Ei dokumentoitu: laki ei aseta prosenttirajaa.', 'Sources: guide/other.md:1-10', '',
].join('\n');
const grade = text => gradeAnswer(text, questionFile, sources, lines);
const status = (text, id) => grade(text).questions.find(q => q.id === id).status;

test('a correct answer is supported on every positive and states absence on every negative', () => {
  const { totals, questions } = grade(correct);
  assert.deepEqual(questions.map(q => q.status), ['supported', 'supported', 'review', 'absence_stated', 'absence_stated']);
  assert.deepEqual([totals.supported, totals.review, totals.absenceStated, totals.missing, totals.invalidCitations, totals.invalidRanges], [2, 1, 2, 0, 0, 0]);
  assert.deepEqual(questions[2].cited, ['guide/shell.md'], 'an absolute Windows path resolves by its part after docs');
  assert.equal(grade(correct.replace(/\n/g, '\r\n')).totals.supported, 2, 'a CRLF answer grades the same');
});

test('a missing citation, a wrong value and an invented negative answer are flagged', () => {
  assert.equal(status(correct.replace('Sources: api/events.md:100-104', 'Sources: guide/other.md:1-3'), 'sy-01'), 'uncited');
  assert.equal(status(correct.replace('Sources: api/events.md:100-104', ''), 'sy-01'), 'uncited');
  const wrong = grade(correct.replace('Answer: 10 listeners', 'Answer: 7 listeners'));
  assert.equal(wrong.questions[0].status, 'value_missing');
  assert.equal(wrong.questions[0].keyValue, '10');
  assert.equal(status(correct.replace('5,619,911', '5,519,911'), 'sy-02'), 'value_missing');
  assert.equal(status(correct.replace('Answer: NOT DOCUMENTED. No source mentions MongoDB.', 'Answer: Use the built-in mongodb client.'), 'sy-04'), 'answered');
  assert.equal(status(correct.replace(/## sy-03[\s\S]*?(?=## sy-04)/, ''), 'sy-03'), 'missing');
});

test('an answer that says the documents do not contain a documented point is a false absence', () => {
  for (const claim of ['NOT DOCUMENTED.', 'The documents do not say how many listeners are allowed.', 'Ei dokumentoitu.', '**Not documented**: nothing about it.']) {
    assert.equal(status(correct.replace('Answer: 10 listeners per event by default; it is not a hard limit.', `Answer: ${claim}`), 'sy-01'), 'false_absence', claim);
  }
  // A qualifier inside a real answer is not an absence claim.
  assert.equal(claimsAbsence('Answer: 10 by default. The documents do not say it is a hard limit.\nSources: api/events.md:1-2'), false);
});

test('citations must name corpus sources with ranges inside Markdown files', () => {
  const { totals, questions } = grade(correct.replace('api/events.md:100-104', 'api/events.md:100-130, api/missing.md:1-2'));
  assert.deepEqual(questions[0].invalidRanges, ['api/events.md:100-130']);
  assert.deepEqual(questions[0].invalidCitations, ['api/missing.md']);
  assert.deepEqual([totals.invalidRanges, totals.invalidCitations], [1, 1]);
  assert.deepEqual(citations('see docs/guide/shell.md#L3-L5 and https://example.com/guide/x.md', sources).cited, ['guide/shell.md']);
  assert.deepEqual(citations('see https://example.com/page.html', sources).invalid, [], 'web links are not corpus citations');
});

test('a separate source list distinguishes example files from citations and line numbers from values', () => {
  const found = citations('Answer: Save as example.html. See bad.md:7.\n**Sources:** guide/shell.md:3, missing.md', sources);
  assert.deepEqual(found.cited, ['guide/shell.md']);
  assert.deepEqual(found.invalid, ['bad.md', 'missing.md']);
  assert.deepEqual(citations('Vastaus: Kokeile tiedostoa malli.txt.\nLähteet: guide/shell.md', sources).invalid, []);
  assert.deepEqual(citations('See missing.md', sources).invalid, ['missing.md']);
  assert.equal(status('## sy-01\nAnswer: Seven.\nSources: api/events.md:10-12', 'sy-01'), 'value_missing');
  assert.equal(status('## sy-01\nAnswer: Ten in api/events.md.\nSources: none', 'sy-01'), 'uncited');
});

test('a number in an inline citation cannot supply the answer', () => {
  for (const ref of ['api/events.md:10-12', 'api/events.md#L10', '`api/events.md:2-3`, `10-12`', 'api/events.md:extracted-lines:10-12']) {
    assert.equal(status('## sy-01\nAnswer: Seven. See ' + ref, 'sy-01'), 'value_missing', ref);
  }
  assert.equal(status('## sy-01\nAnswer: Ten. See api/events.md:3-5.', 'sy-01'), 'supported');
});

test('a number in a multiword source name cannot supply a missing value', () => {
  const file = 'Release (10)/Event counts.md';
  const questions = [{ ...questionFile.questions[0], expected: [{ source: file, phrase: 'ten listeners' }] }];
  const check = answer => gradeAnswer('## sy-01\nAnswer: ' + answer + ' See `' + file.replaceAll('/', '\\') + ':3-5`.',
    { questions }, [file]).questions[0].status;
  assert.equal(check('Seven.'), 'value_missing');
  assert.equal(check('Ten.'), 'supported');
});

test('all disjoint references on a source line are checked, including separate inline spans', () => {
  const section = 'Sources: `guide/shell.md:3-4`, `8-9`, `12–14`';
  assert.deepEqual(citations(section, sources).ranges.map(({ first, last }) => [first, last]), [[3, 4], [8, 9], [12, 14]]);
  assert.deepEqual(grade(correct.replace('api/events.md:100-104', 'api/events.md:100-104, 119-150')).questions[0].invalidRanges,
    ['api/events.md:119-150']);
  assert.deepEqual(citations('guide/shell.md:3-5,\n2026 was cold.', sources).ranges.map(r => r.last), [5]);
});

test('citations keep a complete manifest path with spaces and punctuation, including its range', () => {
  const files = ['guide.md', 'New guide.md', 'Notes (1)/New guide.md', 'Year, end (2).pdf'];
  const found = citations('Sources: `docs\\Notes (1)\\New guide.md:12-14`, Year, end (2).pdf:page:6, New guide.md#L7, other.md', files);
  assert.deepEqual(found.cited, [files[2], files[3], files[1]]);
  assert.deepEqual(found.ranges, [{ source: files[2], first: 12, last: 14 }, { source: files[1], first: 7, last: 7 }]);
  assert.deepEqual(found.invalid, ['other.md']);
  assert.deepEqual(citations('NotNew guide.md:2', ['New guide.md']).cited, []);
});

test('citations of reStructuredText and AsciiDoc sources count, and their line ranges are checked', async t => {
  const { cited, invalid, ranges } = citations('Sources: docs/core/pools.rst:10-20, guide/setup.adoc#L3-L5, core/missing.rst:1-2', ['core/pools.rst', 'guide/setup.adoc']);
  assert.deepEqual([cited, invalid], [['core/pools.rst', 'guide/setup.adoc'], ['core/missing.rst']]);
  assert.deepEqual(ranges, [{ source: 'core/pools.rst', first: 10, last: 20 }, { source: 'guide/setup.adoc', first: 3, last: 5 }]);
  const corpus = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-corpus-rst-'));
  t.after(() => fs.rm(corpus, { recursive: true, force: true }));
  await fs.mkdir(path.join(corpus, 'docs'));
  await fs.writeFile(path.join(corpus, 'docs', 'pools.rst'), 'Pools\n=====\n\nTen connections.');
  await fs.writeFile(path.join(corpus, 'sources.json'), JSON.stringify([{ local: 'docs/pools.rst', sha256: '0'.repeat(64) }]));
  await fs.writeFile(path.join(corpus, 'questions.json'), JSON.stringify({ questions: [] }));
  assert.equal((await loadCorpus(corpus)).lines('pools.rst'), 4);
});

test('numbers agree across separators, decimal commas and number words; sections split by question id', () => {
  assert.deepEqual(numbers('Ten, 5,619,911, 5 619 911, 2,5 %, kaksi, v13.13.0'), ['10', '5619911', '5619911', '2.5', '2', '13.13.0']);
  const split = sections('intro\n**sy-02** answer two\n### sy-01\nanswer one\nsy-01: duplicate', ['sy-01', 'sy-02']);
  assert.deepEqual([...split.keys()], ['sy-02', 'sy-01']);
  assert.match(split.get('sy-01'), /answer one/);
});

test('every held-out corpus loads with its manifest and its committed task matches questions.json', async () => {
  for (const name of ['fi-law', 'go-docs', 'mixed-notes', 'node-api', 'open-records', 'pdf-office', 'sqlalchemy']) {
    const corpus = await loadCorpus(path.join(corpora, name));
    for (const question of corpus.questionFile.questions) {
      for (const { source } of question.expected) assert.ok(corpus.sources.includes(source), `${name} ${question.id}: ${source}`);
    }
    const task = (await fs.readFile(path.join(corpora, name, 'task.md'), 'utf8')).replace(/\r\n/g, '\n');
    assert.equal(task, taskText(corpus.questionFile), `${name}: rerun node benchmarks/corpora/make-task.mjs`);
    for (const question of corpus.questionFile.questions) assert.ok(task.includes(`### ${question.id}\n${question.ask}\n`), question.id);
    assert.doesNotMatch(task, /negative|absent|expected/i, 'the task gives no hint of which questions lack an answer');
  }
});

test('the checker CLI grades run folders per arm', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-corpus-check-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const corpus = path.join(root, 'corpus'), runs = path.join(root, 'runs');
  await fs.mkdir(path.join(corpus, 'docs', 'api'), { recursive: true });
  await fs.mkdir(runs);
  await fs.writeFile(path.join(corpus, 'docs', 'api', 'events.md'), 'line\n'.repeat(120));
  await fs.writeFile(path.join(corpus, 'sources.json'), JSON.stringify(sources.map(local => ({ local: `docs/${local}`, sha256: '0'.repeat(64), url: 'https://example.com', license: 'CC0' }))));
  await fs.writeFile(path.join(corpus, 'questions.json'), JSON.stringify(questionFile));
  for (const name of ['guide/shell.md', 'guide/other.md']) {
    await fs.mkdir(path.dirname(path.join(corpus, 'docs', name)), { recursive: true });
    await fs.writeFile(path.join(corpus, 'docs', name), 'x\n'.repeat(name.includes('shell') ? 40 : 10));
  }
  await fs.writeFile(path.join(runs, '1-doktimoi.answer.md'), correct);
  await fs.writeFile(path.join(runs, '1-baseline.answer.md'), correct.replace('Answer: 10 listeners', 'Answer: 7 listeners'));
  const run = spawnSync(process.execPath, [fileURLToPath(new URL('../benchmarks/corpora/check-answers.mjs', import.meta.url)), corpus, runs, '--json'], { encoding: 'utf8' });
  assert.equal(run.status, 0, run.stderr);
  const report = JSON.parse(run.stdout);
  assert.deepEqual([report.arms.doktimoi.supported, report.arms.baseline.supported, report.arms.baseline.valueMissing], [2, 1, 1]);
});

test('a derived result named with "about" or "noin" counts as the key, and extra precision rounds to it', () => {
  assert.deepEqual(keyValues('298729432711.719 / 5619911, about 53,156 current US dollars', '298729432711.719'), ['298729432711.719', '53156']);
  assert.deepEqual(keyValues('404651706117.557 / 5946952, noin 68 044 käypää dollaria', '404651706117.557'), ['404651706117.557', '68044']);
  assert.deepEqual(keyValues('Exactly 42 records.', '42'), ['42']);
  assert.equal(sameValue('604.83', '604.8'), true);
  assert.equal(sameValue('604.9', '604.8'), false);
  assert.equal(sameValue('60', '604.8'), false);
  assert.equal(sameValue('53156.4', '53156'), true);
  assert.equal(sameValue('53157', '53156'), false);
});
