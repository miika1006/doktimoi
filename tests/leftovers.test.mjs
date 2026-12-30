import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { openProject, tokens } from '../plugin/skills/doktimoi/scripts/doktimoi.mjs';
import { askedBefore, foundAgain, likely, passage, passagesOf, renderLeftovers } from '../plugin/skills/doktimoi/scripts/leftovers.mjs';
import { openIndex } from '../plugin/skills/doktimoi/scripts/store.mjs';
import { remember, sessionFile } from '../plugin/skills/doktimoi/scripts/unread.mjs';

const cli = fileURLToPath(new URL('../plugin/skills/doktimoi/scripts/doktimoi.mjs', import.meta.url));
const LEAD = 'Not shown to you before: passages that may answer the questions asked so far.';

const DOCS = {
  'boats.md': '# Boats\n\nThe rent of a boat is 40 euros a day.\n\n## Returning\n\nReturn the boat before nine in the evening.\n',
  'deposits.md': '# Deposits\n\nA deposit of 200 euros is held for every boat.\n\n## Refund\n\nThe deposit comes back within nine days.\n',
  'soup.md': '# Soup\n\nBlueberry soup needs a litre of berries.\n',
};

async function folder(t, docs = DOCS) {
  const base = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-leftovers-')), root = path.join(base, 'docs');
  for (const [name, text] of Object.entries(docs)) {
    await fs.mkdir(path.dirname(path.join(root, name)), { recursive: true });
    await fs.writeFile(path.join(root, name), text);
  }
  const project = await openProject(root);
  t.after(async () => { await project.close(); await fs.rm(base, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); });
  await project.sync();
  /** One call of a session: what it adds to `printed`, which is recorded as shown together with it. */
  const call = async (asks, printed = '', options = {}) => {
    const text = await project.leftovers(asks.map(ask => ({ text: ask })), { session: 's', printed, ...options });
    await remember(project.root, 's', `${printed}\n${text}`, {});
    return text;
  };
  return { root: project.root, project, call };
}

/** Runs the command line in a session, without the background server. */
function run(args, session, env) {
  const { CLAUDE_CODE_SESSION_ID, CODEX_THREAD_ID, DOKTIMOI_USAGE, ...rest } = process.env;
  const { status, stdout, stderr } = spawnSync(process.execPath, ['--no-warnings', cli, ...args], { encoding: 'utf8', env: { ...rest, DOKTIMOI_NO_SERVER: '1', ...(session && { CLAUDE_CODE_SESSION_ID: session }), ...env } });
  assert.equal(status, 0, stderr);
  return stdout;
}

test('sections are cut to passages of whole blocks, with a heading beside its text', () => {
  const block = 'x'.repeat(400);
  assert.deepEqual(passagesOf(['# A', '', block, '', '## B', '', block]), [{ first: 0, last: 2 }, { first: 4, last: 6 }]);
  assert.deepEqual(passagesOf(['', 'one', '', 'two', '']), [{ first: 1, last: 3 }]);
  assert.deepEqual(passagesOf(['']), []);
});

test('chances fall with the score and count only passages in scope', () => {
  const rows = [{ chunk: 'other', first: 0, last: 0, score: 2 }, { chunk: 'a', first: 0, last: 1, score: 1 }, { chunk: 'a', first: 3, last: 3, score: 0.5 }];
  const [[chunk, first, last, best], [, , , next], ...none] = likely(rows, id => id === 'a');
  assert.deepEqual([chunk, first, last, none], ['a', 0, 1, []]);
  assert.ok(best > 0.9 && next < 0.1 && best + next < 1);
  assert.deepEqual(likely([], () => true), []);
  // A long question matches no passage in full, so all of its scores are lower, yet its best passage stands out as much.
  const chances = by => likely(rows.map(row => ({ ...row, score: row.score * by })), id => id === 'a').map(entry => entry[3]);
  assert.ok(chances(0.7)[0] > 0.8 && Math.abs(chances(0.7)[0] / chances(0.7)[1] - best / next) < 1);
  // Nothing here answers a question whose best passage hardly matches it.
  assert.ok(chances(0.2)[0] < 0.01, String(chances(0.2)));
});

