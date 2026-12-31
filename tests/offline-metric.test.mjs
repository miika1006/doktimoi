import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { tokens } from '../plugin/skills/doktimoi/scripts/doktimoi.mjs';
import { measureGroups, questionGroups } from '../benchmarks/grouped-retrieval.mjs';
import { PATHS, discoverQuestionSets, prepareCorpus, countTokens, normalize, validateQuestionSet, parsePassages, phraseVisible, parseAbsenceClaims, parseWeakSignals, signalTokens, absenceSignal, judgeAbsence, pathArgs,
  shellWords, doktimoiCall, runCalls, firstRetrievalRound, mapRoot, answerCitations, citationVisibility, recordedEvidence, rangeChecks, summarizeBuild, runMetric, formatReport } from '../benchmarks/offline-metric.mjs';

const fixture = fileURLToPath(new URL('./fixtures/offline-metric/tiny/', import.meta.url));
const repo = fileURLToPath(new URL('..', import.meta.url));
const sources = ['guide/install.md', 'guide/limits.md', 'notes/kokous.md'];

test('rotations retain every question and report the actual cap of the last group', () => {
  const questions = Array.from({ length: 20 }, (_, i) => i);
  const batches = [...questionGroups(questions, 6, undefined, 2)];
  assert.deepEqual(batches.map(batch => batch.cap), [6000, 6000, 6000, 3200, 6000, 6000, 6000, 3200]);
  assert.deepEqual(batches.slice(0, 4).flatMap(batch => batch.group), questions);
  assert.deepEqual(batches.slice(4).flatMap(batch => batch.group), [...questions.slice(1), 0]);
  assert.deepEqual(batches.map(batch => batch.offset), [0, 0, 0, 0, 1, 1, 1, 1]);
  assert.deepEqual([...questionGroups(questions, 6, 6000, 2)].map(batch => batch.cap), Array(8).fill(6000));
  assert.throws(() => [...questionGroups(questions, 6, undefined, 21)]);
});

test('group coverage credits either source of shared evidence only for assigned questions', async () => {
  const expected = sources.slice(0, 2).flatMap(source => ['Needs Node 22', 'Requirements'].map(phrase => ({ source, phrase })));
  const questions = ['assigned', 'other'].map(id => ({ id, ask: id, queries: [id], expected }));
  for (const [primary, copy] of [[0, 1], [1, 0]]) {
    const project = { retrieve: async () => ({
      questions: [{ status: 'partial', evidence: ['E1'] }, { status: 'missing', evidence: [] }],
      evidence: [{ id: 'E1', ref: sources[primary] + ':2', also: [sources[copy] + ':2'], text: 'Needs Node 22.',
        context: [{ ref: sources[primary] + ':1', text: '# Requirements' }] }]
    }) };
    const result = await measureGroups(project, new Set(sources), questions, 2);
    assert.deepEqual([result.calls, result.partial, result.found, result.expected], [1, 1, 3, 8]);
    assert.deepEqual(result.missing, ['assigned', 'other']);
  }
});

test('grouped retrieval runs through a linked benchmark directory', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-link-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const link = path.join(root, 'linked');
  await fs.symlink(path.join(repo, 'benchmarks'), link, process.platform === 'win32' ? 'junction' : 'dir');
  const result = spawnSync(process.execPath, [path.join(link, 'grouped-retrieval.mjs'), path.join(fixture, 'questions.json')], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(JSON.parse(result.stdout)[0].runs.length, 9);
});

test('corpus preparation flags missing sources and phrases before indexing', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-questions-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const file = path.join(fixture, 'questions.json');
  const set = validateQuestionSet(JSON.parse(await fs.readFile(file, 'utf8')), file);
  set.questions[0].expected = ['missing.md', sources[0]].map(source => ({ source, phrase: 'missing phrase' }));
  const { questionErrors } = await prepareCorpus({ file, set }, root);
  assert.match(questionErrors.join(' '), /missing.md is not in the corpus.*does not occur/);
});

test('offline discovery keeps security tasks separate and rejects an explicit security run', async () => {
  const selected = await runMetric({ corpora: ['poisoned'], replay: false });
  assert.match(selected.errors.join(' '), /poisoned.*role/);
  const unrelated = await runMetric({ corpora: ['unrelated'], replay: false });
  assert.deepEqual(unrelated.errors, []);
});

test('discovery leaves out a sealed question set, whose search output nobody may read yet', async t => {
  const corpora = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-sealed-'));
  t.after(() => fs.rm(corpora, { recursive: true, force: true }));
  const contents = { open: '{"role": "heldout"}', sealed: '{"role": "heldout", "sealed": "until the agent runs"}', broken: '{' };
  for (const [name, text] of Object.entries(contents)) {
    await fs.mkdir(path.join(corpora, name));
    await fs.writeFile(path.join(corpora, name, 'questions.json'), text);
  }
  const found = (await discoverQuestionSets(corpora)).filter(file => file.startsWith(corpora)).map(file => path.basename(path.dirname(file)));
  assert.deepEqual(found, ['broken', 'open'], 'a broken file stays in the list, so the run reports it');
});

test('offline metric counts tokens exactly like doktimoi and compares text whitespace- and case-insensitively', () => {
  const text = 'Quillfeather needs Node 22 or later.\n\n| Uploads | 40 MB |';
  assert.equal(countTokens(text), tokens(text));
  assert.equal(normalize('  Needs\n  NODE\t22 '), 'needs node 22');
  assert.equal(normalize('A\u0308'), normalize('\u00c4'));
});

