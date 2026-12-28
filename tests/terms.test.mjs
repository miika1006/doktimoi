import test from 'node:test';
import assert from 'node:assert/strict';
import { asksForSetting, identifierParts, isIdentifier, queryTokens, codeNames, settingNames } from '../plugin/skills/doktimoi/scripts/terms.mjs';
import { analyse, queryTerms } from '../plugin/skills/doktimoi/scripts/select.mjs';

test('identifiers with digits or code separators stay one term; hyphenated words split', () => {
  for (const term of ['S-10', 'ABC-123', '152512-080', 'v1.28', '1.2.3', '3.10.2017', 'fs.exists', 'server.listen', 'limit=ALL', 'TCP/IP', 'a.b.c']) assert.ok(isIdentifier(term), term);
  for (const term of ['keep-alive', 'tasa-arvosuunnitelma', 'Digitraffic-User', 'e.g', 'a-1'.slice(0, 1)]) assert.ok(!isIdentifier(term), term);
  assert.deepEqual(queryTokens('seal 152511-080 keep-alive v1.28.'), ['seal', '152511-080', 'keep', 'alive', 'v1.28']);
  assert.deepEqual(queryTokens('S_IWUSR -watch --dry-run fs.exists'), ['S_IWUSR', 'watch', 'dry', 'run', 'fs.exists'], 'a flag gives its name');
  assert.deepEqual(identifierParts('V1.28'), ['v1', '28']);
});

test('query terms are composed, and signs without a letter or digit are none', () => {
  assert.deepEqual(queryTokens('pa\u0308iva\u0308raha A\u030a-1'), ['p\u00e4iv\u00e4raha', '\u00c5-1']);
  assert.deepEqual(queryTokens('crate _ __ size'), ['crate', 'size']);
  // Composing this letter would split it, so a letter without a combining accent stays as typed.
  assert.deepEqual(queryTokens('\u0958'), ['\u0958']);
});

test('the selection matches an identifier by its parts in sequence, not by one part', () => {
  assert.deepEqual(queryTerms(['sinetti S-10 152511-080']), ['sinetti', 's-10', '152511-080']);
  const tokens = text => text.split(/\s+/).length;
  const [entry] = analyse([{ text: 'Rivi 10: muuta.\n\nLiite S-10 hinnasto.\n\nSinetti 152511 081.' }], ['S-10'], tokens);
  const matched = entry.units.map(unit => unit.matched);
  assert.deepEqual(matched, [[], ['s-10'], []]);
});

test('code names are snake_case or SCREAMING_CASE mentions, not markup or short words', () => {
  assert.deepEqual(codeNames('<a id="ANCHOR_ONLY_NAME"></a>\nSet `MAX_RETRY_COUNT` or max\\_retry\\_count; a_b and plain words stay out.'),
    ['MAX_RETRY_COUNT', 'max_retry_count']);
});

test('setting names are camelCase mentions, not calls, file names or plain words', () => {
  assert.deepEqual(settingNames('Below `Depot.shelfCount >>> 1` call `depot.readAll()`, see config.yaml, `maxParcels` and Plain.words.'), ['Depot.shelfCount', 'maxParcels']);
  assert.ok(asksForSetting('how is the shelf count chosen', 'Depot.shelfCount'));
  assert.ok(asksForSetting('depot shelfcount', 'Depot.shelfCount'));
  assert.ok(!asksForSetting('depot shelf order', 'Depot.shelfCount'));
});