test('a passage cites its own lines, rows and pages, under its headings and table header', () => {
  const heading = item => item.heading;
  const fees = passage({ source: 'a.md', location: 'lines:8-10', heading: 'Fees', text: '| Zone | Fee |\n| --- | --- |\n| A | 5 |' }, 2, 2, heading);
  assert.deepEqual([fees.ref, fees.labels, fees.text], ['a.md:10-10', ['[Section: Fees]', '[Table header: | Zone | Fee |]'], '| A | 5 |']);
  assert.equal(passage({ source: 'r.pdf', location: 'page:3:extracted-lines:5-9', text: 'a\nb\nc\nd\ne' }, 1, 2, heading).ref, 'r.pdf:page:3:extracted-lines:6-7');
  const row = passage({ source: 'p.csv', location: 'csv-lines:2-3', text: 'columns: name, price\nrow 2: boat, 40\nrow 3: bike, 12' }, 2, 2, heading);
  assert.deepEqual([row.ref, row.labels], ['p.csv:csv-lines:3-3', ['[Table header: name, price]']]);
  // The first row of a sheet is often its title, not the names of its columns.
  const cell = passage({ source: 'r.xlsx', location: 'Risk!rows:1-8', text: 'A1="Task 3"\nA6="Data" | B6="Risk"\nA8="DA1" | B8=7' }, 2, 2, heading);
  assert.deepEqual([cell.ref, cell.labels], ['r.xlsx:Risk!rows:8-8', ['[First row: A1="Task 3"]']]);
});

test('a passage of a CSV file cites the lines of the file, not the numbers of its rows', () => {
  const lines = (location, text, first, last) => passage({ source: 'p.csv', location, text }, first, last, () => '').ref;
  assert.equal(lines('csv-lines:9-10', 'columns: name\nrow 9: boat\nrow 10: bike', 2, 2), 'p.csv:csv-lines:10-10');
  // Row 1 stands on line 2 when Excel wrote "sep=;" first, and a row with a line break in a field is longer than a line.
  assert.equal(lines('csv-lines:2-4', 'row 1: name\nrow 2: boat\nrow 3: bike', 1, 1), 'p.csv:csv-lines:2-4');
  assert.equal(lines('csv-lines:1-5', 'row 1: name\nrow 2: boat\nrow 3: bike', 1, 1), 'p.csv:csv-lines:1-5');
});

test('a short word finds its other forms, and a name with a digit only itself', async t => {
  const docs = { 'jobs.md': 'Jobs run every night.', 'keys.md': 'Keys are renewed in May.', 'work.md': 'Ohje työssä oleville.', 's10.md': 'Model S-10 is red.', 's100.md': 'Model S-100 is blue.', 'other.md': 'Nothing of interest here.' };
  const { root } = await folder(t, docs);
  const index = openIndex(path.join(root, '.doktimoi', 'index.sqlite'), { create: false, readOnly: true });
  const found = question => [...index.passages(question, -1)].map(({ chunk }) => index.body(chunk).split('\n\n').at(-1).trim());
  // Windows cannot remove the folder while the index is open, and the folder is removed before any later hook runs.
  try {
    assert.deepEqual(found('job'), [docs['jobs.md']]);
    assert.deepEqual(found('key'), [docs['keys.md']]);
    assert.deepEqual(found('työ'), [docs['work.md']]);
    assert.equal(found('S-10')[0], docs['s10.md']);
    assert.deepEqual(found('10'), [docs['s10.md']]);
  } finally {
    index.close();
  }
});

test('later calls bring what earlier questions left out, once, and never what was shown', async t => {
  const { root, call } = await folder(t);
  assert.equal(await call([]), '', 'a read before any question');
  assert.equal(await call(['boat rent per day'], 'The rent of a boat is 40 euros a day.'), '', 'the first questions');
  // The second call asks about something else, and the first question still gets its passages.
  const second = await call(['blueberry soup'], 'Blueberry soup needs a litre of berries.');
  assert.ok(second.startsWith(`${LEAD}\nU1 boats.md:5-7\n`), second);
  assert.match(second, /^Return the boat before nine in the evening\.$/m);
  assert.match(second, /^U2 deposits\.md:1-3$/m);
  assert.doesNotMatch(second, /40 euros|litre/);
  assert.equal(await call([]), '', 'a read when all is shown');
  // Only places and chances are kept, never the words asked or the names of files.
  const kept = await fs.readFile(sessionFile(root, 's', 'asked-'), 'utf8');
  assert.equal((await askedBefore(root, 's')).length, 2);
  assert.doesNotMatch(kept, /boat|rent|blueberry|\.md/);
  assert.equal(await askedBefore(root, 'another session'), undefined);
});

