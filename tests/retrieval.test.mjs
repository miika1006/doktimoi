import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createRequire, syncBuiltinESMExports } from 'node:module';
import childProcess, { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { checkRuntime, excerpt, execute, openProject, tokens, render, reference, warningBreakdown } from '../plugin/skills/doktimoi/scripts/doktimoi.mjs';
import { chunkMarkdown, inventory, safePath } from '../plugin/skills/doktimoi/scripts/sources.mjs';
import { openDatabase, openIndex } from '../plugin/skills/doktimoi/scripts/store.mjs';
import { fingerprint } from '../plugin/skills/doktimoi/semantic/index.mjs';

const require = createRequire(new URL('../plugin/skills/doktimoi/package.json', import.meta.url));
const XLSX = require('xlsx');

test('unsupported Node versions fail before loading native dependencies', () => {
  for (const version of ['20.18.0', '22.13.1', '22.15.1', '23.0.0', '25.0.0']) {
    assert.throws(() => checkRuntime(version), /quoted absolute path.*different PATH/);
  }
  for (const version of ['22.16.0', '22.22.2', '24.0.0', '24.15.0', '26.0.0']) checkRuntime(version);
});

async function fixture(t) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-test-'));
  const project = await openProject(root);
  t.after(async () => { await project.close(); await fs.rm(root, { recursive: true, force: true }); });
  return { root, project };
}

test('search updates changed, added and removed sources without a rebuild command', async t => {
  const { root, project } = await fixture(t);
  const file = path.join(root, 'rules.md');
  await fs.writeFile(file, '# Access\n\nProduction requires TLS. Never log DB_PASSWORD.');
  let result = await project.search(['DB_PASSWORD']);
  assert.match(result.payload.results[0].text, /Never log DB_PASSWORD/);
  const obsolete = result.payload.results[0].id;
  const stat = await fs.stat(file);
  await fs.writeFile(file, '# Access\n\nProduction requires mutual TLS. Never log DB_PASSWORD.');
  await fs.utimes(file, stat.atime, stat.mtime);
  result = await project.search(['mutual TLS']);
  assert.equal(result.metrics.changed, 1);
  assert.match(result.payload.results[0].text, /mutual TLS/);
  await assert.rejects(project.read(obsolete), /obsolete/);
  await fs.writeFile(path.join(root, 'new.md'), '# Exceptions\n\nTOKEN_EXCEPTION_7 requires approval.');
  result = await project.search(['TOKEN_EXCEPTION_7']);
  assert.equal(result.payload.results[0].source, 'new.md');
  await fs.unlink(path.join(root, 'new.md'));
  result = await project.search(['TOKEN_EXCEPTION_7']);
  assert.equal(result.payload.results.length, 0);
  assert.equal(result.metrics.removed, 1);
});

test('an unchanged search performs no document conversion/update', async t => {
  const { root, project } = await fixture(t);
  await fs.writeFile(path.join(root, 'notes.md'), '# Client\n\nThe renewal period is 12 months.');
  await project.sync();
  const result = await project.search(['renewal']);
  assert.equal(result.metrics.changed, 0);
  assert.equal(result.metrics.removed, 0);
  assert.match(result.payload.results[0].text, /12 months/);
});

test('an older converter cache is regenerated without changing its sources', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-migrate-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  await fs.writeFile(path.join(root, 'policy.md'), '# Policy\n\nPreserve the original rule.');
  let project = await openProject(root);
  try { await project.sync(); } finally { await project.close(); }
  const index = openIndex(path.join(root, '.doktimoi/index.sqlite'));
  try {
    const manifest = JSON.parse(index.manifest());
    delete manifest.converter;
    index.update({ manifest: JSON.stringify(manifest) });
  } finally { index.close(); }
  project = await openProject(root);
  try { assert.equal((await project.sync()).changed, 1); } finally { await project.close(); }
});

test('output stays within the token budget and marks partial evidence', async t => {
  const { root, project } = await fixture(t);
  await fs.writeFile(path.join(root, 'large.md'), '# Important\n\n' + 'The condition applies to this important account only. '.repeat(1500));
  const { payload } = await project.search(['important'], { budget: 300 });
  assert.ok(tokens(render(payload)) <= 300);
  assert.equal(payload.results[0].excerpt, true);
  assert.ok(payload.results.length > 0);
});

test('Markdown conditions and code fences remain intact', () => {
  const text = '# Production\n\nDo not disable TLS unless the isolated test environment is active.\n\n```md\n# This is not a heading\n```';
  const chunks = chunkMarkdown(text, 'rules.md');
  assert.equal(chunks.length, 1);
  assert.match(chunks[0].text, /Do not disable TLS unless/);
  assert.match(chunks[0].text, /```md\n# This is not a heading\n```/);
});

test('large lists split between complete items, preserving nested conditions and source lines', () => {
  const text = '# Rules\n\n' + Array.from({ length: 5 }, (_, i) => `${i + 1}. Rule ${i}: ${'Keep the stated limit. '.repeat(45)}\n   - Except when authorization is absent.\n   - Never waive this condition.\n`).join('\n');
  const chunks = chunkMarkdown(text, 'rules.md');
  assert.ok(chunks.length > 1);
  for (const item of chunks) {
    const [first, last] = item.location.slice('lines:'.length).split('-').map(Number);
    assert.equal(item.text, text.split('\n').slice(first - 1, last).join('\n'));
    for (const [, rule] of item.text.matchAll(/Rule (\d+)/g)) {
      assert.match(item.text, new RegExp(`Rule ${rule}:[\\s\\S]*Except when authorization is absent\\.[\\s\\S]*Never waive this condition\\.`));
    }
  }
  assert.equal(chunks.flatMap(item => [...item.text.matchAll(/Rule (\d+)/g)].map(match => match[1])).join(','), '0,1,2,3,4');
});

test('filename-only matches cannot outrank source evidence or masquerade as it', async t => {
  const { root, project } = await fixture(t);
  await fs.writeFile(path.join(root, 'startup-readiness-liveness.md'), '---\n\n# Unrelated\n\nNo behavior is documented here.');
  await fs.writeFile(path.join(root, 'lifecycle.md'), '# Probes\n\nStartup blocks readiness and liveness until initialization succeeds.');
  const { payload } = await project.search(['startup readiness liveness'], { limit: 1 });
  assert.equal(payload.results[0].source, 'lifecycle.md');
  assert.match(payload.results[0].text, /until initialization succeeds/);
  assert.equal((await project.search(['startup readiness liveness'], { paths: ['startup-readiness-liveness.md'] })).payload.results.length, 0);
});

test('a file or folder name completes a match the text cannot make, and only then', async t => {
  const { root, project } = await fixture(t);
  await fs.mkdir(path.join(root, 'stats'), { recursive: true });
  await fs.writeFile(path.join(root, 'stats', 'population.csv'), 'country,year,value\nNorway,2024,5572279\nSweden,2024,10569709\n');
  await fs.writeFile(path.join(root, 'stats', 'gdp.csv'), 'country,year,value\nNorway,2024,500886\nSweden,2024,604827\n');
  await fs.writeFile(path.join(root, 'notes.md'), '# Notes\n\nNorway has fjords.');
  // population is only a file name: with the text alone no passage holds every term.
  const named = await project.search(['Norway population 2024']);
  assert.equal(named.payload.results[0].source, 'stats/population.csv');
  assert.match(named.payload.results[0].text, /5572279/);
  // The text lacks a term, so the match is partial and labelled so: the partial-term passages
  // (notes.md has Norway) print beside it.
  assert.ok(named.payload.results.some(result => result.source === 'notes.md'));
  // A passage holding every term in its text is the only kind returned while one exists.
  const text = await project.search(['Norway fjords']);
  assert.deepEqual(text.payload.results.map(result => result.source), ['notes.md']);
});

test('a question holding a file\'s whole name ranks that file\'s matching passage first', async t => {
  const { root, project } = await fixture(t);
  await fs.writeFile(path.join(root, 'quick-tour.md'), '# Quick tour\n\nThis page is long enough to rank lower for its length. Create the workspace with the setup command, then open the editor and look around the menus before you continue.');
  await fs.writeFile(path.join(root, 'questions.md'), '# Quick tour workspace\n\nQuick tour workspace: the quick tour workspace.');
  const first = async query => (await project.search([query])).payload.results[0].source;
  assert.equal(await first('quick tour workspace'), 'quick-tour.md');
  // Part of the name, or a one-word name, is an ordinary query word.
  assert.equal(await first('tour workspace'), 'questions.md');
});

test('a query completed only by a file name keeps the best passage of each part, and a term in no source is not relaxed around', async t => {
  const { root } = await fixture(t);
  await fs.mkdir(path.join(root, 'stats'), { recursive: true });
  // Norway and Sweden rows far apart, so no passage of population.csv holds both.
  await fs.writeFile(path.join(root, 'stats', 'population.csv'), 'country,year,value\nNorway,2024,5572279\n' + 'Denmark,2023,5900000\n'.repeat(400) + 'Sweden,2024,10569709\n');
  await fs.writeFile(path.join(root, 'stats', 'gdp.csv'), 'country,year,gdp\nNorway,2024,500886\nSweden,2024,604827\n');
  const cli = fileURLToPath(new URL('../plugin/skills/doktimoi/scripts/doktimoi.mjs', import.meta.url));
  const run = queries => execFileSync(process.execPath, [cli, 'batch', root, '--requests', JSON.stringify({ v: 1, questions: [{ ask: 'x', queries }] })],
    { encoding: 'utf8', env: { ...process.env, DOKTIMOI_NO_SERVER: '1', DOKTIMOI_USAGE: '0' }, timeout: 30000, windowsHide: true });
  // gdp is in the text of gdp.csv, so query 1 matches fully and query 2 is the one relaxed.
  const relaxed = run(['Norway gdp 2024', 'Norway Sweden population 2024']);
  assert.match(relaxed, /5572279/);
  assert.match(relaxed, /10569709/);
  assert.match(relaxed, /Query 2: no passage has every term/);
  // An absent term means the folder may lack the fact: no near misses for that query.
  const absent = run(['Norway gdp 2024', 'Norway Sweden population zebrafish']);
  assert.match(absent, /In no source as typed: zebrafish/);
  assert.doesNotMatch(absent, /10569709/);
  // Without a word found only in a name, an unmatched query is not relaxed either.
  assert.doesNotMatch(run(['Norway gdp 2024', 'Norway Sweden value 2024']), /10569709/);
});

test('inline batches keep question-specific scopes and work without stdin', async t => {
  const { root } = await fixture(t);
  await fs.writeFile(path.join(root, 'a.md'), '# A\n\nALPHA matches the first question.');
  await fs.writeFile(path.join(root, 'b.md'), '# B\n\nBETA matches the second question.');
  const cli = fileURLToPath(new URL('../plugin/skills/doktimoi/scripts/doktimoi.mjs', import.meta.url));
  const requests = JSON.stringify([{ queries: ['ALPHA'], paths: ['a.md'] }, { queries: ['BETA'], paths: ['b.md'] }]);
  const output = execFileSync(process.execPath, [cli, 'batch', root, '--requests', requests], { encoding: 'utf8', env: { ...process.env, DOKTIMOI_NO_SERVER: '1' }, timeout: 30000, windowsHide: true });
  assert.match(output, /^Q1\na\.md:[\s\S]*ALPHA[\s\S]*Q2\nb\.md:[\s\S]*BETA/);
  const partialRequests = JSON.stringify([{ queries: ['ALPHA'], paths: ['a.md'] }, { queries: ['ALPHA'], paths: ['missing.md'] }, { queries: ['BETA'], paths: ['b.md'] }]);
  const partial = execFileSync(process.execPath, [cli, 'batch', root, '--requests', partialRequests], { encoding: 'utf8', env: { ...process.env, DOKTIMOI_NO_SERVER: '1' }, timeout: 30000, windowsHide: true });
  // An absent path widens only its own request, labelled; the others keep their filters.
  assert.match(partial, /^Q1\na\.md:[\s\S]*ALPHA[\s\S]*Q2\n\[No indexed source under --path missing\.md; searched all sources instead\.\]\na\.md:[\s\S]*ALPHA[\s\S]*Q3\nb\.md:[\s\S]*BETA/);
  assert.doesNotMatch(partial.split('Q3')[1], /ALPHA/);
});

