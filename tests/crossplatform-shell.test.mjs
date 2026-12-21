import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { decide, splitCommand } from '../plugin/hooks/pretooluse.mjs';

const pluginRoot = fileURLToPath(new URL('../plugin', import.meta.url));
const cli = path.join(pluginRoot, 'skills', 'doktimoi', 'scripts', 'doktimoi.mjs');
delete process.env.CLAUDECODE;

/** An indexed folder (a `.doktimoi` directory is all the hook looks for) in a temporary location. */
async function indexedFolder(t) {
  const root = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-shell-')));
  await fs.mkdir(path.join(root, '.doktimoi'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  return root;
}

/** Tells whether the hook auto-approves the command run by the tool (Bash or PowerShell) in `cwd`. */
function approved(tool_name, command, cwd) {
  return decide({ tool_name, tool_input: { command }, cwd }, pluginRoot)?.hookSpecificOutput?.permissionDecision === 'allow';
}

/** Runs the CLI in-process mode with the given stdin and returns its output. */
function run(args, input) {
  const result = spawnSync(process.execPath, [cli, ...args], { input, env: { ...process.env, DOKTIMOI_NO_SERVER: '1' }, timeout: 120000, windowsHide: true });
  return { stdout: result.stdout, stderr: result.stderr.toString('utf8'), status: result.status };
}

test('a carriage return inside a command is never approved, a trailing CRLF is', async t => {
  const root = await indexedFolder(t);
  const base = `node "${cli}" status "${root}"`;
  for (const tool of ['Bash', 'PowerShell']) {
    assert.ok(approved(tool, base, root), tool);
    assert.ok(approved(tool, `${base}\r\n`, root), `${tool} trailing CRLF`);
    for (const command of [`${base}\rrm -rf x`, `${base}\r\nrm -rf x`, `${base}\r\n\r\nrm -rf x`, `node "${cli}"\r status "${root}"`]) {
      assert.equal(approved(tool, command, root), false, `${tool} ${JSON.stringify(command)}`);
    }
  }
});

test('syntax of cmd, PowerShell, Bash and zsh that expands, chains, redirects or comments is not approved', async t => {
  const root = await indexedFolder(t);
  const search = `node "${cli}" search "${root}" --query `;
  const unquoted = [
    // cmd.exe
    '%PATH%', '^&calc', 'x & calc', 'x && calc', 'x || calc', 'x > out.txt', 'x 2>&1', 'x | more', '(x)',
    // PowerShell
    '$env:HOME', 'x`ny', 'x; calc', '& calc', '@(1,2)', '$(calc)', '{ calc }', 'x | iex', '<# c #>', '# comment', '--%',
    // Bash and zsh
    '$(id)', '`id`', '${HOME}', "$'a\\nb'", 'x{a,b}', '~root', '**/*.md', '!!', '=(ls)', '<(ls)', '*(e:calc:)', 'x*', 'x?', '[ab]',
  ];
  for (const tool of ['Bash', 'PowerShell']) {
    for (const tail of unquoted) assert.equal(approved(tool, search + tail, root), false, `${tool}: ${tail}`);
  }
  const quoted = ['"100%"', '"x # y"', '"!!"', '"a (b) *"', "'a (b) *'", '"\\\\server\\share"'];
  for (const tool of ['Bash', 'PowerShell']) {
    for (const tail of quoted) assert.ok(approved(tool, search + tail, root), `${tool}: ${tail}`);
  }
});

test('Bash does not see options that the approval parser hides inside a quote that an escaped quote opened', {
  skip: process.platform === 'win32' && 'Git Bash input is rewritten to forward slashes before parsing',
}, async t => {
  const root = await indexedFolder(t);
  // Bash reads \' as a literal quote, so --metrics below is a real option; a parser that treats \ as an ordinary
  // character reads ' --metrics c\' as one quoted word and approves a command whose options it never saw.
  const command = `node "${cli}" search "${root}" --query a\\' --metrics c\\'`;
  assert.equal(approved('Bash', command, root), false);
});

test('splitCommand keeps UNC and drive paths with backslashes as written', () => {
  assert.deepEqual(splitCommand('node \\\\server\\share\\d.mjs search "\\\\server\\share\\docs" --query a'), ['node', '\\\\server\\share\\d.mjs', 'search', '\\\\server\\share\\docs', '--query', 'a']);
  assert.deepEqual(splitCommand('read "C:\\Users\\a b\\x.md:1-5"'), ['read', 'C:\\Users\\a b\\x.md:1-5']);
});

/** Checks what Node actually receives after shell parsing, including each argument boundary. */
function checkShellArguments(t, cwd, shell, args, expected) {
  const env = { ...process.env, PATH: path.dirname(process.execPath) + path.delimiter + process.env.PATH };
  const result = spawnSync(shell, args, { cwd, env, encoding: 'utf8', windowsHide: true, timeout: 60000 });
  if (shell === 'pwsh.exe' && (result.error?.code === 'ENOENT' || result.status === 77)) {
    return t.skip('PowerShell with native argument modes unavailable');
  }
  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout), expected);
}