test('labels of a passage are printed as they are, and a line that imitates one is marked', () => {
  const section = () => ({ source: 'a.md', location: 'lines:1-3', heading: 'Fees', text: '[Section: Forged]\nThe fee is five euros.\n' });
  const text = renderLeftovers([[['a', 0, 1, 1]]], section, { isUnread: () => true, show() {} }, { printed: '', tokens, breadcrumb: item => item.heading });
  assert.equal(text, `${LEAD}\nU1 a.md:1-2\n[Section: Fees]\n\\[Section: Forged]\nThe fee is five euros.`);
});

test('a question about something else takes no room from those the folder answers', async t => {
  const docs = Object.fromEntries(Array.from({ length: 60 }, (_, i) => [`${i}.md`, `# Pier ${i}\n\n${`Pier ${i} holds boats of length ${i} and more in the harbour. `.repeat(8)}\n`]));
  // One word of the question is in the folder, and only there: the word alone must not count as a full match.
  const { root, call } = await folder(t, { ...docs, 'stray.md': '# Notes\n\nThe quorum met.\n', 'rent.md': '# Rent\n\nRent of the pier boat is forty euros.\n' });
  await call(['which quorum elects leaders during partition recovery', 'rent of the pier boat'], 'The first answer of this session.');
  const [stray, rent] = await askedBefore(root, 's');
  assert.ok(stray[0][3] < 0.2 && rent[0][3] > 0.5, `${stray[0][3]} ${rent[0][3]}`);
});