test('batches reuse unused output space for later complete passages', async t => {
  const { root, project } = await fixture(t);
  const requests = [];
  for (let i = 0; i < 4; i++) {
    await fs.writeFile(path.join(root, `${i}.md`), `# Short\n\nSMALL_${i} needs approval.`);
    requests.push({ queries: [`SMALL_${i}`] });
  }
  const paragraph = 'BALANCED ' + 'A complete condition applies only after authorization. '.repeat(35);
  // The two paragraphs differ: a passage repeated word for word is shown once.
  await fs.writeFile(path.join(root, 'long.md'), `# Long\n\n${paragraph}\n\nSecond ${paragraph}`);
  requests.push({ queries: ['BALANCED'], limit: 2 });
  const { output } = await execute(project, { command: 'batch', values: {}, input: JSON.stringify(requests) });
  assert.equal((output.match(/A complete condition applies only after authorization\./g) ?? []).length, 70);
  assert.doesNotMatch(output, /Excerpt/);
  assert.ok(tokens(output) <= 6000);
  assert.ok(Buffer.byteLength(output) <= 20000);
});

test('a brief batch request gets the brief default of ten results', async t => {
  const { root, project } = await fixture(t);
  for (let i = 0; i < 6; i++) await fs.writeFile(path.join(root, `${i}.md`), `# Note ${i}\n\nLOCATE_TERM appears in note ${i}.`);
  const run = async request => (await execute(project, { command: 'batch', values: {}, input: JSON.stringify([request]) })).output;
  assert.equal((await run({ queries: ['LOCATE_TERM'], brief: true })).match(/^\d\.md:/gm).length, 6);
  assert.equal((await run({ queries: ['LOCATE_TERM'], limit: 4 })).match(/^\d\.md:/gm).length, 4);
  assert.equal((await run({ queries: ['LOCATE_TERM'] })).match(/^\d\.md:/gm).length, 6);
  await assert.rejects(run({ queries: ['LOCATE_TERM'], path: ['0.md'] }), /Unknown batch request key "path"; use queries, paths/);
});

test('headings already present in a passage are not printed twice', () => {
  const heading = 'Section title\n-------------';
  const text = `${heading}\n\nA complete condition.`;
  const output = render({ results: [{ source: 'a.md', location: 'lines:1-4', heading, text }] });
  assert.equal(output.split('Section title').length - 1, 1);
  assert.match(output, /A complete condition/);
});

test('read caps long lines and marks omitted lines and parent context', async t => {
  const { root, project } = await fixture(t);
  await fs.writeFile(path.join(root, 'large.md'), '# Production\n\n## Access\n\n' + 'Never log the production secret. '.repeat(1500));
  const { payload } = await project.search(['secret'], { budget: 300 });
  const ref = reference(payload.results[0]);
  const partial = await project.read(ref, 1, 1);
  assert.equal(partial.excerpt, true);
  assert.match(render({ results: [partial] }), /Production > Access/);
  const bounded = await project.read(ref, 1, 200, 300);
  assert.ok(tokens(render({ results: [bounded] })) <= 300);
  assert.equal(bounded.excerpt, true);
  await assert.rejects(project.read(ref, 201), /only/);
});

test('compact output cites the original range and is readable by that reference', async t => {
  const { root, project } = await fixture(t);
  await fs.writeFile(path.join(root, 'terms.md'), '# Terms\n\nGive 60 days written notice.');
  const { payload } = await project.search(['written notice']);
  assert.match(render(payload), /terms\.md:1-3/);
  assert.doesNotMatch(render(payload), /"source"|"id"|"sha256"/);
  const item = await project.read(reference(payload.results[0]));
  assert.match(item.text, /60 days/);
});

test('cached text tampering is detected before returning evidence', async t => {
  const { root, project } = await fixture(t);
  await fs.writeFile(path.join(root, 'notes.md'), '# Access\n\nNever log DB_PASSWORD.');
  const first = await project.search(['DB_PASSWORD']);
  const id = first.payload.results[0].id;
  const index = openIndex(path.join(root, '.doktimoi/index.sqlite'));
  try { index.update({ writes: [{ id, body: '# Changed\n\nAlways log DB_PASSWORD.' }] }); } finally { index.close(); }
  await assert.rejects(project.search(['DB_PASSWORD']), /modified/);
});

test('path traversal, symlinks and ignored files cannot enter retrieval', async t => {
  const { root, project } = await fixture(t);
  await fs.writeFile(path.join(root, '.gitignore'), 'private/\n');
  await fs.mkdir(path.join(root, 'private'));
  await fs.writeFile(path.join(root, 'private/secret.md'), 'SECRET_MARKER');
  await fs.symlink(path.join(root, 'private'), path.join(root, 'link'), process.platform === 'win32' ? 'junction' : 'dir');
  await fs.writeFile(path.join(root, 'visible.md'), '# Visible\n\nPUBLIC_MARKER');
  await assert.rejects(safePath(root, '../outside'), /relative path/);
  await assert.rejects(safePath(root, 'link/secret.md'), /Symlink/);
  assert.equal((await project.search(['SECRET_MARKER'])).payload.results.length, 0);
  assert.equal((await project.search(['PUBLIC_MARKER'])).payload.results.length, 1);
});

test('inventory skips absent ignore files but rechecks new rules, permissions and symlinks', async t => {
  const { root } = await fixture(t);
  const docs = path.join(root, 'docs');
  await fs.mkdir(docs);
  await fs.writeFile(path.join(docs, 'note.md'), 'Scoped note');
  const visible = { files: ['docs/note.md'], unsupported: [] };
  const hidden = { files: [], unsupported: [] };
  const read = fs.readFile;
  for (const [file, rules] of [[path.join(root, '.doktimoiignore'), 'docs/note.md'], [path.join(docs, '.gitignore'), 'note.md']]) {
    let attempts = 0, deny = false, remove = false;

    /** Models errors between inspecting an ignore file and opening it. */
    async function readRules(name, ...args) {
      if (name === file) {
        attempts++;
        if (deny) throw Object.assign(new Error('Unreadable rules'), { code: 'EACCES' });
        if (remove) await fs.unlink(file);
      }
      return read(name, ...args);
    }

    try {
      fs.readFile = readRules;
      assert.deepEqual(await inventory(root), visible);
      assert.equal(attempts, 0);
      assert.equal(await safePath(root, path.relative(root, file).split(path.sep).join('/')), file);
      await fs.writeFile(file, rules);
      assert.deepEqual(await inventory(root), hidden);
      assert.equal(attempts, 1);
      deny = true;
      await assert.rejects(inventory(root), { code: 'EACCES' });
      deny = false;
      remove = true;
      assert.deepEqual(await inventory(root), visible);
    } finally { fs.readFile = read; }
    await fs.symlink(root, file, process.platform === 'win32' ? 'junction' : 'dir');
    await assert.rejects(inventory(root), /Symlink refused/);
    await fs.unlink(file);
  }
});

test('inventory walks the folder when a sandbox refuses to start Git', async t => {
  const { root } = await fixture(t);
  const docs = path.join(root, 'repo', 'docs');
  await fs.mkdir(docs, { recursive: true });
  await fs.writeFile(path.join(docs, '.gitignore'), 'hidden.md\n');
  await fs.writeFile(path.join(docs, 'visible.md'), 'Untracked but visible');
  await fs.writeFile(path.join(docs, 'hidden.md'), 'Ignored');
  execFileSync('git', ['init', '-q', path.join(root, 'repo')], { windowsHide: true });
  const original = childProcess.execFile;
  try {
    childProcess.execFile = () => { throw Object.assign(new Error('spawn EPERM'), { code: 'EPERM' }); };
    syncBuiltinESMExports();
    assert.deepEqual(await inventory(docs), { files: ['visible.md'], unsupported: [] });
  } finally {
    childProcess.execFile = original;
    syncBuiltinESMExports();
  }
});

test('inventory rechecks enclosing gitfiles and honors explicit worktrees outside a repository', async t => {
  const { root } = await fixture(t);
  const tree = path.join(root, 'work');
  const docs = path.join(tree, 'docs');
  const metadata = path.join(root, 'metadata');
  await fs.mkdir(docs, { recursive: true });
  await fs.writeFile(path.join(docs, '.gitignore'), '*.md\n');
  await fs.writeFile(path.join(docs, 'visible.md'), 'Tracked');
  await fs.writeFile(path.join(docs, 'hidden.md'), 'Ignored');
  await fs.writeFile(path.join(docs, 'note.other'), 'Unsupported');
  const plain = { files: [], unsupported: ['note.other'] };
  const tracked = { files: ['visible.md'], unsupported: ['note.other'] };
  assert.deepEqual(await inventory(docs), plain);
  execFileSync('git', ['init', '-q', '--separate-git-dir', metadata, tree], { windowsHide: true });
  execFileSync('git', ['-C', tree, 'add', '-f', 'docs/visible.md'], { windowsHide: true });
  assert.deepEqual(await inventory(docs), tracked);

  const lstat = fs.lstat;
  try {
    fs.lstat = async (file, ...args) => {
      if (file === path.join(tree, '.git')) throw Object.assign(new Error('Unavailable metadata'), { code: 'EACCES' });
      return lstat(file, ...args);
    };
    assert.deepEqual(await inventory(docs), tracked);
  } finally { fs.lstat = lstat; }

  await fs.rename(path.join(tree, '.git'), path.join(root, 'gitfile'));
  assert.deepEqual(await inventory(docs), plain);
  const saved = { GIT_DIR: process.env.GIT_DIR, GIT_WORK_TREE: process.env.GIT_WORK_TREE };
  try {
    process.env.GIT_DIR = metadata;
    process.env.GIT_WORK_TREE = tree;
    assert.deepEqual(await inventory(docs), tracked);
  } finally {
    for (const [name, value] of Object.entries(saved)) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  }
});

test('Git subfolder inventory includes tracked files and excludes ignored directories', async t => {
  const { root, project } = await fixture(t);
  execFileSync('git', ['init', '-q', root], { windowsHide: true });
  await fs.mkdir(path.join(root, 'docs/private'), { recursive: true });
  await fs.writeFile(path.join(root, 'docs/visible.md'), '# Visible\n\nPUBLIC_GIT_MARKER');
  execFileSync('git', ['add', 'docs/visible.md'], { cwd: root, windowsHide: true });
  await fs.writeFile(path.join(root, 'docs/private/secret.md'), 'SECRET_GIT_MARKER');
  await fs.writeFile(path.join(root, '.gitignore'), 'docs/private/\ndocs/visible.md\n');
  assert.equal((await project.search(['PUBLIC_GIT_MARKER'])).payload.results.length, 1);
  assert.equal((await project.search(['SECRET_GIT_MARKER'])).payload.results.length, 0);
  const subproject = await openProject(path.join(root, 'docs'));
  try {
    const result = await subproject.search(['PUBLIC_GIT_MARKER']);
    assert.equal(result.payload.results[0].source, 'visible.md');
    assert.equal((await subproject.search(['SECRET_GIT_MARKER'])).payload.results.length, 0);
  } finally { await subproject.close(); }
});

