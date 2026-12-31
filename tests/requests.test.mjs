import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { joinDashedAsks, parseBatch, proseRequest, validateV1 } from '../plugin/skills/doktimoi/scripts/requests.mjs';
import { createTokenCounter, execute, tokens } from '../plugin/skills/doktimoi/scripts/doktimoi.mjs';
import { compactTables, packRetrieval, renderRetrieval, retrievalBudget } from '../plugin/skills/doktimoi/scripts/pack-retrieval.mjs';

const batch = (...questions) => ({ v: 1, questions });
const select = { formats: ['xlsx'] };
const compare = { op: 'max', field: ['Units', 'Count'], in: select };
const lookup = { field: 'ID', value: '001', in: select };
const charge = { row: 'Class', rate: 'EUR / unit', cap: 'EUR / group', group: 'ID', currency: 'EUR' };
const edition = { in: { paths: ['tariffs'] }, start: 'Start', end: 'End', charge };
const hash = 'a'.repeat(64);
const fingerprint = { ref: 'a.md:1', sourceHash: hash, conversionHash: hash, excerptHash: hash };
const options = { tokens, conversionSignature: 'test' };
const item = (ref, text) => ({ ref, text, sourceHash: hash });

test('strict grammar accepts both contracts and bounds, then rejects incompatible operations before dispatch', async () => {
  for (const q of [{ refs: ['guide.md:2-4'] }, { queries: ['one', 'two'] }, { refs: ['guide.md:2-4'], queries: ['one'] }, { compare }, { lookup },
    { compare, asOf: { field: '@date' }, editions: [edition], join: { left: 'ID', in: select, right: 'Key' } },
    { lookup, asOf: '2024-02-29', editions: [{ ...edition, charge: { ...charge, quantity: 'Count', unit: 'box' } }] }]) {
    const input = { ...batch({ ask: 'Q', ...q }), known: [fingerprint], fingerprints: true };
    assert.deepEqual(parseBatch(JSON.stringify(input)), input);
  }
  assert.deepEqual(parseBatch('[{"queries":["x"],"strictPaths":true}]'), [{ queries: ['x'], strictPaths: true }]);
  for (const fields of [{ ask: 2 }, { ask: ' ' }, { ask: 'a'.repeat(513) }, { paths: ['/escaped'] }, { exclude: ['../else'] },
    { queries: [] }, { queries: Array(5).fill('q') }, { refs: [], compare }, { lookup, queries: ['x'] },
    { compare: { ...compare, op: 'sum' } }, { compare: { ...compare, in: { formats: ['exe'] } } },
    { lookup: { ...lookup, value: 1 } }, { lookup, join: { left: 'ID', in: select } }, { asOf: '2025-01-01' },
    { asOf: '2025-02-29', editions: [edition] }, { lookup, asOf: '2024-02-29', editions: [edition] },
    { compare, asOf: '2024-01-01', editions: [{ ...edition, charge: { ...charge, quantity: 'Count' } }] },
    { refs: ['a.md:2'], asOf: '2024-01-01', editions: [edition] }]) {
    assert.throws(() => validateV1(batch({ ask: 'Q', ...fields })), JSON.stringify(fields));
  }
  for (const input of [{ v: 2, questions: [] }, { ...batch({ ask: 'Q' }), fingerprints: 1 }, { ...batch({ ask: 'Q' }), known: [{ ...fingerprint, excerptHash: '!' }] },
    { ...batch({ ask: 'Q' }), command: 'build' }, batch(...Array(41).fill({ ask: 'Q' }))]) assert.throws(() => validateV1(input));
  for (const [key, value] of [['brief', true], ['mode', 'exact'], ['limit', 4], ['next', true], ['from', 1], ['budget', 255]]) {
    assert.throws(() => parseBatch('{"v":1,"questions":[{"ask":"q"}]}', { [key]: value }), new RegExp('--' + key));
  }
  assert.throws(() => parseBatch(' '.repeat(16384) + JSON.stringify(batch({ ask: 'ab' }))), /16 KiB/);
  assert.doesNotThrow(() => parseBatch(' '.repeat(16384) + '[{"queries":["a"]}]'));
  await assert.rejects(execute({}, { command: 'batch', values: {}, input: '{"v":1,"questions":[{"ask":3}]}' }), /ask/);
});

