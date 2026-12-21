import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanMarkup, createPass, nextQuestion, passItem, positionalRow } from '../plugin/skills/doktimoi/scripts/output.mjs';

test('markup cleanup keeps every line and value, and leaves code, links and refs as written', () => {
  const text = [
    '## Before you begin {#before-you-begin}',
    '<a id="anchor"></a>',
    'A {{< glossary_tooltip text="Pod" term_id="pod" >}} runs {{< glossary_tooltip term_id="container" >}}s.',
    '{{< feature-state for_k8s_version="v1.32" state="beta" >}}',
    '{{% note %}}Keep it.{{% /note %}}',
    'See [docs]({{< ref "/docs/x" >}}) and `{{< code >}}` and {{< relref "y" >}}.',
    '```yaml',
    'value: {{< feature-state state="alpha" >}} ## Heading {#kept}',
    '```',
  ].join('\n');
  const clean = cleanMarkup(text);
  assert.equal(clean.split('\n').length, text.split('\n').length);
  assert.deepEqual(clean.split('\n'), [
    '## Before you begin',
    '',
    'A Pod runs containers.',
    '[feature-state for_k8s_version=v1.32 state=beta]',
    '[note]Keep it.[/note]',
    'See [docs]({{< ref "/docs/x" >}}) and `{{< code >}}` and {{< relref "y" >}}.',
    '```yaml',
    'value: {{< feature-state state="alpha" >}} ## Heading {#kept}',
    '```',
  ]);
});

test('rows of narrow tables print by position, wide tables keep their cell numbers', () => {
  assert.equal(positionalRow('row 7: 1="Finland" | 2="FIN" | 3="2024"'), 'row 7: "Finland" | "FIN" | "2024"');
  const wide = 'row 7: 1="a" | 2="b" | 3="c" | 4="d" | 5="e" | 6="f"';
  const columns = 'columns: 1="City" | 2="Area, km²"';
  assert.equal(positionalRow(columns), null);
  assert.equal(positionalRow(columns, true), 'columns: "City" | "Area, km²"');
  assert.equal(positionalRow(wide.replace('row 7:', 'columns:'), true), null);
  assert.equal(positionalRow(wide), null);
  assert.equal(positionalRow('row 7: 1="cut'), null);
});

const csv = (from, to, columns = true) => ({
  source: 'data/pop.csv', location: `csv-lines:${from}-${to}`,
  text: [...(columns ? ['columns: 1="Country" | 2="Year"'] : []), ...Array.from({ length: to - from + 1 }, (_, k) => `row ${from + k}: 1="${from + k === 4 ? 'Fiji' : 'Finland'}" | 2="${2000 + from + k}"`)].join('\n'),
});
const show = (pass, item) => {
  const lines = item.text.split('\n');
  return passItem(pass, item, 'CSV', item.text, lines.map(line => /^row (\d+)/.exec(line)?.[1] ?? null));
};

test('ranked search hides CSV rows without a query term, unless a term names a column or no row has one', () => {
  const pass = createPass();
  nextQuestion(pass, 1, ['Finland']);
  const first = show(pass, csv(2, 6));
  assert.equal(first.heading, 'CSV');
  assert.equal(first.text, 'columns: "Country" | "Year"\nrow 2: "Finland" | "2002"\nrow 3: "Finland" | "2003"\n[… row 4: no query term]\nrow 5: "Finland" | "2005"\nrow 6: "Finland" | "2006"');
  // The same file again in this call: no second `columns:` line and no CSV breadcrumb.
  const again = show(pass, csv(8, 9));
  assert.equal(again.heading, '');
  assert.ok(!again.text.includes('columns:'));
  // A term naming a column keeps every row.
  const named = createPass();
  nextQuestion(named, 1, ['Fiji year']);
  assert.ok(!show(named, csv(2, 6)).text.includes('no query term'));
  // No shown row holds a term: nothing is hidden.
  const none = createPass();
  nextQuestion(none, 1, ['Sweden']);
  assert.ok(!show(none, csv(2, 6)).text.includes('no query term'));
  // Reads and exact listings (no terms) hide nothing.
  const read = createPass();
  nextQuestion(read, 1, null);
  assert.ok(!show(read, csv(2, 6)).text.includes('no query term'));
});

test('a run an earlier question printed becomes a pointer to it; markers and short runs stay', () => {
  const item = { source: 'guide.md', location: 'lines:1-6' };
  const text = ['# Install the QUOKKA agent', 'Download the agent package first.', 'Unpack it into the target folder.', 'Run the installer as root user.', 'ok', '[… lines 7-9]'].join('\n');
  const numbers = [1, 2, 3, 4, 5, null];
  const pass = createPass({ repeats: true });
  nextQuestion(pass, 1, ['quokka']);
  assert.equal(passItem(pass, item, '', text, numbers).text, text);
  nextQuestion(pass, 2, ['agent']);
  assert.equal(passItem(pass, item, '', text, numbers).text, '[… lines 1-5: see Q1]\n[… lines 7-9]');
  // Two long lines are no run worth a pointer.
  nextQuestion(pass, 3, ['agent']);
  assert.equal(passItem(pass, item, '', 'Download the agent package first.\nUnpack it into the target folder.', [2, 3]).text, 'Download the agent package first.\nUnpack it into the target folder.');
  // Without `repeats` (a single question or a read) nothing is replaced.
  const single = createPass();
  passItem(single, item, '', text, numbers);
  nextQuestion(single, 2, ['agent']);
  assert.equal(passItem(single, item, '', text, numbers).text, text);
});
