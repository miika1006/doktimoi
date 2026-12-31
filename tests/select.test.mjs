import test from 'node:test';
import assert from 'node:assert/strict';
import { analyse, applyPlan, cleanText, display, focusedSteps, gain, openingUnit, plan, proseSpan, queryTerms, termMatches, units } from '../plugin/skills/doktimoi/scripts/select.mjs';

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

test('only the opening passage of a converted section inherits its heading', () => {
  const text = '# Mittaukset\n## Äänenpaine (dB)\n\nAnturi 55\n\nKytkin 2';
  for (const location of ['extracted-lines:8-13', 'page:2:ocr-lines:4-9', 'page:3:extracted-lines:1-6']) {
    const [entry] = analyse([{ location, text }], ['anturi'], tokens);
    assert.deepEqual(proseSpan(entry, 3, 3), [0, 3]);
    assert.equal(proseSpan(entry, 5, 5), undefined);
  }
  for (const location of ['lines:1-6', 'csv-lines:1-6', 'sheet:A1-A6']) {
    const [entry] = analyse([{ location, text }], ['anturi'], tokens);
    assert.equal(proseSpan(entry, 3, 3), undefined);
  }
});

test('only short, complete sentences in a single plain paragraph qualify for extra space', () => {
  const lines = ['Kausikortti ei kelpaa.', 'Tämä koskee kaikkia.', 'Aamuvuoro alkaa kuudelta.',
    ...Array(60).fill('Järjestäjä avaa ovet etuajassa.')];
  const span = (body, source = 'hours.md') => {
    const [entry] = analyse([{ source, location: 'lines:1-' + body.length, text: body.join('\n') }], ['aamuvuoro'], tokens);
    return proseSpan(entry, 2, 3);
  };
  assert.deepEqual(span(lines), [0, 3]);
  assert.equal(span(lines, 'hours.csv'), undefined);
  for (const prefix of ['> ', '- ', '| ', '    ', '«']) assert.equal(span(lines.map(line => prefix + line)), undefined);
  assert.equal(span(['~~~', ...lines, '~~~']), undefined);
  assert.equal(span(['Kausikortti ei kelpaa.', '', ...lines.slice(2)]), undefined);
  assert.equal(span(['No ' + 'entry '.repeat(100) + 'today.', ...lines.slice(1)]), undefined);
  assert.equal(span([...lines.slice(0, 3), ...Array(12).fill('to be continued'), ...lines.slice(3)]), undefined);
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

test('a small table is offered whole, and no step holds a table header without a row', () => {
  const planOf = (count, query) => {
    const rows = Array.from({ length: count }, (_, i) => `| Berth ${i} | ${i * 7} | standard terms apply here |`);
    const text = ['Harbour fees follow the berth list.', '', '| Berth | Fee | Note |', '| --- | --- | --- |', ...rows, '',
      ...Array.from({ length: 30 }, (_, i) => `Filler paragraph ${i} about routine matters.\n`)].join('\n');
    return plan(analyse([{ text }], [query], tokens), 300).map(step => new Set(step.lines));
  };
  const small = planOf(4, 'berth 2 fee');
  const touching = small.findIndex(lines => lines.has(2));
  assert.deepEqual([4, 5, 6, 7].filter(line => small[touching].has(line)), [4, 5, 6, 7]);
  for (const steps of [small, planOf(4, 'harbour fees'), planOf(80, 'harbour fees'), planOf(80, 'note')]) {
    assert.ok(steps.some(lines => lines.has(2)));
    for (const lines of steps.filter(lines => lines.has(2))) assert.ok([...lines].some(line => line >= 4 && line < 84));
  }
});

test('gain counts the terms a text adds before the terms it repeats', () => {
  const weight = new Map([['fee', 2], ['ferry', 1]]);
  assert.deepEqual(gain(weight, 'Ferry fee 5', 'The ferry'), [2, 3]);
  assert.deepEqual(gain(weight, 'Ferry times', 'The ferry'), [0, 1]);
});

test('query words inside a snake_case or SCREAMING_CASE name count for its table row', () => {
  const rows = Array.from({ length: 60 }, (_, i) => `| ${5000 + i} | QUEUE_DEPTH_${i} | items | Routine counter ${i}. |`);
  rows[20] = '| 4101 | CACHE_SIZE_LIMIT_ZONE2 | MB | Upper bound of the shared store. |';
  rows[40] = '| 4102 | CACHE_HITS_ZONE2_PCT | % | Share of the cache size limit reached in zone 2 over a fixed window. |';
  const text = ['| Id | Name | Unit | Meaning |', '| --- | --- | --- | --- |', ...rows].join('\n');
  const analysed = analyse([{ text }], ['cache size limit zone 2'], tokens);
  const row = analysed[0].units.find(unit => unit.start === 22);
  assert.deepEqual(row.matched, ['cache', 'size', 'limit', 'zone', '2']);
  const small = selected => [...selected.values()].reduce((sum, lines) => sum + lines.size, 0) <= 3;
  const shown = display(analysed[0], applyPlan(plan(analysed, 300), small).get(0), index => String(index + 1));
  assert.match(shown, /\| 4101 \| CACHE_SIZE_LIMIT_ZONE2 \|/);
  assert.ok(!termMatches('ipv4', '4') && !queryTerms(['ipv4']).includes('4'), 'words without an underscore keep their digits');
  const code = analyse([{ text: '```python\nclient = Client(callback_api_version=2)\n```' }], ['api pricing'], tokens);
  assert.deepEqual(code[0].units[0].matched, [], 'names in code stay whole');
});

test('a name with an underscore before its last part counts where the text writes it, in prose and code', () => {
  const matched = (text, query) => analyse([{ text }], [query], tokens)[0].units[0].matched;
  for (const [text, query] of [['Call `crate_util.stack` first.', 'crate_util.stack'], ['Start it with MAX_CRATES=5 here.', 'MAX_CRATES=5'],
    ['Use a_b.c_d.e_f now.', 'a_b.c_d.e_f'], ['```\ncrate_util.stack(1)\n```', 'crate_util.stack']]) assert.deepEqual(matched(text, query), [query.toLowerCase()], text);
  for (const text of ['The crate_util module can stack.', 'crate util stack', 'crate_util.unstack']) assert.deepEqual(matched(text, 'crate_util.stack'), [], text);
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

test('a match deep in a section brings the text that opens the section, and front matter the first text of the body', () => {
  const filler = Array.from({ length: 12 }, (_, i) => `Routine paragraph ${i} about the staff rota and the weekly lunch menu of the office.`);
  const planOf = (lines, query) => {
    const [entry] = analyse([{ location: `lines:1-${lines.length}`, text: lines.join('\n') }], [query], tokens);
    const best = entry.units.reduce((a, b) => (b.score > a.score ? b : a));
    return { entry, best, opening: openingUnit(entry, best), steps: plan([entry], 300) };
  };
  const intro = 'A valve accepts 12 couplings unless configured otherwise.';
  const match = 'The coupling warning names the valve that leaked:';
  const section = planOf(['# Pumps', '', '## Valve', '', intro, '', ...filler.flatMap(line => [line, '']), match, '', '```sh', 'valve --trace', '```'], 'valve coupling warning');
  assert.equal(section.entry.lines[section.best.start], match);
  assert.equal(section.entry.lines[section.opening.start], intro);
  // The opening text comes with its match, before the code example the match introduces.
  const code = section.entry.lines.indexOf('```sh');
  const at = section.steps.findIndex(step => step.lines.includes(section.opening.start));
  assert.ok(section.steps[at].lines.includes(section.best.start) && !section.steps[at].lines.includes(code));
  assert.ok(section.steps.findIndex(step => step.lines.includes(code)) > at);

  const post = planOf(['---', 'title: Harbour gate retired', 'tags: gate', '---', '', 'Service ended on 4 May.', '', ...filler.flatMap(line => [line, ''])], 'harbour gate retired');
  assert.equal(post.entry.lines[post.opening.start], 'Service ended on 4 May.');
  assert.ok(post.steps[0].lines.includes(0) && post.steps[0].lines.includes(post.opening.start));

  // An opening without a query term, one that only leads into a list, or one of another section is not shown.
  assert.equal(planOf(['## Valve', '', 'To begin, sit down.', '', ...filler.flatMap(line => [line, '']), match], 'valve coupling warning').opening, undefined);
  assert.equal(planOf(['## Valve', '', 'Follow these steps to check a valve:', '', ...filler.flatMap(line => [line, '']), match], 'valve coupling warning').opening, undefined);
  assert.equal(planOf(['## Valve', '', intro, '', '## Alarms', '', match], 'coupling warning names').opening, undefined);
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