test('compare.where is bounded, and an unknown key names its fix and the valid keys', () => {
  for (const where of [{ year: '2025' }, { year: 2025 }, { Year: '2025', 'Country Name': 'Norway' }, {}]) {
    assert.doesNotThrow(() => validateV1(batch({ ask: 'Q', compare: { ...compare, where } })), JSON.stringify(where));
  }
  for (const where of [[], 'year=2025', { year: true }, { year: '' }, { a: '1', b: '2', c: '3', d: '4', e: '5' }, { year: 'x'.repeat(513) }]) {
    assert.throws(() => validateV1(batch({ ask: 'Q', compare: { ...compare, where } })), JSON.stringify(where));
  }
  assert.doesNotThrow(() => validateV1(batch({ ask: 'Q', lookup: { ...lookup, where: { Year: '2023' } } })));
  assert.throws(() => validateV1(batch({ ask: 'Q', lookup: { ...lookup, where: { Year: true } } })), /lookup\.where/);
  assert.throws(() => validateV1(batch({ ask: 'Q', paths: ['a.csv'], where: { Year: '2023' } })), /inside lookup or compare/);
  assert.throws(() => validateV1(batch({ ask: 'Q', lookup, compare })), /Select one base action: .*ask a second question/);
  // Keys agents guessed in recorded open-records runs (in, scope) now say what to send instead.
  // A question-level selector with paths only is read as paths; anything else names the fix.
  assert.deepEqual(validateV1(batch({ ask: 'Q', in: { paths: ['a'] } })).questions[0], { ask: 'Q', paths: ['a'] });
  assert.throws(() => validateV1(batch({ ask: 'Q', in: { formats: ['csv'] } })), /Unknown question key "in": scope a question with "paths".*question keys are ask, paths/);
  assert.throws(() => validateV1(batch({ ask: 'Q', paths: ['b'], in: { paths: ['a'] } })), /Unknown question key "in"/);
  assert.throws(() => validateV1(batch({ ask: 'Q', scope: { paths: ['a'] } })), /"paths"/);
  assert.throws(() => validateV1(batch({ ask: 'Q', compare: { ...compare, filter: {} } })), /use "where".*compare keys are in, field, op, unit, where/);
});

test('join.where takes the same bounded filter', () => {
  const base = { ask: 'x', lookup: { in: { paths: ['a.csv'] }, field: 'id', value: '1' } };
  const join = { in: { paths: ['b.csv'] }, left: 'id', right: 'id' };
  assert.doesNotThrow(() => validateV1({ v: 1, questions: [{ ...base, join: { ...join, where: { Year: 2024 } } }] }));
  assert.throws(() => validateV1({ v: 1, questions: [{ ...base, join: { ...join, where: [] } }] }), /join\.where must be an object/);
  assert.throws(() => validateV1({ v: 1, questions: [{ ...base, join: { ...join, where: { a: 1, b: 2, c: 3, d: 4, e: 5 } } }] }), /join\.where takes at most 4 fields/);
});

test('request-local token counts match whole o200k_base inputs at every proposed cut', () => {
  const count = createTokenCounter();
  const prefixes = ['', 'Q1 evidence E1', 'e\u0301', '東京', '👩‍💻', '50%', 'a/', '...\t ', '<|endoftext|>', '\r\n', '\n  '];
  const suffixes = ['E1 a.md:1-2', 'Yön lämpötila', 'x24', '1234567', 'résumé', 'يوم', '\tE2', '# Title', '\n\n'];
  for (const prefix of prefixes) {
    for (const suffix of suffixes) {
      for (const join of ['\n', '\r\n', '\n\n', ' ']) {
        const text = prefix + join + suffix;
        assert.equal(count(text), tokens(text), JSON.stringify(text));
      }
    }
  }
});

test('repeated excerpts, large inputs and cache turnover preserve exact counts', () => {
  const count = createTokenCounter();
  const excerpt = 'Q1 evidence E1\n\nE1 file.md:5-7\nUse the default.\nExcept on holidays.';
  const expected = tokens(excerpt);
  for (let i = 0; i < 2200; i++) count(`E${i} a.md:${i + 1}`);
  assert.equal(count(excerpt), expected);
  const passage = 'row 1: a, b. '.repeat(800);
  for (let i = 0; i < 60; i++) count(passage.replaceAll('row 1', 'row ' + i));
  assert.equal(count(excerpt), expected);
  const large = passage.repeat(3);
  assert.equal(count(large), tokens(large));
});

