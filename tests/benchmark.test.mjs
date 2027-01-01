import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { auditRun, samePath, commandWords, commandGroups, loadBenchmarkTask, hybridEvidence, verifyArtifacts, validateCompetitor, claudeToCodexEvents, claudeModelRounds,copyCorpus, summarizeEvents, verifiedRounds, verifyCorpus,
  armInstructions, benchmarkPrompt, claudeArgs, codexArgs, doktimoiArgs, manifestFiles, autoOutcome, indexInstructions, semanticIndexState, subagentReturns, verifyExcerpts, subagentDefinition,
  SUBAGENT_NAME, OFFLINE_REPLAY_FILE, runnerHash } from '../benchmarks/agent-benchmark.mjs';
import { discoverRuns } from '../benchmarks/offline-metric.mjs';

test('Codex runs disable installed skills and isolate the debrief from the measured answer', () => {
  const values = { model: 'sample', effort: 'medium', debrief: true };
  const fresh = { workspace: 'folder', answer: 'answer.md' };
  const task = codexArgs(values, fresh);
  const followup = codexArgs(values, { resume: 'measured-session' });
  for (const args of [task, followup]) {
    for (const flag of ['--ignore-user-config', '--ignore-rules', 'skills.include_instructions=false',
      'skills.config=[{name="doktimoi",enabled=false}]', 'project_doc_max_bytes=0', 'web_search="disabled"']) assert.ok(args.includes(flag), flag);
    for (const feature of ['plugins', 'apps', 'hooks', 'memories']) assert.equal(args[args.indexOf(feature) - 1], '--disable');
    assert.ok(!args.includes('--ephemeral'));
  }
  assert.ok(task.includes('answer.md') && !task.includes('resume'));
  assert.deepEqual(followup.slice(-2), ['measured-session', '-']);
  assert.ok(followup.includes('resume') && followup.includes('read-only') && !followup.includes('-o'));
  assert.ok(codexArgs({ ...values, debrief: false }, fresh).includes('--ephemeral'));
});

test('the token check judges a task by its total and median, reports lost pairs and rejects incomplete comparisons', async t => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-pairs-'));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  const script = fileURLToPath(new URL('../benchmarks/check-token-pairs.mjs', import.meta.url));
  for (const [totals, status, output] of [
    [[100, 20, 100, 99, 100, 99], 0, /Total: files 300, Doktimoi 218, saved 82/],
    [[100, 20, 100, 150, 100, 90], 0, /Pair 2: .* saved -50 \(lost/],
    [[100, 100, 100, 100, 100, 100], 1, /Total: .* saved 0/],
    [[100, 90, 100, 90, 100, 200], 1, /Total: .* saved -80/],
    [[900, 110, 100, 110, 100, 110], 1, /Median: files 100, Doktimoi 110, saved -10/],
    [[100, 20, 100, 80], 0, /Median: files 100, Doktimoi 50, saved 50/],
    [[100, 20, 100, null], 1, /Incomplete doktimoi arm/],
  ]) {
    await writePairReport(dir, totals);
    const result = spawnSync(process.execPath, [script, String(totals.length / 2), dir], { encoding: 'utf8' });
    assert.equal(result.status, status, result.stderr);
    assert.match(result.stdout + result.stderr, output);
  }
  const other = path.join(dir, 'other');
  await fs.mkdir(other);
  await writePairReport(dir, [100, 100]);
  await writePairReport(other, [50, 50]);
  const mixed = spawnSync(process.execPath, [script, '1', dir, other], { encoding: 'utf8' });
  assert.equal(mixed.status, 1);
  assert.match(mixed.stderr, /Expected arm baseline/);
  if (process.platform !== 'win32') {
    const link = path.join(dir, 'check.mjs');
    await fs.symlink(script, link);
    const tie = spawnSync(process.execPath, [link, '1', dir], { encoding: 'utf8' });
    assert.equal(tie.status, 1);
    assert.match(tie.stdout, /saved 0/);
  }
});

test('a cheaper audited answer still needs the requested retrieval to have worked', async t => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-retrieval-'));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  const script = fileURLToPath(new URL('../benchmarks/check-token-pairs.mjs', import.meta.url));
  for (const [retrieval, audit, valid] of [
    ['lexical', { successfulDoktimoiCommands: 0 }, false],
    ['lexical', { doktimoiCommands: 1, operationErrors: [{ exitCode: 1 }] }, false],
    ['lexical', { doktimoiCommands: 2, operationErrors: [{ exitCode: 1 }] }, true],
    ['lexical', { successfulDoktimoiCommands: 1, operationErrors: [{ exitCode: 1 }] }, true],
    ['hybrid', { successfulHybridCommands: 0 }, false],
    ['hybrid', { successfulHybridCommands: 1 }, true],
    ['auto', { autoOutcomes: { failed: 1 } }, false],
    ['auto', { autoOutcomes: { failed: 0, lexical: 1 } }, true],
  ]) {
    await writePairReport(dir, [100, 50], retrieval, audit);
    const result = spawnSync(process.execPath, [script, '1', dir], { encoding: 'utf8' });
    assert.equal(result.status, valid ? 0 : 1, retrieval + ' ' + result.stderr);
    if (!valid) assert.match(result.stderr, /retrieval|hybrid|fallback/);
  }
});

/** Writes alternating totals with optional retrieval evidence for the treatment only. */
async function writePairReport(dir, totals, retrieval, audit = {}) {
  const runs = totals.filter(n => n !== null).map((totalTokens, i) => ({
    pair: Math.floor(i / 2) + 1, mode: i % 2 ? 'doktimoi' : 'baseline', totalTokens,
    usage: { input_tokens: totalTokens - 1, output_tokens: 1 },
    audit: { passed: true, ...(i % 2 ? { doktimoiCommands: 1, operationErrors: [], ...audit } : {}) },
  }));
  const report = { arm: 'both', platform: 'win32', node: '26', model: 'test', reasoningEffort: 'medium', codex: 'test',
    taskSha256: 'task', runnerSha256: 'runner', corpus: { manifestSha256: 'docs' }, retrieval, runs };
  await fs.writeFile(path.join(dir, 'summary.json'), JSON.stringify(report));
}

test('the audit accepts a skill read through a shell variable, but no document read', () => {
  const audit = command => auditRun(JSON.stringify({ type: 'item.completed', item: { type: 'command_execution', command: `/bin/bash -lc "${command}"`, exit_code: 0 } }), 'doktimoi');
  const setup = "N='/bin/node'; S=/p/skills/doktimoi; D=\"'$PWD/docs; ";
  assert.deepEqual([audit(`${setup}cat $S/SKILL.md'`).referenceReads, audit(`${setup}cat $S/SKILL.md'`).violations], [1, []]);
  assert.equal(audit(`${setup}cat \${S}/references/retrieve.md'`).referenceReads, 1);
  for (const files of ['$S/SKILL.md $D/a.md', '$S/SKILL.md $D/*', '$D/a.md', '$S/SKILL.md docs/a.md']) {
    assert.equal(audit(`${setup}cat ${files}'`).violations.length, 1, files);
  }
});

test('Codex PowerShell traces allow one skill read and reject corpus or chained reads', () => {
  const skill = fileURLToPath(new URL('../plugin/skills/doktimoi/SKILL.md', import.meta.url));
  const command = `"C:\\Tools\\pwsh.exe" -Command "Get-Content -LiteralPath '${skill}'"`;
  const audit = (command, workspace) => auditRun(JSON.stringify({ type: 'item.completed', item: { type: 'command_execution', command, exit_code: 0 } }), 'doktimoi', null, workspace);
  assert.equal(audit(command).referenceReads, 1);
  assert.equal(audit(command.replaceAll('\\', '\\\\')).referenceReads, 1);
  const reference = fileURLToPath(new URL('../plugin/skills/doktimoi/references/retrieve.md', import.meta.url));
  const limited = command.replace(skill, reference).slice(0, -1) + ' -TotalCount 180"';
  const positional = limited.replace('-LiteralPath ', '');
  for (const read of [limited, limited.replaceAll('\\', '\\\\'), limited.replace(reference, skill),
    positional, positional.replaceAll('\\', '\\\\'), positional.replace(reference, skill)]) {
    const result = audit(read);
    assert.equal(result.referenceReads, 1);
    assert.equal(result.doktimoiCommands, 0);
    assert.equal(result.passed, false);
  }
  for (const invalid of [limited.replace(reference, 'docs/manual.md'), limited.replace('-LiteralPath', '-Path'),
    positional.replace(reference, 'docs/manual.md'), positional.replace('180"', '180; Get-Content docs/manual.md"'),
    ...['*', '?', '[ab]'].map(pattern => positional.replace(reference, reference.replace('retrieve.md', pattern + '/../retrieve.md'))),
    limited.replace('180"', '-1"'), limited.replace('180"', '0"'), limited.replace('180"', '$n"'),
    limited.replace('180"', '1.5"'), limited.replace('180"', '1 -Raw"'),
    limited.replace('180"', '1; Get-Content docs/manual.md"'), limited.replace('180"', '1 | Get-Content"')]) {
    assert.equal(audit(invalid).violations.length, 1, invalid);
  }
  const batch = command.replace(/Get-Content .+/, String.raw`& 'C:\\tools\\node.exe' 'C:\\skills\\doktimoi\\scripts\\doktimoi.mjs' batch 'C:\\docs' --requests '{}'"`);
  assert.equal(audit(batch).doktimoiCommands, 1);
  const help = audit(batch.replace(/batch .+/, 'batch --help"'));
  assert.equal(help.referenceReads, 1);
  assert.equal(help.doktimoiCommands, 0);
  assert.equal(help.passed, false);
  const files = batch.replace(/batch .+/, "files 'C:\\docs'\"");
  const escaped = files.replaceAll('\\', '\\\\').replaceAll("'", '\\"');
  const literal = escaped.replace('node.exe\\" ', 'node.exe\\" --% ');
  assert.ok(literal.includes(' --% '));
  for (const flag of ['--help', 'help', '-h']) {
    const usage = literal.replace(/files .+/, flag + '"');
    const result = audit(usage);
    assert.equal(result.referenceReads, 1);
    assert.equal(result.doktimoiCommands, 0);
    assert.equal(result.passed, false);
    assert.equal(audit(usage.slice(0, -1) + '; Get-Content docs/manual.md"').violations.length, 1);
    assert.equal(audit(usage.slice(0, -1) + ' docs/manual.md"').violations.length, 1);
    for (const word of ['search', 'read', 'batch']) {
      const misleading = audit(usage.slice(0, -1) + ' docs/' + word + '.md"');
      assert.equal(misleading.doktimoiCommands, 0);
      assert.equal(misleading.passed, false);
    }
  }
  assert.equal(audit(literal.replace('docs', '%TEMP%')).violations.length, 1);
  for (const listing of [files, escaped, literal]) {
    assert.equal(audit(listing).filenameCommands, 1);
    assert.equal(audit(listing, 'C:\\').filenameCommands, 1);
    assert.equal(audit(listing, 'C:\\elsewhere').violations.length, 1);
    assert.equal(audit(listing).passed, false);
    assert.equal(audit(listing.slice(0, -1) + '; Get-Content docs/manual.md"').violations.length, 1);
  }
  for (const separator of [' && ', '\n', '; ']) {
    const mixed = 'Get-Content docs/manual.md' + separator + "node 'C:/tools/scripts/doktimoi.mjs' batch --help";
    assert.equal(audit(mixed).violations.length, 1);
  }
  assert.equal(audit(batch.replace('batch', 'batch; Get-Content docs/manual.md')).passed, false);
  assert.equal(audit(command.replace(skill, 'docs/manual.md')).violations.length, 1);
  assert.equal(audit(command.slice(0, -1) + '; Get-Content docs/manual.md"').violations.length, 1);
});

