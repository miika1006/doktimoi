import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { execute, openProject, tokens } from '../plugin/skills/doktimoi/scripts/doktimoi.mjs';
import { citations, joinRanks, remember, renderUnread, searchText, sessionId, statementsOf, unreadBy } from '../plugin/skills/doktimoi/scripts/unread.mjs';

const cli = fileURLToPath(new URL('../plugin/skills/doktimoi/scripts/doktimoi.mjs', import.meta.url));

const DOCS = {
  'guide/ferry.md': '# Ferry\n\nThe ferry to the island leaves from the north pier.\n\n## Timetable\n\nThe ferry leaves daily at seven in the morning.\n\n## Winter breaks\n\nThe ferry does not leave when the ice is thinner than twenty centimetres.\n',
  'guide/bikes.md': '# Bikes\n\n## Rental\n\n| Model | Price per day |\n| :-------- | -------------: |\n| City bike | 12 euros |\n| Cargo bike | 30 euros |\n\n## Helmets\n\nA helmet is free with every bike that is rented for a day.\n',
  'notes.md': '# Notes\n\nNothing about transport here, only a recipe for blueberry soup.\n',
};

async function folder(t, docs = DOCS) {
  const base = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-unread-')), root = path.join(base, 'docs');
  for (const [name, text] of Object.entries(docs)) {
    await fs.mkdir(path.dirname(path.join(root, name)), { recursive: true });
    await fs.writeFile(path.join(root, name), text);
  }
  const project = await openProject(root);
  t.after(async () => { await project.close(); await fs.rm(base, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); });
  await project.sync();
  return { base, root, project };
}

/** Runs the command line in a session, without the background server unless `server` is set. */
function run(args, { session, server, cwd, env } = {}) {
  const { CLAUDE_CODE_SESSION_ID, CODEX_THREAD_ID, DOKTIMOI_USAGE, ...rest } = process.env;
  const result = spawnSync(process.execPath, ['--no-warnings', cli, ...args], { encoding: 'utf8', cwd, env: { ...rest, ...(session && { CLAUDE_CODE_SESSION_ID: session }), ...(!server && { DOKTIMOI_NO_SERVER: '1' }), ...env } });
  return { code: result.status, output: result.stdout, errors: result.stderr };
}

const listed = output => output.split('\n').filter(line => / — .*\[[^\]]+\]$/.test(line)).map(line => line.replace(/ — .*/, ''));
const records = async root => (await fs.readdir(path.join(root, '.doktimoi'))).filter(name => name.startsWith('shown-'));

test('a draft is cut at its headings and, under a long one, between items or rows, each part with the lines it belongs to', () => {
  const rows = Array.from({ length: 12 }, (_, i) => `| ${8000 + i} | The service number ${i} of the example listens on this port, and nothing else may. |`);
  const draft = `Ports in short.\n\n# Rollout\n\n- Surge is 25%.\n- Nothing is\n  unavailable.\n\n# Ports\n\n| Port | Use |\n| --- | --- |\n${rows.join('\n')}\n\n\`\`\`yaml\nreplicas: 3\n\`\`\`\n`;
  const statements = statementsOf(draft);
  assert.deepEqual(statements.map(({ label }) => label), ['L1', 'L5', 'L13', 'L19']);
  assert.equal(statements[1].text, '# Rollout\n- Surge is 25%.\n- Nothing is\n  unavailable.');
  assert.equal(statements[2].text, ['# Ports', '| Port | Use |', '| --- | --- |', ...rows.slice(0, 6)].join('\n'));
  assert.equal(statements[3].text, ['# Ports', '| Port | Use |', '| --- | --- |', ...rows.slice(6), '```yaml', 'replicas: 3', '```'].join('\n'));
  // Editors on Windows end lines with CR LF.
  assert.deepEqual(statementsOf(draft.replaceAll('\n', '\r\n')), statements);
  assert.deepEqual(statementsOf('# Only a heading\n\n'), []);
});

test('a long draft joins neighbouring statements instead of leaving any out', () => {
  const statements = statementsOf(Array.from({ length: 250 }, (_, i) => `# Topic ${i}\n\nParagraph number ${i}.\n`).join('\n'));
  assert.equal(statements.length, 84);
  for (let i = 0; i < 250; i++) assert.ok(statements.some(({ text }) => text.split('\n').includes(`Paragraph number ${i}.`)), String(i));
});

