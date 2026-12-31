import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs/promises';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { frontMatterFields, matchesWhere, parseWhere, whereListing } from '../plugin/skills/doktimoi/scripts/front-matter.mjs';
import { openProject } from '../plugin/skills/doktimoi/scripts/doktimoi.mjs';

const { parse } = createRequire(fileURLToPath(new URL('../plugin/skills/doktimoi/package.json', import.meta.url)))('yaml');
const cli = fileURLToPath(new URL('../plugin/skills/doktimoi/scripts/doktimoi.mjs', import.meta.url));

test('front-matter fields are flat strings: lists give several values, nested objects and invalid YAML give none', () => {
  assert.deepEqual(frontMatterFields('---\r\nStatus: Accepted\r\ntags: [a, b, a]\r\ndate: 2024-01-05\r\nn: 3\r\nowner: {name: x}\r\nempty:\r\n---\r\n# T\r\n', parse),
    { status: ['Accepted'], tags: ['a', 'b'], date: ['2024-01-05'], n: ['3'] });
  assert.equal(frontMatterFields('# No front matter\n', parse), undefined);
  assert.equal(frontMatterFields('---\nkey: [unclosed\n---\n', parse), undefined);
  assert.equal(frontMatterFields('---\nowner: {name: x}\n---\n', parse), undefined);
  assert.equal(frontMatterFields(`---\nlong: ${'x'.repeat(300)}\n---\n`, parse).long[0].length, 128);
  assert.equal(Object.keys(frontMatterFields(`---\n${Array.from({ length: 80 }, (_, i) => `k${i}: v`).join('\n')}\n---\n`, parse)).length, 64);
});

test('--where is AND across keys and OR within a key, ignoring case, and rejects malformed options', () => {
  const where = parseWhere(['Status=accepted', 'status=Draft', 'tags=api']);
  assert.deepEqual(where, { status: ['accepted', 'draft'], tags: ['api'] });
  assert.ok(matchesWhere({ status: ['Accepted'], tags: ['billing', 'API'] }, where));
  assert.ok(!matchesWhere({ status: ['Accepted'] }, where));
  assert.ok(!matchesWhere(undefined, where));
  for (const bad of ['status', '=x', 'a b=c', 'k=', `k=${'x'.repeat(129)}`, 'k=line\nbreak']) assert.throws(() => parseWhere([bad]), /--where takes key=value/, bad);
});

test('whereListing names keys by frequency with their top values', () => {
  const files = [{ meta: { status: ['Accepted'], tags: ['a', 'b'] } }, { meta: { status: ['Accepted'] } }, {}];
  assert.equal(whereListing(files), 'Front-matter fields (search or batch --where key=value):\n  status: "Accepted" 2\n  tags: "a" 1, "b" 1');
  assert.equal(whereListing([{}]), '');
  assert.match(whereListing([{ meta: { k: Array.from({ length: 12 }, (_, i) => `v${i}`) } }]), /, \+2 more$/);
});

