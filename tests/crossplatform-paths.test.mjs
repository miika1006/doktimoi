import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { decide } from '../plugin/hooks/pretooluse.mjs';
import { execute, openProject } from '../plugin/skills/doktimoi/scripts/doktimoi.mjs';
import { createExtraction } from '../plugin/skills/doktimoi/scripts/extraction.mjs';

const cli = fileURLToPath(new URL('../plugin/skills/doktimoi/scripts/doktimoi.mjs', import.meta.url));
const pluginRoot = fileURLToPath(new URL('../plugin', import.meta.url));
const NFC = 'Käyttöohje';
const NFD = NFC.normalize('NFD');

/** Runs the CLI; `DOKTIMOI_NO_SERVER` runs it in-process instead of through the folder's background server. */
function run(args, env = {}) {
  const result = spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8', env: { ...process.env, ...env }, timeout: 120000, windowsHide: true });
  return { stdout: result.stdout, stderr: result.stderr, status: result.status };
}

/** Makes a temporary folder whose name holds spaces and umlauts, so every path below needs quoting. */
async function awkwardFolder(t, files) {
  const base = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi käyttö (cross) ')));
  t.after(async () => { run(['stop', base]); await fs.rm(base, { recursive: true, force: true, maxRetries: 20, retryDelay: 250 }); });
  for (const [name, text] of Object.entries(files)) {
    await fs.mkdir(path.dirname(path.join(base, name)), { recursive: true });
    await fs.writeFile(path.join(base, name), text);
  }
  return base;
}

/** Opens a project on a folder holding `files`, closed with the test. */
async function projectWith(t, files) {
  const root = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-paths-')));
  for (const [name, text] of Object.entries(files)) await fs.writeFile(path.join(root, name), text);
  const project = await openProject(root);
  t.after(async () => { await project.close(); await fs.rm(root, { recursive: true, force: true }); });
  return { root, project };
}

/** The 8.3 short form of an existing Windows path, or the path itself when the volume has none. */
function shortForm(file) {
  return execFileSync('cmd', ['/d', '/c', `for %I in ("${file}") do @echo %~sI`], { encoding: 'utf8', windowsHide: true, windowsVerbatimArguments: true }).trim();
}

test('folders and files with spaces and umlauts are cited with / and read back, with and without the server', async t => {
  const root = await awkwardFolder(t, { 'Hallinto ä/Sopimus ö.md': '# Sopimus\n\nSPACE_TERM tarvitsee hyväksynnän.\n' });
  assert.equal(run(['build', root]).status, 0);
  const expected = 'Hallinto ä/Sopimus ö.md:1-3\n# Sopimus\n\nSPACE_TERM tarvitsee hyväksynnän.\n';
  const search = ['search', root, '--query', 'SPACE_TERM'];
  for (const env of [{}, { DOKTIMOI_NO_SERVER: '1' }]) {
    assert.equal(run(search, env).stdout, expected);
    assert.equal(run(['read', root, 'Hallinto ä/Sopimus ö.md:1-3'], env).stdout, expected);
    assert.equal(run(['search', root, '--query', 'SPACE_TERM', '--path', 'Hallinto ä'], env).stdout, expected);
    assert.equal(run(['search', path.join(root, 'Hallinto ä'), '--query', 'SPACE_TERM'], env).stdout, expected);
  }
  assert.match(run(['files', root]).stdout, /^Hallinto ä\/Sopimus ö\.md$/m);
});

test('the hook approves quoted paths with spaces and umlauts but not the same words unquoted', async t => {
  const root = await awkwardFolder(t, { 'a.md': '# A' });
  await fs.mkdir(path.join(root, '.doktimoi'));
  const script = path.join(pluginRoot, 'skills', 'doktimoi', 'scripts', 'doktimoi.mjs');
  const approved = (tool_name, command) => decide({ tool_name, tool_input: { command }, cwd: root }, pluginRoot)?.hookSpecificOutput?.permissionDecision === 'allow';
  for (const tool_name of ['Bash', 'PowerShell']) {
    assert.ok(approved(tool_name, `node "${script}" search "${root}" --query "käyttö ohje"`), tool_name);
    assert.ok(approved(tool_name, `node "${script}" read '${root}' 'a.md:1-3'`), tool_name);
    assert.equal(approved(tool_name, `node "${script}" search ${root} --query x`), false, `${tool_name} unquoted spaces`);
  }
});