test('a statement is searched without the places it cites and without short words', () => {
  assert.deepEqual(citations('See (guide/ferry.md:12-40), `Report.PDF:page:4:extracted-lines:2-9` and https://example.com:8080/x.'), ['guide/ferry.md:12-40', 'Report.PDF:page:4:extracted-lines:2-9']);
  const { text, terms } = searchText('The ferry is at 7. Sources: guide/ferry.md:12-40');
  assert.equal(text, 'The ferry is at 7. Sources:');
  assert.deepEqual(terms, ['the', 'ferry', '7', 'sources']);
  // A picture stored in a plan as base64 is one very long word.
  const started = performance.now();
  assert.deepEqual(citations(`![map](data:image/png;base64,${'iVBORw0K'.repeat(25000)}) guide/ferry.md:3`), ['guide/ferry.md:3']);
  assert.ok(performance.now() - started < 5000, 'in milliseconds, not half a minute');
});

test('a passage high in either ranking comes early, one in both earlier', () => {
  assert.deepEqual(joinRanks([['a', 'b', 'c'], ['b', 'd']]), ['b', 'a', 'd', 'c']);
  assert.deepEqual(joinRanks([[], ['d']]), ['d']);
  // A passage with several near pieces counts once, and takes no rank from the next one.
  assert.deepEqual(joinRanks([['a', 'b'], ['c', 'c', 'c', 'd']]), ['a', 'c', 'b', 'd']);
});

test('the best title of every statement comes before any second one, within the budget', () => {
  const item = id => ({ source: `${id[0]}.md`, location: `lines:${id[1]}-9`, heading: `Top > ${id}` });
  const statements = [{ label: '1', ranked: ['a1', 'a2'] }, { label: '2', ranked: ['b1', 'a1'] }];
  const options = { limit: 3, budget: 1000, tokens, notes: ['[note]'] };
  assert.deepEqual(renderUnread(statements, item, options).titles, [{ ref: 'a.md:1-9', labels: ['1', '2'] }, { ref: 'b.md:1-9', labels: ['2'] }, { ref: 'a.md:2-9', labels: ['1'] }]);
  const budget = tokens(renderUnread(statements, item, { ...options, limit: 1 }).output) + tokens('[Output cap reached: nothing is listed for 2 statements, the first is 1. Raise --budget.]\n') + 2;
  const { titles, output } = renderUnread(statements, item, { ...options, budget });
  assert.deepEqual(titles.map(title => title.ref), ['a.md:1-9', 'b.md:1-9']);
  assert.match(output, /"a\.md:1-9"[^]*\na\.md\n1-9 — Top > a1 \[1 2\]\nb\.md\n1-9 — Top > b1 \[2\]\n\[Output cap reached; more passages fit\.\]\n\[note\]$/);
  // Labels, file names and notes count as well.
  const many = Array.from({ length: 40 }, (_, i) => ({ label: `L${i}`, ranked: [`a${i % 9}`, `b${i % 7}`, `c${i}`] }));
  for (const budget of [256, 500, 900]) assert.ok(tokens(renderUnread(many, item, { ...options, budget }).output) <= budget, String(budget));
  // A long draft: the writer must learn that its last statements were not checked, not only that more fits.
  const long = renderUnread([...many.map(({ label }, i) => ({ label, ranked: [`c${i}`] })), { label: 'L90', ranked: [] }], item, { ...options, budget: 500 });
  const checked = new Set(long.titles.flatMap(title => title.labels)), first = many.find(({ label }) => !checked.has(label)).label;
  assert.ok(long.output.includes(`\n[Output cap reached: nothing is listed for ${40 - checked.size} statements, the first is ${first}. Raise --budget.]\n`), long.output);
  assert.equal(renderUnread([{ label: '1', ranked: [] }], item, options).output, 'Nothing unread fits the statements.\n[note]');
  // Where not even one title has room, as with long folder names, passages fit all the same.
  assert.equal(renderUnread(statements, id => ({ ...item(id), source: `${'käyttöönotto/'.repeat(18)}${id}.md` }), { ...options, budget: 256 }).output, '[Output cap reached: nothing is listed for 2 statements, the first is 1. Raise --budget.]\n[note]');
});

