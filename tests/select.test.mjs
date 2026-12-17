import test from 'node:test';
import assert from 'node:assert/strict';
import { analyse, applyPlan, cleanText, display, focusedSteps, plan, queryTerms, termMatches, units } from '../skills/doktimoi/scripts/select.mjs';

// A rough token count is enough here: the plan only compares sizes.
const tokens = text => Math.ceil(text.length / 4);

test('tight prose selection retains adjacent exceptions, headings and alternative sources', () => {
  const queries = ['shipping cost limit'];
  const chunks = [
    { location: 'lines:1-1', text: 'Shipping a package may cost more than the limit.' },
    { location: 'lines:1-5', text: '# Dealers\n\nShipping cost limit is 75.\n\nExcept for islands.' },
    { location: 'lines:1-1', text: 'Shipping costs are limited.' },
  ];
  const steps = focusedSteps(analyse(chunks, queries, tokens), queryTerms(queries));
  assert.deepEqual(steps.map(step => step.chunk), [1, 0]);
  assert.deepEqual([...new Set(steps[0].lines)], [0, 2, 4]);
  chunks[0].location = 'csv-lines:1-1';
  assert.deepEqual(focusedSteps(analyse(chunks, queries, tokens), queryTerms(queries)), []);
});

test('terms match inflected and plural forms by a shared prefix, numbers only exactly', () => {
  assert.ok(termMatches('throttled', 'throttling'));
  assert.ok(termMatches('lomanmääräytymiskuukaudelta', 'lomanmääräytymiskuukausi'));
  assert.ok(termMatches('limits', 'limit'));
  assert.ok(!termMatches('20245', '2024'));
  assert.ok(!termMatches('pod', 'pods'));
});

test('units split lists, tables and records into items with their header or lead as context', () => {
  const text = ['# Rates', '', 'Plans:', '', '- basic', '  - nested', '- pro', '', '| Item | Price |', '| --- | --- |', '| A | 1 |', '| B | 2 |', '',
    'columns: 1="Country" | 2="Year"', 'row 2: 1="Aruba" | 2="1986"', 'row 3: 1="Aruba" | 2="1987"'].join('\n');
  const list = units(text, tokens).map(unit => [unit.kind, unit.start, unit.end, unit.ctx]);
  assert.deepEqual(list, [
    ['heading', 0, 0, []], ['text', 2, 2, [0]], ['item', 4, 4, [0]], ['item', 5, 5, [0, 4]], ['item', 6, 6, [0]],
    ['header', 8, 9, [0]], ['item', 10, 10, [0, 8, 9]], ['item', 11, 11, [0, 8, 9]],
    ['lead', 13, 13, [0]], ['item', 14, 14, [0, 13]], ['item', 15, 15, [0, 13]],
  ]);
});

