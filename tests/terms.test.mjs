import test from 'node:test';
import assert from 'node:assert/strict';
import { identifierParts, isIdentifier, queryTokens, codeNames } from '../plugin/skills/doktimoi/scripts/terms.mjs';
import { analyse, queryTerms } from '../plugin/skills/doktimoi/scripts/select.mjs';

test('identifiers with digits or code separators stay one term; hyphenated words split', () => {
  for (const term of ['S-10', 'ABC-123', '152512-080', 'v1.28', '1.2.3', '3.10.2017', 'fs.exists', 'server.listen', 'limit=ALL', 'TCP/IP', 'a.b.c']) assert.ok(isIdentifier(term), term);
  for (const term of ['keep-alive', 'tasa-arvosuunnitelma', 'Digitraffic-User', 'e.g', 'a-1'.slice(0, 1)]) assert.ok(!isIdentifier(term), term);
  assert.deepEqual(queryTokens('seal 152511-080 keep-alive v1.28.'), ['seal', '152511-080', 'keep', 'alive', 'v1.28']);
  assert.deepEqual(queryTokens('S_IWUSR -excluded-term fs.exists'), ['S_IWUSR', 'term', 'fs.exists'], 'a negated word is dropped as the fallback always did');
  assert.deepEqual(identifierParts('V1.28'), ['v1', '28']);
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