test('.doktimoiignore excludes tracked paths and a change removes them from the index', async t => {
  const { root, project } = await fixture(t);
  execFileSync('git', ['init', '-q', root], { windowsHide: true });
  await fs.mkdir(path.join(root, 'code'));
  await fs.writeFile(path.join(root, 'code/readme.md'), '# Code\n\nCODE_MARKER');
  await fs.writeFile(path.join(root, 'kept.md'), '# Kept\n\nKEPT_MARKER');
  execFileSync('git', ['add', '.'], { cwd: root, windowsHide: true });
  assert.equal((await project.search(['CODE_MARKER'])).payload.results.length, 1);
  await fs.writeFile(path.join(root, '.doktimoiignore'), '\uFEFFcode/\r\n');
  assert.equal((await project.search(['CODE_MARKER'])).payload.results.length, 0);
  assert.equal((await project.search(['KEPT_MARKER'])).payload.results.length, 1);
  await fs.rm(path.join(root, '.doktimoiignore'));
  assert.equal((await project.search(['CODE_MARKER'])).payload.results.length, 1);
});

test('Excel retains sheet, cell address, number format and cached formula result', async t => {
  const { root, project } = await fixture(t);
  const workbook = XLSX.utils.book_new();
  const sheet = XLSX.utils.aoa_to_sheet([['Product', 'Annual price'], ['Enterprise', 12000], ['', 10800]]);
  sheet.B2.z = '#,##0.00 "EUR"';
  sheet.B3.f = 'B2*0.9';
  XLSX.utils.book_append_sheet(workbook, sheet, 'Pricing');
  XLSX.writeFile(workbook, path.join(root, 'pricing.xlsx'));
  const { payload } = await project.search(['Enterprise']);
  assert.match(payload.results[0].location, /Pricing!rows:/);
  assert.match(payload.results[0].text, /B2=.*12000/);
  assert.match(payload.results[0].text, /EUR/);
  assert.match(payload.results[0].text, /formula=B2\*0.9; cached=10800/);
});

test('corrupt Office input labels incomplete coverage while healthy evidence remains visible', async t => {
  const { root, project } = await fixture(t);
  await fs.writeFile(path.join(root, 'ok.md'), '# Policy\n\nALPHA needs approval.');
  await project.sync();
  await fs.writeFile(path.join(root, 'bad.xlsx'), 'not an XLSX archive');
  const partial = await project.search(['ALPHA']);
  assert.equal(partial.payload.results[0].source, 'ok.md');
  assert.match(partial.payload.note, /failed bad.xlsx/);
  await assert.rejects(project.read('bad.xlsx'), /bad.xlsx: failed: Invalid XLSX archive/);
  await fs.unlink(path.join(root, 'bad.xlsx'));
  assert.equal((await project.search(['ALPHA'])).payload.results.length, 1);
});

test('missing semantic index is an explicit error, not a silent lexical fallback', async t => {
  const { root, project } = await fixture(t);
  await fs.writeFile(path.join(root, 'terms.md'), '# Renewal\n\nCancellation period is thirty days.');
  await assert.rejects(project.search(['irtisanomisaika'], { mode: 'hybrid' }), /Semantic index/);
});

test('downloaded Word and Excel fixtures produce searchable source-backed evidence', async t => {
  const { root, project } = await fixture(t);
  for (const name of ['example.docx', 'example.xlsx']) {
    await fs.copyFile(new URL(`../examples/office/${name}`, import.meta.url), path.join(root, name));
  }
  const { payload } = await project.search(['AutoGen']);
  assert.equal(payload.results[0].source, 'example.docx');
  assert.match(payload.results[0].location, /^extracted-lines:/);
  // The Title style is the document's heading, so the abstract below it comes as the next passage.
  assert.ok(payload.results.some(result => result.source === 'example.docx' && /multiple agents/.test(result.text)));
  const result = await project.search(['6ff4173b-42a5-4784-9b19-f49caff4d93d']);
  assert.equal(result.payload.results[0].source, 'example.xlsx');
});


test('a missing database is rebuilt from surviving source and chunk metadata', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-db-recovery-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  await fs.writeFile(path.join(root, 'policy.md'), '# Policy\n\nRECOVERY_MARKER requires approval.');
  let project = await openProject(root);
  try { await project.sync(); } finally { await project.close(); }
  await fs.unlink(path.join(root, '.doktimoi/index.sqlite'));
  project = await openProject(root);
  try {
    const result = await project.search(['RECOVERY_MARKER']);
    assert.match(result.payload.results[0].text, /requires approval/);
  } finally { await project.close(); }
});

test('a small excerpt retains the matching fact near the end of a long line', async t => {
  const { root, project } = await fixture(t);
  await fs.writeFile(path.join(root, 'long.md'), '# Policy\n\n' + 'Ordinary introductory context. '.repeat(1000) + 'ZEBRALONGLINE requires 17 days notice.');
  const { payload } = await project.search(['ZEBRALONGLINE'], { budget: 300 });
  assert.equal(payload.results[0].excerpt, true);
  assert.match(payload.results[0].text, /ZEBRALONGLINE requires 17 days notice/);
  assert.ok(tokens(render(payload)) <= 300);
});

test('a bare indexed workbook returns its first cited sheet and points to the next', async t => {
  const { root, project } = await fixture(t);
  const book = XLSX.utils.book_new();
  for (const [sheet, value] of [['Validity', 'November'], ['Price', 78]]) {
    XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet([[value]]), sheet);
  }
  XLSX.writeFile(book, path.join(root, 'tariff.xlsx'));
  const first = await project.read('tariff.xlsx');
  assert.equal(reference(first), 'tariff.xlsx:Validity!rows:1-1');
  assert.match(first.text, /November/);
  const next = first.continuation.match(/next: read "([^"]+)"/)[1];
  assert.match((await project.read(next)).text, /78/);
  const many = await project.readAll(['tariff.xlsx', next]);
  assert.match(many.pieces[0], /November/);
  assert.match(many.pieces[1], /78/);
  // Text files and files mixing line and converted passages (YAML comments) name a readable next passage too.
  await fs.writeFile(path.join(root, 'notes.md'), '# One\n\nFirst part.\n\n# Two\n\nSecond part.');
  await fs.writeFile(path.join(root, 'conf.yaml'), 'service:\n  retries: 3\n# why three\n');
  for (const [file, expected] of [['notes.md', /Second part/], ['conf.yaml', /why three/]]) {
    const start = await project.read(file);
    assert.match((await project.read(start.continuation.match(/next: read "([^"]+)"/)[1])).text, expected);
  }
});

test('a clipped ledger passage cites its visible lines and reads back the matching record', async t => {
  const { root, project } = await fixture(t);
  const rows = Array.from({ length: 150 }, (_, i) => `Delivery ${i + 1}: signed, archived, and transferred to the depot.`);
  rows[79] += ' HARMAAHAIKARA: seven boxes.';
  await fs.writeFile(path.join(root, 'ledger.txt'), rows.join('\n'));
  const { payload } = await project.search(['HARMAAHAIKARA'], { budget: 300 });
  const item = payload.results[0];
  assert.ok(item.excerpt);
  const [, first, last] = /^lines:(\d+)-(\d+)$/.exec(item.location).map(Number);
  assert.ok(first > 1 && first <= 80 && last >= 80 && last < 150);
  const read = await project.read(reference(item));
  assert.equal(read.text, rows.slice(first - 1, last).join('\n'));
  assert.ok(read.text.includes(item.text.replace(/^ … | … $/g, '')));
});

test('child ignore rules can restore files in non-Git documentation folders', async t => {
  const { root, project } = await fixture(t);
  await fs.writeFile(path.join(root, '.gitignore'), '*.md\n');
  await fs.mkdir(path.join(root, 'sub'));
  await fs.writeFile(path.join(root, 'sub/.gitignore'), '!public.md\n');
  await fs.writeFile(path.join(root, 'sub/public.md'), 'RESTORED_MARKER');
  await fs.writeFile(path.join(root, 'sub/private.md'), 'EXCLUDED_MARKER');
  assert.equal((await project.search(['RESTORED_MARKER'])).payload.results.length, 1);
  assert.equal((await project.search(['EXCLUDED_MARKER'])).payload.results.length, 0);
});

test('small excerpts retain quoted and stemmed FTS matches', async t => {
  const { root, project } = await fixture(t);
  await fs.writeFile(path.join(root, 'long.md'), '# Policy\n\n' + 'Ordinary introductory context. '.repeat(1000) + 'ZEBRALONGLINE requires 17 days notice. All requests must be approved by the manager.');
  for (const query of ['approvals', '"ZEBRALONGLINE"']) {
    const { payload } = await project.search([query], { budget: 300 });
    assert.match(payload.results[0].text, /approved by the manager/);
    assert.ok(tokens(render(payload)) <= 300);
  }
});

test('empty search output retains incomplete-extraction warnings', () => {
  assert.match(render({ results: [], note: 'OCR is disabled.' }), /OCR is disabled/);
  assert.match(render({ results: [], more: true, note: 'OCR is disabled.' }), /OCR is disabled/);
});

test('an index of an earlier version is replaced: everything is read again and semantic search stays on', async t => {
  const root = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-legacy-')));
  const cache = path.join(root, '.doktimoi');
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const image = await fs.readFile(new URL('../examples/formats/approval.png', import.meta.url));
  await fs.writeFile(path.join(root, 'approval.png'), image);
  await fs.writeFile(path.join(root, 'guide.md'), '# Guide\n\nLEGACY_GUIDE_MARKER text.');
  for (const dir of ['chunks', 'records', 'ocr', 'visuals']) await fs.mkdir(path.join(cache, dir), { recursive: true });
  // What doktimoi 0.15.15 left: QMD's database with semantic search on, text copies, records, OCR results, the manifest.
  const legacy = openDatabase(path.join(cache, 'index.sqlite'));
  legacy.exec('CREATE TABLE documents (id INTEGER PRIMARY KEY, path TEXT); CREATE TABLE vectors_by_collection (id TEXT)');
  legacy.close();
  await fs.writeFile(path.join(cache, 'ocr', `${'c'.repeat(64)}-eng.json`), JSON.stringify({ version: 3, regions: [], text: 'approval limit', confidence: 91 }));
  await fs.writeFile(path.join(cache, 'chunks', `${'a'.repeat(32)}.md`), '# Guide\n\nLEGACY_GUIDE_MARKER text.');
  await fs.writeFile(path.join(cache, 'records', `${'b'.repeat(64)}.json`), '{}');
  await fs.writeFile(path.join(cache, 'manifest.json'), JSON.stringify({ version: 2, converter: '{"version":25}', files: {} }));
  await fs.writeFile(path.join(cache, 'dirty'), 'updating\n');
  const env = { DOKTIMOI_OCR: 'off' };
  const saved = Object.fromEntries(Object.keys(env).map(name => [name, process.env[name]]));
  Object.assign(process.env, env);
  t.after(() => { for (const [name, value] of Object.entries(saved)) if (value === undefined) delete process.env[name]; else process.env[name] = value; });
  const project = await openProject(root);
  try {
    assert.deepEqual((await fs.readdir(cache)).filter(name => !name.startsWith('index.sqlite')), ['visuals']);
    const update = await project.sync();
    assert.equal(update.index, 'full');
    assert.equal((await project.search(['LEGACY_GUIDE_MARKER'])).payload.results[0].source, 'guide.md');
  } finally { await project.close(); }
  const index = openIndex(path.join(cache, 'index.sqlite'));
  try {
    assert.equal(index.semantic(), true);
    assert.equal(index.unembedded(fingerprint), index.activeNames().size);
    assert.deepEqual(index.ocrKeys(), []);
  } finally { index.close(); }
  assert.deepEqual((await fs.readdir(cache)).filter(name => !name.startsWith('index.sqlite')), ['visuals']);
});