test('repeated --ask maps one fact to each v1 question and enforces the same limits', () => {
  const ask = ['shipping time', 'yön lämpötila', '運賃 上限'];
  assert.deepEqual(proseRequest({ ask, budget: '800', mode: 'auto', path: ['terms'] }),
    batch(...ask.map(term => ({ ask: term, queries: [term] }))));
  assert.equal(proseRequest({ ask: Array(40).fill('fact') }).questions.length, 40);
  for (const invalid of [undefined, 'fact', [], ['  '], ['a'.repeat(513)], Array(41).fill('fact'), [...Array(24).fill('fact'), ' ']]) {
    assert.throws(() => proseRequest({ ask: invalid }), /ask|questions/);
  }
  for (const letter of ['a', 'ä']) {
    const longest = proseRequest({ ask: Array(40).fill(letter.repeat(512)) });
    assert.deepEqual(parseBatch(JSON.stringify(longest)), longest, 'the server and the retrieval check it again');
    assert.throws(() => proseRequest({ ask: Array(40).fill(letter.repeat(512)) }, { relativeFilters: true }), /16 KiB/, 'not approved automatically');
  }
  assert.throws(() => parseBatch(JSON.stringify(batch(...Array(10).fill({ ask: 'q', queries: ['ä'.repeat(500), 'b'.repeat(500), 'c'.repeat(500)] })))), /16 KiB/);
  // The count error tells the agent how to split, so an approved oversized command costs one retry.
  assert.throws(() => proseRequest({ ask: Array(45).fill('fact') }), /at most 40 --ask values \(got 45\); send the first 40 and the rest as a second batch/);
  for (const extra of [{ requests: '[]' }, { small: true }, { query: ['x'] }, { next: true },
    { mode: 'exact' }, { brief: true }, { limit: '1' }, { budget: '255' }]) {
    assert.throws(() => proseRequest({ ask, ...extra }), /--/);
  }
});

test('invalid --ask commands fail before starting a server or creating an index', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'request-ask-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const cli = fileURLToPath(new URL('../plugin/skills/doktimoi/scripts/doktimoi.mjs', import.meta.url));
  for (const [command, ...extra] of [['build'], ['read', 'a.md'], ['batch', 'extra'], ['batch', '--small'],
    ['batch', '--requests', '{}'], ['batch', '--query', 'x'], ['batch', '--next'], ['batch', '--ask', ' ']]) {
    const result = spawnSync(process.execPath, [cli, command, root, '--ask', 'terms', ...extra], { encoding: 'utf8' });
    assert.equal(result.status, 1);
    assert.match(result.stderr, /--ask|--small|incompatible with v1|Invalid ask/);
    assert.deepEqual(await fs.readdir(root), []);
  }
});

test('invalid inline and stdin v1 fail before starting a server or creating an index', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'request-validation-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const cli = fileURLToPath(new URL('../plugin/skills/doktimoi/scripts/doktimoi.mjs', import.meta.url));
  const stripped = '{v:1,questions:[{ask:fact,queries:[two terms]}]}';
  for (const [input, inline, expected] of [
    ['{"v":2}', false, /Unsupported batch request version/],
    ['{"v":2}', true, /Unsupported batch request version/],
    [stripped, false, /JSON/],
    [stripped, true, /JSON/],
    ['{"v":1,}', true, /JSON/],
  ]) {
    const args = inline ? ['--requests', input] : [];
    const run = spawnSync(process.execPath, [cli, 'batch', root, ...args], { encoding: 'utf8', input });
    assert.equal(run.status, 1);
    assert.match(run.stderr, expected);
    if (process.platform === 'win32' && inline && input === stripped) {
      assert.match(run.stderr, /JSON keys arrived unquoted.*Legacy.*--%.*%NAME%.*Standard or Windows/);
    } else assert.doesNotMatch(run.stderr, /PowerShell/);
    assert.deepEqual(await fs.readdir(root), []);
  }
});

test('strict legacy paths stop only the affected question', async () => {
  const project = { async search(_, options) {
    if (options.paths?.length) throw Object.assign(new Error('missing.md'), { code: 'UNKNOWN_SOURCE_PATH' });
    return { payload: { results: [] }, metrics: {} };
  } };
  const result = await execute(project, { command: 'batch', values: {}, input: JSON.stringify([
    { queries: ['a'], paths: ['missing.md'], strictPaths: true }, { queries: ['b'] }]) });
  assert.match(result.output, /Q1 partial unknown_path missing.md\n\nQ2\nNo matching evidence/);
});

