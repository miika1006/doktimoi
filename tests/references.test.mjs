import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { openProject } from '../plugin/skills/doktimoi/scripts/doktimoi.mjs';
import { followed } from '../plugin/skills/doktimoi/scripts/leftovers.mjs';
import { linkedSource, notesIn, referenceFinder } from '../plugin/skills/doktimoi/scripts/references.mjs';
import { remember } from '../plugin/skills/doktimoi/scripts/unread.mjs';

test('notes end at the next note, a link address or an empty line, and one that is only an address is none', () => {
  assert.deepEqual(notesIn(['[^a]: Only in July.', '    Not on Sundays.', '[^b]: https://example.com/fees', '[home]: index.md', '', 'Text [^a]']), [{ label: '^a', first: 0, last: 1 }]);
  assert.deepEqual(notesIn(['.. [#f] Members pay nothing', '   in winter.', '.. _fees: https://example.com', '.. [2] See the board.']), [{ label: '#f', first: 0, last: 1 }, { label: '2', first: 3, last: 3 }]);
  assert.deepEqual(notesIn(['1.  Not in July or August.', '2.  Ask the harbour master.'], true).map(note => note.label), ['1', '2']);
});

test('links lead to files of the folder only, with or without their ending', () => {
  const files = new Set(['guide/fees.md', 'guide/late return.md', 'rent.md', 'tasks/_index.md', 'old.html']), has = name => files.has(name);
  assert.equal(linkedSource('guide/fees.md', '', has), 'guide/fees.md');
  assert.equal(linkedSource('guide/fees.md', 'late%20return.md', has), 'guide/late return.md');
  assert.equal(linkedSource('guide/fees.md', '../rent.html', has), 'rent.md');
  assert.equal(linkedSource('rent.md', '/docs/tasks/', has), 'tasks/_index.md');
  assert.equal(linkedSource('rent.md', 'old.html', has), 'old.html');
  for (const link of ['https://example.com/rent.md', '//example.com/rent.md', 'mailto:a@example.com', '../rent.md', 'C:\\rent.md', '%E0%A4%A', 'none.md']) assert.equal(linkedSource('rent.md', link, has), undefined, link);
});

test('a finder follows notes and links, but not a list of contents', () => {
  const texts = { fees: '# Fees\n\n40 euros [^1]', notes: '## Notes\n\n[^1]: Free for all members.\n\n[^1]: A second note by that name.', late: '## Late return {#late}\n\nNine euros.' };
  const many = Array.from({ length: 11 }, (_, i) => [`s${i}`, `## Part ${i}`]);
  const chunks = [{ id: 'fees', heading: 'Fees' }, { id: 'notes', heading: 'Fees > Notes' }, { id: 'late', heading: 'Fees > Late return {#late}' }, ...many.map(([id], i) => ({ id, heading: `Fees > Part ${i}` }))];
  const find = referenceFinder({ chunksOf: source => source === 'a.md' ? chunks : undefined, linesOf: id => (texts[id] ?? Object.fromEntries(many)[id]).split('\n'), opening: () => ({ first: 0, last: 2 }) });
  assert.deepEqual(find('a.md', 'fees', 'Costs 40 euros [^1], see [late](#late), [by name](a.md#late-return) and [here](#fees).'), [{ chunk: 'notes', first: 2, last: 2 }, { chunk: 'late', first: 0, last: 2 }]);
  assert.deepEqual(find('a.md', 'fees', many.map((_, i) => `[Part](#part-${i})`).join(' ')), []);
  assert.deepEqual(find('a.md', 'fees', 'An array[1] and [^none] and [gone](#gone) and [out](b.md)'), []);
});

test('an inline list leads only to unambiguous sibling definitions in the same section', () => {
  const section = 'Visitors > Workshop';
  const names = ['east', 'west', 'north', 'south'];
  const list = 'The public entrances are `east`, `west`, `north`.';
  const chunks = [{ id: 'list', heading: section + ' > Access', location: 'lines:3-5' },
    ...names.map(id => ({ id, heading: section + ' > `' + id + '` door {#' + id + '}' })),
    { id: 'card', heading: section + ' > `card` payment' },
    { id: 'side', heading: 'Storage > `side` door' }];
  const linesOf = id => ['### ' + chunks.find(c => c.id === id).heading.split(' > ').at(-1), '', 'Use a key.', '', 'Other information.'];
  const find = referenceFinder({ chunksOf: () => chunks, linesOf, opening: () => ({ first: 0, last: 4 }) });
  const result = find('doors.md', 'list', list);
  assert.deepEqual(result, [{ chunk: 'south', first: 0, last: 2, sibling: true }]);
  assert.deepEqual(followed([['list', 0, 0, 0.6]], () => result, () => true), [['south', 0, 2, 0.6]]);
  for (const text of ['`east`, `west`', '> ' + list, '`east`, `west`, `east`', list + ' See `south`.']) {
    assert.deepEqual(find('doors.md', 'list', text), []);
  }
  chunks.push({ id: 'duplicate', heading: section + ' > `south` door' });
  assert.deepEqual(find('doors.md', 'list', list), []);
});