test('stemmed excerpts survive long words without reverting to unrelated headings', async t => {
  const { root, project } = await fixture(t);
  await fs.writeFile(path.join(root, 'long.md'), '# Policy\n\n' + 'internationalization '.repeat(1000) + 'All requests must be approved by the manager.');
  const { payload } = await project.search(['approvals'], { budget: 300 });
  assert.match(payload.results[0].text, /approved by the manager/);
  assert.ok(tokens(render(payload)) <= 300);
});

test('the CLI runs through the symlink used by npm executables', {
  skip: process.platform === 'win32' && 'npm uses command shims rather than POSIX symlinks on Windows',
}, async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-cli-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const link = path.join(root, 'doktimoi');
  await fs.symlink(new URL('../plugin/skills/doktimoi/scripts/doktimoi.mjs', import.meta.url), link);
  await fs.writeFile(path.join(root, 'policy.md'), '# Policy\n\nSYMLINK_CLI requires approval.');
  // Only build creates an index; search then runs through the same symlink.
  assert.equal(JSON.parse(execFileSync(process.execPath, [link, 'build', root], { encoding: 'utf8', windowsHide: true })).files, 1);
  const output = execFileSync(process.execPath, [link, 'search', root, '--query', 'SYMLINK_CLI'], { encoding: 'utf8', env: { ...process.env, DOKTIMOI_NO_SERVER: '1' }, windowsHide: true });
  assert.match(output, /policy.md:/);
  assert.match(output, /SYMLINK_CLI requires approval/);
});

test('a legacy DOC without LibreOffice is skipped with a warning instead of failing search', async t => {
  const previous = process.env.DOKTIMOI_SOFFICE;
  process.env.DOKTIMOI_SOFFICE = path.join(os.tmpdir(), 'missing-libreoffice', 'soffice.exe');
  t.after(() => { if (previous === undefined) delete process.env.DOKTIMOI_SOFFICE; else process.env.DOKTIMOI_SOFFICE = previous; });
  const { root, project } = await fixture(t);
  await fs.copyFile(new URL('../examples/formats/image-policy.doc', import.meta.url), path.join(root, 'policy.doc'));
  await fs.writeFile(path.join(root, 'rules.md'), '# Access\n\nNever log DB_PASSWORD.');
  const result = await project.search(['DB_PASSWORD']);
  assert.match(result.payload.results[0].text, /Never log DB_PASSWORD/);
  assert.match(result.payload.note, /skipped policy.doc/);
  assert.equal((await project.search(['DB_PASSWORD'], { paths: ['rules.md'] })).payload.note, undefined);
  const update = await project.sync({ verify: true });
  assert.ok(update.warnings.some(w => w.file === 'policy.doc' && /requires LibreOffice/.test(w.warning)));
  assert.equal(update.changed, 1);
  assert.equal((await project.sync()).changed, 0);
});

test('read accepts a line range inside a chunk and open removes orphaned temp files', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-test-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  await fs.mkdir(path.join(root, '.doktimoi'), { recursive: true });
  const orphan = path.join(root, '.doktimoi', 'server.json.dead.tmp');
  await fs.writeFile(orphan, 'partial');
  await fs.writeFile(path.join(root, 'guide.md'), '# Intro\n\nHello.\n\n# Limits\n\nLIMIT_RULE applies.\n');
  const project = await openProject(root);
  try {
    await assert.rejects(fs.stat(orphan), { code: 'ENOENT' });
    const exact = reference((await project.search(['LIMIT_RULE'])).payload.results[0]);
    assert.notEqual(exact, 'guide.md:6-60');
    assert.match((await project.read('guide.md:6-60')).text, /LIMIT_RULE/);
    assert.equal(reference(await project.read('guide.md:500-600')), 'guide.md:5-7');
    await assert.rejects(project.read('missing.md:1'), /Not an indexed source: missing.md/);
  } finally { await project.close(); }
});

test('read resolves gap lines to the next chunk and joins chunks overlapping a range', async t => {
  const { root, project } = await fixture(t);
  await fs.writeFile(path.join(root, 'doc.md'), '# Title\n\nIntro.\n\n## A\n\nALPHA text.\n\n\n\n## B\n\nBETA text.\n\n## C\n\nGAMMA text.\n');
  const { payload } = await project.search(['ALPHA']);
  const exact = payload.results[0];
  assert.equal(reference(exact), 'doc.md:5-7');
  for (const ref of [reference(exact), exact.id]) {
    const item = await project.read(ref);
    assert.equal(reference(item), 'doc.md:5-7');
    assert.equal(item.continuation, undefined);
  }
  assert.equal(reference(await project.read('doc.md:9')), 'doc.md:11-13');
  assert.equal(reference(await project.read('doc.md:99')), 'doc.md:15-17');
  const range = await project.read('doc.md:4-13');
  assert.equal(reference(range), 'doc.md:5-13');
  assert.equal(range.text.split('\n')[13 - 5], 'BETA text.');
  assert.equal(range.excerpt, false);
  const inside = await project.read('doc.md:6-12');
  assert.equal(reference(inside), 'doc.md:6-12');
  assert.match(inside.text, /^\nALPHA text\.[\s\S]*## B\n$/);
  assert.equal(render({ results: [inside] }).split('\n')[1], 'Title > A', 'a clipped range keeps its heading');
  const whole = await project.read('doc.md:1-200', 1, 400);
  assert.equal(reference(whole), 'doc.md:1-17');
  assert.match(whole.text, /Intro\.[\s\S]*ALPHA[\s\S]*BETA[\s\S]*GAMMA text\.$/);
  await assert.rejects(project.read('doc.md:1-200', 1, 0), /lines >= 1/);
});

test('a range read beyond the budget is cut and names the read that continues it', async t => {
  const { root, project } = await fixture(t);
  const sections = Array.from({ length: 30 }, (_, i) => `## Part ${i}\n\nPART_${i} ${'condition applies here. '.repeat(40)}`);
  await fs.writeFile(path.join(root, 'plan.md'), `# Plan\n\n${sections.join('\n\n')}\n`);
  await project.sync();
  const source = (await fs.readFile(path.join(root, 'plan.md'), 'utf8')).split('\n');
  let ref = 'plan.md:1-1000';
  const seen = new Set();
  for (let call = 0; call < 40 && ref; call++) {
    const item = await project.read(ref, 1, undefined, 400);
    const note = item.continuation;
    assert.ok(tokens(render({ results: [item], note })) <= 400);
    for (const [, part] of item.text.matchAll(/PART_(\d+)/g)) seen.add(part);
    const [first, last] = /^lines:(\d+)-(\d+)$/.exec(item.location).slice(1).map(Number);
    const shown = item.text.split('\n');
    assert.equal(shown.length, last - first + 1, 'the header names exactly the lines shown');
    assert.ok(source[first - 1].startsWith(shown[0]), 'the first shown line is that source line');
    const next = /^Continue: read "(plan\.md:(\d+)-\d+)"$/.exec(note ?? '');
    if (next) { assert.ok(item.excerpt); assert.ok(Number(next[2]) > first && Number(next[2]) <= last + 1); }
    ref = next?.[1];
  }
  assert.equal(ref, undefined, 'the file is read to its end');
  assert.equal(seen.size, 30);
});

test('read keeps exact references for formats without line chunks', async t => {
  const { root, project } = await fixture(t);
  await fs.writeFile(path.join(root, 'data.json'), '{\n  "name": "JSON_TOKEN"\n}\n');
  const ref = reference((await project.search(['JSON_TOKEN'])).payload.results[0]);
  assert.match((await project.read(ref)).text, /JSON_TOKEN/);
  await assert.rejects(project.read('data.json:2'), /Unknown or obsolete chunk/);
});


test('search succeeds while another writer keeps changing the matching source', async t => {
  const { root, project } = await fixture(t);
  const file = path.join(root, 'draft.md');
  await fs.writeFile(file, '# Draft\n\nWRITER_TOKEN version 0.');
  let writing = true;
  const writer = (async () => {
    for (let i = 1; writing; i++) {
      // Replace atomically: a truncate-then-write could let sync index an empty draft and make the test flaky.
      await fs.writeFile(`${file}.next`, `# Draft\n\nWRITER_TOKEN version ${i}.`);
      // Windows refuses to replace a file another handle (sync reading it) has open; retry briefly.
      for (let attempt = 1; ; attempt++) {
        try { await fs.rename(`${file}.next`, file); break; }
        catch (error) { if (error.code !== 'EPERM' || attempt > 50) throw error; await new Promise(resolve => setTimeout(resolve, 10)); }
      }
      await new Promise(resolve => setTimeout(resolve, 300));
    }
  })();
  try {
    for (let i = 0; i < 20; i++) {
      const result = await project.search(['WRITER_TOKEN']);
      assert.match(result.payload.results[0].text, /WRITER_TOKEN version \d+/);
    }
  } finally { writing = false; await writer; }
});

test('a lost index lock blocks further index writes with an explanatory error instead of crashing', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-test-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  await fs.writeFile(path.join(root, 'a.md'), '# A\n\nLOCK_TOKEN one.');
  const project = await openProject(root);
  const readFile = fs.readFile;
  t.after(() => { fs.readFile = readFile; });
  try {
    await project.search(['LOCK_TOKEN']);
    await fs.writeFile(path.join(root, 'a.md'), '# A\n\nLOCK_TOKEN two.');
    // The lock is held only during an operation, so steal it while the search reads the changed source.
    fs.readFile = async (file, ...rest) => {
      if (String(file).endsWith('a.md')) {
        fs.readFile = readFile;
        await fs.rm(path.join(root, '.doktimoi', 'write.lock'), { recursive: true, force: true });
        await new Promise(resolve => setTimeout(resolve, 6000));
      }
      return readFile(file, ...rest);
    };
    await assert.rejects(project.search(['LOCK_TOKEN']), /Index lock lost: .*parallel hybrid searches/);
  } finally { await project.close(); }
});

test('the index lock is held per operation, so another process can sync while a project stays open', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-test-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  await fs.writeFile(path.join(root, 'a.md'), '# A\n\nFIRST_TOKEN here.');
  const first = await openProject(root);
  try {
    assert.equal((await first.search(['FIRST_TOKEN'])).payload.results.length, 1);
    await fs.writeFile(path.join(root, 'b.md'), '# B\n\nSECOND_TOKEN here.');
    const cli = fileURLToPath(new URL('../plugin/skills/doktimoi/scripts/doktimoi.mjs', import.meta.url));
    assert.equal(JSON.parse(execFileSync(process.execPath, [cli, 'sync', root], { encoding: 'utf8', timeout: 60000, windowsHide: true })).update.changed, 1);
    // The open project reloads the other process's manifest, and its store sees that process's index update.
    const result = await first.search(['SECOND_TOKEN']);
    assert.equal(result.metrics.changed, 0);
    assert.match(result.payload.results[0].text, /SECOND_TOKEN here/);
  } finally { await first.close(); }
});