test('qualifier screens recognize inclusive countdown citations and Pod creation permissions', async t => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-qualifiers-'));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  const refs = [':995-1012', '#L1008', ':1007–1009', ':1701-1701', ':10080', ':999-1007'];
  const permissions = ['Pod-creation permission', 'Pod creation permissions', 'create a Pod', 'Pod creation time', 'Pod deletion permission', ''];
  const gates = ['StatefulSetAutoDeletePVC', 'feature gate', 'feature-gate prerequisite', 'feature-gates/', 'other feature‑gate settings', ''];
  for (const [i, ref] of refs.entries()) await fs.writeFile(path.join(dir, i + '.answer.md'), [`pod-v1.md${ref}`, permissions[i], gates[i]].join('\n'));
  const script = fileURLToPath(new URL('../benchmarks/claude/qualifier-check.mjs', import.meta.url));
  const run = spawnSync(process.execPath, [script, dir], { encoding: 'utf8' });
  assert.equal(run.status, 0, run.stderr);
  const lines = run.stdout.trim().split('\n');
  assert.deepEqual(lines.map(line => line.includes('+statefulSetGate')), [true, true, false, false, false, false]);
  assert.deepEqual([...run.stderr.matchAll(/(\d+)\.answer\.md mentions/g)].map(match => match[1]), ['2', '4']);
  for (const flag of ['+countdownLine1008', '+createPodSecretAccess']) {
    assert.deepEqual(lines.map(line => line.includes(flag)), [true, true, true, false, false, false]);
  }
});

test('benchmark counts provider tokens without double-counting cache or reasoning', () => {
  const events = [
    { type: 'thread.started', thread_id: 'fresh-thread' },
    { type: 'item.completed', item: { type: 'command_execution', exit_code: 0, aggregated_output: 'evidence' } },
    { type: 'turn.completed', usage: { input_tokens: 1000, cached_input_tokens: 800, output_tokens: 200, reasoning_output_tokens: 100 } },
  ];
  const encode = list => list.map(e => JSON.stringify(e)).join('\n');
  const result = summarizeEvents(encode(events));
  assert.equal(result.totalTokens, 1200);
  assert.equal(result.uncachedInputTokens, 200);
  assert.equal(result.commands, 1);
  assert.ok(result.toolOutputTokensEstimate > 0);
  assert.throws(() => summarizeEvents(encode(events.slice(0, 2))), /completed turn/);
  assert.throws(() => summarizeEvents(encode([...events, { type: 'turn.failed' }])), /completed turn/);
  const recovered = summarizeEvents(encode([...events.slice(0, -1), { type: 'error', message: 'Reconnecting' }, events.at(-1)]));
  assert.equal(recovered.totalTokens, 1200);
  assert.deepEqual(recovered.transportErrors, ['Reconnecting']);
});

test('large documentation fixture matches its pinned source checksums', async () => {
  const corpus = await verifyCorpus();
  assert.equal(corpus.files, 409);
  assert.equal(corpus.bytes, 8513875);
});

test('the Doktimoi arm may run a pure calculator, never code that reaches files, modules or the shell', () => {
  const raw = command => JSON.stringify({ type: 'item.completed', item: { type: 'command_execution', exit_code: 0, id: 'calc', command, aggregated_output: '1' } });
  for (const command of ['node -p "2900000000000 / 5619911"', 'node -p "(1500000000000 / 5619911).toFixed(2)"', 'node -p \'Math.round(7 / 3 * 100) / 100\'',
    'node -e "console.log(1.5 * 2 + 3)"', 'node.exe -p "100 * (3 - 1) % 7"', 'node -e "console.log(1); console.log(2)"', 'node -e "console.log(\'FIN 2024\', (3 / 2).toFixed(2))"',
    'node -e "const f=(a,b)=>(a/b).toFixed(2);console.log(f(298729432711.719,5619911),5572279-5519601,((5572279/5519601-1)*100).toFixed(3))"']) {
    assert.equal(auditRun(raw(command), 'doktimoi').calculationCommands, 1, command);
    assert.deepEqual(auditRun(raw(command), 'doktimoi').violations, [], command);
  }
  for (const command of ['node -p "require(\'fs\').readFileSync(\'a\')"', 'node -e "console.log(process.env)"', 'node -p "1; process.exit()"', 'node -p "1 + $(id)"',
    'node -p "1 + `id`"', 'node -p "Math.constructor"', 'node -p "(1).constructor"', 'node -e "console.log(1)" | cat', 'node -e "import(\'fs\')"', 'node -p "1" docs/secret.md',
    'node -p "1 > out.txt"', 'node -p ""', 'node script.js', 'node -p "1\\n2"',
    'node -e "const f=(fs)=>fs.readFileSync(1);console.log(f(1))"', 'node -e "const f=(a)=>a*2;console.log(process.pid)"', 'node -p "fs.constants.O_RDONLY + 1"', 'node -e "console.log(require(\'fs\').constants, 1)"', 'node -e "console.log(\'a\'.constructor, 1)"']) {
    const audit = auditRun(raw(command), 'doktimoi');
    assert.equal(audit.calculationCommands, 0, command);
    assert.equal(audit.violations.length, 1, command);
  }
});

test('a command without a completion is checked for bypasses but cannot prove retrieval', () => {
  const search = { id: 's', type: 'command_execution', command: 'node /a/scripts/doktimoi.mjs batch docs --ask "return window"' };
  const read = { id: 'r', type: 'command_execution', command: 'cat docs/answer.md' };
  const start = item => JSON.stringify({ type: 'item.started', item });
  const finish = item => JSON.stringify({ type: 'item.completed', item: { ...item, exit_code: 0 } });
  const partial = auditRun([start(search), start(read), finish(search)].join('\n'), 'doktimoi');
  assert.equal(partial.passed, false);
  assert.deepEqual(partial.violations, [{ id: read.id, command: read.command }]);
  assert.deepEqual(partial.unconfirmedCommands, [{ id: read.id, command: read.command }]);
  assert.equal(partial.doktimoiCommands, 1);
  assert.equal(auditRun(start(search), 'doktimoi').passed, false);
  assert.equal(auditRun([start(search), finish(read)].join('\n'), 'baseline').passed, false);
  const retry = auditRun([start(search), finish({ ...search, id: 'retry' })].join('\n'), 'doktimoi');
  assert.equal(retry.passed, true);
  assert.equal(retry.doktimoiCommands, 1);
  assert.equal(retry.unconfirmedCommands.length, 1);
  assert.equal(retry.operationErrors.length, 0);
});

test('benchmark audit requires real Doktimoi calls and flags bypasses and partial read errors', () => {
  const raw = items => items.map(item => JSON.stringify({ type: 'item.completed', item: { type: 'command_execution', exit_code: 0, ...item } })).join('\n');
  const small = { command: 'node "/skill/scripts/doktimoi.mjs" batch docs --small', aggregated_output: 'Q1 evidence E1\n\nE1 a.md:1-1\nHi\n[End of all indexed text: 1 files, 1 excerpts. No omitted excerpts.]' };
  assert.equal(auditRun(raw([small]), 'doktimoi').completeSmallReads, 1);
  for (const change of [{ exit_code: 1 }, { aggregated_output: 'Use normal v1' }, { command: small.command.replace('--small', '--help') }]) {
    assert.ok(!auditRun(raw([{ ...small, ...change }]), 'doktimoi').completeSmallReads);
  }
  const search = { id: 'search', command: 'node "/skill/scripts/doktimoi.mjs" batch docs --requests \'[{"queries":["a"]}]\'', aggregated_output: 'Q1\nsource.md:1-3\nEvidence.' };
  assert.equal(auditRun(raw([search]), 'doktimoi').passed, true);
  for (const failure of [{ exit_code: 1 }, { exit_code: null }, { aggregated_output: 'doktimoi: request failed' }]) {
    const failed = { ...search, ...failure };
    assert.equal(auditRun(raw([failed]), 'plugin').passed, false);
    const retry = auditRun(raw([failed, { ...search, id: 'retry' }]), 'plugin');
    assert.equal(retry.passed, true);
    assert.equal(retry.doktimoiCommands, 2);
    assert.equal(retry.successfulDoktimoiCommands, 1);
    assert.equal(retry.operationErrors.length, 1);
  }
  const files = { ...search, command: "/bin/zsh -lc \"rg --files docs -g '!**/.doktimoi/**' | head -70\"" };
  assert.equal(auditRun(raw([search, files]), 'doktimoi').filenameCommands, 1);
  for (const runtime of ['/opt/node/bin/node', 'C:\\Program Files\\nodejs\\node.exe']) {
    const listing = { command: `/bin/bash -lc '"${runtime}" "/skill/scripts/doktimoi.mjs" files "/w/docs"'` };
    const checked = auditRun(raw([search, listing]), 'doktimoi');
    assert.deepEqual([checked.passed, checked.filenameCommands], [true, 1], runtime);
    assert.equal(auditRun(raw([listing]), 'doktimoi').passed, false);
    assert.equal(auditRun(raw([listing]), 'baseline').passed, false);
    for (const invalid of ['other', './node', '/bin/notnode']) {
      const command = listing.command.replace(runtime, invalid);
      assert.equal(auditRun(raw([search, { command }]), 'doktimoi').passed, false);
    }
    const chained = listing.command.replace('"/w/docs"', '"/w/docs" && cat docs/a.md');
    assert.equal(auditRun(raw([search, { command: chained }]), 'doktimoi').passed, false);
  }
  for (const command of ['rg --files | head -n 5 docs/secret.md', 'rg --files && rg secret docs', 'rg --files --pre cat docs']) {
    assert.equal(auditRun(raw([search, { ...files, command }]), 'doktimoi').passed, false);
  }
  assert.equal(auditRun(raw([search]), 'doktimoi').hybridCommands, 0);
  assert.equal(auditRun(raw([{ ...search, command: `${search.command} --mode hybrid` }]), 'doktimoi').hybridCommands, 1);
  assert.equal(auditRun(raw([{ ...search, command: `${search.command} --mode auto` }]), 'doktimoi').hybridCommands, 1, 'auto mode uses the semantic index');
  const failedHybrid = auditRun(raw([{ ...search, command: `${search.command} --mode hybrid`, exit_code: 1, aggregated_output: 'Embedding error: Metal unavailable' }]), 'doktimoi');
  assert.equal(failedHybrid.hybridCommands, 1);
  assert.equal(failedHybrid.successfulHybridCommands, 0);
  assert.equal(auditRun(raw([{ ...search, command: `${search.command} --mode hybrid` }]), 'doktimoi').successfulHybridCommands, 1);
  assert.equal(auditRun(raw([{ ...search, command: search.command.replace('"queries"', '"mode":"hybrid","queries"') }]), 'doktimoi').hybridCommands, 1);
  assert.equal(auditRun(raw([search]), 'baseline').passed, false);
  assert.equal(auditRun(raw([search]), 'batched').passed, false);
  const bypass = { id: 'bypass', command: 'rg answer docs' };
  assert.equal(auditRun(raw([search, bypass]), 'doktimoi').passed, false);
  assert.equal(auditRun(raw([{ ...search, command: `${search.command}; sed -n '1,20p' docs/source.md` }]), 'doktimoi').passed, false);
  assert.equal(auditRun(raw([bypass]), 'baseline').passed, true);
  const partial = auditRun(raw([{ ...search, aggregated_output: 'good.md:1-3\nEvidence.\nmissing.md:1\n[Error: Unknown or obsolete chunk]' }]), 'doktimoi');
  assert.equal(partial.operationErrors.length, 1);
  assert.equal(partial.operationErrors[0].exitCode, 0);
});