test('replayed shell commands split like bash or PowerShell and refuse what a shell would expand', () => {
  assert.deepEqual(shellWords(`node "C:/s/scripts/doktimoi.mjs" batch "C:/w/docs" --requests '[{"queries":["a b"]}]'`),
    ['node', 'C:/s/scripts/doktimoi.mjs', 'batch', 'C:/w/docs', '--requests', '[{"queries":["a b"]}]']);
  assert.deepEqual(shellWords(String.raw`node "C:\s\doktimoi.mjs" search "a \"quoted\" b" plain\ word`),
    ['node', String.raw`C:\s\doktimoi.mjs`, 'search', 'a "quoted" b', 'plain word']);
  for (const command of ['node a.mjs | head', 'node a.mjs && rm x', 'node a.mjs > out', 'node "$HOME/a.mjs"', 'node $(pwd)/a.mjs', 'node docs/*.md', 'node "open']) {
    assert.equal(shellWords(command), null, command);
  }
  assert.deepEqual(shellWords('node \'C:\\s\\doktimoi.mjs\' search \'it\'\'s\' "say ""hi"" `$x"', 'powershell'),
    ['node', 'C:\\s\\doktimoi.mjs', 'search', "it's", 'say "hi" $x']);
  assert.equal(shellWords('node a.mjs "$env:X"', 'powershell'), null);
});

test('doktimoi calls are recognized through the script or the plugin launcher, with the root found past option values', () => {
  const script = doktimoiCall(['node', 'C:/s/scripts/doktimoi.mjs', 'search', 'C:/w/docs', '--mode', 'exact', '--query', 'Node 22']);
  assert.equal(script.command, 'search');
  assert.equal(script.args[script.rootIndex], 'C:/w/docs');
  const launcher = doktimoiCall(['doktimoi', 'read', '--budget', '900', '/w/docs', 'guide/a.md:1-5']);
  assert.equal(launcher.command, 'read');
  assert.equal(launcher.args[launcher.rootIndex], '/w/docs');
  const prose = doktimoiCall(['doktimoi', 'batch', '--ask', 'delivery fee', '--ask', 'return window', '/w/docs']);
  assert.equal(prose.args[prose.rootIndex], '/w/docs');
  const filtered = doktimoiCall(['doktimoi', 'batch', '--where', 'state=current', '/w/docs', '--ask', 'fare']);
  assert.equal(filtered.args[filtered.rootIndex], '/w/docs');
  assert.equal(doktimoiCall(['node.exe', 'D:\\x\\doktimoi.mjs', 'files', 'D:\\w\\docs']).command, 'files');
  for (const words of [['node', 'other.mjs', 'search', 'x'], ['python', 'doktimoi.mjs'], [], null]) assert.equal(doktimoiCall(words), null);
});

test('search paths send one query per phrasing and skip exact mode without a literal', () => {
  const question = { ask: 'Which Node?', queries: ['node requirement', 'minimum node'], exact: 'Node 22' };
  assert.deepEqual(PATHS, ['search', 'batch-legacy', 'batch-v1', 'exact']);
  assert.deepEqual(pathArgs('search', question, '/d'), ['search', '/d', '--query', 'node requirement', '--query', 'minimum node']);
  assert.deepEqual(JSON.parse(pathArgs('batch-legacy', question, '/d')[3]), [{ queries: question.queries }]);
  assert.deepEqual(JSON.parse(pathArgs('batch-v1', question, '/d')[3]), { v: 1, questions: [{ ask: 'Which Node?', queries: question.queries }] });
  assert.deepEqual(pathArgs('exact', question, '/d'), ['search', '/d', '--mode', 'exact', '--query', 'Node 22']);
  assert.equal(pathArgs('exact', { ...question, exact: undefined }, '/d'), null);
  assert.throws(() => pathArgs('hybrid', question, '/d'), /Unknown path/);
});

test('passages are attributed to the source their header names in search, batch, v1 and exact output', () => {
  const search = 'guide/install.md:1-6\n# Installing\n\nNeeds Node 22 or\nlater.\n\nguide/limits.md:1-8\n| Uploads | 40 MB |\nother.md:1-2 is not a source';
  const found = parsePassages(search, sources);
  assert.deepEqual(found.map(item => [item.source, item.location]), [['guide/install.md', '1-6'], ['guide/limits.md', '1-8']]);
  assert.ok(phraseVisible(found, 'guide/install.md', 'needs NODE 22 or later'));
  assert.ok(!phraseVisible(found, 'guide/limits.md', 'needs node 22'), 'a phrase counts only in its own source');
  assert.match(found[1].text, /other\.md:1-2 is not a source/);

  const legacy = parsePassages('Q1\nguide/limits.md:5\nRequests above the limit receive HTTP 429.', sources);
  assert.deepEqual(legacy.map(item => item.text), ['Requests above the limit receive HTTP 429.']);

  const v1 = 'Q1 evidence E1 E2\n\nE1 guide/install.md:5-6 (same text in notes/kokous.md:9-10) [change]\nguide/install.md:1,3 # Installing > ## Requirements\nNeeds Node 22.\n\nE2 guide/limits.md:8\nHTTP 429 applies.';
  const evidence = parsePassages(v1, sources);
  assert.deepEqual(evidence.map(item => [item.source, item.location, item.also]), [['guide/install.md', '5-6', ['notes/kokous.md']], ['guide/limits.md', '8', []]]);
  assert.ok(phraseVisible(evidence, 'notes/kokous.md', 'needs node 22'), 'identical text printed once counts for every listed source');
  assert.ok(phraseVisible(evidence, 'guide/install.md', '## Requirements Needs Node 22'), 'the heading line stays with its passage');
  assert.ok(!phraseVisible(evidence, 'guide/install.md', 'Q1 evidence'), 'status lines before the first header are dropped');

  const exact = parsePassages('guide/install.md\n  5: Quillfeather needs Node 22 or later.\nguide/limits.md\n  7: Requests above the limit', sources);
  assert.deepEqual(exact.map(item => [item.source, item.text]), [['guide/install.md', 'Quillfeather needs Node 22 or later.'], ['guide/limits.md', 'Requests above the limit']]);
});

