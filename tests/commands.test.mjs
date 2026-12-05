import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const commands = path.join(root, 'commands');
const script = '"${CLAUDE_PLUGIN_ROOT}/skills/doktimoi/scripts/doktimoi.mjs"';

test('every Claude Code slash command is user-only and names a real CLI command', async () => {
  const usage = (await fs.readFile(path.join(root, 'skills', 'doktimoi', 'scripts', 'doktimoi.mjs'), 'utf8'));
  const files = (await fs.readdir(commands)).filter(file => file.endsWith('.md'));
  assert.deepEqual(files.map(file => path.basename(file, '.md')).sort(),
    ['build', 'disable-semantic', 'embed', 'files', 'read', 'search', 'status', 'stop', 'sync']);
  for (const file of files) {
    // A Windows checkout may convert the files to CRLF.
    const text = (await fs.readFile(path.join(commands, file), 'utf8')).replace(/\r\n/g, '\n');
    const [, front, body] = text.match(/^---\n([\s\S]*?)\n---\n([\s\S]+)$/) ?? [];
    assert.ok(front, `${file} has frontmatter`);
    assert.match(front, /^description: \S.{10,}$/m, file);
    assert.match(front, /^argument-hint: ".+"$/m, file);
    // Shortcuts the user types cost no model context in other sessions.
    assert.match(front, /^disable-model-invocation: true$/m, file);
    const name = path.basename(file, '.md');
    if (name === 'search') { assert.match(body, /load the doktimoi skill/i); continue; }
    assert.ok(body.includes(`\ndoktimoi ${name} "<folder>"`), `${file} runs ${name} through the plugin's bin/`);
    // PowerShell and older Claude Code versions do not get the plugin's bin/ on PATH.
    assert.ok(body.includes(`\`node ${script} ${name} "<folder>"`), `${file} names the full command as a fallback`);
    assert.ok(usage.includes(`  ${name} ROOT`), `${name} is a CLI command`);
  }
});