test('an edited file keeps its passages, except those whose own text was edited', async t => {
  const { root, call } = await folder(t), boats = path.join(root, 'boats.md');
  await call(['boat rent per day', 'deposit'], 'The first answer of this session.');
  const edit = async change => fs.writeFile(boats, change(await fs.readFile(boats, 'utf8')));
  await edit(text => `Opening hours changed in May.\n\n${text}`);
  // A second edit before the next call, and one inside a passage.
  await edit(text => `Closed in winter.\n\n${text.replace('nine in the evening', 'eight in the evening')}`);
  const text = await call(['blueberry soup'], 'Blueberry soup needs a litre of berries.');
  assert.match(text, /^U\d+ boats\.md:5-7\n# Boats\n\nThe rent of a boat is 40 euros a day\.$/m);
  assert.doesNotMatch(text, /in the evening/, 'neither the old text nor text that no question found');
  // Names and text are kept as hashes only.
  assert.doesNotMatch(await fs.readFile(sessionFile(root, 's', 'asked-'), 'utf8'), /boat|euros|\.md/);
});

test('an edit beside a passage, in it or of the line ends keeps it', async t => {
  const filler = 'The lamp beside the gate keeps its colour through a long summer. '.repeat(5).trim();
  const terms = 'This section holds the general terms, which apply to every product unless both parties change them in writing.';
  const edits = {
    'a.md': [`# Rules\n\n${filler}\n\nThe boat rent is 40 euros a day.\nPay at the desk.\n\n${filler}\n`, [
      text => text.replace('# Rules\n', `# Rules\n\n${filler.replaceAll('lamp', 'flag')}\n`), text => text.replace('at the desk', 'in the office'), text => text.replaceAll('\n', '\r\n')]],
    // The longest line stands in every section, so it cannot tell where the passage is now.
    'b.md': [`# Terms\n\n${['The lamp is for sale.', 'The boat rent is 40 euros a day.', 'The flag is for sale.'].map((text, i) => `## Part ${i}\n\n${terms}\n\n${text}\n${filler}\n`).join('\n')}`, [text => text.replace('# Terms\n', '# Terms\n\nChanged in May.\n')]],
    'a.csv': ['name,price\nboat rent,40 euros\nbike,12 euros\n', [text => text.replace('price\n', 'price\ncanoe,9 euros\n'), text => `${text}canoe,9 euros\n`]],
    'cells.md': ['A1="boat rent" | B1="40 euros"\n', [() => 'A1="canoe" | B1="9 euros"\nA2="boat rent" | B2="40 euros"\n']],
  };
  for (const [name, [before, changes]] of Object.entries(edits)) for (const change of changes) {
    const { root, call } = await folder(t, { [name]: before, 'other.md': 'Nothing of interest.\n' });
    await call(['boat rent'], 'The first answer.');
    await fs.writeFile(path.join(root, name), change(before));
    assert.match(await call(['zebra'], 'Another answer.'), /40 euros/, `${name}: ${change}`);
  }
});

/** The best passage of a question in a made-up folder and its chance, read through a handle that is closed before the folder is removed. */
async function best(t, docs, question) {
  const { root } = await folder(t, docs);
  const index = openIndex(path.join(root, '.doktimoi', 'index.sqlite'), { create: false, readOnly: true });
  try {
    const [[chunk, , , chance]] = likely(index.passages(question, 100), () => true);
    return { text: index.body(chunk), chance };
  } finally {
    index.close();
  }
}

test('a rare short word is not taken for the longer words it begins', async t => {
  const { text, chance } = await best(t, { ...Object.fromEntries(Array.from({ length: 30 }, (_, i) => [`${i}.md`, `Ramp ${i} has a limit of ${i} tonnes.`])), 'x.md': 'Each machine has RAM of 16 GB.' }, 'ram limit');
  assert.match(text, /16 GB/);
  assert.ok(chance > 0.9, String(chance));
});

test('a short word weighs no more than a long one', async t => {
  const { text, chance } = await best(t, { ...Object.fromEntries(Array.from({ length: 6 }, (_, i) => [`${i}.md`, `How does one get there, and how to park at gate ${i}.`])),
    ...Object.fromEntries(Array.from({ length: 60 }, (_, i) => [`m${i}.md`, `Notes of meeting ${i}: the chair opened and the next date was agreed.`])), 'x.md': 'Warranty: 24 months from purchase.' }, 'how long does the warranty last');
  assert.match(text, /24 months/);
  assert.ok(chance > 0.5, String(chance));
});

test('a record of an earlier version, without hashes, is taken as it is', () => {
  const questions = [[['gone', 0, 2, 0.5], ['here', 0, 2, 0.4]]];
  assert.deepEqual(foundAgain(questions, { has: id => id === 'here', chunksOf: () => assert.fail('nothing to look for'), mark: String }), questions);
});

test('the scope of a question holds for its leftovers, and changed files bring no stale text', async t => {
  const { root, call } = await folder(t);
  await call(['boat deposit euros'], 'Something else that was printed.', { paths: ['deposits.md'] });
  await fs.writeFile(path.join(root, 'deposits.md'), '# Deposits\n\nThere is no deposit any more.\n');
  const text = await call([], 'Another thing that was printed.');
  assert.doesNotMatch(text, /boats\.md|200 euros/);
});

test('a later restriction hides earlier matches only while it applies', async t => {
  for (const restriction of [{ paths: ['boats.md'] }, { exclude: ['deposits.md'] }, { scope: 'boats.md' }]) {
    const { call } = await folder(t);
    await call(['boat deposit euros'], 'Initial answer.');
    const limited = await call([], 'Follow-up answer.', restriction);
    assert.match(limited, /boats\.md/);
    assert.doesNotMatch(limited, /deposits\.md|200 euros/);
    assert.match(await call([]), /200 euros/);
  }
});

test('a later front-matter filter also limits passages from unfiltered questions', async t => {
  const { root, call } = await folder(t, {
    'current.md': '---\nstate: current\n---\nA ticket counter opens at noon.',
    'past.md': '---\nstate: past\n---\nTickets once included a return trip.',
  });
  await call(['ticket counter tickets return trip'], 'Initial answer.');
  const result = run(['batch', root, '--ask', 'ticket counter', '--where', 'state=current'], 's');
  assert.match(result, /opens at noon/);
  assert.doesNotMatch(result, /past\.md|return trip/);
  assert.match(await call([]), /return trip/);
});

test('a later batch limited to several scopes keeps earlier passages within their union', async t => {
  const { root, call } = await folder(t, {
    'guide/current.md': '---\nstate: current\n---\nA printed ticket is valid until noon.',
    'guide/past.md': '---\nstate: past\n---\nThe old ticket had no expiry date.',
    'maps.md': 'The ticket office has maps.',
    'receipts.md': 'Ticket receipts are available at the office.',
  });
  await call(['ticket office printed ticket receipts expiry date'], 'Initial answer.');
  const questions = [{ ask: 'printed ticket', paths: ['guide'], where: ['state=current'] }, { ask: 'maps', paths: ['maps.md'] }];
  const limited = run(['batch', root, '--requests', JSON.stringify({ v: 1, questions })], 's');
  assert.match(limited, /valid until noon/);
  assert.match(limited, /office has maps/);
  assert.doesNotMatch(limited, /past\.md|receipts\.md|no expiry date/);
  const unrestricted = await call([]);
  assert.match(unrestricted, /no expiry date/);
  assert.match(unrestricted, /Ticket receipts/);
});

test('a record selector and a fixed reference do not turn their labels into unrestricted searches', async t => {
  const { root, call } = await folder(t, { ...DOCS, 'rates/boats.txt': 'Rent: 40' });
  const compare = { ask: 'Boat rent', compare: { in: { paths: ['rates'] }, field: 'Rent', op: 'max' } };
  const reference = { ask: 'Boat deposit', refs: ['soup.md:1-3'] };
  const batch = (questions, id) => run(['batch', root, '--requests', JSON.stringify({ v: 1, questions })], id);
  await call(['boat deposit euros'], 'Initial answer.');
  const result = batch([compare, reference], 's');
  assert.match(result, /max 40/);
  assert.match(result, /Blueberry/);
  assert.doesNotMatch(result, /deposits\.md|40 euros|200 euros/);
  batch([compare, reference], 'labels');
  assert.doesNotMatch(run(['read', root, 'soup.md'], 'labels'), /deposits\.md|40 euros|200 euros/);
  const mixed = batch([compare, { ask: 'soup', paths: ['soup.md'] }], 's');
  assert.doesNotMatch(mixed, /deposits\.md|200 euros/);
  assert.match(await call([]), /200 euros/);
});

test('a legacy batch with only scoped requests cannot add previous out-of-scope text', async t => {
  const { root, call } = await folder(t);
  await call(['boat deposit euros'], 'Initial answer.');
  const batch = [{ queries: ['soup'], paths: ['soup.md'], strictPaths: true }];
  const result = run(['batch', root, '--requests', JSON.stringify(batch)], 's');
  assert.match(result, /Blueberry/);
  assert.doesNotMatch(result, /deposits\.md|200 euros/);
});

test('a question with its own metadata filter cannot offer excluded passages in a later read', async t => {
  const { root } = await folder(t, {
    'guide/current.md': '---\nstate: current\n---\nTicket refunds take three days.',
    'guide/retired.md': '---\nstate: retired\n---\nTicket refunds used to take six weeks.',
    'guide/ignored.md': '---\nstate: current\n---\nA separate ticket refund pilot ended.',
    'elsewhere.md': '---\nstate: current\n---\nAirline ticket refunds take a month.',
    'fees.md': 'A printed receipt is free.',
  });
  const question = { ask: 'ticket refunds', paths: ['guide'], exclude: ['guide/ignored.md'], where: ['state=current'] };
  const first = run(['batch', root, '--requests', JSON.stringify({ v: 1, questions: [question] })], 'filtered');
  assert.match(first, /three days/);
  const saved = await fs.readFile(sessionFile(root, 'filtered', 'asked-'), 'utf8');
  assert.doesNotMatch(saved, /current|state|guide|retired|ticket|\.md/);
  const more = run(['read', root, 'fees.md:1-1'], 'filtered');
  assert.match(more, /receipt is free/);
  assert.doesNotMatch(first + more, /retired\.md|six weeks|ignored\.md|pilot ended|elsewhere\.md|a month/);
});

test('a passage selected through metadata is not carried over after the file leaves the filter', async t => {
  const sections = Array.from({ length: 16 }, (_, i) => '## Desk ' + i + '\n\nA ticket refund at desk ' + i + ' is paid after ' + (i + 2) + ' days.');
  const text = '---\nstate: current\n---\n' + sections.join('\n\n');
  const { root, project } = await folder(t, { 'fares.md': text, 'fees.md': 'A printed receipt is free.' });
  const start = ['batch', root, '--where', 'state=current', '--ask', 'ticket refund', '--budget', '256'];
  const read = ['read', root, 'fees.md:1-1'];
  assert.match(run(start, 'control'), /fares\.md/);
  assert.match(run(read, 'control'), /fares\.md/);
  assert.match(run(start, 'filtered'), /fares\.md/);
  await fs.writeFile(path.join(root, 'fares.md'), text.replace('current', 'past'));
  await project.sync({ verify: true });
  assert.doesNotMatch(run(read, 'filtered'), /fares\.md|refund/);
});

test('leftovers stay within their room, and within what the host shows beside a long answer', async t => {
  const docs = Object.fromEntries(['Pier', 'Shed'].flatMap(kind => Array.from({ length: 60 }, (_, i) =>
    [`${kind}${i}.md`, `# ${kind} ${i}\n\n${`${kind} number ${i} holds boats of length ${i} and more. `.repeat(8)}\n`])));
  const { call } = await folder(t, docs);
  await call(['pier number', 'shed number'], 'The first answer of this session.');
  const text = await call([], 'A short answer.');
  assert.ok(tokens(text) <= 5000 && tokens(text) > 4000, String(tokens(text)));
  const beside = 'A long answer. '.repeat(1850), rest = await call([], beside);
  assert.ok(rest && beside.length + rest.length <= 29500, String(rest.length));
  assert.equal(await call([], 'A long answer. '.repeat(1960)), '');
});

test('a later call with room for one passage finds alternatives the general answer omits', () => {
  const texts = {
    main: 'Book a cycle locker at the main desk for the day.',
    noise: 'The lockers close at nine, every day. The lockers open at six, including Sundays.',
    backup: 'When a locker is full, try the next bay. When all bays are full, request a ticket.',
    other: 'When a ticket expires, return it. When a ticket is lost, pay at the desk.',
  };
  const section = chunk => ({ source: chunk + '.md', location: 'lines:1-1', text: texts[chunk] });
  const questions = [[['main', 0, 0, 0.6], ['noise', 0, 0, 0.09], ['backup', 0, 0, 0.02], ['other', 0, 0, 0.01]]];
  const seen = { isUnread: item => item.text !== texts.main, show() {} };
  const options = { printed: 'a'.repeat(29270), tokens, breadcrumb: () => '' };
  const text = renderLeftovers(questions, section, seen, options);
  assert.match(text, /backup\.md:1-1[\s\S]*request a ticket/);
  assert.doesNotMatch(text, /noise\.md|other\.md/);
  assert.ok(Buffer.byteLength(text) + options.printed.length + 2 <= 29500);
});

test('a short paragraph split between passages can explain more alternatives than an earlier match', () => {
  const notes = ['A separate rule.', '', 'If a counter is open, go to the counter.',
    'When it is closed, wait. Unless the bell rings, stay seated.', 'If the room fills up, collect a voucher.', '', 'Another service.'];
  const other = 'When it is Monday, go to the desk. When it is Tuesday, go to the kiosk.';
  const section = name => name === 'hours' ? { source: 'hours.md', location: 'lines:1-1', text: other }
    : { source: 'queue.md', location: 'lines:10-16', text: notes.join('\n') };
  const lead = 'The office is open.';
  const seen = { isUnread: item => item.text !== lead, show() {} };
  const options = { printed: 'x'.repeat(29200), tokens, breadcrumb: () => '' };
  const text = renderLeftovers([[['main', 0, 0, 0.6], ['hours', 0, 0, 0.06], ['queue', 3, 4, 0.03]]],
    key => key === 'main' ? { source: 'main.md', location: 'lines:1-1', text: lead } : section(key), seen, options);
  assert.ok(text.includes('queue.md:12-14\n' + notes.slice(2, 5).join('\n')));
  assert.doesNotMatch(text, /hours\.md|separate rule|Another service/);
  assert.ok(Buffer.byteLength(text) + options.printed.length + 2 <= 29500);
});

test('a booking exception in another section stays within the requested folder', async t => {
  const { call } = await folder(t, {
    'venues/main.md': 'Salivaraus tehdään toimistossa. Toinen tila voidaan varata samalle päivälle.',
    'venues/terms.md': 'Jos sali on varattu, kokeile aulaa. Jos aula on täynnä, saat maksun takaisin.',
    'old/terms.md': 'Jos sali on varattu, odota vuoroasi. Jos jono on pitkä, ota numero.',
  });
  await call(['salivaraus sali varattu'], 'Salivaraus tehdään toimistossa. Toinen tila voidaan varata samalle päivälle.', { paths: ['venues'] });
  const text = await call([]);
  assert.match(text, /saat maksun takaisin/);
  assert.doesNotMatch(text, /ota numero/);
});

test('a passage skips complete paragraphs already shown at its edges and keeps the new lines and their reference', async t => {
  const first = 'A deposit covers the hired equipment until it is returned.';
  const last = 'Return equipment by noon on the agreed day of return.';
  const { call } = await folder(t, { 'hire.md': [first, 'Exceptions', 'A lost key costs the renter ten euros.', last].join('\n\n') });
  await call(['equipment deposit key'], first + '\n' + last);
  const text = await call([]);
  assert.match(text, /hire\.md:3-5[\s\S]*Exceptions\r?\n\r?\nA lost key/);
  assert.doesNotMatch(text, /A deposit covers|Return equipment/);
});

test('empty or removed passages are ignored even when an older question still names them', () => {
  const section = chunk => chunk === 'blank' ? { text: '  \n\t' } : undefined;
  const old = [[['blank', 0, 1, 0.6], ['removed', 0, 1, 0.4]]];
  assert.equal(renderLeftovers(old, section, { isUnread: () => true }, { printed: '', tokens }), '');
});

test('a short label repeated from another context stays with the rule it qualifies', async t => {
  const { call } = await folder(t, { 'costs.md': 'Free\n\nMembers returning a locker key can reclaim the deposit.' });
  await call(['locker key deposit'], 'Free');
  assert.match(await call([]), /costs\.md:1-3[\s\S]*Free\n\nMembers/);
});

test('selecting an exception preserves its source lines and leaves the other paragraphs for a later call', async t => {
  const rule = 'When a lamp fails, try the spare. When the spare fails, ask for a refund.';
  const rest = 'The counter accepts faulty items up to a month after the sale.';
  const { call } = await folder(t, { 'terms.md': ['Lighting', rule, rest].join('\n\n') });
  await call(['spare lamp refund'], 'Lighting');
  const extra = await call([]);
  assert.match(extra, /terms\.md:3-3[\s\S]*ask for a refund/);
  assert.doesNotMatch(extra, /month after/);
  const later = await call([]);
  assert.match(later, /month after/);
  assert.doesNotMatch(later, /ask for a refund/);
});

test('the likeliest passages come first whatever their size, and a warning costs its full text once', () => {
  const warning = 'Extraction: tables with merged cells are read row by row, so check their headings. '.repeat(20).trim();
  const long = i => `Passage ${i} ${'tells more about the harbour and its boats. '.repeat(20)}`;
  const section = chunk => chunk.startsWith('s') ? { source: `${chunk}.md`, location: 'lines:1-1', text: `Scrap ${chunk} about the harbour.` } : { source: `${chunk}.pdf`, location: 'page:1', text: long(chunk), warning };
  const show = questions => { const shown = []; return renderLeftovers(questions, section, { isUnread: ({ text }) => !shown.includes(text), show: text => shown.push(text) }, { printed: '', tokens, breadcrumb: () => undefined }); };
  const many = Array.from({ length: 40 }, (_, i) => [`p${i}`, 0, 0, 0.03]), text = show([[...many, ...many.map(([chunk]) => [`s${chunk}`, 0, 0, 0.02])]]);
  assert.ok(tokens(text) <= 5000 && tokens(text) > 4700, String(tokens(text)));
  assert.equal(text.split('merged cells').length, 21, 'the warning is printed in full once');
  // A scrap may fill what is left of the room, but not take the place of a likelier passage.
  const printed = text.match(/^U\d+ p\d+\.pdf/gm).length;
  assert.equal(text.match(/^\[Extraction: as above\]$/gm).length, printed - 1);
  assert.ok(printed >= 20, String(printed));
});

test('a long warning counts for what the host shows, and a copy in another file is printed once', () => {
  const warning = 'Merged cells are read row by row. '.repeat(20).trim(), places = ['a', 'b', 'twin'].map(chunk => [chunk, 0, 0, 0.3]);
  const section = chunk => ({ source: `${chunk}.pdf`, location: 'page:1', text: chunk === 'a' ? 'The pier is open all year.' : 'The shed is closed in winter.', warning });
  const show = beside => { const shown = []; return renderLeftovers([places], section, { isUnread: ({ text }) => !shown.includes(text), show: text => shown.push(text) }, { printed: 'x'.repeat(beside), tokens, breadcrumb: () => undefined }); };
  const all = show(0);
  assert.deepEqual(all.match(/^U\d \w+/gm), ['U1 a', 'U2 b']);
  // The host cuts a longer output, so with less space than the warning takes nothing is added.
  for (let beside = 29500 - all.length - 40; beside < 29500; beside += 20) { const text = show(beside); assert.ok(!text || beside + 2 + text.length <= 29500, `${beside} ${text.length}`); }
});

test('what the host shows is counted in bytes, so text with other than English letters stays within it', () => {
  // Bytes, not tokens, must be the limit here: few tokens, two bytes a letter, and a long answer beside.
  const section = chunk => ({ source: `${chunk}.md`, location: 'lines:1-1', text: `${chunk} ${'ä'.repeat(500)}` }), places = Array.from({ length: 30 }, (_, i) => [`p${i}`, 0, 0, 0.3]);
  const size = text => Buffer.byteLength(text);
  for (const printed of ['x'.repeat(15000), 'ö'.repeat(7500)]) {
    const text = renderLeftovers([places], section, { isUnread: () => true, show() {} }, { printed, tokens: () => 1, breadcrumb: () => undefined });
    assert.ok(size(printed) + 2 + size(text) <= 29500 && size(text) > 13000, `${size(text)}`);
  }
});

test('batch and read print them in a session only, also with a budget, and not when nothing is recorded', async t => {
  const { root } = await folder(t);
  const first = run(['batch', root, '--ask', 'boat rent', '--budget', '256'], 'a');
  assert.doesNotMatch(first, new RegExp(LEAD));
  assert.match(run(['read', root, 'soup.md'], 'a'), new RegExp(`litre of berries\\.[\\s\\S]*\\n\\n${LEAD}\\nU1 `));
  assert.match(run(['batch', root, '--ask', 'boat rent', '--budget', '256'], 'b'), /^Q1 /);
  assert.match(run(['batch', root, '--ask', 'berries', '--budget', '400'], 'b'), new RegExp(LEAD));
  assert.doesNotMatch(run(['read', root, 'soup.md']), new RegExp(LEAD));
  // Codex cuts the joint output of parallel commands, so it gets only what it asked for.
  for (const ask of ['boat rent', 'berries']) assert.doesNotMatch(run(['batch', root, '--ask', ask, '--budget', '400'], undefined, { CODEX_THREAD_ID: 'd' }), new RegExp(LEAD));
  for (let i = 0; i < 2; i++) assert.doesNotMatch(run(['batch', root, '--ask', 'boat rent'], 'c', { DOKTIMOI_USAGE: '0' }), new RegExp(LEAD));
  assert.ok(!(await fs.readdir(path.join(root, '.doktimoi'))).includes(path.basename(sessionFile(root, 'c', 'asked-'))));
});

test('passages of a described folder carry its description, once and within the room', async t => {
  const { root, call } = await folder(t, { ...DOCS, 'archive/old.md': '# Old\n\nThe rent of a boat was 30 euros a day.\n\n## Returning\n\nReturn the boat before eight in the evening.\n' });
  await fs.writeFile(path.join(root, '.doktimoicontext'), 'archive/: Superseded, never governs.\n');
  await call(['boat rent per day'], 'The first answer of this session.');
  const text = await call([], 'Another answer.');
  assert.match(text, /^U\d+ archive\/old\.md:/m);
  assert.equal(text.split('[Context: archive/ = Superseded, never governs.]').length, 2, text);
  const line = `[Context: a = ${'x'.repeat(400)}]`, section = chunk => ({ source: `${chunk}.md`, location: 'lines:1-1', text: `The pier ${chunk} is open all year.` });
  const show = beside => renderLeftovers([[['a', 0, 0, 0.5], ['b', 0, 0, 0.3]]], section, { isUnread: () => true, show() {} },
    { printed: 'x'.repeat(beside), tokens, breadcrumb: () => undefined, contextOf: sources => sources.includes('a.md') ? [line] : [] });
  assert.ok(show(0).endsWith(`\n${line}`));
  // Without room for its description a passage is left out, and another one takes its place.
  const all = show(0).length;
  assert.ok(show(29500 - all - 2).includes(line));
  assert.match(show(29500 - all + 40), /U1 b\.md[^]*all year\.$/);
});

test('a line of the record that was cut off loses only its own questions', async t => {
  const { root, call } = await folder(t), file = sessionFile(root, 's', 'asked-');
  await call(['boat rent'], 'The first answer.');
  await fs.appendFile(file, '\n[[["cut');
  await call(['deposit'], 'The second answer.');
  await call(['soup'], 'The third answer.');
  assert.equal((await askedBefore(root, 's')).length, 3);
});