test('absence claims are found in every output form and judged against the question and the corpus', () => {
  assert.deepEqual(parseAbsenceClaims('No matching evidence.\n[Lexical search ANDs the terms of a query.]'), [{ kind: 'no-match' }]);
  assert.deepEqual(parseAbsenceClaims('Q1 evidence E1\nQ2 no_evidence'), [{ kind: 'no-match' }]);
  assert.deepEqual(parseAbsenceClaims('guide/install.md:1-11\nText.\n[No passage has every term of a query; these match some terms.]'), []);
  assert.deepEqual(parseAbsenceClaims("No passage matches any query term.\n[No query term is in any passage: try other word forms. In no source as typed: kuka, märälle. OCR or partial text in 1 source: a.png.]"),
    [{ kind: 'terms', terms: ['kuka', 'märälle'] }]);
  assert.deepEqual(parseAbsenceClaims('No passage matches any query term.\n[No query term is in any passage.]'), [{ kind: 'no-match' }], 'without a term list it is a bare claim');
  assert.deepEqual(parseAbsenceClaims('Q1 no_evidence In no source in scope as typed: zebracorn.\nQ2 no_evidence'), [{ kind: 'terms', terms: ['zebracorn'] }, { kind: 'no-match' }]);
  assert.deepEqual(parseAbsenceClaims('No line of the 12 indexed sources contains "PIO-1384" or "a.b" (case-insensitive).\n[OCR or partial text in 2 sources: a.pdf, b.png.]'),
    [{ kind: 'exact', terms: ['PIO-1384', 'a.b'] }]);
  assert.deepEqual(parseAbsenceClaims('a.md\n  3: alpha\n[No line contains "beta gamma". OCR or partial text in 1 source: c.docx.]'), [{ kind: 'exact', terms: ['beta gamma'] }]);
  assert.deepEqual(parseWeakSignals('[No passage has every term of a query; these match some terms. Rare: abc (1 source), xyz (2 sources). First result lacks: vero, summa.]'),
    { partial: true, lacks: ['vero', 'summa'], rare: ['abc', 'xyz'] });
  assert.deepEqual(parseWeakSignals('[No passage has every term of a query; these match some terms. Rare: 3.10.2017 (1 source). First result lacks: 3.10.2017 (only in notes/2017-10-03.md), summa.]').lacks,
    ['3.10.2017', 'summa']);
  assert.ok(signalTokens('x\n[No passage has every term. In no source as typed: zebracorn.]') > 0);
  assert.equal(signalTokens('x\n[No passage has every term of a query.]'), 0);
  const termNegative = { kind: 'negative', absence: 'terms', absentTerms: ['ruby on rails'] };
  assert.equal(absenceSignal(termNegative, [{ kind: 'terms', terms: ['rails'], correct: true }]), true, 'a word of a multi-word absent term counts');
  assert.equal(absenceSignal(termNegative, [{ kind: 'terms', terms: ['django'], correct: true }]), false);
  assert.equal(absenceSignal({ kind: 'positive' }, []), null);
  const negative = { kind: 'negative', absence: 'fact', expected: [] };
  const positive = { kind: 'positive', expected: [{ source: 'notes/kokous.md', phrase: '4 750 euroa' }] };
  assert.deepEqual(judgeAbsence([{ kind: 'no-match' }], negative), [{ kind: 'no-match', correct: true }]);
  assert.deepEqual(judgeAbsence([{ kind: 'no-match' }], positive), [{ kind: 'no-match', correct: false }]);
  const terms = judgeAbsence([{ kind: 'terms', terms: ['zebracorn', 'euroa', 'quota'] }], positive, term => term === 'quota');
  assert.deepEqual(terms, [{ kind: 'terms', terms: ['zebracorn', 'euroa', 'quota'], correct: false, occurring: ['euroa', 'quota'] }]);
  assert.deepEqual(judgeAbsence([{ kind: 'terms', terms: ['zebracorn'] }], negative), [{ kind: 'terms', terms: ['zebracorn'], correct: true }]);
});

