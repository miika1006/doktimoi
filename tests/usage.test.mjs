import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { openProject } from '../plugin/skills/doktimoi/scripts/doktimoi.mjs';
import { logUsage, readUsage, summarizeUsage, usageEntry } from '../plugin/skills/doktimoi/scripts/usage.mjs';

const cli = fileURLToPath(new URL('../plugin/skills/doktimoi/scripts/doktimoi.mjs', import.meta.url));

async function folder(t) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-usage-'));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  await fs.mkdir(path.join(dir, '.doktimoi'), { recursive: true });
  return dir;
}

test('a usage entry counts v1 statuses by reason and holds no text of the output', () => {
  const entry = usageEntry({ command: 'batch', questions: 3, ms: 12.4, now: new Date('2026-12-01T10:00:00Z'),
    output: 'Q1 evidence E1\nQ2 partial output_cap secret-term\nQ3 no_evidence In no source as typed: secret.\n\nE1 a.md:1-2\nsecret' });
  assert.deepEqual(entry, { t: '2026-12-01T10:00:00.000Z', command: 'batch', questions: 3,
    statuses: { evidence: 1, 'partial output_cap': 1, no_evidence: 1 }, bytes: entry.bytes, ms: 12 });
  assert.ok(!JSON.stringify(entry).includes('secret'));
});

test('the log rotates past 1 MB, keeps one previous file, appends whole lines concurrently and is off with DOKTIMOI_USAGE=0', async t => {
  const dir = await folder(t);
  const file = path.join(dir, '.doktimoi', 'usage.jsonl');
  const entry = n => ({ t: new Date().toISOString(), command: 'search', questions: n, statuses: {}, bytes: 10, ms: 1 });
  await Promise.all(Array.from({ length: 50 }, (_, n) => logUsage(dir, entry(n))));
  const lines = (await fs.readFile(file, 'utf8')).trim().split('\n');
  assert.equal(lines.length, 50);
  assert.deepEqual(lines.map(line => JSON.parse(line).questions).sort((a, b) => a - b), Array.from({ length: 50 }, (_, n) => n));
  await fs.writeFile(file, 'x'.repeat(1024 * 1024 + 1));
  await logUsage(dir, entry(99));
  assert.equal((await fs.stat(`${file}.1`)).size, 1024 * 1024 + 1);
  assert.equal(JSON.parse(await fs.readFile(file, 'utf8')).questions, 99);
  await logUsage(dir, entry(100), { DOKTIMOI_USAGE: '0' });
  assert.equal((await fs.readFile(file, 'utf8')).trim().split('\n').length, 1);
});

test('readUsage keeps the last N days from both files and summarizeUsage prints measured shares only', async t => {
  const dir = await folder(t);
  const now = Date.parse('2026-12-17T12:00:00Z');
  const at = days => new Date(now - days * 864e5).toISOString();
  await fs.writeFile(path.join(dir, '.doktimoi', 'usage.jsonl.1'), `${JSON.stringify({ t: at(40), command: 'batch', statuses: { evidence: 5 }, bytes: 1, ms: 1 })}\n`
    + `${JSON.stringify({ t: at(2), command: 'batch', questions: 2, statuses: { evidence: 1, 'partial output_cap': 1 }, bytes: 300, ms: 40 })}\n`);
  await fs.writeFile(path.join(dir, '.doktimoi', 'usage.jsonl'), `${JSON.stringify({ t: at(1), command: 'read', questions: 1, statuses: {}, bytes: 100, ms: 20 })}\n{"torn`);
  const entries = await readUsage(dir, 30, now);
  assert.deepEqual(entries.map(entry => entry.command), ['batch', 'read']);
  const text = summarizeUsage(entries, 30);
  assert.match(text, /2 calls on 2 days/);
  assert.match(text, /batch: 1 calls, mean 300 output bytes and 40 ms per call/);
  assert.match(text, /evidence 50%, partial output_cap 50%, other partial 0%, no_evidence 0%/);
  assert.doesNotMatch(text, /sav/i);
  assert.match(summarizeUsage([], 7), /no search, batch or read calls logged/);
});

test('CLI calls log one line each without query text or paths, and status --usage summarizes them', async t => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-usage-cli-'));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  await fs.writeFile(path.join(dir, 'policy.md'), '# Returns\n\nThe return window is fourteen days.\n');
  const project = await openProject(dir);
  await project.sync();
  await project.close();
  const run = (...args) => spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8', env: { ...process.env, DOKTIMOI_NO_SERVER: '1' } });
  assert.equal(run('batch', dir, '--ask', 'return window', '--ask', 'zzqx nothing').status, 0);
  assert.equal(run('read', dir, 'policy.md:1-3').status, 0);
  assert.equal(run('batch', dir, '--small').status, 0);
  const log = await fs.readFile(path.join(dir, '.doktimoi', 'usage.jsonl'), 'utf8');
  assert.equal(log.trim().split('\n').length, 3, 'batch --small is logged like any batch');
  for (const secret of ['return', 'window', 'zzqx', 'policy', dir]) assert.ok(!log.includes(secret), secret);
  assert.deepEqual(JSON.parse(log.split('\n')[0]).statuses, { evidence: 1, no_evidence: 1 });
  const status = run('status', dir, '--usage', '--days', '7');
  assert.match(status.stdout, /Usage, last 7 days: 3 calls/);
  assert.match(run('search', dir, '--query', 'x', '--usage').stderr, /--usage and --days require status/);
});