test('fresh benchmark copies contain exactly the pinned documents and no local index', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-benchmark-copy-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  await copyCorpus(root);
  const files = (await fs.readdir(root, { recursive: true, withFileTypes: true }))
    .filter(item => item.isFile()).map(item => path.relative(root, path.join(item.parentPath, item.name)).split(path.sep).join('/')).sort();
  const manifest = JSON.parse(await fs.readFile(new URL('../examples/kubernetes/sources.json', import.meta.url), 'utf8'));
  assert.deepEqual(files, manifest.files.map(file => file.path.slice('docs/'.length)).sort());
  assert.ok(!(await fs.readdir(root)).includes('.doktimoi'));
});

test('Claude events count every model and cache token once and audit file tools like commands', () => {
  const encode = list => list.map(e => JSON.stringify(e)).join('\n');
  const use = (id, name, input) => ({ type: 'assistant', message: { content: [{ type: 'tool_use', id, name, input }] } });
  const result = (id, content, is_error = false) => ({ type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: id, content, is_error }] } });
  const events = [
    { type: 'system', subtype: 'init', session_id: 's1' },
    use('a', 'Read', { file_path: 'C:\\skill\\skills\\doktimoi\\SKILL.md' }), result('a', 'skill'),
    use('b', 'Bash', { command: 'node "C:\\skill\\scripts\\doktimoi.mjs" search C:/w/docs --query x' }), result('b', [{ type: 'text', text: 'a.md:1-2' }]),
    { type: 'result', subtype: 'success', is_error: false, result: 'memo', modelUsage: {
      big: { inputTokens: 10, cacheReadInputTokens: 800, cacheCreationInputTokens: 100, outputTokens: 50 },
      small: { inputTokens: 40, outputTokens: 5 } } },
  ];
  const converted = claudeToCodexEvents(encode(events));
  const summary = summarizeEvents(converted);
  assert.equal(summary.threadId, 's1');
  assert.equal(summary.totalTokens, 1005);
  assert.equal(summary.uncachedInputTokens, 150);
  const audit = auditRun(converted, 'doktimoi');
  assert.equal(audit.doktimoiCommands, 1);
  assert.equal(audit.referenceReads, 1);
  assert.equal(audit.passed, true);
  const bypass = claudeToCodexEvents(encode([...events.slice(0, 1), use('c', 'Grep', { pattern: 'x', path: 'C:\\w\\docs' }), result('c', 'hit'), events.at(-1)]));
  assert.equal(auditRun(bypass, 'doktimoi').passed, false);
  assert.equal(auditRun(bypass, 'baseline').passed, true);
  assert.throws(() => summarizeEvents(claudeToCodexEvents(encode([{ ...events.at(-1), is_error: true }]))), /completed turn/);
  // Parallel tool calls of one response arrive as separate events with the same message id.
  const block = id => ({ type: 'assistant', message: { id, content: [] } });
  assert.equal(claudeModelRounds(encode([block('m1'), block('m1'), result('a', 'x'), block('m2')])), 2);
});


test('competitor config pins source and requires explicit absolute search commands', () => {
  const config = { name: 'local-search', repository: 'https://github.com/example/search', commit: 'a'.repeat(40), sourcePath: path.resolve('/tmp/search'), skillPath: path.resolve('/tmp/search/SKILL.md'), instructions: 'Search only the supplied corpus.', setup: [], searchCommands: [{ command: process.execPath, argsPrefix: ['/tmp/search/cli.mjs', 'search'] }] };
  assert.equal(validateCompetitor(config), config);
  assert.throws(() => validateCompetitor({ ...config, commit: 'main' }), /pinned commit/);
  assert.throws(() => validateCompetitor({ ...config, searchCommands: [{ command: 'node', argsPrefix: ['search'] }] }), /Invalid competitor/);
  assert.throws(() => validateCompetitor({ ...config, searchCommands: [{ command: process.execPath, argsPrefix: [] }] }), /nonempty/);
});

test('competitor audit requires skill read and successful searches, rejects bypasses and shell expansion', () => {
  const config = { skillPath: '/skill/SKILL.md', searchCommands: [{ command: '/bin/tool', argsPrefix: ['search'] }], readCommands: [{ command: '/bin/tool', argsPrefix: ['get'] }] };
  const encode = commands => commands.map(command => JSON.stringify({ type: 'item.completed', item: { type: 'command_execution', command, exit_code: 0 } })).join('\n');
  const skill = 'cat /skill/SKILL.md', search = '/bin/tool search "pod scheduling"';
  assert.equal(auditRun(encode([skill, search, '/bin/tool get source.md']), 'competitor', config).passed, true);
  assert.equal(auditRun(encode([search]), 'competitor', config).passed, false);
  // The short name counts only for a tool that is configured with it.
  const named = { ...config, searchCommands: [{ ...config.searchCommands[0], alias: 'tool' }] };
  assert.equal(auditRun(encode([skill, 'tool search routing']), 'competitor', named).passed, true);
  assert.equal(auditRun(encode([skill, 'tool search routing']), 'competitor', config).passed, false);
  assert.equal(auditRun(encode([skill, search, 'tool query routing']), 'competitor', named).passed, false);
  const saved = 'C:/Users/me/.claude/projects/C--Temp-bench-run1/abc/tool-results/out.txt';
  assert.equal(auditRun(encode([skill, search, `cat "${saved}"`]), 'competitor', config, 'C:\\Temp\\bench-run1').passed, true);
  assert.equal(auditRun(encode([skill, search, `grep -n -i "routing" "${saved}"`]), 'competitor', config, 'C:\\Temp\\bench-run1').passed, true);
  assert.equal(auditRun(encode([skill, search, `grep -n routing docs/a.md "${saved}"`]), 'competitor', config, 'C:\\Temp\\bench-run1').passed, false);
  assert.equal(auditRun(encode([skill, search, `cat "${saved.replace('bench-run1', 'bench-run2')}"`]), 'competitor', config, 'C:\\Temp\\bench-run1').passed, false);
  assert.equal(auditRun(encode([skill, search, 'cat "C:/Users/me/.claude/projects/C--Temp-bench-run1/abc/tool-results/../../../secret.txt"']), 'competitor', config, 'C:\\Temp\\bench-run1').passed, false);
  assert.equal(auditRun(encode([skill, '/bin/tool get source.md']), 'competitor', config).passed, false);
  for (const bypass of ['rg answer docs', `${search}; cat docs/source.md`, `${search} | cat`, '/bin/tool search $(cat docs/source.md)', '/bin/tool search "$HOME"', '/bin/tool search docs/*']) {
    assert.equal(auditRun(encode([skill, search, bypass]), 'competitor', config).passed, false, bypass);
  }
  assert.equal(auditRun(encode([skill, `/bin/zsh -lc '${search}'`]), 'competitor', config).passed, true);
  assert.equal(auditRun(encode([`${skill}; ${search} && /bin/tool get source.md`]), 'competitor', config).passed, true);
  assert.equal(auditRun(encode([`/bin/zsh -lc '${skill}; ${search}'`]), 'competitor', config).passed, true);
  assert.deepEqual(commandGroups('/bin/zsh -lc \"/bin/tool search \\\"pod scheduling\\\"\"'), [['/bin/tool', 'search', 'pod scheduling']]);
  assert.deepEqual(commandWords('/bin/tool search "a; b"'), ['/bin/tool', 'search', 'a; b']);
  const failedSkill = encode([skill, search]).split('\n').map(JSON.parse); failedSkill[0].item.exit_code = 1;
  assert.equal(auditRun(failedSkill.map(JSON.stringify).join('\n'), 'competitor', config).passed, false);
  const failedEvents = encode([skill, search]).split('\n').map(JSON.parse); failedEvents[1].item.exit_code = 1;
  assert.equal(auditRun(failedEvents.map(JSON.stringify).join('\n'), 'competitor', config).passed, false);
});


test('competitor targeted source reads record returned paths after successful search', () => {
  const config = { skillPath: '/skill/SKILL.md', searchCommands: [{ command: '/bin/tool', argsPrefix: ['search'] }] };
  const items = [
    { command: 'cat /skill/SKILL.md', exit_code: 0 },
    { command: '/bin/tool search pods', exit_code: 0, aggregated_output: '{"path":"/docs/pods.md","snippet":"evidence"}' },
    { command: "sed -n '12,24p' /docs/pods.md", exit_code: 0 },
  ];
  const encode = () => items.map(item => JSON.stringify({ type: 'item.completed', item: { type: 'command_execution', ...item } })).join('\n');
  assert.equal(auditRun(encode(), 'competitor', config, path.parse(process.cwd()).root).passed, true);
  items[2].command = 'cat /docs/other.md';
  const linked = auditRun(encode(), 'competitor', config, path.parse(process.cwd()).root);
  assert.equal(linked.passed, true);
  assert.equal(linked.targetedReads[0].wasReturned, false);
  items[2].command = 'cat /docs/pods.md'; items[1].exit_code = 1;
  assert.equal(auditRun(encode(), 'competitor', config, path.parse(process.cwd()).root).passed, false);
  items[1].exit_code = 0;
  // Same content as single cats, file listings as in the Doktimoi arm, and regex escapes bash keeps literal.
  for (const command of ['cat /docs/pods.md /docs/other.md', 'nl -ba /docs/pods.md', 'cat -n /docs/pods.md /docs/other.md', 'head -n 40 /docs/pods.md', 'tail -20 /docs/pods.md', 'nl /docs/pods.md', 'find /docs -type f -name "2017-10*"', 'ls -R /docs', 'ls -la /docs/pages', '/bin/tool --help', '/bin/tool --rga-list-adapters', '/bin/tool search "Up to \\$766,865" /docs', '/bin/tool search -i "kuusi$|kuukautta" /docs', '/bin/tool search "end$"', '/bin/tool search -i "2\\.2\\.3" /docs', '/bin/tool search "\\bSSE\\b|server-sent"']) {
    items[2].command = command;
    assert.equal(auditRun(encode(), 'competitor', config, path.parse(process.cwd()).root).passed, true, command);
  }
  for (const command of ['cat /docs/pods.md /outside/x.md', 'cat -v /docs/pods.md', 'tail -f /docs/pods.md', 'head -c 100 /docs/pods.md', 'nl -ba /outside/x.md', 'find /docs -name "*.md" -exec cat {} +', 'ls /docs/*.md', 'ls -R /docs | cat', '/bin/tool -c "print(1)"', '/bin/tool --root=/outside', '/bin/tool', '/bin/other --help', '/bin/tool search "$HOME"', '/bin/tool search "\\\\$HOME"', '/bin/tool search "${HOME}"', '/bin/tool search "$(id)"', '/bin/tool search "a$1"', '/bin/tool search "$?"', 'grep -r pods /docs']) {
    items[2].command = command;
    assert.equal(auditRun(encode(), 'competitor', config, path.parse(process.cwd()).root).passed, false, command);
  }
  // A read sed rejected before printing anything is an operation error; the same command that ran is a violation.
  items[2] = { command: 'nl -ba /docs/pods.md | sed -n 555-640', exit_code: 1, aggregated_output: 'Exit code 1\nsed: 1: "555-640\n": invalid command code -' };
  const typo = auditRun(encode(), 'competitor', config, path.parse(process.cwd()).root);
  assert.equal(typo.passed, true);
  assert.equal(typo.operationErrors.length, 1);
  items[2].exit_code = 0;
  assert.equal(auditRun(encode(), 'competitor', config, path.parse(process.cwd()).root).passed, false);
  items[2] = { command: 'nl -ba /docs/pods.md | sed -n 1,5p | cat', exit_code: 1, aggregated_output: 'sed: 1: "x": invalid command code x' };
  assert.equal(auditRun(encode(), 'competitor', config, path.parse(process.cwd()).root).passed, false);
});