test('references print with / on every platform, also for nested folders and exact listings', async t => {
  const root = await awkwardFolder(t, { 'a/b/deep.md': '# Deep\n\nNESTED_TERM one.\n' });
  assert.equal(run(['build', root]).status, 0);
  for (const args of [['search', root, '--query', 'NESTED_TERM'], ['search', root, '--query', 'NESTED_TERM', '--mode', 'exact'],
    ['search', root, '--query', 'NESTED_TERM', '--brief'], ['files', root], ['read', root, 'a/b/deep.md:1-3']]) {
    const { stdout, status } = run(args, { DOKTIMOI_NO_SERVER: '1' });
    assert.equal(status, 0, args.join(' '));
    assert.match(stdout, /a\/b\/deep\.md/, args.join(' '));
    assert.doesNotMatch(stdout, /\\/, args.join(' '));
  }
});

test('a case-sensitive file system keeps a.md and A.md as two sources', async t => {
  const { root, project } = await projectWith(t, { 'a.md': '# Lower\n\nLOWER_TERM text.\n' });
  await fs.writeFile(path.join(root, 'A.md'), '# Upper\n\nUPPER_TERM text.\n');
  const names = await fs.readdir(root);
  if (!names.includes('a.md') || !names.includes('A.md') || (await fs.readFile(path.join(root, 'a.md'), 'utf8')).includes('UPPER_TERM')) {
    return t.skip('the file system ignores letter case in names');
  }
  assert.equal((await project.search(['LOWER_TERM'])).payload.results[0].source, 'a.md');
  assert.equal((await project.search(['UPPER_TERM'])).payload.results[0].source, 'A.md');
  assert.match((await project.read('A.md:1-3')).text, /UPPER_TERM/);
  assert.match((await project.read('a.md:1-3')).text, /LOWER_TERM/);
});

test('search finds text typed in the other Unicode normalization form', async t => {
  const { project } = await projectWith(t, { 'nfc.md': `# Otsikko\n\nNFC_DOC ${NFC} tarvitsee hyväksynnän.\n`, 'nfd.md': `# Otsikko\n\nNFD_DOC ${NFD} tarvitsee hyväksynnän.\n` });
  for (const query of [NFC, NFD]) {
    assert.deepEqual((await project.search([query])).payload.results.map(item => item.source).sort(), ['nfc.md', 'nfd.md'], JSON.stringify(query));
  }
});

test('exact mode matches a phrase in either Unicode normalization form', async t => {
  const { project } = await projectWith(t, { 'nfc.md': `# Otsikko\n\nNFC_DOC ${NFC} tarvitsee hyväksynnän.\n`, 'nfd.md': `# Otsikko\n\nNFD_DOC ${NFD} tarvitsee hyväksynnän.\n` });
  for (const query of [NFC, NFD]) {
    const output = (await execute(project, { command: 'search', values: { query: [query], mode: 'exact' } })).output;
    assert.match(output, /nfc\.md\n {2}3: NFC_DOC/, JSON.stringify(query));
    assert.match(output, /nfd\.md\n {2}3: NFD_DOC/, JSON.stringify(query));
  }
});

test('a reference or --path spelled in the other normalization form finds the source (macOS names are NFD)', async t => {
  for (const [stored, typed] of [[NFD, NFC], [NFC, NFD]]) {
    const { root, project } = await projectWith(t, {});
    const file = `${stored}.md`;
    await fs.writeFile(path.join(root, file), '# Otsikko\n\nNORMAL_TERM text.\n');
    const names = await fs.readdir(root);
    const onDisk = names.find(name => name.normalize('NFC') === file.normalize('NFC'));
    assert.ok(onDisk);
    await project.sync();
    assert.match((await project.read(`${onDisk}:1-3`)).text, /NORMAL_TERM/, 'the spelling on disk');
    assert.match((await project.read(`${typed}.md:1-3`)).text, /NORMAL_TERM/, `read ${JSON.stringify(typed)}`);
    const found = await project.search(['NORMAL_TERM'], { paths: [`${typed}.md`] });
    assert.equal(found.payload.results.length, 1, `--path ${JSON.stringify(typed)}`);
  }
});