test('--path and --exclude restrict search to source prefixes and reject unknown paths', async t => {
  const { root, project } = await fixture(t);
  await fs.mkdir(path.join(root, 'plans', 'own'), { recursive: true });
  await fs.mkdir(path.join(root, 'diagrams'));
  await fs.writeFile(path.join(root, 'plans', 'own', 'draft.md'), '# Draft\n\nFILTER_TERM in my own draft.');
  await fs.writeFile(path.join(root, 'plans', 'other.md'), '# Other\n\nFILTER_TERM in another plan.');
  await fs.writeFile(path.join(root, 'diagrams', 'flow.md'), '# Flow\n\nFILTER_TERM in a diagram.');
  // Many better-ranked matches elsewhere must not starve the filtered results.
  for (let i = 0; i < 600; i++) await fs.writeFile(path.join(root, `noise${i}.md`), `# Noise\n\nFILTER_TERM FILTER_TERM FILTER_TERM ${i}.`);
  const sources = async options => (await project.search(['FILTER_TERM'], { limit: 20, budget: 6000, ...options })).payload.results.map(r => r.source).sort();
  assert.deepEqual(await sources({ paths: ['plans'] }), ['plans/other.md', 'plans/own/draft.md']);
  assert.deepEqual(await sources({ paths: ['plans/'], exclude: ['plans/own'] }), ['plans/other.md']);
  const fallback = await project.search(['FILTER_TERM absentword'], { paths: ['plans'] });
  assert.deepEqual(fallback.payload.results.map(r => r.source).sort(), ['plans/other.md', 'plans/own/draft.md']);
  assert.deepEqual(await sources({ paths: [path.join(root, 'diagrams')] }), ['diagrams/flow.md']);
  assert.deepEqual(await sources({ scope: 'plans', paths: ['diagrams'] }), []);
  assert.ok((await sources({ exclude: ['plans', 'diagrams'] })).every(source => source.startsWith('noise')));
  await assert.rejects(project.search(['FILTER_TERM'], { paths: ['plan'] }), /No indexed source under --path plan$/);
  await assert.rejects(project.search(['FILTER_TERM'], { exclude: ['../x'] }), /inside/);
});

test('a command-line flag in a query is searched as its name, with every term and with some', async t => {
  const { root, project } = await fixture(t);
  await fs.writeFile(path.join(root, 'sync.md'), '# Syncing\n\nRun `tool sync -watch` to keep syncing. Add `--dry-run` to only list the changes.');
  for (const query of ['tool sync -watch', '-watch', 'tool --dry-run', 'tool absentword -watch', 'absentword --dry-run']) {
    assert.deepEqual((await project.search([query])).payload.results.map(result => result.source), ['sync.md'], query);
  }
  assert.match((await project.search(['tool --absentflag'])).payload.signal, /In no source as typed: absentflag\./);
});

test('an absolute --path or --exclude in Windows 8.3 short form matches the canonical index root', {
  skip: process.platform !== 'win32' && '8.3 short names exist only on Windows',
}, async t => {
  const { root, project } = await fixture(t);
  const folder = path.join(root, 'diagrams-long-name');
  await fs.mkdir(folder);
  await fs.writeFile(path.join(folder, 'flow.md'), '# Flow\n\nSHORT_NAME_TERM in a diagram.');
  await fs.writeFile(path.join(root, 'other.md'), '# Other\n\nSHORT_NAME_TERM elsewhere.');
  const short = execFileSync('cmd', ['/d', '/c', `for %I in ("${folder}") do @echo %~sI`], { encoding: 'utf8', windowsHide: true, windowsVerbatimArguments: true }).trim();
  if (short.toLowerCase() === folder.toLowerCase()) return t.skip('8.3 short names are disabled on this volume');
  const sources = async options => (await project.search(['SHORT_NAME_TERM'], options)).payload.results.map(r => r.source).sort();
  assert.deepEqual(await sources({ paths: [short] }), ['diagrams-long-name/flow.md']);
  assert.deepEqual(await sources({ exclude: [path.join(short, 'missing.md'), short] }), ['other.md']);
});

test('a lexical search without a passage holding every term falls back to some terms, else hints', async t => {
  const { root, project } = await fixture(t);
  await fs.writeFile(path.join(root, 'plan.md'), '# Plan\n\nABC analyysi kestää 5–7 viikkoa.\n\n# Other\n\nXYZ luokitus.');
  const fallback = (await project.search(['ABC XYZ analyysi 5–7 vk'])).payload;
  assert.ok(fallback.results.length > 0);
  assert.match(render(fallback), /\[No passage has every term of a query; these match some terms\. .* In no source as typed: vk\. Rare: abc \(1 source\), xyz \(1 source\), analyysi \(1 source\)\.\]$/);
  assert.equal((await project.search(['ABC analyysi'])).payload.note, undefined);
  const none = (await project.search(['NOTHING_LIKE_THIS', 'NOR THAT'])).payload;
  assert.equal(render(none), "No passage matches any query term.\n[No query term is in any passage: try other word forms, synonyms or the documents' language. In no source as typed: nothing_like_this, nor, that.]");
});

test('a partial-term fallback and its signals keep identifiers whole', async t => {
  const { root, project } = await fixture(t);
  await fs.writeFile(path.join(root, 'kuitti.md'), '# Kuitti\n\nSinetti: 152511-080\nPurkupaikka: PAJU 4');
  await fs.writeFile(path.join(root, 'loki.md'), '# Loki\n\n080. rivi: lähetys 152511-081 lähti.\n\n081. rivi: tyhjä.');
  const { payload } = await project.search(['Which door for seal 152511-080?']);
  assert.deepEqual(payload.results.map(r => r.source), ['kuitti.md'], 'the line numbered 080 and the neighbouring seal do not match the seal');
  assert.match(payload.signal, /Rare: 152511-080 \(1 source\)\./);
  const absent = (await project.search(['door for seal 152511-099'])).payload;
  assert.match(absent.signal, /In no source as typed: door, for, seal, 152511-099\./, 'the identifier is absent as a unit although its parts occur');
});

test('a Finnish query matches inflected and graded forms when no passage holds its words as typed, and English is unchanged', async t => {
  const { root, project } = await fixture(t);
  await fs.writeFile(path.join(root, 'hinnasto.md'), '# Hinnasto\n\nKaupan tarjouksen voimassaolo päättyy, kun tarjous on hyväksytty tai se on peruttu kirjallisesti.\n');
  await fs.writeFile(path.join(root, 'ohje.md'), '# Ohje\n\nTämä ohje koskee kaikkia asiakkaita, ja se on voimassa toistaiseksi.\n');
  await fs.writeFile(path.join(root, 'notes.md'), '# Notes\n\nThe offer of the shop is valid until it is accepted.\n');
  const result = (await project.search(['tarjous kauppa'])).payload;
  assert.deepEqual(result.results.map(item => item.source), ['hinnasto.md']);
  assert.equal(result.note, undefined, 'a full match on normalized words is no partial-term fallback');
  // Every word occurs somewhere in some form: no term is claimed absent, the missing one is.
  const partial = render((await project.search(['kaupan tarjoukset zebrakauppias'])).payload);
  assert.match(partial, /In no source as typed: zebrakauppias\./);
  assert.doesNotMatch(partial, /as typed: [^.]*(?:kaupan|tarjoukset)/);
  assert.deepEqual((await project.search(['offer shop'])).payload.results.map(item => item.source), ['notes.md']);
});

test('beside a phrasing that matches as typed, inflected hits count only where another list finds them too', async t => {
  const { root, project } = await fixture(t);
  await fs.writeFile(path.join(root, 'kirje.md'), '# Kirje\n\nTavallinen tiedoksianto toimitetaan kirjeellä, ja se on voimassa toistaiseksi.\n');
  await fs.writeFile(path.join(root, 'hinnasto.md'), '# Hinnasto\n\nKaupan tarjouksen voimassaolo päättyy, kun tarjous on hyväksytty tai se on peruttu kirjallisesti.\n');
  const typed = async () => (await project.search(['tiedoksianto kirje', 'tarjous kauppa'])).payload.results.map(item => item.source);
  // The second phrasing matches only inflected, in a passage no other list found: it takes no slot.
  assert.deepEqual(await typed(), ['kirje.md']);
  // A passage both lists find is confirmed and ranks first.
  await fs.writeFile(path.join(root, 'molemmat.md'), '# Molemmat\n\nTiedoksianto kirje lähetetään, ja kaupan tarjouksen ehdot ovat liitteenä tässä asiakirjassa.\n');
  assert.deepEqual(await typed(), ['molemmat.md', 'kirje.md']);
  // Without a phrasing that matches as typed, the inflected matches stay.
  assert.deepEqual((await project.search(['tarjous kauppa'])).payload.results.map(item => item.source).sort(), ['hinnasto.md', 'molemmat.md']);
});

test('in the partial-term fallback an unconfirmed inflected hit stays only when its terms weigh as much as the as-typed hits', async t => {
  const { root, project } = await fixture(t);
  await fs.writeFile(path.join(root, 'kirja.md'), '# Kirja\n\nHarmaahaikara pakattiin laatikkoon, ja kuljettaja vei sen varastoon iltavuorossa.\n');
  for (const name of ['a', 'b', 'c']) await fs.writeFile(path.join(root, `${name}.md`), `# ${name}\n\nTämän erän käsittely alkaa, kun kuljettaja on kuitannut saapumisen varastoon.\n`);
  await fs.writeFile(path.join(root, 'hinta.md'), '# Hinta\n\nMarraskuun lähetyksen enimmäishinta määräytyy sopimuksen mukaan, eikä siihen lisätä kuluja.\n');
  const sources = async query => (await project.search([query])).payload.results.map(item => item.source);
  // The as-typed hit holds a rare word; hits that hold only a common word in another form drop.
  assert.deepEqual(await sources('harmaahaikara erään'), ['kirja.md']);
  // The as-typed hits hold only a common word (on); rarer words in other forms (marraskuun, lähetyksen) keep their hit.
  assert.ok((await sources('on marraskuussa lähetyksestä')).includes('hinta.md'));
});

test('weak and empty lexical searches name absent, compound-only and rare terms and what the first result lacks', async t => {
  const { root, project } = await fixture(t);
  await fs.writeFile(path.join(root, 'laki.md'), '# Laki\n\nLuovutuslupa myönnetään kirjallisesti.\n\nEscaped max\\_size stays.\n');
  await fs.writeFile(path.join(root, 'b.md'), '# B\n\nKirjallisesti tehty päätös. Common words here.\n');
  await fs.writeFile(path.join(root, 'c.md'), '# C\n\nCommon words again.\n');
  await fs.writeFile(path.join(root, 'd.md'), '# D\n\nCommon words once more.\n');
  const note = async (queries, options) => render((await project.search(queries, options)).payload).split('\n').at(-1);
  // lupa only continues another word, myönnetään is rare, zebra is nowhere; the result holds kirjallisesti but not common.
  assert.equal(await note(['lupa myönnetään kirjallisesti zebra common']),
    '[No passage has every term of a query; these match some terms. Use fewer or rarer terms, or one --query per phrasing. In no source as typed: zebra. Only inside longer words: lupa (1 source). Rare: myönnetään (1 source), kirjallisesti (2 sources). First result lacks: common.]');
  // A literal scan, not only the tokenizer, decides absence: the escaped Markdown form still counts.
  assert.doesNotMatch(await note(['max_size zebra']), /In no source as typed: [^.]*max_size/);
  // One query matched fully, another did not: only the unmatched one is reported.
  assert.equal(await note(['common words', 'zebra words']), '[Query 2: no passage has every term. In no source as typed: zebra.]');
  assert.equal(await note(['zebra'], { paths: ['b.md'] }), "[No query term is in any passage: try other word forms, synonyms or the documents' language. In no source in scope as typed: zebra.]");
  // A term in three of four sources is neither rare nor absent, so it is not named.
  assert.equal(await note(['common again more']), '[No passage has every term of a query; these match some terms. Use fewer or rarer terms, or one --query per phrasing. Rare: again (1 source), more (1 source). First result lacks: more (only in d.md).]');
});

test('exact mode states absence as a literal scan of every indexed line, notes phrases across line breaks and partial extraction', async t => {
  const { root, project } = await fixture(t);
  await fs.writeFile(path.join(root, 'a.md'), '# A\n\nThe seal number ends with\nPAJU 4 at the door.\n');
  await fs.copyFile(new URL('../examples/office/example.docx', import.meta.url), path.join(root, 'example.docx'));
  const exact = async queries => render((await project.search(queries, { mode: 'exact' })).payload);
  assert.equal(await exact(['ZEBRA-1']), 'No line of the 2 indexed sources contains "ZEBRA-1" (case-insensitive).\n[OCR or partial text in 1 source: example.docx.]');
  assert.equal(await exact(['ends with PAJU 4']), 'No single line holds the phrase.\n["ends with PAJU 4" spans a line break in a.md:1-4.]');
  assert.equal(await exact(['seal number', 'zebra-1']), 'a.md\n  3: The seal number ends with\n[No line contains "zebra-1". OCR or partial text in 1 source: example.docx.]');
});