test('question sets in the shared format are validated with the file and question named', async () => {
  const set = JSON.parse(await fs.readFile(path.join(fixture, 'questions.json'), 'utf8'));
  assert.equal(validateQuestionSet(set), set);
  for (const name of ['kubernetes.json', 'finnish-dispatch.json']) {
    validateQuestionSet(JSON.parse(await fs.readFile(path.join(repo, 'benchmarks', 'offline', 'questions', name), 'utf8')), name);
  }
  const broken = (change, pattern) => {
    const copy = structuredClone(set);
    change(copy);
    assert.throws(() => validateQuestionSet(copy, 'x.json'), pattern);
  };
  broken(copy => { copy.role = 'test'; }, /x\.json: role/);
  broken(copy => { copy.location = '../outside'; }, /location/);
  broken(copy => { copy.questions[1].id = 't-01'; }, /question t-01: id must be a unique/);
  broken(copy => { copy.questions[0].queries = ['a', 'b', 'c', 'd', 'e']; }, /question t-01: queries/);
  broken(copy => { copy.questions[0].queries = ['two\nlines']; }, /queries/);
  broken(copy => { copy.questions[0].expected = []; }, /positive question needs expected/);
  broken(copy => { delete copy.questions[4].absence; }, /question t-05: a negative question needs absence/);
  broken(copy => { copy.questions[3].absentTerms = []; }, /absentTerms/);
  broken(copy => { copy.questions[0].expected[0].source = 'C:/guide/install.md'; }, /relative source/);
  broken(copy => { copy.questions[0].ask = 'x'.repeat(513); }, /ask must be 1–512/);
});

test('inline range lists keep the named source even when a previous file is longer', () => {
  const cited = answerCitations('guide/install.md:5-7 and `guide/limits.md:1-2`, `3-5`, `6–8`, `9-10`.', sources,
    name => name === 'guide/limits.md' ? 8 : 11);
  assert.deepEqual(cited.ranges.map(({ source, first, last }) => [source, first, last]), [
    ['guide/install.md', 5, 7], ['guide/limits.md', 1, 2], ['guide/limits.md', 3, 5], ['guide/limits.md', 6, 8],
  ]);
  assert.equal(cited.unresolved, 1);
  const prose = '`guide/install.md:5-7`, `2026`, `2-8` or `9-10`.\n`guide/limits.md:1-2`,\n`3-4`';
  assert.equal(answerCitations(prose, sources).ranges.length, 2);
});

test('final-answer citations resolve full paths, file names and bare lines, and JSON answers cite files', () => {
  const known = [...sources, 'other/install.md'];
  const lineCount = source => ({ 'guide/install.md': 11, 'guide/limits.md': 8, 'notes/kokous.md': 6, 'other/install.md': 3 })[source] ?? null;
  const prose = [
    'Node 22 is required (`guide/install.md:5-6`); the limit applies per minute /w/docs/guide/limits.md#L7.',
    'Root is refused in install.md:5, and upgrades keep the configuration (`:10-11`).',
    'The Finnish note notes/kokous.md sets the limit (:3, 4) and guide/limits.md:6-7, 7.',
    'Not sources: missing.md:4, guide/limits.md:40, `:99`.',
  ].join('\n');
  const cited = answerCitations(prose, known, lineCount);
  assert.deepEqual(cited.ranges.map(({ source, first, last }) => `${source}:${first}-${last}`), [
    'guide/install.md:5-6', 'guide/limits.md:7-7', 'guide/install.md:5-5', 'guide/install.md:10-11', 'notes/kokous.md:3-3', 'notes/kokous.md:4-4', 'guide/limits.md:6-7']);
  assert.equal(cited.unresolved, 3, 'an unknown file, a range past the end and bare lines that fit no mentioned file');
  assert.deepEqual(answerCitations('[`guide/install.md:5`](x) `:2`', known, lineCount).ranges.map(range => range.source), ['guide/install.md', 'guide/install.md']);
  assert.deepEqual(answerCitations('install.md:2', known, lineCount).unresolved, 1, 'an ambiguous file name without an earlier full path');

  const json = answerCitations('```json\n{"answer":"36","sources":["C:\\\\w\\\\docs\\\\notes\\\\kokous.md","docs/guide/limits.md","nope.md"]}\n```', known, lineCount);
  assert.deepEqual(json, { ranges: [], files: ['guide/limits.md', 'notes/kokous.md'], unresolved: 0 });
});

test('citation visibility counts cited lines shown in passages of their source, skipping blank and markup lines', () => {
  const lines = { 'guide/install.md': ['# Installing Quillfeather', '', '## Requirements', '', 'Quillfeather needs Node 22 or later. The installer refuses to run as root unless', '`--allow-root` is given.'] };
  const passages = [{ source: 'guide/install.md', text: '## Requirements\nQuillfeather needs Node 22 or later. The installer refuses to run as root unless' }, { source: 'notes/kokous.md', text: 'x' }];
  const citations = { ranges: [{ source: 'guide/install.md', first: 3, last: 5 }, { source: 'guide/install.md', first: 5, last: 6 }, { source: 'guide/install.md', first: 2, last: 2 }, { source: 'report.docx', first: 1, last: 1 }],
    files: ['notes/kokous.md', 'guide/limits.md'] };
  const result = citationVisibility(citations, passages, source => lines[source] ?? null);
  assert.deepEqual(result, { ranges: 2, fullyVisible: 1, lines: 4, visibleLines: 3, files: 3, visibleFiles: 1 });
});

