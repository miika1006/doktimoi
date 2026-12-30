import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { MISSING_CONVERTER, legacyOffice, programOnPath } from '../plugin/skills/doktimoi/scripts/extraction.mjs';
import { convert, documentError, inventory } from '../plugin/skills/doktimoi/scripts/sources.mjs';
import { openProject } from '../plugin/skills/doktimoi/scripts/doktimoi.mjs';

const noGit = spawnSync('git', ['--version'], { windowsHide: true }).status !== 0 && 'Git is not installed';

/** Makes a temporary folder holding `files`, removed with the test. */
async function folder(t, files = {}) {
  const root = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-listing-')));
  t.after(() => fs.rm(root, { recursive: true, force: true, maxRetries: 20, retryDelay: 250 }));
  await write(root, files);
  return root;
}

/** Writes files by relative path, making their folders. */
async function write(root, files) {
  for (const [name, text] of Object.entries(files)) {
    await fs.mkdir(path.dirname(path.join(root, name)), { recursive: true });
    await fs.writeFile(path.join(root, name), text);
  }
}

/** Runs Git in a folder and returns its output. */
function git(cwd, ...args) {
  return execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', '-c', 'core.autocrlf=false', ...args],
    { cwd, encoding: 'utf8', windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] }).trim();
}

test('programs are looked up in the absolute folders of PATH, never in the working folder', async t => {
  const windows = process.platform === 'win32', file = windows ? 'git.exe' : 'git';
  const planted = await folder(t, { [file]: 'planted', 'sub/git.cmd': 'planted' });
  const installed = await folder(t, { [`bin dir/${file}`]: 'real' });
  const real = path.join(installed, 'bin dir', file);
  await fs.chmod(path.join(planted, file), 0o755);
  await fs.chmod(real, 0o755);
  const before = process.cwd();
  process.chdir(planted);
  try {
    const entries = ['', '.', 'sub', path.join(planted, 'sub')];
    assert.equal(await programOnPath('git', entries.join(path.delimiter)), null);
    assert.equal(await programOnPath('git', [...entries, windows ? `"${path.dirname(real)}"` : path.dirname(real)].join(path.delimiter)), real);
    assert.equal(await programOnPath('git', ''), null);
  } finally { process.chdir(before); }
});

test('LibreOffice named without a folder is not taken from the working folder', async t => {
  const name = process.platform === 'win32' ? 'doktimoi-office.exe' : 'doktimoi-office';
  const planted = await folder(t, { [name]: 'planted' });
  await fs.chmod(path.join(planted, name), 0o755);
  const before = process.cwd(), setting = process.env.DOKTIMOI_SOFFICE;
  process.chdir(planted);
  process.env.DOKTIMOI_SOFFICE = name;
  try { await assert.rejects(legacyOffice(Buffer.from('{\\rtf1}'), '.rtf'), { code: MISSING_CONVERTER }); }
  finally {
    process.chdir(before);
    if (setting === undefined) delete process.env.DOKTIMOI_SOFFICE; else process.env.DOKTIMOI_SOFFICE = setting;
  }
});

test('listing a folder runs no command from its own Git configuration', { skip: noGit }, async t => {
  const outside = await folder(t);
  const marker = path.join(outside, 'marker').replaceAll('\\', '/');
  const root = await folder(t, { 'a.md': 'Tracked', '.gitignore': 'hidden.md\n' });
  git(root, 'init', '-q');
  git(root, 'add', '.');
  git(root, 'commit', '-qm', 'x');
  git(root, 'config', 'core.fsmonitor', `touch '${marker}'; echo`);
  assert.deepEqual((await inventory(root)).files, ['a.md']);
  await assert.rejects(fs.stat(marker), { code: 'ENOENT' }, 'core.fsmonitor');
  git(root, 'config', '--unset', 'core.fsmonitor');

  // Git reads a .gitignore left out of a sparse checkout from its objects, and fetches a missing one.
  const blob = git(root, 'rev-parse', ':.gitignore');
  git(root, 'update-index', '--skip-worktree', '.gitignore');
  await fs.rm(path.join(root, '.gitignore'));
  await fs.rm(path.join(root, '.git', 'objects', blob.slice(0, 2), blob.slice(2)), { force: true });
  for (const [key, value] of [['core.sparseCheckout', 'true'], ['core.repositoryformatversion', '1'], ['extensions.partialClone', 'origin'],
    ['remote.origin.url', path.join(root, '.git')], ['remote.origin.promisor', 'true'], ['remote.origin.uploadpack', `touch '${marker}'; git-upload-pack`]]) git(root, 'config', key, value);
  assert.deepEqual((await inventory(root)).files, ['a.md']);
  await assert.rejects(fs.stat(marker), { code: 'ENOENT' }, 'remote.origin.uploadpack');
});

test('tracked files and folders renamed only in case stay listed', { skip: noGit }, async t => {
  const root = await folder(t, { 'Guide.md': 'One', 'Docs/Käyttöohje.md': 'Two' });
  git(root, 'init', '-q');
  git(root, 'add', '.');
  await fs.rename(path.join(root, 'Guide.md'), path.join(root, 'GUIDE.md'));
  await fs.rename(path.join(root, 'Docs'), path.join(root, 'docs'));
  assert.deepEqual((await inventory(root)).files.map(name => name.normalize('NFC')), ['GUIDE.md', 'docs/Käyttöohje.md']);
});