test('one call stays below the inline output cap however large --budget is, and reads page on', async t => {
  const { root, project } = await fixture(t);
  const sentence = 'Keräilyssä käsipäätteellä varattu määrä vähennetään saldosta ennen siirtoa, ja hyllypaikan tarkistus tehdään tallennettaessa. ';
  const sections = Array.from({ length: 60 }, (_, i) => `## Osa ${i}\n\nOSA_${i} ${sentence.repeat(6)}`);
  await fs.writeFile(path.join(root, 'suunnitelma.md'), `# Suunnitelma\n\n${sections.join('\n\n')}\n`);
  const english = Array.from({ length: 60 }, (_, i) => `## Part ${i}\n\nPART_${i} ${'The reserved quantity is deducted from stock before the transfer is saved. '.repeat(8)}`);
  await fs.writeFile(path.join(root, 'english.md'), `# Plan\n\n${english.join('\n\n')}\n`);
  for (const file of ['suunnitelma.md', 'english.md']) {
    let ref = `${file}:1-10000`;
    const seen = new Set();
    for (let call = 0; call < 20 && ref; call++) {
      const item = await project.read(ref, 1, undefined, 12000);
      const text = render({ results: [item], note: item.continuation });
      assert.ok(Buffer.byteLength(text) <= 20000 && tokens(text) <= 6000, `${file}: ${Buffer.byteLength(text)} bytes, ${tokens(text)} tokens`);
      for (const [, part] of item.text.matchAll(/(?:OSA|PART)_(\d+)/g)) seen.add(part);
      ref = /^Continue: read "(.+)"$/.exec(item.continuation ?? '')?.[1];
    }
    assert.equal(ref, undefined, `${file} is read to its end`);
    assert.equal(seen.size, 60);
  }
  const found = render((await project.search(['määrä', 'quantity'], { budget: 12000, limit: 20 })).payload);
  assert.ok(Buffer.byteLength(found) <= 20000 && tokens(found) <= 6000);
});

/** Opens a watching project, as the search server does, on a fresh folder holding `files`. */
async function watchedFixture(t, files) {
  const root = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-watch-')));
  for (const [name, text] of Object.entries(files)) await fs.writeFile(path.join(root, name), text);
  const project = await openProject(root, { watch: true });
  t.after(async () => { await project.close(); await fs.rm(root, { recursive: true, force: true }); });
  return { root, project };
}

/** Repeats a search until `done` accepts its result or two seconds pass, since file events arrive asynchronously. */
async function searchUntil(project, queries, done) {
  let result;
  for (let i = 0; i < 40; i++) {
    result = await project.search(queries);
    if (done(result)) break;
    await new Promise(resolve => setTimeout(resolve, 50));
  }
  return result;
}

test('a watching project skips the sync until a source changes, then picks the change up', async t => {
  const { root, project } = await watchedFixture(t, { 'a.md': '# A\n\nWATCH_TERM first.' });
  assert.equal((await project.search(['WATCH_TERM'])).payload.results.length, 1);
  // Let the events of the fixture's own writes pass, then searches must not rescan the folder.
  await new Promise(resolve => setTimeout(resolve, 300));
  await project.search(['WATCH_TERM']);
  const quiet = await project.search(['WATCH_TERM']);
  assert.deepEqual([quiet.metrics.updateMs, quiet.metrics.changed], [0, 0]);
  await fs.writeFile(path.join(root, 'b.md'), '# B\n\nWATCH_TERM second.');
  const added = await searchUntil(project, ['WATCH_TERM'], result => result.payload.results.length === 2);
  assert.deepEqual(added.payload.results.map(r => r.source).sort(), ['a.md', 'b.md']);
  await fs.writeFile(path.join(root, 'a.md'), '# A\n\nWATCH_TERM edited.');
  const edited = await searchUntil(project, ['WATCH_TERM edited'], result => result.payload.results.length === 1);
  assert.match(edited.payload.results[0].text, /WATCH_TERM edited/);
  assert.match((await project.read('a.md:1-3')).text, /edited/);
});

test('searches and reads run without the index lock while index updates take it', async t => {
  const { root, project } = await watchedFixture(t, { 'a.md': '# A\n\nLOCK_FREE_TERM here.' });
  await project.search(['LOCK_FREE_TERM']);
  await new Promise(resolve => setTimeout(resolve, 300));
  const lockfile = require('proper-lockfile');
  const release = await lockfile.lock(root, { realpath: false, lockfilePath: path.join(root, '.doktimoi', 'write.lock') });
  try {
    const results = await Promise.all([
      ...Array.from({ length: 5 }, () => project.search(['LOCK_FREE_TERM'])),
      project.read('a.md:1-3'),
    ]);
    assert.ok(results.slice(0, 5).every(result => result.payload.results[0].source === 'a.md'));
    assert.match(results[5].text, /LOCK_FREE_TERM here/);
  } finally { await release(); }
  // A change makes the next search sync, under the lock, before it answers.
  await fs.writeFile(path.join(root, 'a.md'), '# A\n\nLOCK_FREE_TERM changed.');
  const changed = await searchUntil(project, ['LOCK_FREE_TERM'], result => /changed/.test(result.payload.results[0].text));
  assert.match(changed.payload.results[0].text, /changed/);
});

test('concurrent searches, reads and syncs of one project give consistent results', async t => {
  const { root, project } = await fixture(t);
  for (let i = 0; i < 10; i++) await fs.writeFile(path.join(root, `doc${i}.md`), `# Doc ${i}\n\nPARALLEL_TERM number ${i}.`);
  const work = [];
  for (let i = 0; i < 10; i++) {
    work.push(project.search(['PARALLEL_TERM'], { limit: 20, budget: 6000 }));
    work.push(project.read(`doc${i}.md:1-3`));
    if (i === 5) work.push(fs.writeFile(path.join(root, 'late.md'), '# Late\n\nPARALLEL_TERM late.').then(() => project.sync()));
  }
  const results = await Promise.all(work);
  for (const result of results.filter(r => r?.payload)) assert.ok(result.payload.results.length >= 10);
  assert.match(results[1].text, /PARALLEL_TERM number 0/);
  assert.equal((await project.search(['PARALLEL_TERM'], { limit: 20, budget: 6000 })).payload.results.length, 11);
});

test('brief search lists reference, heading path and one matching line per result', async t => {
  const { root, project } = await fixture(t);
  const filler = Array.from({ length: 30 }, (_, i) => `Line ${i} of unrelated filler text.`).join('\n');
  await fs.writeFile(path.join(root, 'guide.md'), `# Guide\n\n## Setup\n\n${filler}\nBRIEF_TERM is configured in settings.\n${filler}`);
  await fs.writeFile(path.join(root, 'other.md'), '# Other\n\nBRIEF_TERM appears here too.');
  const { payload } = await project.search(['BRIEF_TERM'], { brief: true });
  const text = render(payload);
  assert.match(text, /^guide\.md:1-65 — Guide > Setup\n {2}.*BRIEF_TERM is configured in settings\..*$/m);
  assert.match(text, /^other\.md:1-3 — Other\n {2}.*BRIEF_TERM appears here too\.$/m);
  for (const line of text.split('\n').filter(line => line.startsWith('  '))) assert.ok(line.length <= 122, line);
  assert.ok(tokens(text) < 120);
});

test('a long HTML table is cut at line ends, so one passage does not hold every row', () => {
  const rows = Array.from({ length: 120 }, (_, i) => `<tr>\n<td>setting ${i}</td>\n<td>Controls how depot ${i} handles its parcels.</td>\n</tr>`);
  const text = `# Settings\n\n<table>\n${rows.join('\n')}\n</table>\n\nClosing text.`;
  const chunks = chunkMarkdown(text, 'settings.md');
  assert.ok(chunks.length > 3 && chunks.every(chunk => chunk.text.length <= 2400 + '# Settings\n\n'.length && chunk.heading === 'Settings'));
  for (const chunk of chunks) {
    const [start, end] = /(\d+)-(\d+)$/.exec(chunk.location).slice(1).map(Number);
    assert.equal(chunk.text, text.split('\n').slice(start - 1, end).join('\n'));
  }
  assert.equal(chunks.map(chunk => chunk.text).join('\n').replace(/\n+/g, '\n'), text.replace(/\n+/g, '\n'));
  const small = `<table>\n${rows.slice(0, 40).join('\n')}\n</table>`;
  assert.equal(chunkMarkdown(small, 'small.md').length, 1);
});

test('a heading directly followed by another heading is merged into that section', () => {
  const chunks = chunkMarkdown('# Plan\n\n## Status\n\n### Detail\n\nThe detail text.\n\n## Next\n\nMore text.', 'plan.md');
  assert.deepEqual(chunks.map(c => [c.location, c.heading]), [['lines:1-7', 'Plan > Status > Detail'], ['lines:9-11', 'Plan > Next']]);
  assert.equal(render({ results: [{ ...chunks[0], text: chunks[0].text }] }), 'plan.md:1-7\n# Plan\n\n## Status\n\n### Detail\n\nThe detail text.');
  assert.equal(render({ results: [{ ...chunks[1], text: chunks[1].text }] }), 'plan.md:9-11\nPlan\n## Next\n\nMore text.');
});

test('YAML front matter stays in the first chunk under its title and a leading rule is not front matter', () => {
  const page = '---\ntitle: "Pod Lifecycle"\nweight: 30\n---\n\nIntro text.\n\n## Phase\n\nPhase text.';
  assert.deepEqual(chunkMarkdown(page, 'p.md').map(chunk => [chunk.location, chunk.heading]), [['lines:1-6', 'Pod Lifecycle'], ['lines:8-10', 'Phase']]);
  assert.match(chunkMarkdown(page, 'p.md')[0].text, /^---\ntitle: "Pod Lifecycle"\nweight: 30\n---\n\nIntro text\.$/);
  assert.deepEqual(chunkMarkdown('---\n\n# Unrelated\n\nBody.\n\n---\n\nMore.', 'r.md').map(chunk => chunk.heading), ['', 'Unrelated']);
});

test('a chunk without a heading is not found by a placeholder title', async t => {
  const { root, project } = await fixture(t);
  await fs.writeFile(path.join(root, 'notes.txt'), 'Plain ledger line without any heading.');
  assert.equal((await project.search(['document'])).payload.results.length, 0);
  assert.equal((await project.search(['ledger'])).payload.results[0].source, 'notes.txt');
});

test('adjacent hits of one source are returned as one result with one reference', async t => {
  const { root, project } = await fixture(t);
  await fs.writeFile(path.join(root, 'plan.md'), '# One\n\nADJACENT_TERM first.\n\n# Two\n\nADJACENT_TERM second.\n\n# Three\n\nNothing here.\n\n# Four\n\nADJACENT_TERM fourth.');
  const { payload } = await project.search(['ADJACENT_TERM']);
  assert.equal(render(payload), 'plan.md:1-7\n# One\n\nADJACENT_TERM first.\n\n# Two\n\nADJACENT_TERM second.\n\nplan.md:13-15\n# Four\n\nADJACENT_TERM fourth.');
});