test('citation checks keep complete filenames and repeated ranges together', () => {
  const known = ['agenda.md', 'Kesä (a)/old agenda.md', 'Kesä (a)/työ.md'];
  const answer = '`Kesä (a)/old agenda.md:1-2`, `5-6` and Kesä (a)/työ.md#L7';
  const { ranges, unresolved } = answerCitations(answer, known);
  assert.equal(unresolved, 0);
  assert.deepEqual(ranges.map(({ source, first }) => [source, first]), [[known[1], 1], [known[1], 5], [known[2], 7]]);
});

test('a repeated line proves only its displayed occurrence and explicit copies', () => {
  const text = ['A shared promise.', 'A second promise.', 'A shared promise.', 'A final promise.'];
  const copies = ['a.md', 'later.md', 'old.md'];
  const output = 'Q1 partial read a.md:3-4\n\nE1 a.md:1 (same text in later.md:3)\nA shared promise.\n\nU1 old.md:4\nA final promise.';
  const shown = parsePassages(output, copies);
  const check = (source, first, last = first) => citationVisibility({ files: [], ranges: [{ source, first, last }] }, shown, () => text);
  assert.equal(check('a.md', 3).visibleLines, 0);
  assert.equal(check('a.md', 1, 4).visibleLines, 1);
  assert.equal(check('later.md', 1).visibleLines, 0);
  assert.equal(check('later.md', 3).fullyVisible, 1);
  assert.equal(check('old.md', 4).fullyVisible, 1);
});

test('commas in a copy name and a number starting the next line keep their original meaning', () => {
  const files = ['first.md', 'terms, part two.md', 'third.md'];
  const copies = parsePassages('E1 first.md:5 (same text in terms, part two.md:1, third.md:2)\nIssued daily.', files);
  assert.deepEqual(copies[0].also, files.slice(1));
  assert.equal(answerCitations('first.md:1-3,\n2025 is an example.', files).ranges.length, 1);
});

test('an empty markup spelling cannot prove an unseen line or phrase', () => {
  const marker = '<a id="rates"></a>';
  const lines = ['Other text.', marker];
  const check = body => {
    const passages = parsePassages('E1 guide.md:1-2\n' + body, ['guide.md']);
    const [range] = rangeChecks([{ source: 'guide.md', first: 2, last: 2 }], { passages }, () => lines);
    return [range.status, phraseVisible(passages, 'guide.md', marker)];
  };
  assert.deepEqual(check(lines[0]), ['unknown', false]);
  assert.deepEqual(check(lines.join('\n')), ['full', true]);
});

test('an omitted duplicate inside a range cannot prove both occurrences or an unrelated copy', () => {
  const lines = ['Shared.', 'Valid once.', 'Shared.', 'Valid once.'];
  const check = (body, first, last = first) => rangeChecks([{ source: 'pass.md', first, last }],
    { passages: parsePassages('E1 pass.md:1-3\n' + body, ['pass.md']) }, () => lines)[0];
  assert.equal(check('Shared.\nValid once.', 3).status, 'unknown');
  assert.equal(check('Shared.\nValid once.', 1, 3).visibleLines, 1);
  assert.equal(check('Shared.\nValid once.\nShared.', 1, 3).status, 'full');
  assert.equal(check('Shared.\nValid once.\nShared.\n[Same text: 1 = 4 under Entry]', 4).status, 'unknown');
  assert.equal(check('Shared.\nValid once.\nShared.\n[Same text: 2 = 4 under Entry]', 4).status, 'full');
});

test('the measured transcript ends before a resumed answer can supply more evidence', () => {
  const call = id => ({ type: 'assistant', message: { id, content: [{ type: 'tool_use', id, name: 'Bash', input: { command: 'doktimoi read . a.md:1' } }] } });
  const raw = [call('first'), { type: 'result' }, call('after')].map(event => JSON.stringify(event)).join('\n');
  const calls = runCalls(raw);
  assert.deepEqual(calls.map(item => item.id), ['first']);
  assert.equal(calls[0].incomplete, true);
});

test('evidence separates a partial range from unread hints and indeterminate output', () => {
  const lines = ['The levy applies.', 'No levy on returns.', 'The depot pays.', 'Extra notice.'];
  const check = (output, first, last, props) => {
    const screen = recordedEvidence([{ doktimoi: { command: 'read' }, output, ...props }], ['fees.md']);
    return rangeChecks([{ source: 'fees.md', first, last }], screen, () => lines)[0].status;
  };
  assert.equal(check('fees.md:1\nThe levy applies.\n[… lines 2-3: see Q1]', 1, 3), 'partial');
  assert.equal(check('Q2 partial read fees.md:2-3', 2, 3), 'absent');
  assert.equal(check('fees.md:2\nNo levy on returns.', 2, 2, { error: true }), 'absent');
  assert.equal(check('fees.md:2\nNo levy on re…', 2, 2), 'unknown');
  assert.equal(check('fees.md:2\nNo levy on returns.', 2, 2, { incomplete: true }), 'unknown');
  assert.equal(check('fees.md:2\n[unchanged]', 2, 2), 'unknown');
  assert.equal(check('fees.md\n  2: No levy on returns.\n  4: Extra notice.', 2, 2), 'full');
  assert.equal(check('fees.md\n  2: No levy on returns.\n  4: Extra notice.', 3, 3), 'absent');
  assert.equal(check('fees.md:2\nNo levy on returns.\nfees.md:2\n[unchanged]', 2, 2), 'full');
  assert.equal(rangeChecks([{ source: 'fees.pdf', first: 1, last: 2 }], { passages: [] }, () => null)[0].status, 'unknown');
});