test('deduplicate exact excerpts, re-emit changed qualifiers, keep fingerprints inside the output budget', () => {
  const request = { ...batch({ ask: 'q' }, { ask: 'r' }), fingerprints: true };
  let raw = Array.from({ length: 2 }, () => ({ status: 'evidence', evidence: [item('guide.md:2', 'Only after approval.')] }));
  const first = packRetrieval(request, raw, options);
  assert.equal(first.evidence.length, 1);
  assert.deepEqual(first.questions.map(q => q.evidence), [['E1'], ['E1']]);
  const known = [first.evidence[0].fingerprint];
  assert.equal(packRetrieval({ ...request, known }, raw, options).evidence[0].known, true);
  raw = [{ status: 'evidence', evidence: [item('guide.md:2', 'Only after signed approval.')] }];
  const changed = packRetrieval({ ...batch({ ask: 'q' }), known }, raw, options);
  assert.equal(changed.evidence[0].change, 'excerpt_changed');
  assert.match(renderRetrieval(changed), /signed approval/);
  for (const sample of ['x '.repeat(7000), '啊'.repeat(6999), 'abcdefghijklmnop'.repeat(2000)]) {
    const questions = Array.from({ length: 20 }, (_, i) => ({ ask: String(i) }));
    const raw = questions.map((_, i) => ({ status: 'evidence', evidence: [item(`guide.md:${i + 1}`, `${i} ${sample}`)] }));
    for (const budget of [256, 6000]) {
      const result = packRetrieval({ ...batch(...questions), fingerprints: true }, raw, { ...options, budget });
      const output = renderRetrieval(result);
      assert.ok(tokens(output) <= budget && Buffer.byteLength(output) <= 20000);
      assert.equal(result.questions.length, 20);
      assert.ok(result.questions.every(q => q.evidence.length || (q.status === 'partial' && q.continuation)));
    }
  }
});

test('planning evidence distinguishes released behavior, conflicting requirements, roadmap and an unverified prerequisite', async t => {
  const { openProject } = await import('../plugin/skills/doktimoi/scripts/doktimoi.mjs');
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-product-fit-'));
  const facts = [
    ['released.md', 'Quorum export is available in release 4 only to warehouse administrators.'],
    ['requirements.md', 'The deployment request requires quorum export for guest users.'],
    ['roadmap.md', 'Guest export is proposed for release 6 pending security review.'],
    ['setup.md', 'Scheduled export requires a signing profile. The tenant profile assignment is unknown.'],
  ];
  const questions = [
    ['How is quorum export supported?', 'quorum export'],
    ['What does the deployment request require?', 'deployment request'],
    ['When do guests get export?', 'guest export'],
    ['Is scheduled export ready?', 'scheduled export'],
  ];
  const project = await openProject(root);
  t.after(async () => { await project.close(); await fs.rm(root, { recursive: true, force: true }); });
  for (const [source, text] of facts) await fs.writeFile(path.join(root, source), text);
  const found = await project.retrieve(batch(...questions.map(([ask, query]) => ({ ask, queries: [query] }))));
  for (const [i, [source, text]] of facts.entries()) {
    const question = found.questions[i];
    assert.equal(question.status, 'evidence');
    const cited = found.evidence.find(item => question.evidence.includes(item.id) && item.ref.startsWith(source + ':'));
    assert.equal(cited?.text, text);
    const original = await project.read(cited.ref);
    assert.equal(original.text, text);
  }
});

test('strict legacy array scopes intersect question and CLI paths and unite exclusions', async t => {
  const { openProject } = await import('../plugin/skills/doktimoi/scripts/doktimoi.mjs');
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-strict-paths-'));
  const project = await openProject(root);
  t.after(async () => { await project.close(); await fs.rm(root, { recursive: true, force: true }); });
  for (const dir of ['released', 'archive']) await fs.mkdir(path.join(root, dir));
  for (const name of ['released/open.md', 'released/private.md', 'archive/old.md']) {
    await fs.writeFile(path.join(root, name), 'TOKEN ' + name);
  }
  const run = async paths => (await execute(project, { command: 'batch', values: { path: ['released'], exclude: ['released/private.md'] },
    input: JSON.stringify([{ strictPaths: true, mode: 'exact', queries: ['TOKEN'], paths, exclude: ['unused'] }]) })).output;
  assert.doesNotMatch(await run(['released', 'archive']), /private.md|old.md/);
  assert.match(await run(['archive']), /^Q1\nNo indexed source in scope\.$/);
});