test('what search, batch and read print counts as read in that session only', async t => {
  const { root } = await folder(t);
  const ask = ['--ask', 'When does the ferry leave in the morning? Daily at seven.'];
  const all = ['5-7', '1-3', '9-11'];
  assert.deepEqual(new Set(listed(run(['unread', root, ...ask], { session: 'fresh' }).output)), new Set(all));
  for (const [command, ...args] of [['read', 'guide/ferry.md:5-7'], ['search', '--query', 'ferry leaves daily seven morning'], ['batch', '--ask', 'ferry leaves daily seven morning', '--ask', 'blueberry soup recipe']]) {
    const session = `session of ${command}`;
    const { output } = run([command, root, ...args], { session });
    assert.match(output, /The ferry leaves daily at seven in the morning\./);
    const unread = listed(run(['unread', root, ...ask], { session }).output);
    assert.ok(!unread.includes('5-7'), command);
    for (const [place, line] of [['1-3', 'north pier'], ['9-11', 'thinner than twenty']]) assert.equal(unread.includes(place), !output.includes(line), `${command} ${place}`);
  }
  run(['batch', root, '--small'], { session: 'whole folder' });
  assert.deepEqual(listed(run(['unread', root, ...ask], { session: 'whole folder' }).output), []);
  assert.deepEqual(new Set(listed(run(['unread', root, ...ask], { session: 'another' }).output)), new Set(all));
});

test('the background server and the command itself print the same list', async t => {
  const { root } = await folder(t);
  t.after(() => run(['stop', root]));
  run(['read', root, 'guide/ferry.md:5-7'], { session: 's', server: true });
  const args = ['unread', root, '--ask', 'When does the ferry leave? Daily at seven.'];
  const served = run(args, { session: 's', server: true });
  assert.equal(served.code, 0, served.errors);
  assert.equal(served.output, run(args, { session: 's' }).output);
  assert.ok(!listed(served.output).includes('5-7'));
});

test('a reformatted table, a cleaned shortcode and a CSV row are recognized as read', async t => {
  const { root, project } = await folder(t, {
    'table.md': DOCS['guide/bikes.md'],
    'pods.md': '# Pods {#pods}\n\nA {{< glossary_tooltip text="Pod" term_id="pod" >}} is the smallest unit that can be deployed and managed here.\n',
    'prices.csv': 'model,price,currency\ncity bike,12,euros a day\ncargo bike,30,euros a day\n',
  });
  const session = 'tables';
  for (const ref of ['table.md:1-13', 'pods.md:1-3', 'prices.csv:csv-lines:1-3']) await remember(root, session, (await execute(project, { command: 'read', refs: [ref], values: {} })).output, {});
  const unread = await unreadBy(root, session);
  for (const ref of ['table.md:1-13', 'pods.md:1-3', 'prices.csv:csv-lines:1-3']) assert.equal(unread(await project.read(ref)), false, ref);
  assert.equal(unread({ text: 'A line that nobody has printed in this session so far.' }), true);
});