test('compact heading paths require addressed, consecutive levels and the actual titles', () => {
  const lines = ['# Conditions', '', '## Refunds', '', 'A fee applies.'];
  const check = (body, line = 3) => rangeChecks([{ source: 'rates.md', first: line, last: line }],
    { passages: parsePassages('E1 rates.md:5-5\n' + body + '\nA fee applies.', ['rates.md']) }, () => lines)[0].status;
  assert.equal(check('rates.md:1,3 Conditions > Refunds'), 'full');
  assert.equal(check('[Lines 1,3] Conditions > Refunds', 1), 'full');
  assert.equal(check('rates.md:1,3 Conditions > Deliveries'), 'unknown');
  assert.equal(check('rates.md:1,3,5 Conditions > Refunds'), 'absent');
  assert.equal(check('1,3 Conditions > Refunds'), 'absent');
  assert.equal(check('Other text\n[Lines 1,3] Conditions > Refunds'), 'absent');
  assert.equal(check('1,3 # Conditions > ## Refunds'), 'absent');
  assert.equal(check('Other text\n[Lines 1,3] # Conditions > ## Refunds'), 'absent');
  assert.equal(check('Other text\nrates.md:1,3 # Conditions > ## Refunds'), 'absent');
});

test('example output quoted in a document stays at the lines of the example', () => {
  const example = ['E3 travel rules.md:4-6', 'Q2 partial output_cap E4', 'travel rules.md:4-6'];
  const output = 'E1 example.md:1-3\n' + example.map(line => '\\' + line).join('\n');
  const passages = parsePassages(output, ['example.md', 'travel rules.md']);
  assert.deepEqual(passages.map(p => p.source), ['example.md']);
  const [range] = rangeChecks([{ source: 'example.md', first: 1, last: 3 }], { passages }, () => example);
  assert.equal(range.status, 'full');
});

test('explicit duplicate references and printed headings need matching evidence', () => {
  const text = ['# Conditions', 'A fee applies.', 'A fee applies.', 'No fee applies.'];
  const check = (body, line) => rangeChecks([{ source: 'rates.md', first: line, last: line }],
    { passages: parsePassages('E1 rates.md:2-2\n' + body, ['rates.md']) }, () => text)[0].status;
  assert.equal(check('[Lines 1] # Conditions\nA fee applies.', 1), 'full');
  assert.equal(check('rates.md:1 # Conditions\nA fee applies.', 1), 'full');
  assert.equal(check('A fee applies.\n[Same text as lines 2-2: rates.md:3-3 under Fees]', 3), 'full');
  assert.equal(check('A fee applies.\n[Same text: 2 = 3 under Fees]', 3), 'full');
  assert.equal(check('A fee applies.\n[Same text: 9 = 3 under Fees]', 3), 'absent');
  assert.equal(check('No fee applies.\n[Same text: 2 = 3 under Fees]', 3), 'unknown');
  assert.equal(check('Only sometimes a fee applies.', 2), 'unknown');
});

test('build output is condensed to counts and warning kinds, and unparsed output is kept short', () => {
  const stdout = JSON.stringify({ files: 2, chunks: 5, changed: 2, removed: 0, ocrCalls: 1, unsupported: ['a.bin'], ms: 12.5,
    warnings: [{ file: 'a.html', warning: 'HTML: static UTF-8 text only' }, { file: 'b.html', warning: 'HTML: static UTF-8 text only' }, { file: 'c.pdf', warning: 'PDF page 2: OCR may misread text' }, { file: 'c.pdf', warning: 'PDF page 10: OCR may misread text' }] });
  assert.deepEqual(summarizeBuild(`progress\n${stdout}`), { files: 2, chunks: 5, changed: 2, removed: 0, ocrCalls: 1, unsupported: 1, warnings: 4,
    warningKinds: { 'HTML: static UTF-8 text only': 2, 'PDF page N: OCR may misread text': 2 } });
  assert.deepEqual(summarizeBuild('x'.repeat(600)), { unparsed: 'x'.repeat(500) });
});

test('recorded Claude events become tool calls with rounds, and the first retrieval round skips skill reads and file lists', () => {
  const use = (id, name, input) => ({ type: 'tool_use', id, name, input });
  const assistant = (id, ...content) => JSON.stringify({ type: 'assistant', message: { id, content } });
  const result = (id, content, error = false) => JSON.stringify({ type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: id, content, is_error: error }] } });
  const cli = 'node "C:/s/skills/doktimoi/scripts/doktimoi.mjs"';
  const raw = [
    assistant('m1', use('a', 'Read', { file_path: 'C:\\s\\skills\\doktimoi\\SKILL.md' })), result('a', '# Doktimoi'),
    assistant('m2', use('b', 'Bash', { command: `${cli} files "C:/w/docs"` })), result('b', 'guide/install.md'),
    assistant('m3', use('c', 'Bash', { command: `${cli} search "C:/w/docs" --query "Node 22"` })),
    assistant('m3', use('d', 'PowerShell', { command: `node 'C:\\s\\skills\\doktimoi\\scripts\\doktimoi.mjs' read 'C:\\w\\docs' 'guide/limits.md:1-8'` })),
    assistant('m3', use('e', 'Bash', { command: `${cli} search "C:/w/docs" --query x | head` })),
    result('c', [{ type: 'text', text: 'guide/install.md:5\nNeeds Node 22.' }]), result('d', 'guide/limits.md:1-8\nLimits'), result('e', 'failed', true),
    assistant('m4', use('f', 'Bash', { command: `${cli} read "C:/w/docs" "guide/install.md:1-11"` })), result('f', 'guide/install.md:1-11\nAll'),
  ].join('\n');
  const calls = runCalls(raw);
  assert.deepEqual(calls.map(call => [call.id, call.round, call.doktimoi?.command ?? null]), [['a', 1, null], ['b', 2, 'files'], ['c', 3, 'search'], ['d', 3, 'read'], ['e', 3, null], ['f', 4, 'read']]);
  assert.equal(calls[2].output, 'guide/install.md:5\nNeeds Node 22.');
  assert.equal(calls[4].unparsed, true);
  assert.equal(calls[4].error, true);
  const first = firstRetrievalRound(calls);
  assert.equal(first.round, 3);
  assert.deepEqual(first.calls.map(call => call.id), ['c', 'd']);
  assert.equal(first.unparsed, 1);
  assert.deepEqual(firstRetrievalRound(calls.slice(0, 2)), { round: null, calls: [] });
});