test('search and batch --where limit the sources and say how many lack the key; files --fields lists the fields', async t => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-where-'));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  await fs.mkdir(path.join(dir, 'adr'));
  await fs.writeFile(path.join(dir, 'adr', '1.md'), '---\nstatus: Accepted\ntags: [billing]\n---\n# ADR 1\n\nUse invoices for billing.\n');
  await fs.writeFile(path.join(dir, 'adr', '0.md'), '---\nstatus: Superseded\n---\n# ADR 0\n\nUse receipts for billing.\n');
  await fs.writeFile(path.join(dir, 'notes.md'), '# Notes\n\nBilling notes.\n');
  const project = await openProject(dir);
  await project.sync();
  await project.close();
  const run = (...args) => spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8', env: { ...process.env, DOKTIMOI_NO_SERVER: '1', DOKTIMOI_USAGE: '0' } });
  const search = run('search', dir, '--query', 'billing', '--where', 'status=accepted').stdout;
  assert.match(search, /invoices/);
  assert.doesNotMatch(search, /receipts|Billing notes/);
  assert.match(search, /\[--where "status=accepted": 1 source\(s\) searched\. 1 source\(s\) in scope lack status and were not searched\.\]/);
  const batch = run('batch', dir, '--ask', 'billing', '--where', 'status=accepted', '--where', 'status=superseded', '--path', 'adr').stdout;
  assert.match(batch, /invoices/);
  assert.match(batch, /receipts/);
  assert.match(run('batch', dir, '--ask', 'billing', '--where', 'status=accepted', '--exclude', 'adr/1.md').stdout, /^No indexed source in scope matches --where "status=accepted"\./);
  assert.match(run('read', dir, 'notes.md', '--where', 'a=b').stderr, /--where requires search or batch/);
  // v1 JSON takes where per question; an unmatched filter is a partial answer naming it, not an absence.
  const v1 = run('batch', dir, '--requests', JSON.stringify({ v: 1, questions: [
    { ask: 'billing', queries: ['billing'], where: ['status=superseded'] },
    { ask: 'billing', queries: ['billing'], where: ['status=draft'] },
  ] })).stdout;
  assert.match(v1, /^Q1 evidence /m);
  assert.match(v1, /receipts/);
  assert.doesNotMatch(v1, /invoices/);
  assert.match(v1, /^Q2 partial no_source_matches where status=draft files ROOT --fields lists the values$/m);
  assert.match(run('batch', dir, '--requests', '{"v":1,"questions":[{"ask":"a","queries":["a"],"where":["a b=c"]}]}').stderr, /where must be key=value/);
  assert.match(run('search', dir, '--query', 'x', '--where', 'a b=c').stderr, /--where takes key=value/);
  assert.doesNotMatch(run('files', dir).stdout, /Front-matter/);
  assert.match(run('files', dir, '--fields').stdout, /Front-matter fields \(search or batch --where key=value\):\n {2}status: "Accepted" 1, "Superseded" 1\n {2}tags: "billing" 1/);
  // A document that is new or changed since the last search counts as it is now.
  const added = path.join(dir, 'adr', '2.md');
  await fs.writeFile(added, '---\nstatus: Proposed\n---\n# ADR 2\n\nUse a ledger for billing.\n');
  assert.match(run('search', dir, '--query', 'billing', '--where', 'status=proposed').stdout, /ledger/);
  await fs.writeFile(added, '---\nstatus: Rejected\n---\n# ADR 2\n\nUse a ledger for billing.\n');
  assert.match(run('batch', dir, '--ask', 'billing', '--where', 'status=proposed').stdout, /^No indexed source in scope matches/);
});

test('--where holds in every form of a batch, and beside a --path in any spelling', async t => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-where-'));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  await fs.mkdir(path.join(dir, 'sub'));
  await fs.writeFile(path.join(dir, 'sub', 'a.md'), '---\nteam: a\n---\n# A\n\nThe invoice goes to the north office.\n');
  await fs.writeFile(path.join(dir, 'sub', 'b.md'), '---\nteam: b\n---\n# B\n\nThe invoice goes to the south office.\n');
  const project = await openProject(dir);
  await project.sync();
  await project.close();
  const run = (...args) => spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8', env: { ...process.env, DOKTIMOI_NO_SERVER: '1', DOKTIMOI_USAGE: '0' } }).stdout;
  // The last one names no source, so the whole folder is searched, still within the filter.
  for (const paths of [['sub'], ['sub/b.md', 'sub/a.md'], ['nowhere']]) {
    const batch = run('batch', dir, '--requests', JSON.stringify([{ queries: ['invoice'], paths }]), '--where', 'team=a');
    assert.match(batch, /north/, paths.join());
    assert.doesNotMatch(batch, /south/, paths.join());
  }
  assert.doesNotMatch(run('batch', dir, '--requests', '[{"queries":["invoice"],"paths":["sub/b.md"]}]', '--where', 'team=a'), /south/);
  for (const prefix of ['sub', 'sub/', './sub', path.join(dir, 'sub')]) {
    assert.match(run('search', dir, '--query', 'invoice', '--where', 'team=a', '--path', prefix), /north/, prefix);
    assert.match(run('search', dir, '--query', 'invoice', '--where', 'team=a', '--exclude', prefix), /^No indexed source in scope matches/, prefix);
  }
});