test('budget includes headings that repeat when excerpts return to question order', () => {
  const questions = [{ ask: 'First' }, { ask: 'Second' }];
  const raw = questions.map((_, i) => ({ status: 'evidence', evidence: ['A', 'B'].map((heading, j) => ({
    ...item('guide.md:' + (i + 1 + j * 2), 'words ' + i + ' ' + j + ' ' + 'token '.repeat(39)),
    context: [{ ref: 'guide.md:1', text: '# ' + heading + ' ' + 'long '.repeat(23) }],
  })) }));
  const result = packRetrieval(batch(...questions), raw, { ...options, budget: 256 });
  assert.ok(tokens(renderRetrieval(result)) <= 256);
  assert.ok(result.questions.every(q => q.evidence.length));
});

test('a question may start with a dash, and an option after --ask stays an option', () => {
  assert.deepEqual(joinDashedAsks(['batch', 'docs', '--ask', '--max-old-space-size default', '--ask', '-n']), ['batch', 'docs', '--ask=--max-old-space-size default', '--ask=-n']);
  for (const args of [['--ask', '--path', 'x'], ['--ask', '--mode=exact'], ['--ask', '-h'], ['--ask', '--%'], ['--ask'], ['--query', '--flag'], ['--', '--ask', '--flag'], ['--ask', 'plain', '--budget', '800']]) {
    assert.deepEqual(joinDashedAsks(args), args);
  }
});

test('a passage group too large for its question\'s share still shows its best piece, and the read hint spans the rest', () => {
  const questions = Array.from({ length: 10 }, (_, i) => ({ ask: String(i) }));
  const filler = 'filler '.repeat(60);
  const raw = questions.map((_, i) => ({ status: 'evidence', evidence: [
    item(`errors${i}.md:3-4`, 'Fails in strict mode.'),
    ...['4-9', '20-25', '40-45'].map((range, k) => ({ ...item(`options${i}.md:${range}`, k === 1 ? `Strict mode is on by default ${i}.` : `${filler}${i}${k}`),
      proofGroup: 'chunk options', ...(k === 1 && { lead: true }) })),
  ] }));
  const result = packRetrieval(batch(...questions), raw, { ...options, budget: 1200 });
  const output = renderRetrieval(result);
  assert.ok(tokens(output) <= 1200);
  for (const [i, question] of result.questions.entries()) {
    const refs = question.evidence.map(id => result.evidence.find(each => each.id === id).ref);
    assert.ok(refs.includes(`options${i}.md:20-25`), `Q${i + 1}: ${refs}`);
    if (refs.length < 4) assert.equal(question.continuation, `read options${i}.md:4-45`);
    else assert.deepEqual(refs.slice(1), [`options${i}.md:4-9`, `options${i}.md:20-25`, `options${i}.md:40-45`], 'source order');
  }
});

test('the best piece of a passage group brings the piece that introduces it when both fit the share', () => {
  const questions = Array.from({ length: 10 }, (_, i) => ({ ask: String(i) }));
  const pack = opening => {
    const raw = questions.map((_, i) => ({ status: 'evidence', evidence: ['4-5', '9-15', '20-25', '40-45'].map((range, k) => ({
      ...item(`options${i}.md:${range}`, [opening + i, 'filler '.repeat(600) + i, `Strict mode warns ${i}.`, 'filler '.repeat(601) + i][k]),
      proofGroup: 'chunk options', ...(k === 0 && { opening: true }), ...(k === 2 && { lead: true }) })) }));
    const result = packRetrieval(batch(...questions), raw, { ...options, budget: 1000 });
    assert.ok(tokens(renderRetrieval(result)) <= 1000);
    return result.questions.map(question => question.evidence.map(id => result.evidence.find(each => each.id === id).ref.split(':')[1]));
  };
  for (const refs of pack('Strict mode is off by default ')) assert.deepEqual(refs, ['4-5', '20-25']);
  for (const refs of pack('introduction '.repeat(150))) assert.ok(refs.includes('20-25'), 'a long introduction does not push out the match');
});