test('recorded roots map into the local corpus copy, keeping sub-folder scopes and Windows case rules', () => {
  const local = path.join(os.tmpdir(), 'copy', 'docs');
  assert.equal(mapRoot('C:/Users/A/Temp/run/docs', 'C:\\Users\\A\\Temp\\run\\docs', local), local);
  assert.equal(mapRoot('c:/users/a/temp/run/docs/guide/', 'C:\\Users\\A\\Temp\\run\\docs', local), path.join(local, 'guide'));
  assert.equal(mapRoot('C:/Users/A/Temp/run/docs-other', 'C:\\Users\\A\\Temp\\run\\docs', local), null);
  assert.equal(mapRoot('/tmp/run/Docs', '/tmp/run/docs', local), null, 'POSIX paths are case-sensitive');
  assert.equal(mapRoot('/tmp/run/docs/notes', '/tmp/run/docs', local), path.join(local, 'notes'));
  assert.equal(mapRoot('/run/docs/part/../../other', '/run/docs', local), null);
  assert.equal(mapRoot('D:\\run\\docs\\..\\outside', 'D:/run/docs', local), null);
  assert.equal(mapRoot('/run/docs/part/../notes', '/run/docs', local), path.join(local, 'notes'));
  assert.equal(mapRoot(undefined, '/run/docs', local), null);
});