test('a later call can show a missing option and its first paragraph with a readable reference', async t => {
  const list = 'Varausvaihtoehdot ovat `piha`, `tori`, `halli`.';
  const docs = ['# Vierailut', '## Valinta', list, ...['piha', 'tori', 'halli', 'pääty'].flatMap(place =>
    ['## `' + place + '` sisäänkäynti', 'Ovi avataan soittamalla kelloa.', 'Saavu ajoissa.'])].join('\n\n');
  const extra = await added(t, { 'doors.md': docs, 'archive/doors.md': docs.replace('pääty', 'puisto') },
    'varausvaihtoehdot', list, { exclude: ['archive'] });
  assert.match(extra, /^U\d+ doors\.md:25-27$/m);
  assert.ok(extra.includes(docs.split('\n').slice(24, 27).join('\n')));
  assert.doesNotMatch(extra, /puisto|archive/);
});

test('a link reaches a section by an encoded fragment and by the name GitHub makes of its heading', () => {
  const headings = { start: 'Start', rules: 'S\u00e4\u00e4nn\u00f6t', both: 'Boats & Oars', icon: '\u{1F6A4} Launch', own: 'Hire {#boats--oars-2}', percent: 'Odd {#50%}' };
  const chunks = Object.entries(headings).map(([id, heading]) => ({ id, heading }));
  const find = referenceFinder({ chunksOf: source => source === 'a.md' ? chunks : undefined, linesOf: () => ['Text'], opening: () => ({ first: 0, last: 0 }) });
  const links = { 's%C3%A4%C3%A4nn%C3%B6t': 'rules', 'sa\u0308a\u0308nno\u0308t': 'rules', 'boats--oars': 'both', 'boats-oars': 'both', '-launch': 'icon', launch: 'icon', 'boats--oars-2': 'own', '50%': 'percent' };
  for (const [link, chunk] of Object.entries(links)) assert.deepEqual(find('a.md', 'start', `See [it](#${link}).`), [{ chunk, first: 0, last: 0 }], link);
  assert.deepEqual(find('a.md', 'start', 'See [it](#%E0%A4%A).'), []);
});

test('notes of every Word format are followed, those of its last numbered list', () => {
  const texts = { steps: '1.  Fill in the form first.', fees: 'A night costs 140 euros.\\[1\\]', end: '1.  In Helsinki 190 in July.' };
  const find = referenceFinder({ chunksOf: () => Object.keys(texts).map(id => ({ id })), linesOf: id => texts[id].split('\n'), opening: () => undefined });
  for (const source of ['a.docx', 'a.DOCM', 'a.dotx', 'a.dotm', 'a.doc', 'a.rtf']) assert.deepEqual(find(source, 'fees', texts.fees), [{ chunk: 'end', first: 0, last: 0 }], source);
  assert.deepEqual(find('a.md', 'fees', texts.fees), []);
});

test('a place gets its share from the likeliest passage that points to it, inside the scope', () => {
  const passages = [['a', 0, 1, 0.8], ['b', 0, 1, 0.1], ['c', 0, 1, 0.1]];
  const places = { a: [{ chunk: 'n', first: 3, last: 3 }], b: [{ chunk: 'n', first: 3, last: 3 }, { chunk: 'out', first: 0, last: 0 }], c: [] };
  assert.deepEqual(followed(passages, ([chunk]) => places[chunk], chunk => chunk !== 'out'), [['n', 3, 3, 0.2]]);
});

/** Asks one question, then reads on: what the second call adds, with the first call's answer shown. */
async function added(t, docs, ask, shown, options = {}) {
  const base = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-references-')), root = path.join(base, 'docs');
  for (const [name, text] of Object.entries(docs)) {
    await fs.mkdir(path.dirname(path.join(root, name)), { recursive: true });
    await fs.writeFile(path.join(root, name), text);
  }
  const project = await openProject(root);
  t.after(async () => { await project.close(); await fs.rm(base, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); });
  await project.sync();
  await project.leftovers([{ text: ask, ...options }], { session: 's', printed: shown });
  await remember(project.root, 's', shown, {});
  return project.leftovers([], { session: 's', printed: 'Something else.' });
}

test('later calls show the footnote of a shown line and the section it links to', async t => {
  const line = 'The rent of a boat is 40 euros [1]_ a day.';
  const rst = await added(t, { 'boats.rst': `Boats\n=====\n\n${line}\n\nNotes\n=====\n\n.. [1] Members pay nothing\n   in winter.\n.. [2] Unrelated words here.\n` }, 'boat rent euros', line);
  assert.match(rst, /^U\d boats\.rst:9-10$/m);
  assert.match(rst, /Members pay nothing\n\s+in winter\./);
  const linking = 'The rent of a boat is 40 euros, see [late](rules/late.md#after-nine).';
  const docs = { 'boats.md': `# Boats\n\n${linking}\n`, 'rules/late.md': '# Rules\n\nGeneral words.\n\n## After nine\n\nIt costs seven more.\n' };
  assert.match(await added(t, docs, 'boat rent euros', linking), /rules\/late\.md:5-7[\s\S]*It costs seven more\./);
  assert.doesNotMatch(await added(t, docs, 'boat rent euros', linking, { exclude: ['rules'] }), /seven more/);
});