test('competitor literal parser preserves quoted Windows drive paths', () => {
  const executable = String.raw`C:\Program Files\nodejs\node.exe`;
  const script = String.raw`C:\search\cli.mjs`;
  assert.deepEqual(commandWords(`"${executable}" "${script}" search pods`), [executable, script, 'search', 'pods']);
  assert.deepEqual(commandWords(`${JSON.stringify(executable)} ${JSON.stringify(script)} search pods`), [executable, script, 'search', 'pods']);
  assert.equal(commandGroups(`"${executable}" "${script}" search pods | more`), null);
});


test('competitor section paths allow numbered citation reads and only print-range pipes', () => {
  const config = { skillPath: '/skill/SKILL.md', searchCommands: [{ command: '/usr/bin/python3', argsPrefix: ['/skill/search.py'] }] };
  const items = [
    { command: 'cat /skill/SKILL.md', exit_code: 0 },
    { command: "/usr/bin/python3 /skill/search.py 'involuntary PDB' --library kubernetes --limit 2 --json", exit_code: 0,
      aggregated_output: JSON.stringify([{ path: '/docs/pods.md##Pod disruption budgets', snippet: 'Involuntary disruptions cannot be prevented by PDBs.' }]) },
    { command: "nl -ba /docs/pods.md | sed -n '1,20p;40,50p'", exit_code: 0 },
  ];
  const audit = () => auditRun(items.map(item => JSON.stringify({ type: 'item.completed', item: { type: 'command_execution', ...item } })).join('\n'), 'competitor', config, path.parse(process.cwd()).root);
  assert.equal(audit().passed, true);
  assert.equal(audit().referenceReads, 2);
  assert.deepEqual(audit().targetedReads[0].words, ['nl', '-ba', '/docs/pods.md', '|', 'sed', '-n', '1,20p;40,50p']);
  items[2].command = "sed -n '1,20p;40,50p' /docs/pods.md";
  assert.equal(audit().passed, true);
  for (const command of ["nl -ba /outside/other.md | sed -n '1,20p'", "cat /docs/pods.md | sed -n '1,20p'", "nl -ba /docs/pods.md | sed -n '1,20p;e cat /docs/other.md'", "nl -ba /docs/pods.md | sed -n '1,20p' | cat"]) {
    items[2].command = command;
    assert.equal(audit().passed, false, command);
  }
});


test('competitor tool reference reads stay inside its Markdown references directory', () => {
  const skillPath = path.resolve('/skill/SKILL.md');
  const reference = path.join(path.dirname(skillPath), 'references', 'cli-reference.md');
  const config = { skillPath, searchCommands: [{ command: '/bin/tool', argsPrefix: ['search'] }] };
  const audit = target => auditRun([`cat '${skillPath}'`, '/bin/tool search pods', `cat '${target}'`].map(command => JSON.stringify({ type: 'item.completed', item: { type: 'command_execution', command, exit_code: 0 } })).join('\n'), 'competitor', config);
  assert.equal(audit(reference).passed, true);
  assert.equal(audit(path.join(path.dirname(reference), 'nested', 'commands.md')).passed, true);
  for (const target of [path.join(path.dirname(reference), '..', 'source.md'), `${path.dirname(reference)}-other/cli.md`, reference.replace('.md', '.mjs'), 'references/cli-reference.md']) {
    assert.equal(audit(target).passed, false, target);
  }
});


test('competitor reads resolve corpus aliases, flag linked files and reject escaping paths', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-audit-paths-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const workspace = path.join(root, 'workspace'), docs = path.join(workspace, 'docs');
  const outside = path.join(root, 'outside');
  await fs.mkdir(docs, { recursive: true }); await fs.mkdir(outside);
  await fs.writeFile(path.join(docs, 'pods.md'), 'Pod evidence.');
  await fs.writeFile(path.join(outside, 'secret.md'), 'Outside corpus.');
  const alias = path.join(root, 'alias');
  await fs.symlink(workspace, alias, process.platform === 'win32' ? 'junction' : 'dir');
  await fs.symlink(outside, path.join(docs, 'escape'), process.platform === 'win32' ? 'junction' : 'dir');
  const config = { skillPath: '/skill/SKILL.md', searchCommands: [{ command: '/bin/tool', argsPrefix: ['search'] }] };
  const items = [
    { command: 'cat /skill/SKILL.md', exit_code: 0 },
    { command: '/bin/tool search pods', exit_code: 0, aggregated_output: JSON.stringify({ source: path.join(docs, 'pods.md') }) },
    { command: "nl -ba docs/pods.md | sed -n '1,20p'", exit_code: 0 },
  ];
  const audit = () => auditRun(items.map(item => JSON.stringify({ type: 'item.completed', item: { type: 'command_execution', ...item } })).join('\n'), 'competitor', config, alias);
  assert.equal(audit().passed, true);
  assert.equal(audit().targetedReads[0].wasReturned, true);
  for (const source of ['pods.md', 'docs/pods.md', path.join(alias, 'docs/pods.md')]) {
    items[1].aggregated_output = JSON.stringify({ source });
    assert.equal(audit().targetedReads[0].wasReturned, true, source);
  }
  items[2].command = 'cat docs/linked.md';
  assert.equal(audit().passed, true);
  assert.equal(audit().targetedReads[0].wasReturned, false);
  for (const file of ['docs/escape/secret.md', '../outside/secret.md', 'docs/../docs/pods.md', 'docs-other/pods.md', path.join(outside, 'secret.md')]) {
    items[2].command = `cat '${file}'`;
    assert.equal(audit().passed, false, file);
  }
  items[2].command = 'rg pods docs';
  assert.equal(audit().passed, false);
  items[2].command = 'cat docs/pods.md'; items[1].exit_code = 1;
  assert.equal(audit().passed, false);
  items.splice(1, 1);
  assert.equal(audit().passed, false);
});

test('competitor path diagnostics normalize Windows drive case and source-relative paths', () => {
  const config = { skillPath: '/skill/SKILL.md', searchCommands: [{ command: '/bin/tool', argsPrefix: ['search'] }] };
  const items = [
    { command: 'cat /skill/SKILL.md', exit_code: 0 },
    { command: '/bin/tool search pods', exit_code: 0, aggregated_output: 'concepts/pods.md' },
    { command: 'cat "c:/BENCH/docs/concepts/pods.md"', exit_code: 0 },
  ];
  const audit = () => auditRun(items.map(item => JSON.stringify({ type: 'item.completed', item: { type: 'command_execution', ...item } })).join('\n'), 'competitor', config, String.raw`C:\bench`);
  assert.equal(audit().passed, true);
  assert.equal(audit().targetedReads[0].wasReturned, true);
  items[2].command = 'cat "C:/elsewhere/pods.md"';
  assert.equal(audit().passed, false);
});


test('hybrid config requires pinned artifacts, native evidence and preflight', async t => {
  const config = { name: 'hybrid-search', repository: 'https://github.com/example/search', commit: 'a'.repeat(40), sourcePath: path.resolve('/tmp/search'), skillPath: path.resolve('/tmp/search/SKILL.md'), instructions: 'Use hybrid.', setup: [], searchCommands: [{ command: process.execPath, argsPrefix: ['search'] }], retrieval: 'hybrid', hybridEvidence: 'fidx-v2', backend: { requested: 'cpu' }, artifacts: [{ path: process.execPath, sha256: 'b'.repeat(64) }], preflight: { command: process.execPath, args: ['search', 'docs'] } };
  assert.equal(validateCompetitor(config), config);
  for (const key of ['hybridEvidence', 'backend', 'artifacts', 'preflight']) {
    const invalid = { ...config }; delete invalid[key];
    assert.throws(() => validateCompetitor(invalid), /Hybrid competitor/);
  }
  assert.throws(() => validateCompetitor({ ...config, hybridEvidence: 'trust-me' }), /native evidence/);
  validateCompetitor({ ...config, agentMinutes: 180 });
  for (const agentMinutes of [0, 1.5, '180']) assert.throws(() => validateCompetitor({ ...config, agentMinutes }), /agentMinutes/);
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-artifact-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const file = path.join(root, 'model.bin'); await fs.writeFile(file, 'pinned model');
  const artifact = { path: file, sha256: createHash('sha256').update('pinned model').digest('hex') };
  await verifyArtifacts([artifact]);
  await fs.writeFile(file, 'changed model');
  await assert.rejects(verifyArtifacts([artifact]), /artifact changed/);
});

test('fidx hybrid proof uses executed native mode and vector evidence, not suggestions', () => {
  const words = ['/bin/fidx', 'search', 'pods', '--mode', 'hybrid', '--json', '--guidance'];
  const config = { hybridEvidence: 'fidx-v2', searchCommands: [{ command: '/bin/fidx', argsPrefix: ['search'] }] };
  const payload = { schema: 'fidx.search.v2', status: 'ok', query: 'pods', request: { mode: 'hybrid' }, diagnostics: { execution: { complete: true } }, results: [{ sources: { lexical: 0.2, vector: 0.7 } }] };
  assert.equal(hybridEvidence(words, JSON.stringify(payload), config), true);
  assert.equal(hybridEvidence(words, 'native log [before]\n' + JSON.stringify(payload) + '\nnative log [after]', config), true);
  assert.equal(hybridEvidence([...words, '--mode=lexical'], JSON.stringify(payload), config), false);
  assert.equal(hybridEvidence(words, JSON.stringify({ ...payload, request: { mode: 'lexical' }, next_actions: [{ command: words }] }), config), false);
  assert.equal(hybridEvidence(words, JSON.stringify({ ...payload, results: [{ sources: { lexical: 0.2 } }] }), config), false);
  assert.equal(hybridEvidence(words, JSON.stringify({ ...payload, diagnostics: { execution: { complete: false } } }), config), false);
  assert.equal(hybridEvidence(words, JSON.stringify({ ...payload, query: 'unexecuted query' }), config), false);
  assert.equal(hybridEvidence(words, 'Error: no embedding model\n' + JSON.stringify(payload), config), false);
  assert.equal(hybridEvidence(words, JSON.stringify({ ...payload, results: {} }), config), false);
});