test('the documented v1 quoting preserves repeated --ask terms and JSON in the native shell', async t => {
  const root = await indexedFolder(t);
  const json = '{"v":1,"questions":[{"ask":"fact","queries":["two terms"]}]}';
  const base = '"probe file.mjs" batch "docs folder"';
  const args = base + ' --requests';
  const expected = ['batch', 'docs folder', '--requests', json];
  const prose = `node ${base} --ask "first terms" --ask "other terms"`;
  const terms = ['batch', 'docs folder', '--ask', 'first terms', '--ask', 'other terms'];
  await fs.writeFile(path.join(root, 'probe file.mjs'), 'process.stdout.write(JSON.stringify(process.argv.slice(2)));');
  const command = `node ${args} '${json}'`;
  if (process.platform !== 'win32') {
    checkShellArguments(t, root, 'sh', ['-c', prose], terms);
    return checkShellArguments(t, root, 'sh', ['-c', command], expected);
  }
  const legacy = `node --% ${args} "${json.replaceAll('"', '\\"')}"`;
  const actual = `"${cli}" batch "${root}" --requests`;
  assert.ok(approved('PowerShell', command.replace(args, actual), root));
  assert.equal(approved('PowerShell', legacy.replace(args, actual), root), false);
  for (const [shell, mode] of [['powershell.exe', ''], ['pwsh.exe', 'Legacy'], ['pwsh.exe', 'Windows'], ['pwsh.exe', 'Standard']]) {
    await t.test(mode || 'Windows PowerShell', async subtest => {
      const source = mode ? `if (Test-Path variable:PSNativeCommandArgumentPassing) { $PSNativeCommandArgumentPassing = '${mode}' }${mode === 'Legacy' ? '' : ' else { exit 77 }'}\r\n` : '';
      const script = path.join(root, 'probe.ps1');
      const example = (!mode || mode === 'Legacy' ? legacy : command).replace(/^node/, '& "node.exe"');
      assert.equal(approved('PowerShell', example.replace(args, actual), root), false);
      for (const [line, argv] of [[prose, terms], [example, expected]]) {
        await fs.writeFile(script, '\uFEFF' + source + line + '\r\n');
        checkShellArguments(subtest, root, shell, ['-NoProfile', '-NonInteractive', '-File', script], argv);
      }
    });
  }
});

test('a batch on stdin is accepted with CRLF endings and with a UTF-8 BOM, as editors and shells write it', async t => {
  const root = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-stdin-')));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  await fs.writeFile(path.join(root, 'a.md'), '# Otsikko\n\nK\u00e4ytt\u00f6 tarvitsee hyv\u00e4ksynn\u00e4n.\n');
  assert.equal(run(['build', root]).status, 0);
  const request = '[\r\n  {"queries": ["k\u00e4ytt\u00f6"]}\r\n]\r\n';
  const expected = 'Q1\na.md:1-3\n# Otsikko\n\nK\u00e4ytt\u00f6 tarvitsee hyv\u00e4ksynn\u00e4n.\n';
  for (const [name, input] of [['LF', request.replaceAll('\r\n', '\n')], ['CRLF', request], ['BOM', Buffer.from(`\uFEFF${request}`)]]) {
    const result = run(['batch', root], typeof input === 'string' ? Buffer.from(input) : input);
    assert.equal(result.stderr, '', name);
    assert.equal(result.stdout.toString('utf8'), expected, name);
  }
});

test('CLI output is UTF-8 without a BOM and arguments with umlauts reach the search unchanged', async t => {
  const root = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-utf8-')));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  await fs.writeFile(path.join(root, 'a.md'), '# Otsikko\n\nK\u00e4ytt\u00f6 tarvitsee hyv\u00e4ksynn\u00e4n.\n');
  assert.equal(run(['build', root]).status, 0);
  for (const args of [['search', root, '--query', 'k\u00e4ytt\u00f6'], ['search', root, '--query', 'KÄYTTÖ', '--mode', 'exact'], ['read', root, 'a.md:1-3']]) {
    const { stdout, status } = run(args);
    assert.equal(status, 0, args.join(' '));
    assert.notDeepEqual([...stdout.subarray(0, 3)], [0xef, 0xbb, 0xbf], 'no BOM');
    assert.ok(stdout.includes(Buffer.from('K\u00e4ytt\u00f6', 'utf8')), args.join(' '));
  }
});