test('the plan shows the best row of a long table with its header, and the exception after a passage', () => {
  const rows = Array.from({ length: 80 }, (_, i) => `| Region ${i} | ${i * 7} | standard terms apply here |`);
  rows[50] = '| Lapland | 999 | ZEBRA surcharge |';
  const table = ['| Region | Fee | Note |', '| --- | --- | --- |', ...rows].join('\n');
  const prose = Array.from({ length: 30 }, (_, i) => `Filler paragraph ${i} about routine matters.`).join('\n\n');
  const text = `${table}\n\n${prose}\n\nThe QUOKKA permit lasts a year.\n\nUnless revoked by the board.\n\nClosing words.`;
  const analysed = analyse([{ text }], ['zebra surcharge'], tokens);
  const small = selected => [...selected.values()].reduce((sum, lines) => sum + lines.size, 0) <= 4;
  const name = index => String(index + 1);
  const shown = display(analysed[0], applyPlan(plan(analysed, 300), small).get(0), name);
  assert.match(shown, /^\| Region \| Fee \| Note \|\n\| --- \| --- \| --- \|\n\[… lines 3-52\]\n\| Lapland \| 999 \| ZEBRA surcharge \|\n(?:\| Region 51 [^\n]*\n)?\[… lines 5[45]-/);
  const permit = analyse([{ text }], ['quokka permit'], tokens);
  assert.match(display(permit[0], applyPlan(plan(permit, 300), small).get(0), name), /The QUOKKA permit lasts a year\.\n\nUnless revoked by the board\./);
});

test('display cleanup drops HTML comments but keeps links and every line', () => {
  const text = 'See [Pods](/docs/pods/) <!-- hidden -->now.\n<!-- a\nb -->\nend';
  const clean = cleanText(text);
  assert.equal(clean, 'See [Pods](/docs/pods/) now.\n\n\nend');
  assert.equal(clean.split('\n').length, text.split('\n').length);
});

test('link reference definitions and long comments stay silent units, kept as blank lines', () => {
  const definitions = Array.from({ length: 120 }, (_, i) => `[\`fs.option${i}()\`]: fs.md#fsoption${i}-path-callback`);
  const text = ['Use [`fs.option3()`][] to read.', '', ...definitions].join('\n');
  const list = units(text, tokens);
  assert.deepEqual(list.map(unit => [unit.kind, unit.start, unit.end]), [['text', 0, 0], ['comment', 2, 121]]);
  // A query term inside a definition does not make it a match.
  const analysed = analyse([{ text }], ['fs.option3'], tokens);
  const selection = applyPlan(plan(analysed, 1600), () => true);
  const shown = display(analysed[0], selection.get(0), index => String(index + 1));
  assert.equal(shown.split('\n')[0], 'Use [`fs.option3()`][] to read.');
  assert.doesNotMatch(shown, /fs\.md#/);
  // A chunk of only definitions has nothing to show.
  const only = analyse([{ text: 'Intro mentions fs.option3 here.' }, { text: definitions.join('\n') }], ['fs.option3'], tokens);
  assert.ok(plan(only, 1600).every(step => step.chunk === 0));
});

test('only the first three chunks are shown whole; lower chunks show their matching units', () => {
  const chunk = k => ({ text: [`Intro of part ${k} with the QUOKKA permit.`, '', ...Array.from({ length: 12 }, (_, i) => `Filler ${k}.${i} about routine matters of the office, the staff rota and the weekly lunch menu, nothing else.`)].join('\n\n') });
  // Above SHORT_TOKENS, so a chunk is not shown whole for being short.
  const analysed = analyse(Array.from({ length: 5 }, (_, k) => chunk(k)), ['quokka permit'], tokens);
  const selection = applyPlan(plan(analysed, 1600), () => true);
  for (const k of [0, 1, 2]) assert.equal(selection.get(k).size, 13, `chunk ${k} whole`);
  for (const k of [3, 4]) assert.deepEqual([...selection.get(k)], [0], `chunk ${k} by its match`);
});

test('a condition stated elsewhere in the section of the best match follows it as its own step', () => {
  const filler = Array.from({ length: 40 }, (_, i) => `Routine paragraph ${i} about scheduling and restarts.`);
  const build = (condition, heading = false) => ['# Sidecars', '', 'The QUOKKA sidecar restarts with its pod.', '', ...filler.slice(0, 3).flatMap(line => [line, '']),
    ...(heading ? ['## Other', ''] : []), condition, '', ...filler.slice(3).flatMap(line => [line, ''])].join('\n');
  const steps = text => {
    const analysed = analyse([{ text }], ['quokka sidecar'], tokens);
    return { entry: analysed[0], steps: plan(analysed, 1600) };
  };
  const gate = 'This needs the RestartPolicy feature gate to be on.';
  const { entry, steps: planned } = steps(build(gate));
  const at = entry.lines.indexOf(gate);
  const index = planned.findIndex(step => step.lines.includes(at) && !step.optional);
  assert.ok(index > 0, 'the condition line has its own step');
  // Right after the best unit's step, with the section heading as context and no colon lead-in.
  assert.ok(planned[index - 1].lines.includes(entry.lines.indexOf('The QUOKKA sidecar restarts with its pod.')));
  assert.ok(planned[index].lines.includes(0));
  assert.ok(planned[index].lines.length <= 5);
  // A heading in between ends the section; `only if` is no trigger.
  const fenced = steps(build(gate, true));
  assert.ok(!fenced.steps.some(step => !step.optional && step.lines.includes(fenced.entry.lines.indexOf(gate)) && step.lines.length < 10));
  const onlyIf = 'It runs only if the node allows it.';
  const plain = steps(build(onlyIf));
  assert.ok(!plain.steps.some(step => !step.optional && step.lines.includes(plain.entry.lines.indexOf(onlyIf)) && step.lines.length < 10));
  // Finnish triggers count too.
  const finnish = 'Säännöstä sovelletaan vain jos lupa on voimassa.';
  const fi = steps(build(finnish));
  assert.ok(fi.steps.some(step => !step.optional && step.lines.includes(fi.entry.lines.indexOf(finnish)) && step.lines.length <= 5));
});

test('experiment w2a adds the wider condition words, Finnish included, only when switched on', t => {
  const filler = Array.from({ length: 40 }, (_, i) => `Routine paragraph ${i} about scheduling and restarts.`);
  const build = condition => ['# Sidecars', '', 'The QUOKKA sidecar restarts with its pod.', '', ...filler.slice(0, 3).flatMap(line => [line, '']),
    condition, '', ...filler.slice(3).flatMap(line => [line, ''])].join('\n');
  const stepped = condition => {
    const analysed = analyse([{ text: build(condition) }], ['quokka sidecar'], tokens);
    const at = analysed[0].lines.indexOf(condition);
    return plan(analysed, 1600).some(step => !step.optional && step.lines.includes(at) && step.lines.length <= 5);
  };
  const previous = process.env.DOKTIMOI_EXPERIMENT;
  t.after(() => { if (previous === undefined) delete process.env.DOKTIMOI_EXPERIMENT; else process.env.DOKTIMOI_EXPERIMENT = previous; });
  const lines = ['It runs only if the node allows it.', 'Hakemus edellyttää huoltajan suostumusta.', 'Loma on enintään 30 päivää.'];
  delete process.env.DOKTIMOI_EXPERIMENT;
  for (const line of lines) assert.equal(stepped(line), false, line);
  process.env.DOKTIMOI_EXPERIMENT = 'w2a';
  for (const line of lines) assert.equal(stepped(line), true, line);
  // A longer word holding a Finnish trigger is no match.
  assert.equal(stepped('Vähintäänkin rutiini toistuu.'), false);
});