test('a search in parallel with a failing first sync of a watching project reports the sync error', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-test-'));
  await fs.writeFile(path.join(root, 'a.md'), '# A\n\nPAR_TERM alpha.');
  await fs.writeFile(path.join(root, 'broken.txt'), 'unreadable bytes');
  const project = await openProject(root, { watch: true });
  t.after(async () => { await project.close(); await fs.rm(root, { recursive: true, force: true }); });
  const read = fs.readFile;
  fs.readFile = async (file, ...args) => {
    if (String(file) === path.join(root, 'broken.txt') || String(file).endsWith(path.sep + 'broken.txt')) throw Object.assign(new Error('simulated source I/O failure'), { code: 'EIO' });
    return read(file, ...args);
  };
  t.after(() => { fs.readFile = read; });
  const results = await Promise.allSettled([project.search(['PAR_TERM']), project.search(['PAR_TERM'])]);
  for (const result of results) assert.match(result.reason?.message ?? '', /simulated source I\/O failure/);
});

test('adjacent hits of extracted lines stay separate so each reference can be read back', async t => {
  const { root, project } = await fixture(t);
  await fs.writeFile(path.join(root, 'page.html'), '<h1>One</h1><p>MERGE_TERM first.</p><h1>Two</h1><p>MERGE_TERM second.</p>');
  const { payload } = await project.search(['MERGE_TERM']);
  assert.equal(payload.results.length, 2);
  for (const item of payload.results) assert.match((await project.read(reference(item))).text, /MERGE\\_TERM/);
});

test('a chain of adjacent hits merges into one result whatever their rank order', async t => {
  const { root, project } = await fixture(t);
  const filler = 'other words dilute this passage so that it ranks below its neighbours '.repeat(4);
  await fs.writeFile(path.join(root, 'chain.md'), `# One\n\nCHAIN_TERM CHAIN_TERM.\n\n# Two\n\nCHAIN_TERM ${filler}\n\n# Three\n\nCHAIN_TERM CHAIN_TERM.`);
  const { payload } = await project.search(['CHAIN_TERM']);
  assert.deepEqual(payload.results.map(reference), ['chain.md:1-11']);
  assert.match(payload.results[0].text, /^# One[\s\S]*# Two[\s\S]*# Three\n\nCHAIN_TERM CHAIN_TERM\.$/);
});

test('a read of several references returns each in order within one shared output cap', async t => {
  const { root, project } = await fixture(t);
  await fs.copyFile(new URL('../examples/office/example.docx', import.meta.url), path.join(root, 'example.docx'));
  const sections = Array.from({ length: 40 }, (_, i) => `## Part ${i}\n\nPART_${i} ${'The reserved quantity is deducted before saving. '.repeat(12)}`);
  await fs.writeFile(path.join(root, 'plan.md'), `# Plan\n\n${sections.join('\n\n')}\n`);
  await fs.writeFile(path.join(root, 'small.md'), '# Small\n\nSMALL_TERM one.\n\n# Next\n\nSMALL_TERM two.\n');
  const docx = reference((await project.search(['AutoGen'])).payload.results.find(item => item.location.startsWith('extracted-lines:')));
  const read = async (refs, values = {}) => (await execute(project, { command: 'read', refs, values: { from: '1', ...values } })).output;
  const mixed = await read(['small.md:5-7', docx, 'missing.md:1', 'small.md:1-3']);
  assert.match(mixed, /^small\.md:5-7\n[\s\S]*SMALL_TERM two\.\n\nexample\.docx:extracted-lines:[\s\S]*AutoGen[\s\S]*\n\nmissing\.md:1\n\[Error: Not an indexed source: missing\.md\. Copy paths from search results; linked pages may be absent\.\]\n\nsmall\.md:1-3\n# Small\n\nSMALL_TERM one\.$/);
  assert.equal(await read(['small.md:1-3']), (await execute(project, { command: 'read', refs: ['small.md:1-3'], values: { from: '1' } })).output);
  assert.equal(await read(['small.md:1-3']), renderSingle(await project.read('small.md:1-3')));
  // Windows shells and agents spell a returned reference with backslashes, ./ or the folder's absolute path.
  await fs.mkdir(path.join(root, 'sub'));
  await fs.writeFile(path.join(root, 'sub', 'deep.md'), '# Deep\n\nDEEP_TERM one.\n');
  const deep = await read(['sub/deep.md:1-3']);
  // A link to the folder names it too, as every temporary folder does on macOS.
  const links = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-link-'));
  t.after(() => fs.rm(links, { recursive: true, force: true }));
  await fs.symlink(root, path.join(links, 'docs'), process.platform === 'win32' ? 'junction' : 'dir');
  for (const spelling of ['sub\\deep.md:1-3', './sub/deep.md:1-3', `${path.join(await fs.realpath(root), 'sub', 'deep.md')}:1-3`, `${path.join(links, 'docs', 'sub', 'deep.md')}:1-3`])
    assert.equal(await read([spelling]), deep, spelling);
  const long = await read(['plan.md:1-9999', 'small.md:1-3', docx]);
  assert.match(long, /^plan\.md:1-\d+\n# Plan[\s\S]*\n\[Continue: read "plan\.md:\d+-\d+"\]\n\nsmall\.md:1-3\n# Small\n\nSMALL_TERM one\.\n\nexample\.docx:extracted-lines:[\s\S]*AutoGen/);
  assert.doesNotMatch(long, /not read:/);
  assert.ok(Buffer.byteLength(long.split('\n\nsmall.md:1-3\n')[0]) <= 20000);
  const full = await read(['plan.md:1-60', 'plan.md:61-9999', 'small.md:1-3', 'plan.md:1-9999', 'small.md:5-7']);
  assert.ok(Buffer.byteLength(full) > 20000 && Buffer.byteLength(full) <= 28000 && tokens(full) <= 8400, `${Buffer.byteLength(full)} bytes, ${tokens(full)} tokens`);
  assert.match(full, /\n\[Output cap reached; not read: [^\]]*"small\.md:5-7"\]$/);
  const capped = await read(['plan.md:1-9999', 'small.md:1-3', docx], { budget: '6000' });
  assert.ok(Buffer.byteLength(capped) <= 20000 && tokens(capped) <= 6000, `${Buffer.byteLength(capped)} bytes, ${tokens(capped)} tokens`);
  assert.match(capped, /^plan\.md:1-\d+\n# Plan[\s\S]*\n\[Continue: read "plan\.md:\d+-\d+"\]\n\[Output cap reached; not read: "small\.md:1-3" "example\.docx:extracted-lines:[^"]+"\]$/);
  const shared = await read(['plan.md:1-9999', 'small.md:1-3'], { budget: '1000' });
  assert.ok(tokens(shared) <= 1000);
  assert.match(shared, /\[Continue: read "plan\.md:\d+-\d+"\]\n\[Output cap reached; not read: "small\.md:1-3"\]$/);
  await assert.rejects(read([]), /read takes 1–20 references/);
  await assert.rejects(read(Array(21).fill('small.md:1-3')), /read takes 1–20 references/);
});

test('a cut read of a converted passage names the read that goes on, until its last line', async t => {
  const { root, project } = await fixture(t);
  const lines = Array.from({ length: 90 }, (_, i) => `Item ${i + 1} is due.`);
  await fs.writeFile(path.join(root, 'list.eml'), `From: a@example.com\nSubject: Due items\n\n${lines.join('\n')}\n`);
  const ref = reference((await project.search(['item due'])).payload.results.find(item => item.source === 'list.eml'));
  // A bare file name shows the first passage; a small budget cuts in the middle of a line, which the next read repeats.
  for (const [given, values] of [[ref, {}], ['list.eml', {}], [ref, { budget: '300' }]]) {
    const shown = [];
    let from = '1';
    for (let calls = 0; from; calls++) {
      assert.ok(calls < 20);
      const { output } = await execute(project, { command: 'read', refs: [given], values: { ...values, from } });
      shown.push(...output.match(/^Item \d+ is due\.$/gm) ?? []);
      const [, next, line] = /Continue: read "(.+)" --from (\d+)\]$/.exec(output) ?? [];
      assert.equal(next, line && given);
      from = line;
    }
    assert.deepEqual(shown, lines, `${given} ${JSON.stringify(values)}`);
  }
});

test('a few lines of a long converted passage are shown alone when the whole passage does not fit', async t => {
  const { root, project } = await fixture(t);
  const lines = Array.from({ length: 60 }, (_, i) => `Item ${i + 1} is due on the last working day of the month.`);
  await fs.writeFile(path.join(root, 'list.eml'), `From: a@example.com\nSubject: Due items\n\n${lines.join('\n')}\n`);
  await fs.writeFile(path.join(root, 'small.md'), '# Small\n\nSMALL_TERM here.');
  await project.sync();
  const read = async (refs, budget) => (await execute(project, { command: 'read', refs, values: { budget } })).output;
  const [, first, last] = /next: read "list\.eml:extracted-lines:(\d+)-(\d+)"/.exec(await read(['list.eml'], '6000')).map(Number);
  const asked = `list.eml:extracted-lines:${last - 2}-${last - 1}`, items = text => text.match(/^Item \d+ is due on .*month\.$/gm) ?? [];
  const whole = items(await read([asked], '6000'));
  assert.ok(whole.length > 20, 'the whole passage when it fits');
  const alone = await read([asked, 'small.md:1-3'], '800');
  assert.deepEqual(items(alone), whole.slice(-3, -1));
  assert.ok(alone.startsWith(`${asked}\n`), alone);
  assert.match(alone, new RegExp(`Only the lines asked for; the passage around them: read "list\\.eml:extracted-lines:${first}-${last}"`));
  assert.match(alone, /SMALL_TERM here/, 'room for the next reference');
  // Lines that do not fit either are read on from the first one missing.
  const shown = [];
  let next = `list.eml:extracted-lines:${first + 5}-${last - 1}`;
  for (let calls = 0; next; calls++) {
    assert.ok(calls < 20);
    const output = await read([next], '256');
    shown.push(...items(output));
    next = /Continue: read "([^"]+)"\]$/m.exec(output)?.[1];
  }
  assert.deepEqual(shown, whole.slice(whole.length - 1 - shown.length, -1));
  assert.ok(shown.length > 15);
});

/** Renders a single read the way the CLI prints it. */
function renderSingle(item) { return render({ results: [item], note: item.continuation }); }

test('auto mode without a semantic index answers exactly like lexical search', async t => {
  const { root, project } = await fixture(t);
  await fs.writeFile(path.join(root, 'a.md'), '# A\n\nAUTO_TERM needs approval.');
  for (const queries of [['AUTO_TERM'], ['AUTO_TERM absentword'], ['absentword']]) {
    assert.deepEqual((await project.search(queries, { mode: 'auto' })).payload, (await project.search(queries)).payload);
  }
});

test('several questions in one search call each get their own section, filters and brief apply to all', async t => {
  const { root, project } = await fixture(t);
  await fs.mkdir(path.join(root, 'plans'));
  await fs.writeFile(path.join(root, 'plans', 'a.md'), '# A\n\nALPHA_TERM is planned.\n\n# B\n\nBETA_TERM is planned.');
  await fs.writeFile(path.join(root, 'other.md'), '# Other\n\nALPHA_TERM elsewhere. BETA_TERM elsewhere.');
  const search = async values => (await execute(project, { command: 'search', values: { mode: 'lexical', brief: false, ...values } })).output;
  const output = await search({ questions: [['ALPHA_TERM'], ['NOTHING_SUCH', 'BETA_TERM']], brief: true, path: ['plans'] });
  assert.equal(output, 'Q1\nplans/a.md:1-3 — A\n  ALPHA_TERM is planned.\n\nQ2\nplans/a.md:5-7 — B\n  BETA_TERM is planned.\n[Query 1: no passage has every term. In no source in scope as typed: nothing_such.]');
  const excluded = await search({ questions: [['ALPHA_TERM'], ['BETA_TERM']], exclude: ['plans'], budget: '9000' });
  assert.match(excluded, /^Q1\nother\.md:1-3\n[\s\S]*\n\nQ2\nother\.md:1-3\n[\s\S]*\n\[--budget capped at 6000 tokens per call\.\]$/);
  // Two small files fit one question's budget: the call shows them whole once, then each listing.
  const exact = await search({ questions: [['alpha_term'], ['beta_term is']], mode: 'exact' });
  assert.equal(exact, 'other.md:1-3\n# Other\n\nALPHA_TERM elsewhere. BETA_TERM elsewhere.\n\nplans/a.md:1-7\n# A\n\nALPHA_TERM is planned.\n\n# B\n\nBETA_TERM is planned.\n'
    + '[Every indexed line of the 2 sources is shown above; search answers below point into it.]\n\n'
    + 'Q1\nother.md\n  3: ALPHA_TERM elsewhere. BETA_TERM elsewhere.\nplans/a.md\n  3: ALPHA_TERM is planned.\n\nQ2\nplans/a.md\n  7: BETA_TERM is planned.');
  await assert.rejects(search({ questions: [['ALPHA_TERM'], []] }), /--next separates questions/);
  await assert.rejects(search({ questions: Array(21).fill(['ALPHA_TERM']) }), /At most 20 questions/);
});