test('an index on a UNC path cites relative paths with /', {
  skip: process.platform !== 'win32' && 'UNC paths exist only on Windows',
}, async t => {
  const local = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-unc-')));
  t.after(async () => { run(['stop', local]); await fs.rm(local, { recursive: true, force: true, maxRetries: 20, retryDelay: 250 }); });
  await fs.mkdir(path.join(local, 'sub'));
  await fs.writeFile(path.join(local, 'sub', 'a.md'), '# A\n\nUNC_TERM here.\n');
  const unc = `\\\\localhost\\${local.replace(':', '$')}`;
  if (!await fs.stat(unc).then(() => true, () => false)) return t.skip('the administrative share is not reachable');
  assert.equal(run(['build', unc]).status, 0);
  for (const env of [{}, { DOKTIMOI_NO_SERVER: '1' }]) {
    assert.equal(run(['search', unc, '--query', 'UNC_TERM'], env).stdout, 'sub/a.md:1-3\n# A\n\nUNC_TERM here.\n');
    assert.equal(run(['read', unc, 'sub\\a.md:1-3'], env).stdout, 'sub/a.md:1-3\n# A\n\nUNC_TERM here.\n');
  }
});

test('Windows spellings of the index root and of absolute references name the same sources', {
  skip: process.platform !== 'win32' && 'drive letters and 8.3 names exist only on Windows',
}, async t => {
  const root = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-spelling-long-name-')));
  t.after(async () => { run(['stop', root]); await fs.rm(root, { recursive: true, force: true, maxRetries: 20, retryDelay: 250 }); });
  await fs.mkdir(path.join(root, 'sub-long-name'));
  await fs.writeFile(path.join(root, 'sub-long-name', 'a.md'), '# A\n\nSPELLING_TERM here.\n');
  const direct = { DOKTIMOI_NO_SERVER: '1' };
  assert.equal(run(['build', root], direct).status, 0);
  const expected = run(['read', root, 'sub-long-name/a.md:1-3'], direct).stdout;
  assert.match(expected, /SPELLING_TERM/);
  const slashed = root.replaceAll('\\', '/');
  const spellings = [`${root.toLowerCase()}\\sub-long-name\\a.md:1-3`, `${slashed}/sub-long-name/a.md:1-3`, `${slashed.toLowerCase()}/sub-long-name/a.md:1-3`];
  const short = shortForm(root);
  if (short.toLowerCase() !== root.toLowerCase()) spellings.push(`${short}\\sub-long-name\\a.md:1-3`, `${shortForm(path.join(root, 'sub-long-name'))}\\a.md:1-3`);
  for (const ref of spellings) assert.equal(run(['read', root, ref], direct).stdout, expected, ref);
  if (short.toLowerCase() !== root.toLowerCase()) {
    assert.equal(run(['search', short, '--query', 'SPELLING_TERM'], direct).stdout, run(['search', root, '--query', 'SPELLING_TERM'], direct).stdout);
  }
});

test('the OCR data cache is DOKTIMOI_OCR_CACHE, else XDG_CACHE_HOME/doktimoi/ocr, else ~/.cache/doktimoi/ocr', async t => {
  const base = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-ocr-cache-'));
  const saved = { ...process.env };
  t.after(async () => { process.env = saved; await fs.rm(base, { recursive: true, force: true }); });
  const emptyMirror = path.join(base, 'mirror');
  await fs.mkdir(emptyMirror);
  /** Starts an OCR that cannot download anything and returns where the cache folder was created. */
  const cacheFolderFor = async (name, env) => {
    for (const variable of ['DOKTIMOI_OCR_CACHE', 'XDG_CACHE_HOME']) delete process.env[variable];
    Object.assign(process.env, { DOKTIMOI_OCR: 'auto', DOKTIMOI_OCR_LANG_PATH: emptyMirror, HOME: path.join(base, name, 'home'), USERPROFILE: path.join(base, name, 'home') }, env);
    const extraction = createExtraction();
    try { assert.ok((await extraction.ocr(Buffer.from('not an image'))).unavailable); } finally { await extraction.close(); }
  };
  const exists = folder => fs.stat(folder).then(stat => stat.isDirectory(), () => false);
  const explicit = path.join(base, 'explicit');
  await cacheFolderFor('a', { DOKTIMOI_OCR_CACHE: explicit, XDG_CACHE_HOME: path.join(base, 'a', 'xdg') });
  assert.ok(await exists(explicit));
  assert.equal(await exists(path.join(base, 'a', 'xdg')), false);
  await cacheFolderFor('b', { XDG_CACHE_HOME: path.join(base, 'b', 'xdg') });
  assert.ok(await exists(path.join(base, 'b', 'xdg', 'doktimoi', 'ocr')));
  assert.equal(await exists(path.join(base, 'b', 'home')), false);
  await cacheFolderFor('c', {});
  assert.ok(await exists(path.join(base, 'c', 'home', '.cache', 'doktimoi', 'ocr')));
});