test('meme hybrid proof needs completed matching vector contributions from structured input', () => {
  const query = 'intent: Pod shutdown\nlex: grace period\nvec: pod termination sequence';
  const words = ['/bin/meme', 'query', query, '--format', 'json', '--explain'];
  const config = { hybridEvidence: 'meme-structured', searchCommands: [{ command: '/bin/meme', argsPrefix: ['query'] }] };
  const payload = [{ file: 'pods.md', explain: { vectorScores: [0.7], rrf: { contributions: [{ source: 'vec', queryType: 'vec', query: 'pod termination sequence', backendScore: 0.7 }] } } }];
  assert.equal(hybridEvidence(words, 'Structured search: 2 queries (lex+vec)\n' + JSON.stringify(payload), config), true);
  assert.equal(hybridEvidence(['/bin/meme', 'query', 'lex: grace period', '--explain'], JSON.stringify(payload), config), false);
  assert.equal(hybridEvidence(words, 'Structured search: 2 queries (lex+vec)\nError: inference failed', config), false);
  assert.equal(hybridEvidence(words, JSON.stringify([]), config), false);
  assert.equal(hybridEvidence(['/bin/meme', 'query', 'lex:\nvec: pod termination sequence', '--explain'], JSON.stringify(payload), config), false);
  assert.equal(hybridEvidence(words, JSON.stringify([{ explain: { vectorScores: [], rrf: { contributions: [] } } }]), config), false);
  const parsed = commandGroups(`/bin/meme query '${query}' --format json --explain`);
  assert.equal(hybridEvidence(parsed[0], JSON.stringify(payload), config), true);
});

test('qmd hybrid proof: a structured query that found documents with its vectors in place', () => {
  const config = { hybridEvidence: 'qmd-query', searchCommands: [{ command: '/bin/qmd', argsPrefix: ['query'], alias: 'qmd' }] };
  const words = commandWords(String.raw`qmd query $'intent: Find it\'s limit.\nlex: quokka\nvec: how many quokkas' -c docs`);
  assert.deepEqual(words, ['qmd', 'query', "intent: Find it's limit.\nlex: quokka\nvec: how many quokkas", '-c', 'docs']);
  assert.equal(hybridEvidence(words, 'qmd://docs/a.md:3 #abc123\nScore: 75%', config), true);
  assert.equal(hybridEvidence(words, 'qmd://docs/a.md:3\nWarning: 9 documents (90%) need embeddings.', config), false);
  assert.equal(hybridEvidence(words, 'No results found.', config), false);
  assert.equal(hybridEvidence(['qmd', 'search', 'quokka'], 'qmd://docs/a.md', config), false);
  assert.equal(hybridEvidence([...words, '--explain'], '[{"file":"qmd://docs/a.md","explain":{"vectorScores":[0.61]}}]', config), true);
  assert.equal(hybridEvidence([...words, '--explain'], '[{"file":"qmd://docs/a.md","explain":{"vectorScores":[]}}]', config), false);
  assert.deepEqual(commandGroups(String.raw`qmd query $'hyde: the server\'s store; see RBAC\nlex: etcd' -n 8; qmd get "#a1:2:3"`),
    [['qmd', 'query', "hyde: the server's store; see RBAC\nlex: etcd", '-n', '8'], ['qmd', 'get', '#a1:2:3']]);
  assert.equal(commandGroups(String.raw`qmd query $'a\'; rm b`), null);
  for (const unsafe of [String.raw`qmd query $'a\x41'`, 'qmd query $(pwd)', "qmd query $'a", 'qmd query $HOME']) assert.equal(commandWords(unsafe), null);
});

test('a GNO search counts as hybrid only when the vectors gave candidates', () => {
  const config = { hybridEvidence: 'gno-query', searchCommands: [{ command: '/bin/gno', argsPrefix: ['query'], alias: 'gno' }] };
  const words = ['gno', 'query', 'how many quokkas', '--fast'], found = '[#abc] gno://docs/a.md (score: 1.00)\n1 result(s) for "how many quokkas" (hybrid)';
  assert.equal(hybridEvidence(words, found, config), true);
  assert.equal(hybridEvidence(words, found.replace('(hybrid)', '(bm25_only)'), config), false);
  assert.equal(hybridEvidence(words, '{"results":[{"uri":"gno://docs/a.md"}],"meta":{"mode": "hybrid"}}', config), true);
  assert.equal(hybridEvidence([...words, '--explain'], `[explain] vector: 10 candidates (route=exact-vec0, N=85)\n${found}`, config), true);
  assert.equal(hybridEvidence([...words, '--explain'], `[explain] vector: 0 candidates\n${found}`, config), false);
  assert.equal(hybridEvidence(['gno', 'search', 'quokka'], found, config), false);
});

test('a competitor may answer over its own MCP server, and only over that one', async t => {
  const docs = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-mcp-arm-'));
  t.after(() => fs.rm(docs, { recursive: true, force: true }));
  const args = claudeArgs({ model: 'test-model', effort: 'medium' }, 'competitor', docs, { mcp: { name: 'gno', file: '/work/mcp.json' } });
  assert.equal(args[args.indexOf('--mcp-config') + 1], '/work/mcp.json');
  assert.ok(args.includes('--strict-mcp-config') && args.indexOf('mcp__gno') < args.indexOf('--disallowedTools'));
  assert.ok(!claudeArgs({ model: 'test-model', effort: 'medium' }, 'competitor', docs).includes('--mcp-config'));
  const config = { retrieval: 'hybrid', hybridEvidence: 'gno-query', skillPath: '/skill/SKILL.md', searchCommands: [{ command: '/bin/gno', argsPrefix: ['query'] }], mcp: { name: 'gno', search: ['gno_context'] } };
  const call = (name, text) => [{ type: 'assistant', message: { id: name, content: [{ type: 'tool_use', id: name, name, input: {} }] } },
    { type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: name, content: [{ type: 'text', text }] }] } }];
  const audit = (...calls) => auditRun(claudeToCodexEvents([...call('Read', ''), ...calls.flat()].map(event => JSON.stringify(event)).join('\n').replace('"input":{}', '"input":{"file_path":"/skill/SKILL.md"}')), 'competitor', config);
  const bundle = '{"e":[["gno://docs/a.md",1,9]],"r":["balanced",["lexicalSearch","semanticSearch"]]}';
  const good = audit(call('mcp__gno__gno_context', bundle), call('mcp__gno__gno_get', 'text'));
  assert.equal(good.passed, true);
  assert.deepEqual([good.successfulHybridCommands, good.successfulCompetitorCommands, good.violations.length], [1, 1, 0]);
  assert.equal(audit(call('mcp__gno__gno_context', bundle.replace('semanticSearch', 'reranking'))).passed, false, 'a bundle made by words alone is no hybrid search');
  assert.equal(audit(call('mcp__gno__gno_context', bundle), call('mcp__other__find', 'text')).violations.length, 1);
});

test('hybrid task audit requires native proof in a successful standalone search', () => {
  const config = { retrieval: 'hybrid', hybridEvidence: 'fidx-v2', skillPath: '/skill/SKILL.md', searchCommands: [{ command: '/bin/fidx', argsPrefix: ['search'] }] };
  const payload = { schema: 'fidx.search.v2', status: 'ok', query: 'pods', request: { mode: 'hybrid' }, diagnostics: { execution: { complete: true } }, results: [{ sources: { vector: 0.7 } }] };
  const items = [{ command: 'cat /skill/SKILL.md', exit_code: 0 }, { command: '/bin/fidx search pods --mode hybrid --json --guidance', exit_code: 0, aggregated_output: JSON.stringify(payload) }];
  const audit = () => auditRun(items.map(item => JSON.stringify({ type: 'item.completed', item: { type: 'command_execution', ...item } })).join('\n'), 'competitor', config);
  assert.equal(audit().passed, true);
  assert.equal(audit().successfulHybridCommands, 1);
  items[1].exit_code = 1;
  assert.equal(audit().passed, false);
  items[1].exit_code = 0; items[1].command += '; /bin/fidx search pods --mode lexical';
  assert.equal(audit().passed, false);
  items.pop();
  assert.equal(audit().passed, false);
});


test('benchmark task defaults to the existing task and hashes selected content', async t => {
  const original = await fs.readFile(new URL('../benchmarks/task.md', import.meta.url), 'utf8');
  const standard = await loadBenchmarkTask();
  assert.equal(standard.text, original);
  assert.equal(standard.sha256, createHash('sha256').update(original).digest('hex'));
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-benchmark-task-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const file = path.join(root, 'question.md'); await fs.writeFile(file, 'Which conditions apply?');
  const selected = await loadBenchmarkTask(file);
  assert.equal(selected.path, path.resolve(file));
  assert.equal(selected.text, 'Which conditions apply?');
  assert.notEqual(selected.sha256, standard.sha256);
  const copy = path.join(root, 'same-question.md'); await fs.copyFile(file, copy);
  assert.equal((await loadBenchmarkTask(copy)).sha256, selected.sha256);
  await fs.writeFile(file, 'A changed question.');
  assert.notEqual((await loadBenchmarkTask(file)).sha256, selected.sha256);
  await assert.rejects(loadBenchmarkTask(path.join(root, 'missing.md')), /ENOENT/);
});

test('Claude permission denials are recorded as attempts, not as executed reads', () => {
  const use = (id, name, input) => ({ type: 'assistant', message: { content: [{ type: 'tool_use', id, name, input }] } });
  const result = (id, content, is_error) => ({ type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: id, content, is_error }] } });
  const raw = [
    { type: 'system', subtype: 'init', session_id: 's' },
    use('a', 'Bash', { command: 'node "/skill/scripts/doktimoi.mjs" search "/w/docs" --query pods' }), result('a', 'pods.md:1-3\nPods', false),
    use('b', 'Read', { file_path: '/w/docs/pods.md' }), result('b', '<tool_use_error>File is in a directory that is denied by your permission settings.</tool_use_error>', true),
    { type: 'result', subtype: 'success', modelUsage: { m: { inputTokens: 1, outputTokens: 1 } } },
  ].map(e => JSON.stringify(e)).join('\n');
  const audit = auditRun(claudeToCodexEvents(raw), 'doktimoi', null, '/w');
  assert.equal(audit.passed, true);
  assert.equal(audit.deniedAttempts.length, 1);
  const approval = raw.replace('File is in a directory that is denied by your permission settings.', 'This Bash command contains multiple operations. The following part requires approval: xargs grep');
  assert.equal(auditRun(claudeToCodexEvents(approval), 'doktimoi', null, '/w').deniedAttempts.length, 1);
  for (const message of ['Permission to use Bash with command ls -R "/w/docs" has been denied.',
    "get-childitem targeting '/w/docs' was blocked. For security, Claude Code may only access files in the allowed working directories.",
    'Command contains a UNC path that could trigger network requests',
    'find reads a file by a relative path after a cd in a compound command; which file that is cannot be resolved statically while a Read() deny rule is configured',
    "grep from '/w/docs/pods.md' was blocked by a deny rule."]) {
    const refused = auditRun(claudeToCodexEvents(raw.replace('<tool_use_error>File is in a directory that is denied by your permission settings.</tool_use_error>', JSON.stringify(message).slice(1, -1))), 'doktimoi', null, '/w');
    assert.equal(refused.passed, true, message);
    assert.equal(refused.deniedAttempts.length, 1);
  }
  const visual = auditRun(claudeToCodexEvents(raw.replace('/w/docs/pods.md', '/w/docs/.doktimoi/visuals/0a1b.png').replace('<tool_use_error>File is in a directory that is denied by your permission settings.</tool_use_error>', 'image')), 'doktimoi', null, '/w');
  assert.equal(visual.passed, true);
  assert.equal(visual.visualReads, 1);
  const write = raw.replace(JSON.stringify(use('b', 'Read', { file_path: '/w/docs/pods.md' })), JSON.stringify(use('b', 'Write', { file_path: '/tmp/dump.py', content: '' })))
    .replace('File is in a directory that is denied by your permission settings.', 'Error: No such tool available: Write. Write is disabled for this session.');
  assert.equal(auditRun(claudeToCodexEvents(write), 'doktimoi', null, '/w').passed, true);
  const listing = (command, output) => auditRun(claudeToCodexEvents(raw.replace(JSON.stringify(use('b', 'Read', { file_path: '/w/docs/pods.md' })), JSON.stringify(use('b', 'Bash', { command })))
    .replace('<tool_use_error>File is in a directory that is denied by your permission settings.</tool_use_error>', output)), 'doktimoi', null, '/w');
  assert.equal(listing("find /w/docs -path '*/.doktimoi' -prune -o -type f -print", 'docs/pods.md').filenameCommands, 1);
  assert.equal(listing('cd "/w/docs" && find . -path ./.doktimoi -prune -o -type f -printf "%p %s\\n"', './pods.md 5').filenameCommands, 1);
  assert.equal(listing('node "/skill/scripts/doktimoi.mjs" files "/w/docs"', '1 sources\\npods.md').filenameCommands, 1);
  assert.equal(listing('find /w/docs -type f -exec cat {} +', 'Pods').passed, false);
  assert.equal(listing('cd /w/docs && find . -type f | xargs cat', 'Pods').passed, false);
  const failed = raw.replace('denied by your permission settings', 'missing');
  assert.equal(auditRun(claudeToCodexEvents(failed), 'doktimoi', null, '/w').passed, false);
});