test('the read hint of a cut question names the passage that adds most to what is shown', () => {
  const questions = Array.from({ length: 4 }, (_, i) => ({ ask: String(i) }));
  const weight = new Map([['ferry', 1], ['refund', 2]]);
  const pack = omitted => packRetrieval(batch(...questions), questions.map((_, i) => ({ status: 'evidence', weight, omitted, evidence: [
    item(`a${i}.md:1-2`, `Ferry times ${i}.`), item(`a${i}.md:5-9`, 'ferry timetable '.repeat(500) + i), item(`b${i}.md:3-8`, 'refund rules '.repeat(500) + i)] })),
  { ...options, budget: 1000 });
  for (const [i, question] of pack([]).questions.entries()) assert.equal(question.continuation, `read b${i}.md:3-8`);
  // A passage the selection left out before packing competes with the ones the packer cut.
  for (const question of pack([{ ref: 'c.md:1-4', text: 'A ferry refund takes a week.' }]).questions) assert.equal(question.continuation, 'read c.md:1-4');
});

test('references to the same clipped excerpt share the output budget', () => {
  for (const count of [2, 20]) {
    const questions = Array.from({ length: count }, () => ({ ask: 'heavy' }));
    const raw = questions.map(() => ({ status: 'evidence', evidence: [item('guide.md:1-1', 'heavy '.repeat(4000))] }));
    const result = packRetrieval(batch(...questions), raw, { ...options, budget: 256 });
    assert.ok(tokens(renderRetrieval(result)) <= 256);
    assert.equal(result.questions.length, count);
    assert.equal(result.evidence.length, 1);
    assert.ok(result.questions.every(q => q.status === 'partial' && q.continuation));
  }
});

test('a clipped later tariff retains a fully cited earlier comparison and names the next read', () => {
  const request = batch({ ask: 'Largest quantity and fee?', compare });
  const candidates = [item('a.md:1', 'Count 2'), item('b.md:1', 'Count 3')];
  const tariff = item('tariff.md:2', ' ' + 'scope condition '.repeat(400));
  const raw = [{ status: 'evidence', value: 'max 3; fee EUR 6', evidence: [...candidates, tariff],
    intermediates: [{ value: 'max 3 (1/2) b.md:1', evidence: candidates }] }];
  const found = packRetrieval(request, raw, { ...options, budget: 256 });
  assert.equal(found.questions[0].status, 'partial');
  assert.equal(found.questions[0].value, 'max 3 (1/2) b.md:1');
  assert.deepEqual(found.evidence.map(item => item.ref), ['a.md:1', 'b.md:1']);
  assert.match(found.questions[0].continuation, /read tariff.md:2/);
  assert.doesNotMatch(renderRetrieval(found), /fee EUR 6/);
});

test('the hook grammar accepts every source converter format', async () => {
  const { supported } = await import('../plugin/skills/doktimoi/scripts/sources.mjs');
  for (const format of [...supported].map(ext => ext.slice(1)).concat('drawio.xml')) {
    assert.doesNotThrow(() => validateV1(batch({ ask: 'Find record', lookup: { ...lookup, in: { formats: [format] } } })), format);
  }
});