test('offline metric measures the fixture corpus end to end and replays a recorded first round', async t => {
  const work = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-offline-test-'));
  t.after(() => fs.rm(work, { recursive: true, force: true }));
  // A recorded run on the fixture: the skill read, one search round, then a follow-up read.
  const manifest = JSON.parse(await fs.readFile(path.join(fixture, 'sources.json'), 'utf8'));
  const runs = path.join(work, 'runs'), folder = path.join(runs, 'fixture-run');
  await fs.mkdir(folder, { recursive: true });
  await fs.writeFile(path.join(folder, 'summary.json'), JSON.stringify({ claude: 'test', retrieval: 'lexical', taskPath: 'C:\\t\\task.md',
    corpus: { manifestSha256: createHash('sha256').update(JSON.stringify(manifest)).digest('hex') }, runs: [{ pair: 1, mode: 'doktimoi' }, { pair: 1, mode: 'baseline' }] }));
  const recordedDocs = 'C:\\Users\\A\\Temp\\doktimoi-bench-1-doktimoi-x\\docs';
  await fs.writeFile(path.join(folder, '1-doktimoi.prompt.txt'), `The documentation corpus is in ${recordedDocs}.\nNode is on PATH.\n\nTask.`);
  const cli = 'node "C:/s/skills/doktimoi/scripts/doktimoi.mjs"', root = '"C:/Users/A/Temp/doktimoi-bench-1-doktimoi-x/docs"';
  const events = [
    { type: 'assistant', message: { id: 'm1', content: [{ type: 'tool_use', id: 'a', name: 'Read', input: { file_path: 'C:\\s\\skills\\doktimoi\\SKILL.md' } }] } },
    { type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: 'a', content: '# Doktimoi' }] } },
    { type: 'assistant', message: { id: 'm2', content: [{ type: 'tool_use', id: 'b', name: 'Bash', input: { command: `${cli} search ${root} --query "Quillfeather Node requirement"` } }] } },
    { type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: 'b', content: 'guide/install.md:1-6\n# Installing Quillfeather\n\nQuillfeather needs Node 22 or later. The installer refuses to run as root unless' } ] } },
    { type: 'assistant', message: { id: 'm3', content: [{ type: 'tool_use', id: 'c', name: 'Bash', input: { command: `${cli} read ${root} "guide/limits.md:1-8"` } }] } },
    { type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: 'c', content: 'guide/limits.md:1-8\n| Uploads  | 40 MB | per file   |' }] } },
  ];
  await fs.writeFile(path.join(folder, '1-doktimoi.events.jsonl'), events.map(event => JSON.stringify(event)).join('\n'));
  await fs.writeFile(path.join(folder, '1-doktimoi.answer.md'), 'Node 22 or later (`guide/install.md:5`); uploads are capped at 40 MB (guide/limits.md:5).');

  const report = await runMetric({ questions: [path.join(fixture, 'questions.json')], runs: [runs], work });
  assert.deepEqual(report.errors, []);
  const [corpus] = report.corpora;
  assert.equal(corpus.corpus.pinned, true);
  assert.equal(corpus.sources, 3);
  assert.deepEqual([corpus.build.files, corpus.build.ocrCalls, corpus.build.warnings, corpus.build.ms], [3, 0, 0, undefined], 'build counts are kept, timings are not');
  const byId = Object.fromEntries(corpus.questions.map(q => [q.id, q.paths]));
  for (const id of ['t-01', 't-03', 't-07']) assert.equal(byId[id].search.covered, true, id);
  // The fixture is small enough that search shows it whole (wholeFolder); batch still selects passages.
  assert.deepEqual(byId['t-02']['batch-legacy'].visible, [true, false], 'multi-source coverage is reported per phrase');
  assert.deepEqual(byId['t-02'].search.visible, [true, true], 'search shows the whole small fixture');
  for (const name of ['search', 'batch-legacy', 'batch-v1']) assert.deepEqual(byId['t-04'][name].claims, [{ kind: 'terms', terms: ['zebracorn', 'quota'], correct: true }], name);
  assert.deepEqual(byId['t-04'].exact.claims, [{ kind: 'exact', terms: ['zebracorn'], correct: true }]);
  for (const name of PATHS) if (byId['t-04'][name]) assert.equal(byId['t-04'][name].absenceSignal, true, name);
  assert.deepEqual(byId['t-06'].search.claims, [{ kind: 'terms', terms: ['purchase', 'approval', 'threshold'], correct: true }],
    'an English query on a Finnish source names its absent words instead of claiming the fact absent');
  assert.deepEqual(byId['t-05'].search.weak, { partial: true, lacks: [], rare: ['quillfeather'] });
  assert.equal(byId['t-01'].exact.covered, true);
  assert.equal(byId['t-02'].exact, undefined, 'exact mode runs only for questions with a literal');
  assert.equal(corpus.paths.search.partial, 0);
  assert.equal(corpus.paths['batch-legacy'].partial, 1);
  assert.equal(corpus.paths.search.falseAbsence, 0);
  assert.equal(corpus.paths.search.correctAbsence, 2);
  assert.deepEqual([corpus.paths.search.termSignals, corpus.paths.search.factSignals], [1, 1]);
  assert.ok(corpus.paths.search.signalTokens > 0);
  assert.match(corpus.claimsCheckedAgainst, /converted text of every indexed source/);
  assert.equal(corpus.paths.search.tokens, corpus.questions.reduce((sum, q) => sum + q.paths.search.tokens, 0));

  const [run] = report.replay.runs;
  assert.deepEqual([run.firstRound, run.firstRoundCalls, run.doktimoiCalls], [2, 1, 2]);
  assert.deepEqual(run.citations, { ranges: 2, files: 0, unresolved: 0 });
  assert.deepEqual([run.recordedFirstRound.visibleLines, run.recordedFirstRound.lines, run.recordedAll.visibleLines], [1, 2, 2]);
  assert.ok(run.recordedFirstRound.tokens > 0);
  assert.equal(run.replayed.errors, 0);
  assert.equal(run.replayed.ranges, 2);
  assert.ok(run.replayed.tokens > 0);
  assert.equal(report.replay.tasks[0].runs, 1, 'baseline runs are not replayed');

  const again = await runMetric({ questions: [path.join(fixture, 'questions.json')], runs: [runs], work });
  assert.equal(again.resultsSha256, report.resultsSha256, 'results are deterministic; timings live outside the hash');
  const table = formatReport(report);
  assert.match(table, /^tiny\s+search\s+5\/5\s+0\s+6\/6/m);
  assert.match(table, /^tiny\s+batch-legacy\s+3\/5\s+1\s+4\/6/m);
  assert.match(table, /fixture-run\s+1\s+1/);
});

test('visibility accepts positional CSV rows, cleaned Hugo markup and escaped lines as the same text', () => {
  const rows = [{ source: 'pop.csv', text: 'row 5: "Finland" | "FIN" | "2024"' }];
  assert.ok(phraseVisible(rows, 'pop.csv', '1="Finland" | 2="FIN" | 3="2024"'));
  assert.ok(!phraseVisible(rows, 'pop.csv', '1="Finland" | 2="SWE"'));
  const page = [{ source: 'a.md', text: '## Setup\n\\[feature-state for_k8s_version=v1.32 state=beta]\nA Pod runs.' }];
  const lines = { 'a.md': ['## Setup {#setup}', '{{< feature-state for_k8s_version="v1.32" state="beta" >}}', 'A {{< glossary_tooltip text="Pod" term_id="pod" >}} runs.', '<a id="x"></a>'] };
  const check = shown => citationVisibility({ files: [], ranges: [{ source: 'a.md', first: 1, last: 4 }] }, shown, source => lines[source] ?? null);
  // The rendered prose covers three lines. It cannot prove the omitted anchor.
  assert.equal(check(page).visibleLines, 3);
  assert.equal(check(page).fullyVisible, 0);
  assert.equal(check([{ ...page[0], text: page[0].text + '\n<a id="x"></a>' }]).visibleLines, 4);
  assert.equal(citationVisibility({ files: [], ranges: [{ source: 'a.md', first: 4, last: 4 }] }, [], source => lines[source] ?? null).visibleLines, 0);
});