test('competitor audit matches Windows commands and skill paths regardless of slashes and case', () => {
  const config = { skillPath: 'C:\\tools\\qmd\\SKILL.md', searchCommands: [{ command: 'C:\\tools\\meme.exe', argsPrefix: ['search'] }] };
  const items = [
    { command: 'cat "c:/tools/qmd/SKILL.md"', exit_code: 0 },
    { command: 'C:/Tools/meme.exe search pods', exit_code: 0, aggregated_output: 'docs/pods.md:1' },
  ];
  const raw = items.map((item, i) => JSON.stringify({ type: 'item.completed', item: { id: String(i), type: 'command_execution', ...item } })).join('\n');
  assert.equal(auditRun(raw, 'competitor', config).passed, true);
  assert.equal(samePath('/usr/bin/x', '/USR/bin/x'), false);
});

test('model rounds must reconcile with provider usage including cached input', () => {
  const warm = { input_tokens: 2, output_tokens: 0, cached_input_tokens: 0 };
  const real = { input_tokens: 6200, output_tokens: 70, cached_input_tokens: 6000 };
  assert.deepEqual(verifiedRounds([warm, real], real), [real]);
  assert.deepEqual(verifiedRounds([real], real), [real]);
  assert.equal(verifiedRounds([real, real], real), null);
  assert.equal(verifiedRounds([real], { ...real, cached_input_tokens: 0 }), null);
});

test('a selected corpus copy rejects changes to its frozen manifest and its source bytes', async t => {
  const base = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-manifest-'));
  t.after(() => fs.rm(base, { recursive: true, force: true }));
  const dest = path.join(base, 'copy');
  await fs.mkdir(path.join(base, 'docs'));
  const file = { path: 'docs/log.txt', bytes: 2, sha256: createHash('sha256').update('ok').digest('hex') };
  const manifest = { revision: 'first', files: [file] };
  const save = () => fs.writeFile(path.join(base, 'sources.json'), JSON.stringify(manifest));
  await save();
  await fs.writeFile(path.join(base, file.path), 'ok');
  const frozen = await verifyCorpus(base);
  await copyCorpus(dest, base, frozen.manifestSha256);
  assert.equal(await fs.readFile(path.join(dest, 'log.txt'), 'utf8'), 'ok');
  await fs.writeFile(path.join(base, file.path), 'NO');
  await assert.rejects(copyCorpus(dest, base, frozen.manifestSha256), /Corpus changed/);
  manifest.revision = 'second';
  await save();
  await assert.rejects(copyCorpus(dest, base, frozen.manifestSha256), /manifest changed/);
  file.path = 'docs/../key.txt';
  await save();
  await assert.rejects(copyCorpus(dest, base), /Invalid corpus path/);
});

test('trace auditing records v1 outcomes, actual modes and fallback even on exit zero', () => {
  const item = { id: 'r', type: 'command_execution', exit_code: 0, command: 'node "/skill/scripts/doktimoi.mjs" batch docs --metrics',
    aggregated_output: '{"questions":[{"ordinal":"Q1","actualMode":"lexical","vectorUsed":false,"fallback":"vector_error"}]}\nQ1 partial output_cap E1 read guide.md:2\nQ2 no_evidence\n\nE1 guide.md:1\nQ3 complete source text' };
  const audit = auditRun(JSON.stringify({ type: 'item.completed', item }), 'doktimoi');
  assert.deepEqual(audit.retrievalQuestions.map(q => [q.ordinal, q.status]), [['Q1', 'partial'], ['Q2', 'no_evidence']]);
  assert.equal(audit.retrievalQuestions[0].mode, 'lexical');
  assert.equal(audit.retrievalQuestions[0].fallback, 'vector_error');
  assert.equal(audit.cappedOutputs, 1);
  assert.equal(audit.emptySearches, 1);
});

test('plugin arm adds this checkout as a Claude Code plugin and otherwise keeps the Doktimoi arm arguments', async t => {
  const docs = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-plugin-arm-'));
  t.after(() => fs.rm(docs, { recursive: true, force: true }));
  await fs.mkdir(path.join(docs, 'guide'));
  await fs.mkdir(path.join(docs, '.doktimoi'));
  await fs.writeFile(path.join(docs, 'readme.md'), 'Readme');
  const values = { model: 'test-model', effort: 'medium' };
  const plugin = claudeArgs(values, 'plugin', docs), doktimoi = claudeArgs(values, 'doktimoi', docs);
  const repo = path.resolve(fileURLToPath(new URL('../plugin', import.meta.url)));
  const at = plugin.indexOf('--plugin-dir');
  assert.deepEqual(plugin.slice(at, at + 4), ['--plugin-dir', repo, '--setting-sources', 'project']);
  assert.ok(!doktimoi.includes('--plugin-dir'));
  const denied = args => args.slice(args.indexOf('--disallowedTools') + 1);
  assert.ok(denied(doktimoi).includes('Skill') && !denied(plugin).includes('Skill'), 'only the plugin arm may load the skill with the Skill tool');
  assert.ok(denied(plugin).includes('Grep') && denied(plugin).some(rule => /^Read\(.*\/guide\/\*\*\)$/.test(rule)) && !denied(plugin).some(rule => rule.includes('.doktimoi')));
  // Same model, limits, allow-list and denies: only the plugin directory and the Skill tool differ.
  assert.deepEqual(plugin.filter((arg, i) => i !== at && i !== at + 1), doktimoi.filter(arg => arg !== 'Skill'));
  // With vectors the session note asks for a draft file; the documents themselves stay closed to edits.
  const drafting = claudeArgs({ ...values, retrieval: 'auto' }, 'plugin', docs), edits = drafting.filter(arg => /^(?:Edit|Write)/.test(arg));
  assert.equal(edits.length, 2);
  assert.match(edits[0], /^Edit\(\/\/.*\/\*\.md\)$/);
  assert.ok(drafting.indexOf(edits[0]) < drafting.indexOf('--disallowedTools') && denied(drafting).includes(edits[1]) && edits[1].endsWith(`${path.basename(docs)}/**)`));
  assert.ok(claudeArgs({ ...values, retrieval: 'auto' }, 'doktimoi', docs).includes('Write'), 'every other arm keeps both tools denied');
});

test('ordinary file controls receive only the document location and the unmodified task on both hosts', () => {
  const docs = path.join(path.sep, 'w', 'docs'), task = 'Which conditions apply?\n';
  const expected = `The documentation corpus is in ${docs}.\n\n${task}`;
  for (const agent of ['codex', 'claude']) {
    const options = { agent, docs, task, runtime: 'custom-node', retrieval: 'lexical', office: true };
    assert.equal(armInstructions('baseline', options), '');
    assert.equal(armInstructions('batched', options), '');
    assert.equal(benchmarkPrompt({ ...options, mode: 'baseline', batch: true }), expected);
    const grouped = benchmarkPrompt({ ...options, mode: 'batched', batch: true });
    assert.match(grouped, /Group independent searches/);
    assert.doesNotMatch(grouped, /Node |custom-node|Grep|Glob|\brg\b|\bsed\b|zipfile|doktimoi/i);
    assert.ok(grouped.endsWith('\n\n' + task));
  }
});

test('plugin arm prompt names the corpus index but neither doktimoi nor SKILL.md, and the Doktimoi arm prompt is unchanged', () => {
  const options = { agent: 'claude', retrieval: 'lexical', skill: path.join(path.sep, 'repo', 'skills', 'doktimoi'), docs: path.join(path.sep, 'w', 'docs') };
  assert.equal(armInstructions('doktimoi', options), `Read and use the doktimoi skill at ${path.join(options.skill, 'SKILL.md')} for document content searches and reads. A lexical index is already built; no setup or semantic model is needed. <skill> is ${options.skill}; <folder> is ${options.docs}.`);
  assert.equal(armInstructions('plugin', options), 'A lexical index is already built; no setup or semantic model is needed.');
  const hybrid = armInstructions('plugin', { ...options, retrieval: 'hybrid' });
  assert.match(hybrid, /^A semantic index is already built with user-approved local embeddings\./);
  assert.doesNotMatch(hybrid, /doktimoi|SKILL\.md|<skill>|<folder>/);
});