test('prose answers print a passage copied into several files once, headings as plain lines and a repeated warning once', () => {
  const text = 'Inventory counts are approved by the warehouse manager before stock balances change. '.repeat(2);
  const copy = (ref, extra = {}) => ({ ...item(ref, text), warnings: ['Word: list numbering lost'], ...extra });
  const raw = [{ status: 'evidence', evidence: [
    copy('guide.md:10-12', { context: [{ ref: 'guide.md:1', text: '# Inventory' }] }), copy('guide.docx#p4'), item('short.md:1', 'Approved.'), item('short.docx#p1', 'Approved.')] }];
  const result = packRetrieval(batch({ ask: 'Who approves counts?' }), raw, options);
  assert.deepEqual(result.questions[0].evidence, ['E1', 'E2', 'E3']);
  const output = renderRetrieval(result);
  assert.match(output, /^E1 guide\.md:10-12 \(same text in guide\.docx#p4\)\nguide\.md:1 # Inventory\n/m);
  assert.equal(output.split(text).length, 2);
  assert.equal(output.match(/\[Extraction: Word: list numbering lost\]/g).length, 1);
  const record = packRetrieval(batch({ ask: 'Largest?', compare }), raw, options);
  assert.equal(record.evidence.length, 4);
});

test('Markdown table rows take the header cells as field labels and skip the rule row', async () => {
  const { textRecords } = await import('../plugin/skills/doktimoi/scripts/source-records.mjs');
  const text = '| Step | Owner | Due |\n| --- | --- | --- |\n| Count stock | Warehouse team | 2026-01-15 |\n| Approve | Manager |  |';
  const records = textRecords({ location: 'lines:1-4', text });
  assert.equal(records[0].kind, 'header');
  const rows = records.filter(r => r.kind !== 'header');
  assert.equal(rows.length, 2);
  assert.deepEqual(rows[0].fields.filter(f => f.label !== '@date').map(f => [f.label, f.value]), [['Step', 'Count stock'], ['Owner', 'Warehouse team'], ['Due', '2026-01-15']]);
  assert.equal(text.slice(...rows[1].fields[1].span), 'Manager');
});

test('a cut prose answer counts omitted passages without assuming rank order in compact mode', () => {
  const raw = [{ status: 'evidence', evidence: Array.from({ length: 6 }, (_, i) => item(`guide.md:${i * 10 + 1}`, `${i} ${'passage text '.repeat(60)}`)) }];
  const result = packRetrieval(batch({ ask: 'q', queries: ['passage'] }), raw, { ...options, budget: 700 });
  assert.match(renderRetrieval(result), /^Q1 partial output_cap \+\d lower-ranked E1/);
  const compact = packRetrieval(batch({ ask: 'q', queries: ['passage'] }), [{ ...raw[0], compact: true }], { ...options, budget: 700 });
  assert.match(renderRetrieval(compact), /^Q1 partial output_cap \+\d omitted E1/);
});

test('a Markdown table rule without spaces still labels rows, and a bare --- line is not a rule', async () => {
  const { textRecords } = await import('../plugin/skills/doktimoi/scripts/source-records.mjs');
  const table = textRecords({ location: 'lines:1-3', text: '| Step | Owner |\n|---|:--:|\n| Count | Team |' });
  assert.deepEqual(table.at(-1).fields.map(f => f.label), ['Step', 'Owner']);
  const plain = textRecords({ location: 'lines:1-3', text: 'Step | Owner\n---\nCount | Team' });
  assert.ok(plain.every(r => r.kind !== 'header'));
});

test('evidence is numbered in question order, keeps known items and prints each heading chain on one line', () => {
  const request = { ...batch({ ask: 'q' }, { ask: 'r' }), fingerprints: true };
  const context = [{ ref: 'a.md:1', text: '# Stock' }, { ref: 'a.md:9', text: '## Counts' }];
  const raw = [
    { status: 'evidence', evidence: [{ ...item('a.md:20', 'First passage of the first question.'), context }, item('a.md:40', 'Second passage of the first question.')] },
    { status: 'evidence', evidence: [item('b.md:5', 'Passage of the second question.')] },
  ];
  const first = packRetrieval(request, raw, options);
  assert.deepEqual(first.questions.map(q => q.evidence), [['E1', 'E2'], ['E3']]);
  assert.deepEqual(first.evidence.map(e => [e.id, e.ref]), [['E1', 'a.md:20'], ['E2', 'a.md:40'], ['E3', 'b.md:5']]);
  assert.match(renderRetrieval(first), /^E1 a\.md:20\na\.md:1,9 # Stock > ## Counts\nFirst passage/m);
  const known = [first.evidence[2].fingerprint];
  const repeat = packRetrieval({ ...request, known }, raw, options);
  assert.deepEqual(repeat.evidence.map(e => [e.id, !!e.known]), [['E1', false], ['E2', false], ['E3', true]]);
  assert.match(renderRetrieval(repeat), /^E3 b\.md:5\n\[unchanged\]/m);
  const shared = packRetrieval(request, [raw[1], { status: 'evidence', evidence: [item('c.md:1', 'Another passage.'), raw[1].evidence[0]] }], options);
  assert.deepEqual(shared.questions.map(q => q.evidence), [['E1'], ['E2', 'E1']]);
  assert.deepEqual(shared.evidence.map(e => e.ref), ['b.md:5', 'c.md:1']);
});

test('padded Markdown tables are compacted in output only, and a padded table passage prints within the budget', () => {
  const padded = `| Name${' '.repeat(40)} | Count${' '.repeat(30)} |\n| ${'-'.repeat(44)} | ${'-'.repeat(35)} |\n| Pump${' '.repeat(40)} | 4${' '.repeat(34)} |`;
  assert.equal(compactTables(padded), '| Name | Count |\n| --- | --- |\n| Pump | 4 |');
  assert.equal(compactTables('Plain  text  stays\n  | a | b |  \n'), 'Plain  text  stays\n| a | b |\n');
  const table = Array.from({ length: 12 }, (_, i) => padded.split('\n')[2].replace('Pump', 'Pump' + i)).join('\n');
  const raw = [{ status: 'evidence', evidence: [item('guide.md:1-12', table)] }];
  const result = packRetrieval(batch({ ask: 'How many pumps?', queries: ['pump'] }), raw, { ...options, budget: 300 });
  assert.equal(result.questions[0].status, 'evidence');
  assert.match(renderRetrieval(result), /\| Pump11 \| 4 \|/);
  assert.equal(result.evidence[0].text, table);
});

test('a passage larger than the whole budget prints as a cut excerpt instead of no evidence', () => {
  const text = Array.from({ length: 400 }, (_, i) => `line ${i} of an unusually long passage`).join('\n');
  const result = packRetrieval({ ...batch({ ask: 'q', queries: ['passage'] }), fingerprints: true }, [{ status: 'evidence', evidence: [item('guide.md:1-400', text)] }], { ...options, budget: 200 });
  const output = renderRetrieval(result);
  assert.match(output, /^Q1 partial output_cap E1 read guide\.md:1-400/m);
  assert.match(output, /\[Excerpt cut to fit the budget; read the reference for the rest\.\]/);
  assert.ok(tokens(output) <= 200);
  assert.equal(result.evidence[0].fingerprint, undefined);
});

test('one byte limit serves the CLI, packing and estimates', async () => {
  const { MAX_OUTPUT_BYTES } = await import('../plugin/skills/doktimoi/scripts/pack-retrieval.mjs');
  assert.equal(MAX_OUTPUT_BYTES, 20000);
  const fs = await import('node:fs/promises');
  for (const name of ['doktimoi.mjs', 'pack-retrieval.mjs', 'retrieve.mjs']) {
    const text = await fs.readFile(new URL(`../plugin/skills/doktimoi/scripts/${name}`, import.meta.url), 'utf8');
    assert.equal(text.match(/\b20000\b/g)?.length ?? 0, name === 'pack-retrieval.mjs' ? 1 : 0, name);
  }
});

test('a batch of more than 20 questions may print more, up to the inline limit', () => {
  const ask = count => {
    const questions = Array.from({ length: count }, (_, i) => ({ ask: `topic ${i}` }));
    // About 875 bytes each: it fits one share of a 20-question batch, not one of a 40-question batch.
    const raw = questions.map((_, i) => ({ status: 'evidence', evidence: [item(`notes/topic-${i}.md:1-12`, `Topic ${i} holds a plain sentence of ordinary words. `.repeat(17).trim())] }));
    const packed = packRetrieval(batch(...questions), raw, options);
    return { bytes: Buffer.byteLength(renderRetrieval(packed)), statuses: packed.questions.map(q => q.status) };
  };
  const full = ask(20), longer = ask(27), longest = ask(40);
  assert.ok(full.bytes <= 20000 && full.statuses.every(status => status === 'evidence'), JSON.stringify(full));
  assert.ok(longer.bytes > 20000 && longer.bytes <= 28000 && longer.statuses.every(status => status === 'evidence'), JSON.stringify(longer));
  assert.ok(longest.bytes > 20000 && longest.bytes <= 28000 && longest.statuses.includes('partial'), JSON.stringify(longest));
  assert.equal(longest.statuses.length, 40);
  assert.deepEqual([20, 25, 40].map(count => retrievalBudget(batch(...Array(count).fill({ ask: 'q' })))), [6000, 8400, 8400]);
  assert.equal(retrievalBudget(batch(...Array(40).fill({ ask: 'q' })), 9000), 6000, 'an explicit budget keeps its documented maximum');
});

test('every cut question of a full batch keeps the read of its next passage, the last ones too', () => {
  const questions = Array.from({ length: 20 }, (_, i) => ({ ask: `topic ${i}` }));
  // Each answer has a printable passage and a larger lower-ranked one that cannot fit.
  const raw = questions.map((_, i) => ({ status: 'evidence', evidence: [
    { ...item(`notes/topic-${i}.md:1-12`, `fact ${i} `.repeat(90)), proofGroup: `a${i}` },
    { ...item(`notes/topic-${i}-details.md:20-80`, `detail ${i} `.repeat(400)), proofGroup: `b${i}` },
  ] }));
  const result = packRetrieval(batch(...questions), raw, options);
  const cut = result.questions.filter(q => q.status === 'partial');
  assert.ok(cut.length >= 10, `${cut.length} cut`);
  for (const q of cut) {
    const n = Number(q.ordinal.slice(1)) - 1;
    assert.match(q.continuation, new RegExp(`^read notes/topic-${n}(?:-details)?\\.md:`), q.ordinal);
  }
});
