import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// npm 12 runs only the install scripts that `allowScripts` names; npm 10 and 11, which the
// supported Node 22.16-24.14 releases bundle, run every one. The two are equivalent only while
// the lockfile holds no install script outside `allowScripts`.
for (const folder of ['plugin/skills/doktimoi', 'plugin/skills/doktimoi/semantic']) {
  test(`${folder}: every locked install script is one allowScripts names, so older npm installs the same`, () => {
    const read = name => JSON.parse(readFileSync(new URL(`../${folder}/${name}`, import.meta.url), 'utf8'));
    const allowed = Object.keys(read('package.json').allowScripts ?? {});
    const scripted = Object.entries(read('package-lock.json').packages)
      .filter(([, entry]) => entry.hasInstallScript)
      .map(([key]) => key.split('node_modules/').at(-1));
    assert.ok(scripted.length > 0, 'the lockfile records install scripts');
    assert.deepEqual(scripted.filter(name => !allowed.includes(name)), []);
  });
}