test('plugin arm audit counts Skill loads and hook-approved launcher commands, and rejects other skills and bypasses', () => {
  const use = (id, name, input) => ({ type: 'assistant', message: { id: `m-${id}`, content: [{ type: 'tool_use', id, name, input }] } });
  const result = (id, content, is_error = false) => ({ type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: id, content, is_error }] } });
  const encode = list => claudeToCodexEvents([{ type: 'system', subtype: 'init', session_id: 's' }, ...list,
    { type: 'result', subtype: 'success', modelUsage: { m: { inputTokens: 1, outputTokens: 1 } } }].map(e => JSON.stringify(e)).join('\n'));
  const skill = [use('a', 'Skill', { skill: 'doktimoi:doktimoi' }), result('a', 'Launching skill: doktimoi:doktimoi')];
  const files = [use('b', 'Bash', { command: 'doktimoi files "/w/docs"' }), result('b', '2 sources\npods.md')];
  const status = [use('c', 'Bash', { command: 'doktimoi status "/w/docs"' }), result('c', '2 sources, lexical')];
  const search = [use('d', 'Bash', { command: 'doktimoi search "/w/docs" --query pods' }), result('d', 'pods.md:1-3\nPods')];
  const audit = auditRun(encode([...skill, ...files, ...status, ...search]), 'plugin', null, '/w');
  assert.equal(audit.passed, true);
  assert.deepEqual([audit.skillLoads, audit.launcherCommands, audit.doktimoiCommands, audit.filenameCommands, audit.referenceReads], [1, 3, 1, 1, 1]);
  // Windows runs reach the CLI through Node, since the PowerShell tool has no launcher on its PATH.
  const node = auditRun(encode([use('e', 'Bash', { command: 'node "/repo/skills/doktimoi/scripts/doktimoi.mjs" search "/w/docs" --query pods' }), result('e', 'pods.md:1-3')]), 'plugin', null, '/w');
  assert.deepEqual([node.passed, node.launcherCommands, node.doktimoiCommands], [true, 0, 1]);
  assert.equal(auditRun(encode([...skill, ...files]), 'plugin', null, '/w').passed, false, 'the plugin arm must still search with doktimoi');
  const other = auditRun(encode([use('f', 'Skill', { skill: 'pdf' }), result('f', 'Launching skill: pdf'), ...search]), 'plugin', null, '/w');
  assert.deepEqual([other.passed, other.violations], [false, [{ id: 'f', skill: 'pdf' }]]);
  assert.equal(auditRun(encode([...skill, ...search]), 'doktimoi', null, '/w').passed, false, 'the Doktimoi arm has no Skill tool');
  assert.equal(auditRun(encode(search), 'baseline', null, '/w').passed, false, 'a launcher search bypasses the control');
  assert.equal(auditRun(encode([...search, use('g', 'Grep', { pattern: 'pods', path: '/w/docs' }), result('g', 'pods.md')]), 'plugin', null, '/w').passed, false);
  const refused = auditRun(encode([use('h', 'Bash', { command: 'doktimoi search "/w/other" --query pods' }), result('h', 'This command requires approval', true), ...search]), 'plugin', null, '/w');
  assert.deepEqual([refused.passed, refused.deniedAttempts.length, refused.launcherCommands], [true, 1, 1], 'a refused launcher call is an attempt, not an approval');
  const help = auditRun(encode([use('i', 'Bash', { command: 'node "/repo/skills/doktimoi/scripts/doktimoi.mjs" help' }), result('i', 'Usage'), ...search]), 'doktimoi', null, '/w');
  assert.deepEqual([help.passed, help.referenceReads], [true, 1], 'usage text shows no document content');
  const unread = auditRun(encode([...search, use('j', 'Bash', { command: 'doktimoi unread "/w/docs" --ask "Which pods? All."' }), result('j', 'pods.md\n5-9 — Pods [1]')]), 'plugin', null, '/w');
  assert.deepEqual([unread.passed, unread.doktimoiCommands], [true, 2]);
  const write = (file, mode = 'plugin') => auditRun(encode([...search, use('k', 'Write', { file_path: file, content: 'x' }), result('k', 'File created')]), mode, null, '/w');
  assert.deepEqual([write('/w/plan.md').passed, write('/w/plan.md').drafts], [true, 1], 'a draft beside the documents, for unread --draft');
  for (const file of ['/w/docs/plan.md', '/w/plan.sh', '/elsewhere/plan.md', '/w/docs/../../plan.md']) assert.equal(write(file).passed, false, file);
  assert.equal(write('/w/plan.md', 'doktimoi').passed, false, 'only the plugin arm drafts');
  assert.deepEqual(doktimoiArgs(['C:\\repo\\bin\\doktimoi', 'read', 'C:/w/docs', 'a.md:1-2']), ['read', 'C:/w/docs', 'a.md:1-2']);
  assert.equal(doktimoiArgs(['node', 'other.mjs', 'search']), null);
});

test('plugin arms refuse Codex before creating the output folder', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-plugin-codex-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  for (const arm of ['plugin', 'batch-plugin']) {
    const run = spawnSync(process.execPath, [fileURLToPath(new URL('../benchmarks/agent-benchmark.mjs', import.meta.url)), '--agent', 'codex', '--arm', arm, '--output', path.join(root, 'out')], { encoding: 'utf8' });
    assert.equal(run.status, 1, arm);
    assert.match(run.stderr, /load the Claude Code plugin; use --agent claude/);
  }
  assert.deepEqual(await fs.readdir(root), []);
});

test('every SKILL.md ablation unit removes exactly one block and keeps the rest', async () => {
  const { UNITS, ablate } = await import('../benchmarks/skill-ablation.mjs');
  const skill = (await (await import('node:fs/promises')).readFile(new URL('../plugin/skills/doktimoi/SKILL.md', import.meta.url), 'utf8')).replace(/\r\n/g, '\n'); // Windows checkouts get CRLF; the CRLF case is checked below
  for (const { name, start } of UNITS) {
    const variant = ablate(skill, name);
    assert.ok(!variant.includes(start) && variant.length < skill.length, name);
    assert.match(variant, /^---\nname: doktimoi\n/, name);
    assert.ok(variant.includes('## Reading and correctness'), name);
    assert.doesNotMatch(variant, /\n\n\n/, name);
  }
  assert.ok(ablate(skill, 'citation').includes('Run each call as one literal command') && !ablate(skill, 'citation').includes('Use the requested citation format'));
  assert.equal(ablate(skill.replace(/\n/g, '\r\n'), 'refs'), ablate(skill, 'refs').replace(/\n/g, '\r\n'));
  assert.throws(() => ablate(skill, 'nope'), /Unknown unit/);
});

const runner = fileURLToPath(new URL('../benchmarks/agent-benchmark.mjs', import.meta.url));
const claudeEncode = list => list.map(e => JSON.stringify(e)).join('\n');
const claudeUse = (id, name, input, parent = null) => ({ type: 'assistant', parent_tool_use_id: parent, message: { id: `m-${id}`, content: [{ type: 'tool_use', id, name, input }] } });
const claudeResult = (id, content, parent = null, is_error = false) => ({ type: 'user', parent_tool_use_id: parent, message: { content: [{ type: 'tool_result', tool_use_id: id, content, is_error }] } });

test('held-out list manifests verify and copy like the pinned Kubernetes manifest', async t => {
  const base = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-list-manifest-'));
  t.after(() => fs.rm(base, { recursive: true, force: true }));
  await fs.mkdir(path.join(base, 'docs', 'law'), { recursive: true });
  await fs.writeFile(path.join(base, 'docs', 'law', 'a.md'), 'pykälä\n');
  const manifest = [{ local: 'docs/law/a.md', url: 'https://example.com/a.md', sha256: createHash('sha256').update('pykälä\n').digest('hex'), license: 'CC-BY-4.0' }];
  await fs.writeFile(path.join(base, 'sources.json'), JSON.stringify(manifest));
  assert.deepEqual(manifestFiles(manifest), [{ path: 'docs/law/a.md', sha256: manifest[0].sha256, bytes: undefined }]);
  assert.deepEqual(manifestFiles({ files: [{ path: 'docs/x', sha256: 'h', bytes: 1 }] }), [{ path: 'docs/x', sha256: 'h', bytes: 1 }]);
  assert.throws(() => manifestFiles({ list: [] }), /Unknown corpus manifest/);
  const frozen = await verifyCorpus(base);
  assert.deepEqual([frozen.files, frozen.bytes, frozen.revision], [1, Buffer.byteLength('pykälä\n'), undefined]);
  // The offline metric hashes a list manifest the same way, so replays still find these runs.
  assert.equal(frozen.manifestSha256, createHash('sha256').update(JSON.stringify(manifest)).digest('hex'));
  const dest = path.join(base, 'copy');
  await copyCorpus(dest, base, frozen.manifestSha256);
  assert.equal(await fs.readFile(path.join(dest, 'law', 'a.md'), 'utf8'), 'pykälä\n');
  await fs.writeFile(path.join(base, 'docs', 'law', 'a.md'), 'muutettu\n');
  await assert.rejects(verifyCorpus(base), /Corpus changed/);
  manifest[0].local = 'docs/../questions.json';
  await fs.writeFile(path.join(base, 'sources.json'), JSON.stringify(manifest));
  await assert.rejects(verifyCorpus(base), /Invalid corpus path/);
});

test('every held-out corpus under benchmarks/corpora verifies against its recorded hashes', async () => {
  for (const name of ['fi-law', 'go-docs', 'mixed-notes', 'node-api', 'open-records', 'pdf-office']) {
    const corpus = await verifyCorpus(fileURLToPath(new URL(`../benchmarks/corpora/${name}`, import.meta.url)));
    assert.ok(corpus.files > 0 && corpus.bytes > 0, name);
  }
});

test('auto retrieval names no mode in the prompt and its audit records what each auto search fell back to', () => {
  const options = { agent: 'claude', retrieval: 'auto', skill: path.join(path.sep, 'repo', 'skills', 'doktimoi'), docs: path.join(path.sep, 'w', 'docs') };
  for (const mode of ['doktimoi', 'plugin']) {
    const text = armInstructions(mode, options);
    assert.match(text, /semantic index is already built/);
    assert.doesNotMatch(text, /hybrid|auto|--mode|exact mode/i, mode);
  }
  assert.equal(armInstructions('plugin', options), indexInstructions('auto'));
  const search = (id, mode, output, exit_code = 0) => JSON.stringify({ type: 'item.completed', item: { id, type: 'command_execution', exit_code,
    command: `node "/repo/skills/doktimoi/scripts/doktimoi.mjs" search /w/docs --query "pod limits"${mode ? ` --mode ${mode}` : ''}`, aggregated_output: output } });
  const raw = [
    search('a', 'auto', 'pods.md:1-3\nPods'),
    search('b', 'auto', 'Note: No passage has every term of a query; these match some terms or the meaning of the first query. Results 2 match only by meaning and may lack the fact.\npods.md:1-3'),
    search('c', 'auto', 'Note: No passage has every term of a query; these match some terms. Use fewer or rarer terms, or one --query per phrasing, or --mode auto.\npods.md:1-3'),
    search('d', 'auto', 'Note: Vector fallback failed: model missing\npods.md:1-3'),
    search('e', null, 'pods.md:1-3'),
    JSON.stringify({ type: 'item.completed', item: { id: 'f', type: 'command_execution', exit_code: 0, command: `node "/repo/skills/doktimoi/scripts/doktimoi.mjs" batch /w/docs --requests '{"v":1,"mode":"auto","questions":[{"ask":"pod limits"}]}'`, aggregated_output: 'Q1 evidence\nE1 pods.md:1-3' } }),
    // A batch prints what its search by meaning could not do beside the evidence.
    ...['Searched by words only: model missing', '60 changed passages are searched by their words only; run embed to add them to the search by meaning.'].map((notice, i) => JSON.stringify({ type: 'item.completed', item: { id: `g${i}`, type: 'command_execution', exit_code: 0,
      command: 'doktimoi batch /w/docs --mode auto --requests questions.json', aggregated_output: `Q1 evidence\nE1 pods.md:1-3\n[${notice}]` } })),
  ].join('\n');
  const audit = auditRun(raw, 'doktimoi');
  assert.equal(audit.passed, true);
  assert.equal(audit.autoCommands, 7);
  assert.deepEqual(audit.autoOutcomes, { lexical: 2, partial: 1, semantic: 1, failed: 3, meaningOnlyNotes: 1 });
  assert.equal(audit.hybridCommands, 7, 'auto still counts as semantic retrieval as before');
  assert.deepEqual(autoOutcome('Q1 ... these match some terms or the meaning of the first query.\nQ2 ... these match some terms or the meaning of the first query.'), { semantic: 2, partial: 0, failed: 0, meaningOnlyNotes: 0 });
});