test('repositories inside a Git folder are listed by their own ignore rules', { skip: noGit }, async t => {
  const root = await folder(t, { 'top.md': 'x', '.gitignore': 'ignored-repo/\nouter.md\n',
    'a/nested/kept.md': 'x', 'a/nested/outer.md': 'x', 'a/nested/private.md': 'x', 'a/nested/.gitignore': 'private.md\n', 'a/nested/deeper/deep.md': 'x',
    'module/new.md': 'x', 'module/private.md': 'x', 'module/tracked.md': 'x', 'module/.gitignore': 'private.md\n',
    'broken/plain.md': 'x', 'ignored-repo/no.md': 'x' });
  for (const name of ['a/nested/deeper', 'a/nested', 'module', 'broken', 'ignored-repo', '.']) git(path.join(root, name), 'init', '-q');
  for (const name of ['module', 'broken']) {
    git(path.join(root, name), 'add', name === 'module' ? 'tracked.md' : '.');
    git(path.join(root, name), 'commit', '-qm', 'x');
    git(root, 'add', name);
  }
  // A submodule whose repository is damaged is read like a folder without Git.
  await fs.rm(path.join(root, 'broken/.git/HEAD'));
  const files = ['a/nested/deeper/deep.md', 'a/nested/kept.md', 'a/nested/outer.md', 'broken/plain.md', 'module/new.md', 'module/tracked.md', 'top.md'];
  assert.deepEqual((await inventory(root)).files, files);
  const saved = process.env.GIT_DIR;
  process.env.GIT_DIR = path.join(root, '.git');
  try { assert.deepEqual((await inventory(root)).files, files, 'with GIT_DIR set, as in a Git hook'); }
  finally { if (saved === undefined) delete process.env.GIT_DIR; else process.env.GIT_DIR = saved; }
});

test('comments before the root element do not slow the draw.io check', async t => {
  const comments = '<!-- c -->'.repeat(200);
  const root = await folder(t, { 'config.xml': `${comments}<config/>`,
    'diagram.xml': `<?xml version="1.0"?>\n<!-- a - b -- > c -->\n<!---->\n<mxGraphModel><root/></mxGraphModel>` });
  const started = performance.now();
  assert.deepEqual(await inventory(root), { files: ['diagram.xml'], unsupported: ['config.xml'] });
  assert.ok(performance.now() - started < 1000);
});

test('a file that breaks its converter fails alone', async t => {
  const root = await folder(t, { 'deep.svg': `<svg xmlns="http://www.w3.org/2000/svg">${'<g>'.repeat(20000)}<text>x</text>${'</g>'.repeat(20000)}</svg>`, 'good.md': '# Good\n\nHEALTHY_TERM text.\n' });
  const project = await openProject(root);
  try {
    const { payload } = await project.search(['HEALTHY_TERM']);
    assert.deepEqual(payload.results.map(item => item.source), ['good.md']);
    await assert.rejects(project.read('deep.svg'), /deep\.svg: failed: \S/);
  } finally { await project.close(); }
});

test('faults of the installation, the disk or the index are not the fault of a file', () => {
  const coded = (code, more) => Object.assign(new Error('x'), { code, ...more });
  const host = [...['MODULE_NOT_FOUND', 'ERR_MODULE_NOT_FOUND', 'ERR_DLOPEN_FAILED', 'ENOSPC', 'EMFILE', 'ENFILE', 'ENOMEM', 'EROFS', 'ERR_SQLITE_ERROR', 'DOKTIMOI_SOURCE_CHANGED', MISSING_CONVERTER].map(code => coded(code)),
    coded('EACCES', { syscall: 'open' }), new Error('Index lock lost: retry'), new Error('Index busy: retry'), new Error('Symlink in visual cache')];
  for (const error of host) {
    assert.equal(documentError('a.docx', error), false, error.code ?? error.message);
    assert.equal(documentError('a.docx', new Error('Word image extraction failed: x', { cause: error })), false, `${error.code ?? error.message} as a cause`);
  }
  for (const error of [new RangeError('Maximum call stack size exceeded'), new TypeError('x is undefined'), new Error('Unexpected "Index busy"'), coded(1), coded('EPERM', { syscall: 'spawn soffice' })]) {
    assert.equal(documentError('a.docx', error), true, error.message);
  }
});

test('Word and Excel archives that unpack to more than the Office limit are refused unread', async () => {
  const { default: JSZip } = await import('../plugin/skills/doktimoi/node_modules/jszip/lib/index.js');
  const zip = new JSZip();
  zip.file('word/document.xml', Buffer.alloc(64 * 1024 * 1024 + 1));
  const buffer = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
  for (const name of ['big.docx', 'big.xlsx', 'big.xlsb']) {
    await assert.rejects(convert(name, buffer), error => /^Office archive exceeds extraction size limit/.test(error.message) && documentError(name, error), name);
  }
});
