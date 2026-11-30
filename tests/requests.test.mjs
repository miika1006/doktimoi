import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { parseBatch, validateV1 } from '../skills/doktimoi/scripts/requests.mjs';
import { execute, tokens } from '../skills/doktimoi/scripts/doktimoi.mjs';
import { packRetrieval, renderRetrieval } from '../skills/doktimoi/scripts/pack-retrieval.mjs';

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
  for (const q of [{ refs: ['guide.md:2-4'] }, { queries: ['one', 'two'] }, { compare }, { lookup },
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
    { ...batch({ ask: 'Q' }), command: 'build' }, batch(...Array(21).fill({ ask: 'Q' }))]) assert.throws(() => validateV1(input));
  for (const [key, value] of [['brief', true], ['mode', 'exact'], ['limit', 4], ['next', true], ['from', 1], ['budget', 255]]) {
    assert.throws(() => parseBatch('{"v":1,"questions":[{"ask":"q"}]}', { [key]: value }), new RegExp('--' + key));
  }
  assert.throws(() => parseBatch(' '.repeat(16384) + JSON.stringify(batch({ ask: 'ab' }))), /16 KiB/);
  assert.doesNotThrow(() => parseBatch(' '.repeat(16384) + '[{"queries":["a"]}]'));
  await assert.rejects(execute({}, { command: 'batch', values: {}, input: '{"v":1,"questions":[{"ask":3}]}' }), /ask/);
});

test('invalid inline and stdin v1 fail before starting a server or creating an index', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'request-validation-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const cli = fileURLToPath(new URL('../skills/doktimoi/scripts/doktimoi.mjs', import.meta.url));
  for (const args of [[], ['--requests', '{"v":2}']]) {
    const run = spawnSync(process.execPath, [cli, 'batch', root, ...args], { encoding: 'utf8', input: '{"v":2}' });
    assert.equal(run.status, 1);
    assert.match(run.stderr, /Unsupported batch request version/);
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
    const raw = questions.map((_, i) => ({ status: 'evidence', evidence: [item(`guide.md:${i + 1}`, sample)] }));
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
  const { openProject } = await import('../skills/doktimoi/scripts/doktimoi.mjs');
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
  const { openProject } = await import('../skills/doktimoi/scripts/doktimoi.mjs');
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
  assert.match(await run(['archive']), /No matching evidence/);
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
  const { supported } = await import('../skills/doktimoi/scripts/sources.mjs');
  for (const format of [...supported].map(ext => ext.slice(1)).concat('drawio.xml')) {
    assert.doesNotThrow(() => validateV1(batch({ ask: 'Find record', lookup: { ...lookup, in: { formats: [format] } } })), format);
  }
});