test('a lexical-only index reports no semantic state, so an auto run fails before its agent turn', async t => {
  const docs = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-auto-state-'));
  t.after(() => fs.rm(docs, { recursive: true, force: true }));
  assert.deepEqual(semanticIndexState(docs), { semantic: false, unembedded: null, models: [] });
  await fs.writeFile(path.join(docs, 'a.md'), '# Pods\n\nPods run containers.\n');
  const cli = fileURLToPath(new URL('../plugin/skills/doktimoi/scripts/doktimoi.mjs', import.meta.url));
  const build = spawnSync(process.execPath, [cli, 'build', docs], { encoding: 'utf8' });
  t.after(() => spawnSync(process.execPath, [cli, 'stop', docs], { stdio: 'ignore' }));
  assert.equal(build.status, 0, build.stderr);
  const state = semanticIndexState(docs);
  assert.deepEqual([state.semantic, state.models], [false, []]);
});

test('auto retrieval and the sub-agent arm refuse unsafe or unsupported setups before creating the output folder', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-auto-refuse-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const cases = [
    [['--agent', 'claude', '--arm', 'doktimoi', '--retrieval', 'auto'], /--retrieval auto needs --prepared FOLDER/],
    [['--agent', 'claude', '--arm', 'doktimoi', '--retrieval', 'semantic'], /--retrieval must be lexical, auto or hybrid/],
    [['--agent', 'codex', '--arm', 'subagent'], /use --agent claude/],
    [['--agent', 'claude', '--arm', 'batch-subagent', '--subagent-model', 'haiku; rm'], /--subagent-model/],
    [['--agent', 'claude', '--arm', 'doktimoi', '--offline-replay', 'maybe'], /--offline-replay must be include or exclude/],
  ];
  for (const [args, message] of cases) {
    const run = spawnSync(process.execPath, [runner, ...args, '--output', path.join(root, 'out')], { encoding: 'utf8' });
    assert.equal(run.status, 1, args.join(' '));
    assert.match(run.stderr, message);
  }
  assert.deepEqual(await fs.readdir(root), []);
});

test('sub-agent arm defines one retriever on the cheaper model and otherwise keeps the Doktimoi arm arguments', async t => {
  const docs = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-subagent-arm-'));
  t.after(() => fs.rm(docs, { recursive: true, force: true }));
  await fs.writeFile(path.join(docs, 'readme.md'), 'Readme');
  const values = { model: 'claude-opus-5-5', effort: 'medium', retrieval: 'lexical' };
  const skill = path.join(path.sep, 'repo', 'skills', 'doktimoi');
  const sub = claudeArgs(values, 'subagent', docs, { skill, subagentModel: 'haiku' }), doktimoi = claudeArgs(values, 'doktimoi', docs);
  const agents = JSON.parse(sub[sub.indexOf('--agents') + 1]);
  assert.deepEqual(Object.keys(agents), [SUBAGENT_NAME]);
  assert.equal(agents[SUBAGENT_NAME].model, 'haiku');
  assert.ok(agents[SUBAGENT_NAME].prompt.includes(path.join(skill, 'SKILL.md')) && agents[SUBAGENT_NAME].prompt.includes(docs));
  assert.match(agents[SUBAGENT_NAME].prompt, /EXCERPT <reference>[\s\S]*END EXCERPT/);
  assert.deepEqual(agents, subagentDefinition({ skill, docs, model: 'haiku' }));
  const allowed = args => args.slice(args.indexOf('--allowedTools') + 1, args.indexOf('--disallowedTools'));
  const denied = args => args.slice(args.indexOf('--disallowedTools') + 1);
  assert.ok(allowed(sub).includes('Agent') && !denied(sub).includes('Agent') && denied(doktimoi).includes('Agent'));
  assert.deepEqual(allowed(sub).filter(tool => tool !== 'Agent'), allowed(doktimoi));
  assert.deepEqual(denied(sub), denied(doktimoi).filter(tool => tool !== 'Agent'));
  const main = armInstructions('subagent', { agent: 'claude', retrieval: 'lexical', skill, docs });
  assert.match(main, new RegExp(`subagent_type "${SUBAGENT_NAME}"`));
  assert.doesNotMatch(main, /SKILL\.md|<skill>/, 'only the sub-agent is told how to use the skill');
});

test('sub-agent arm audit requires delegation, rejects main-agent retrieval and reports tokens per model', () => {
  const init = { type: 'system', subtype: 'init', session_id: 's' };
  const done = { type: 'result', subtype: 'success', total_cost_usd: 0.5, modelUsage: {
    'claude-opus-5-5': { inputTokens: 10, cacheReadInputTokens: 1000, cacheCreationInputTokens: 200, outputTokens: 300, costUSD: 0.4 },
    'claude-haiku-5': { inputTokens: 50, cacheReadInputTokens: 4000, outputTokens: 100, costUSD: 0.1 } } };
  const delegate = [claudeUse('a', 'Agent', { subagent_type: SUBAGENT_NAME, description: 'find', prompt: 'pod limits' }),
    claudeUse('b', 'Bash', { command: 'node "/repo/skills/doktimoi/scripts/doktimoi.mjs" search /w/docs --query "pod limits"' }, 'a'),
    claudeResult('b', 'pods.md:1-3\nPods have limits', 'a'),
    claudeResult('a', [{ type: 'text', text: 'EXCERPT pods.md:1-3\nPods have limits\nEND EXCERPT' }])];
  const raw = claudeEncode([init, ...delegate, done]);
  const converted = claudeToCodexEvents(raw);
  const audit = auditRun(converted, 'subagent', null, '/w');
  assert.deepEqual([audit.passed, audit.subagentCalls, audit.doktimoiCommands, audit.mainAgentCommands], [true, 1, 1, 0]);
  const summary = summarizeEvents(converted);
  assert.deepEqual(Object.keys(summary.modelUsage), ['claude-opus-5-5', 'claude-haiku-5']);
  assert.deepEqual(summary.modelUsage['claude-haiku-5'], { input_tokens: 4050, cached_input_tokens: 4000, cache_write_input_tokens: 0, output_tokens: 100, cost_usd: 0.1 });
  assert.equal(summary.totalTokens, 1210 + 300 + 4050 + 100, 'the total still counts every model once');
  const direct = claudeEncode([init, ...delegate, claudeUse('c', 'Bash', { command: 'node "/repo/skills/doktimoi/scripts/doktimoi.mjs" read /w/docs pods.md:1-3' }), claudeResult('c', 'Pods'), done]);
  const bypass = auditRun(claudeToCodexEvents(direct), 'subagent', null, '/w');
  assert.deepEqual([bypass.passed, bypass.mainAgentCommands], [false, 1]);
  const other = claudeEncode([init, claudeUse('d', 'Agent', { subagent_type: 'general-purpose', prompt: 'x' }), claudeResult('d', 'x'), ...delegate, done]);
  assert.equal(auditRun(claudeToCodexEvents(other), 'subagent', null, '/w').passed, false);
  assert.equal(auditRun(converted, 'doktimoi', null, '/w').passed, false, 'other arms still reject sub-agents');
  assert.equal(auditRun(claudeToCodexEvents(claudeEncode([init, claudeUse('a', 'Agent', { subagent_type: SUBAGENT_NAME }), claudeResult('a', 'nothing'), done])), 'subagent', null, '/w').passed, false, 'the retriever must still run doktimoi');
  assert.deepEqual(subagentReturns(raw), ['EXCERPT pods.md:1-3\nPods have limits\nEND EXCERPT']);
});

test('sub-agent excerpts verify only when their text occurs verbatim in the cited reference', () => {
  const texts = ['EXCERPT pods.md:1-4\nPods have   limits\n…\nset per container\nEND EXCERPT\r\nEXCERPT pods.md:1-4\nPods have no limits\nEND EXCERPT',
    'EXCERPT gone.md:1-2\nx\nEND EXCERPT', 'Pods have limits (paraphrased, no excerpt block)'];
  const reads = [];
  const result = verifyExcerpts(texts, reference => { reads.push(reference); return reference === 'pods.md:1-4' ? 'pods.md:1-4\nPods have limits.\nThey are set per container.' : null; });
  assert.deepEqual([result.returns, result.returned, result.verified, result.unformatted], [3, 3, 1, 1]);
  assert.deepEqual(result.unverified.map(u => u.reason), ['text not found verbatim in the reference', 'reference does not resolve']);
  assert.deepEqual(reads, ['pods.md:1-4', 'gone.md:1-2'], 'each reference is read once');
});

test('offline replay skips run folders that opt out, unless a folder is named directly', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-replay-optout-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const summary = { claude: '2.1', corpus: { manifestSha256: 'h' }, retrieval: 'lexical', taskPath: 'task.md', runs: [{ pair: 1, mode: 'doktimoi' }, { pair: 1, mode: 'baseline' }] };
  for (const folder of ['kube-2026', 'ablation-kube-scope', 'auto-kube']) {
    await fs.mkdir(path.join(root, folder));
    await fs.writeFile(path.join(root, folder, 'summary.json'), JSON.stringify(summary));
  }
  await fs.writeFile(path.join(root, 'auto-kube', OFFLINE_REPLAY_FILE), JSON.stringify({ replay: false, reason: 'excluded when recorded' }));
  const scanned = await discoverRuns([root], { exclude: ['ablation-*'] });
  assert.deepEqual(scanned.runs.map(run => run.folder), ['kube-2026']);
  assert.deepEqual(scanned.excluded.map(e => e.folder).sort(), ['ablation-kube-scope', 'auto-kube']);
  const named = await discoverRuns([path.join(root, 'auto-kube')]);
  assert.deepEqual([named.runs.length, named.excluded.length], [1, 0]);
});

test('the text of a question is not taken for a shell command', () => {
  const passed = command => auditRun(JSON.stringify({ type: 'item.completed', item: { id: 'a', type: 'command_execution', command, exit_code: 0, aggregated_output: 'E1 a.md:1-2' } }), 'doktimoi').passed;
  for (const command of [
    'doktimoi batch "/docs" --ask "tail call recursion" --ask "sort head first"',
    "doktimoi search '/docs' 'cat pictures'",
    '/bin/zsh -lc "node /p/scripts/doktimoi.mjs batch /docs --ask \\"tail call recursion\\""',
  ]) assert.equal(passed(command), true, command);
  for (const command of [
    'doktimoi batch "/docs" --ask "tail call" | tail -5',
    'doktimoi search "/docs" "x"; cat /docs/a.md',
    'doktimoi search "/docs" "$(cat /docs/a.md)"',
    'doktimoi search "/docs" "`tail /docs/a.md`"',
    // A text that stays in must not make the shell's own words between two quoted texts look quoted.
    'doktimoi batch "$D" --ask "a" | head -5; doktimoi read "$D" "a.md"',
    `doktimoi batch "/docs" --ask "what's $X" | tail -5; echo 'done'`,
    String.raw`doktimoi search /docs it\'s | tail -5; echo 'done'`,
    '/bin/zsh -lc "node /p/scripts/doktimoi.mjs batch /docs --ask \\"x\\"; cat /docs/a.md"',
  ]) assert.equal(passed(command), false, command);
});

test('the runner hash covers the isolation and audit rules', async () => {
  const hash = createHash('sha256');
  for (const file of ['agent-benchmark.mjs', 'shadowing-plugins.mjs']) hash.update(await fs.readFile(new URL('../benchmarks/' + file, import.meta.url)));
  assert.equal(await runnerHash(), hash.digest('hex'));
});