test('a passage counts as read without the heading that a batch joins with others or leaves out', async t => {
  const { root, project } = await folder(t, { 'harbour.md': '# Harbour rules\n\n## Speed limits near the northern pier {#speed}\n\nBoats go at most four knots.\n\n## Mooring at the southern pier\n\nA boat may stay for two nights. Longer stays need a permit from the harbour office.\n' });
  const { output } = run(['batch', root, '--ask', 'speed limits knots', '--ask', 'blueberry soup'], { session: 'batch' });
  assert.match(output, /Boats go at most four knots\./);
  assert.doesNotMatch(output, /^## Speed limits|two nights/m);
  const unread = await unreadBy(root, 'batch'), [speed, mooring] = await Promise.all(['harbour.md:3-5', 'harbour.md:7-9'].map(ref => project.read(ref)));
  assert.equal(unread(speed), false);
  assert.equal(unread({ text: speed.text }), true, 'the heading line alone would make it unread');
  assert.equal(unread(mooring), true);
});

test('a passage that says little is unread until something of it was shown, and one of short lines until all of it was', async t => {
  const { root, project } = await folder(t, { 'backup.md': '# Backup\n\n## Retention\n\nKept for 30 days.\n\n## Ports\n\n| 22 | SSH |\n| 80 | web |\n\n## Contact\n\n---\n\n## Place\n\nThe copies are stored in the cellar.\nBox number 7.\n' });
  const passages = await Promise.all(['backup.md:3-5', 'backup.md:7-10', 'backup.md:12-14', 'backup.md:16-19'].map(ref => project.read(ref)));
  // `| 22 | SSH |` stands in many places, so it alone does not show that this passage was read.
  await remember(root, 's', '## Retention\nAnother text of this session.\n| 22 | SSH |\nThe copies are stored in the cellar.', {});
  assert.deepEqual(passages.map(await unreadBy(root, 's')), [true, true, false, false], 'a short sentence, short lines, only a heading, all but a few words');
  await remember(root, 's', (await execute(project, { command: 'read', refs: ['backup.md:3-5', 'backup.md:7-10'], values: {} })).output, {});
  assert.deepEqual(passages.slice(0, 2).map(await unreadBy(root, 's')), [false, false]);
});

test('the record holds no text, path or session name, is written whole by concurrent calls and goes away with old sessions', async t => {
  const { root } = await folder(t);
  const line = i => `Printed line number ${i} of guide/ferry.md`;
  await Promise.all(Array.from({ length: 30 }, (_, i) => remember(root, 'secret-session', line(i), {})));
  const [name] = await records(root);
  const raw = await fs.readFile(path.join(root, '.doktimoi', name));
  assert.equal(raw.length, 30 * 8);
  assert.doesNotMatch(name + raw.toString('latin1'), /secret|ferry|Printed/);
  const unread = await unreadBy(root, 'secret-session');
  for (let i = 0; i < 30; i++) assert.equal(unread({ text: line(i) }), false);
  // The same lines have other keys in another session, so records cannot be compared.
  await remember(root, 'other', line(1), {});
  const other = (await records(root)).find(file => file !== name);
  assert.equal(raw.indexOf(await fs.readFile(path.join(root, '.doktimoi', other))), -1);
  const old = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000);
  await fs.utimes(path.join(root, '.doktimoi', name), old, old);
  await remember(root, 'a third one', line(1), {});
  assert.ok(!(await records(root)).includes(name));
  assert.equal(await unreadBy(root, 'secret-session'), undefined);
});

test('without a session, or with the log turned off, nothing is recorded and what the draft cites counts as read', async t => {
  const { root } = await folder(t);
  run(['read', root, 'guide/ferry.md:9-11']);
  run(['read', root, 'guide/ferry.md:9-11'], { session: 'off', env: { DOKTIMOI_USAGE: '0' } });
  await remember(path.join(root, 'missing'), 'x', 'A line that cannot be recorded anywhere.', {});
  assert.deepEqual(await records(root), []);
  // The list itself shows titles, no text, so a second one is the same.
  for (const [session, ferry] of [[undefined, 'guide/ferry.md'], ['new', 'guide\\ferry.md'], ['new', './guide/ferry.md'], ['new', path.join(root, 'guide', 'ferry.md')]]) {
    const { output } = run(['unread', root, '--ask', `The ferry leaves daily at seven (${ferry}:5-7).`], { session });
    assert.deepEqual(new Set(listed(output)), new Set(['1-3', '9-11']), ferry);
    assert.match(output, /Nothing is recorded of this session/);
  }
  assert.equal(sessionId({ CODEX_THREAD_ID: 'codex' }), 'codex');
  assert.equal(sessionId({ CLAUDE_CODE_SESSION_ID: 'claude', CODEX_THREAD_ID: 'codex' }), 'claude');
  assert.equal(sessionId({}), undefined);
});