test('exact mode lists matching lines of every format, readable by reference, scoped and capped', async t => {
  const { root, project } = await fixture(t);
  await fs.copyFile(new URL('../examples/office/example.docx', import.meta.url), path.join(root, 'example.docx'));
  await fs.mkdir(path.join(root, 'sub'));
  await fs.writeFile(path.join(root, 'guide.md'), '# Guide\n\nLog.Rest is the old store.\n\n## Lisää\n\nÄÄKKÖSET ja log.rest-palvelu.\n');
  await fs.writeFile(path.join(root, 'sub', 'page.html'), '<h1>Page</h1><p>The EXACT_TERM stays.</p>');
  const exact = async (queries, options = {}) => render((await project.search(queries, { mode: 'exact', ...options })).payload);
  assert.equal(await exact(['LOG.REST']), 'guide.md\n  3: Log.Rest is the old store.\n  7: ÄÄKKÖSET ja log.rest-palvelu.');
  assert.equal(await exact(['ääkköset']), 'guide.md\n  7: ÄÄKKÖSET ja log.rest-palvelu.');
  assert.match((await project.read('guide.md:7')).text, /ÄÄKKÖSET ja log\.rest-palvelu/);
  assert.equal(await exact(['exact_term']), 'sub/page.html\n  extracted-lines:1-3: The EXACT_TERM stays.');
  assert.match((await project.read('sub/page.html:extracted-lines:1-3')).text, /EXACT\\_TERM/);
  const word = await exact(['multiple agents']);
  const [, location] = /^example\.docx\n {2}(extracted-lines:[\d-]+): /.exec(word);
  assert.match((await project.read(`example.docx:${location}`)).text, /multiple agents/);
  assert.equal(await exact(['log.rest', 'exact_term'], { exclude: ['guide.md'] }),
    'sub/page.html\n  extracted-lines:1-3: The EXACT_TERM stays.\n[No line in scope contains "log.rest". OCR or partial text in 1 source: example.docx.]');
  assert.equal(await exact(['log.rest', 'exact_term'], { scope: 'sub' }), 'sub/page.html\n  extracted-lines:1-3: The EXACT_TERM stays.\n[No line in scope contains "log.rest".]');
  assert.equal(await exact(['Log.Rest'], { paths: ['example.docx'] }),
    'No line of the 1 indexed source in scope contains "Log.Rest" (case-insensitive).\n[OCR or partial text in 1 source: example.docx.]');
  const phrases = [...Array.from({ length: 19 }, (_, i) => `absent_${i}`), 'exact_term'];
  assert.equal(await exact(phrases), `sub/page.html\n  extracted-lines:1-3: The EXACT_TERM stays.\n[No line contains ${phrases.slice(0, 19).map(p => `"${p}"`).join(' or ')}. OCR or partial text in 1 source: example.docx.]`);
  await assert.rejects(exact([...phrases, 'one_more']), /1–20 single-line phrases in exact mode/);
  await assert.rejects(project.search(phrases.slice(0, 5)), /1–4 single-line queries per question; put other questions after --next/);
  await fs.writeFile(path.join(root, 'many.md'), `# Many\n\n${Array.from({ length: 400 }, (_, i) => `MANY_TERM line ${i} ${'filler words '.repeat(8)}`).join('\n')}\n`);
  const capped = await exact(['many_term'], { budget: 1000 });
  assert.equal(await exact(['many_term'], { budget: 1000, limit: 100 }), capped);
  await assert.rejects(project.search(['many_term'], { limit: 100 }), /at most 20 for ranked search/);
  assert.ok(tokens(capped) <= 1000, `${tokens(capped)} tokens`);
  const shown = capped.split('\n').filter(line => /^ {2}\d+: MANY_TERM/.test(line)).length;
  assert.ok(shown > 5);
  assert.ok(capped.endsWith(`\n[${400 - shown} more matching lines not shown; narrow with --path, --exclude or a longer phrase.]`), capped.slice(-200));
  const long = await exact(['many_term'], { budget: 6000 });
  assert.ok(Buffer.byteLength(long) <= 20000 && tokens(long) <= 6000);
});

test('status separates routine OCR notes from other extraction caveats', () => {
  assert.equal(warningBreakdown([]), '');
  const line = warningBreakdown([
    'Image: OCR may misread text; diagrams require visual inspection.',
    'Image OCR may misread text: slide:2; inspect visuals for critical facts.',
    'PDF page 3: OCR may misread text; check the page for critical facts.',
    'Image OCR is disabled.',
    'YAML: aliases, merge keys and custom tags are not evaluated.',
  ]);
  assert.match(line, /^Extraction warnings: 3 routine OCR notes .*not indexing failures\); 2 other format caveats/);
});

test('reading an unknown reference in a known source lists the nearest valid references', async t => {
  const { root, project } = await fixture(t);
  const lines = Array.from({ length: 400 }, (_, i) => `Line ${i + 1} of the maintenance handbook with enough words to fill a chunk.`);
  await fs.writeFile(path.join(root, 'handbook.md'), lines.join('\n\n'));
  await project.search(['maintenance handbook']);
  const error = await project.read('handbook.md:page:5').then(() => null, e => e);
  assert.match(error.message, /^Unknown or obsolete chunk: handbook\.md:page:5\. Valid references: "handbook\.md:1-\d+"/);
  assert.equal((error.message.match(/"handbook\.md:/g) ?? []).length, 5);
});

test('search metrics say which mode ran and whether vectors took part', async t => {
  const { root, project } = await fixture(t);
  await fs.writeFile(path.join(root, 'a.md'), '# A\n\nMETRIC_TOKEN here.');
  const { metrics } = await project.search(['METRIC_TOKEN']);
  assert.equal(typeof metrics.mode, 'string');
  assert.equal(metrics.vector, false);
});

test('an excerpt adds the line holding a rare query term that the snippet window missed', () => {
  const db = openDatabase(':memory:');
  const lines = Array.from({ length: 80 }, (_, i) => i < 3 ? `The access policy applies to every access request, access review ${i} and access log.` : `Filler line ${i} about routine matters.`);
  lines[60] = 'Role: inventory manager signs the quokka register.';
  const text = lines.join('\n');
  const snippet = excerpt(text, 'access quokka', 600, db);
  assert.match(snippet, /quokka register/);
  assert.match(snippet, /access/);
  assert.ok(snippet.length < 1200);
  assert.ok(!excerpt(lines.slice(0, 3).join('\n'), 'access quokka', 600, db).includes('quokka'));
  db.close();
});

test('a read of several references gives text at the smallest budget, within it', async t => {
  const { root, project } = await fixture(t);
  await fs.writeFile(path.join(root, 'big.md'), `# Big\n\n${Array.from({ length: 80 }, (_, i) => `Line ${i} tells about the harbour.`).join('\n')}\n`);
  await fs.writeFile(path.join(root, 'small.md'), '# Small\n\nThe harbour is open.\n');
  for (const budget of [256, 400, 555, 556]) for (const refs of [['big.md:1-80', 'small.md:1-3'], ['small.md:1-3', 'big.md:1-80', 'big.md:9-12', 'small.md']]) {
    const { output } = await execute(project, { command: 'read', refs, values: { budget: String(budget) } });
    assert.match(output, refs[0] === 'small.md:1-3' ? /^small\.md:1-3\n# Small\n\nThe harbour is open\./ : /^big\.md:1-\d+\n# Big\n\nLine 0 tells/, `${budget}`);
    assert.match(output, /\[Output cap reached; not read: "/);
    assert.ok(tokens(output) <= budget, `${budget}: ${tokens(output)}`);
  }
});

test('a range that ends before it starts is an error, not an empty answer', async t => {
  const { root, project } = await fixture(t);
  await fs.writeFile(path.join(root, 'big.md'), `# Big\n\n${Array.from({ length: 80 }, (_, i) => `Line ${i} tells about the harbour.`).join('\n')}\n`);
  await fs.writeFile(path.join(root, 'rows.csv'), 'name,price\nboat,40\nbike,12\n');
  for (const ref of ['big.md:40-10', 'rows.csv:3-2', 'rows.csv:csv-lines:3-2']) await assert.rejects(project.read(ref), new RegExp(`The range of ${ref} ends before it starts`));
  assert.equal((await project.read('big.md:40-40')).location, 'lines:40-40');
});

test('search refuses words that an unquoted query left over', async t => {
  const { root } = await fixture(t);
  await fs.writeFile(path.join(root, 'a.md'), '# A\n\nBeta retries are capped.\n');
  const cli = fileURLToPath(new URL('../plugin/skills/doktimoi/scripts/doktimoi.mjs', import.meta.url));
  const run = (...args) => childProcess.spawnSync(process.execPath, [cli, 'search', root, ...args], { encoding: 'utf8', env: { ...process.env, DOKTIMOI_NO_SERVER: '1', DOKTIMOI_USAGE: '0' } });
  const unquoted = run('--query', 'beta', 'retries', 'cap');
  assert.equal(unquoted.status, 1);
  assert.match(unquoted.stderr, /^doktimoi: Not used: "retries cap"\. Put the whole query in quotes/);
  assert.match(run('--query', 'beta retries').stdout, /capped/);
});

test('status says what fails without the text recognition package, and what does not', async t => {
  const { root, project } = await fixture(t);
  await fs.writeFile(path.join(root, 'a.md'), '# A\n\nText.\n');
  await project.sync();
  const source = fileURLToPath(new URL('../plugin/skills/doktimoi/', import.meta.url)), base = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-status-')), skill = path.join(base, 'skill');
  t.after(() => fs.rm(base, { recursive: true, force: true }));
  await fs.cp(path.join(source, 'scripts'), path.join(skill, 'scripts'), { recursive: true });
  for (const name of ['package.json', 'package-lock.json']) await fs.copyFile(path.join(source, name), path.join(skill, name));
  const { dependencies } = JSON.parse(await fs.readFile(path.join(skill, 'package.json'), 'utf8'));
  for (const name of Object.keys(dependencies).filter(name => name !== 'onnxruntime-node')) {
    await fs.mkdir(path.join(skill, 'node_modules', name), { recursive: true });
    await fs.writeFile(path.join(skill, 'node_modules', name, 'package.json'), '{}');
  }
  const { stdout } = childProcess.spawnSync(process.execPath, [path.join(skill, 'scripts', 'doktimoi.mjs'), 'status', root], { encoding: 'utf8', env: { ...process.env, DOKTIMOI_PACKAGES: path.join(base, 'packages') } });
  assert.match(stdout, /^Not ready: npm packages missing \(onnxruntime-node\), so files with pictures or scanned pages are not fully extracted; searches of other text work\. Install/);
});
