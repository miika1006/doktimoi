import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { analyseEvents, analyseRuns } from '../benchmarks/followups.mjs';

const call = (message, id, command) => ({ type: 'assistant', message: { id: message, content: [{ type: 'tool_use', id, name: 'Bash', input: { command } }] } });
const result = (id, text) => ({ type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: id, content: [{ type: 'text', text }] }] } });

// One batch, then a round with a read of the suggested file and an unrelated read, then a second batch.
const events = [
  { type: 'system', subtype: 'init' },
  { type: 'assistant', message: { id: 'm0', content: [{ type: 'tool_use', id: 's', name: 'Skill', input: {} }] } },
  call('m1', 'b1', 'doktimoi batch "/docs" --ask "pod budget" --ask "drain node"'),
  result('b1', 'Q1 partial output_cap +1 lower-ranked E1 read concepts/a.md:20-40\nQ2 evidence E2\nQ3 partial output_cap In no source as typed: x. narrow scope\n\nE1 concepts/a.md:1-19'),
  call('m2', 'r1', 'doktimoi read "/docs" "concepts/a.md:20-40"'),
  call('m2', 'r2', 'node "/p/doktimoi.mjs" read "/docs" "other/b.md:1-9"'),
  result('r1', 'text'),
  result('r2', 'text'),
  call('m3', 'b2', 'doktimoi batch "/docs" --ask "Drain node" --budget 2400'),
  result('b2', 'Q1 no_evidence In no source as typed: drain.'),
  call('m4', 'g', 'grep -r x /docs'),
];

test('follow-up analysis counts rounds, suggested reads, later batches and status reasons', () => {
  const report = analyseEvents(events);
  assert.equal(report.rounds, 5, 'parallel calls in one response share a round');
  assert.equal(report.doktimoiRounds, 3);
  assert.deepEqual(report.calls, { batch: 2, read: 2 });
  assert.deepEqual(analyseEvents([call('m1', 'u', 'doktimoi unread "/docs" --draft "plan.md"')]).calls, { unread: 1 });
  assert.equal(report.reads, 2);
  assert.equal(report.suggestedReads, 1, 'only the read of the file a partial line named');
  assert.equal(report.laterBatches, 1);
  assert.equal(report.repeatedAsks, 1, 'asks compare case-insensitively');
  assert.deepEqual(report.statuses, { 'partial output_cap': 2, evidence: 1, no_evidence: 1, 'in no source as typed': 2 });
});

test('follow-up analysis finds arm folders and skips an incomplete last line', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-followups-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  await fs.mkdir(path.join(root, 'plugin'));
  await fs.writeFile(path.join(root, 'plugin', '1-plugin.events.jsonl'), events.map(e => JSON.stringify(e)).join('\n') + '\n{"type":"assi');
  await fs.writeFile(path.join(root, 'README.md'), 'not an arm');
  const { runs, arms } = analyseRuns([root]);
  assert.equal(runs.length, 1);
  assert.equal(arms[path.join(root, 'plugin')].runs, 1);
  assert.equal(arms[path.join(root, 'plugin')].suggestedReads, 1);
});