test('a draft file is read in UTF-8 and UTF-16, its statements are named by line, and the scope holds', async t => {
  const { base, root } = await folder(t);
  const text = '# Trip\r\n\r\nThe ferry leaves daily at seven.\r\n\r\n# Bikes\r\n\r\n- A cargo bike costs 30 euros.\r\n';
  await fs.writeFile(path.join(base, 'plan ä.md'), `\uFEFF${text}`);
  await fs.writeFile(path.join(base, 'utf16.md'), Buffer.from(`\uFEFF${text}`, 'utf16le'));
  const first = run(['unread', root, '--draft', 'plan ä.md'], { cwd: base });
  assert.equal(first.code, 0, first.errors);
  assert.match(first.output, /^5-7 — Ferry > Timetable \[L3\]$/m);
  assert.match(first.output, /^1-8 — Bikes > Rental \[L7\]$/m);
  assert.equal(run(['unread', root, '--draft', path.join(base, 'utf16.md')]).output, first.output);
  const scoped = run(['unread', root, '--draft', path.join(base, 'plan ä.md'), '--path', 'guide/bikes.md']).output;
  assert.ok(scoped.includes('guide/bikes.md') && !scoped.includes('guide/ferry.md'));
  assert.equal(listed(run(['unread', root, '--draft', path.join(base, 'plan ä.md'), '--limit', '1']).output).length, 2);
});

test('a draft kept among the documents does not list itself', async t => {
  const { base, root } = await folder(t, { ...DOCS, 'plans/trip.md': '# Trip\n\nThe ferry leaves daily at seven in the morning.\n', 'plans/older.md': '# Older trip\n\nThe ferry leaves daily at eight in the morning.\n' });
  for (const args of [[root, '--draft', path.join('docs', 'plans', 'trip.md')], [path.join(root, 'plans'), '--draft', path.join(root, 'plans', 'trip.md'), '--exclude', 'guide']]) {
    const { output, errors } = run(['unread', ...args], { cwd: base });
    assert.match(output, /^plans\/older\.md$/m, errors);
    assert.doesNotMatch(output, /plans\/trip\.md/);
  }
});

test('unread refuses what it cannot answer and leaves other commands as they were', async t => {
  const { base, root } = await folder(t);
  await fs.writeFile(path.join(base, 'empty.md'), '\n');
  await fs.writeFile(path.join(base, 'plan.docx'), Buffer.from('PK\x03\x04\x00\x00 ferry leaves'));
  await fs.writeFile(path.join(base, 'ansi.md'), Buffer.from('Päivän lautta lähtee.\n', 'latin1'));
  await fs.writeFile(path.join(base, 'huge.md'), 'Ferry. '.repeat(150000));
  for (const [args, message] of [
    [['unread', root], /Use unread ROOT --ask/], [['unread', root, '--draft', path.join(base, 'none.md')], /Draft not readable/], [['unread', root, '--draft', path.join(base, 'empty.md')], /holds no statements/],
    [['unread', root, '--draft', path.join(base, 'plan.docx')], /not a UTF-8 text file/], [['unread', root, '--draft', path.join(base, 'ansi.md')], /not a UTF-8 text file; save it as UTF-8/], [['unread', root, '--draft', path.join(base, 'huge.md')], /exceeds 1 MB/], [['unread', root, 'notes.md', '--ask', 'a'], /takes no references/], [['search', root, '--ask', 'a'], /Use batch ROOT --ask/],
    [['unread', root, '--ask', 'a', '--query', 'b'], /--query does not apply to unread/], [['unread', root, '--ask', 'a', '--mode', 'exact'], /--mode lexical or hybrid/], [['unread', root, '--ask', 'a', '--limit', '0'], /1–20 titles/],
    [['unread', root, '--ask', 'a', '--path', 'nowhere'], /No indexed source under --path/], [['unread', base, '--ask', 'a'], /No doktimoi index/], [['batch', root, '--draft', 'x'], /--draft requires unread/],
    // The last of two would win without a word, and the first plan stay unchecked.
    [['unread', root, '--draft', path.join(root, 'guide', 'ferry.md'), '--draft', path.join(root, 'guide', 'ferry.md')], /takes one --draft/],
  ]) {
    const { code, errors } = run(args);
    assert.equal(code, 1, args.join(' '));
    assert.match(errors, message, args.join(' '));
  }
  assert.ok(!existsSync(path.join(base, '.doktimoi')));
});
