import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// npm 12 runs only the install scripts that `allowScripts` names; npm 10 and 11, which the
// supported Node 22.16-24.14 releases bundle, run every one. The two are equivalent only while
// a folder turns install scripts off or its lockfile holds none outside `allowScripts`.
const read = (folder, name) => readFileSync(new URL(`../${folder}/${name}`, import.meta.url), 'utf8');
const scripted = folder => Object.entries(JSON.parse(read(folder, 'package-lock.json')).packages)
  .filter(([, entry]) => entry.hasInstallScript)
  .map(([key]) => key.split('node_modules/').at(-1));

test('plugin/skills/doktimoi: no install script runs, whatever the npm version', () => {
  assert.ok(scripted('plugin/skills/doktimoi').includes('onnxruntime-node'), 'the lockfile records install scripts');
  assert.match(read('plugin/skills/doktimoi', '.npmrc'), /^ignore-scripts=true$/m);
  assert.equal(JSON.parse(read('plugin/skills/doktimoi', 'package.json')).allowScripts, undefined);
});

test('plugin/skills/doktimoi/semantic: every locked install script is one allowScripts names, so older npm installs the same', () => {
  const allowed = Object.keys(JSON.parse(read('plugin/skills/doktimoi/semantic', 'package.json')).allowScripts ?? {});
  const names = scripted('plugin/skills/doktimoi/semantic');
  assert.ok(names.length > 0, 'the lockfile records install scripts');
  assert.deepEqual(names.filter(name => !allowed.includes(name)), []);
});
