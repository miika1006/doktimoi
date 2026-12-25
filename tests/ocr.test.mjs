import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createExtraction, extractionConfig } from '../plugin/skills/doktimoi/scripts/extraction.mjs';
import { readersFor, startReader, startRecognition } from '../plugin/skills/doktimoi/scripts/ocr.mjs';
import { cellText, decode, letterWeights, lookAlikes, readingOrder, textBoxes } from '../plugin/skills/doktimoi/scripts/ocr-reader.mjs';

// 1 also needs LibreOffice in other files; `pictures` runs only the tests that read pictures with the real models.
const skip = !['1', 'pictures'].includes(process.env.DOKTIMOI_TEST_OCR) && 'Set DOKTIMOI_TEST_OCR=pictures with OCR model access';

test('each language setting names its readers and the letters to expect', () => {
  const readers = languages => readersFor(languages).map(({ name, letters }) => [name.split('_')[0], letters]);
  assert.deepEqual(readers('eng+fin'), [['PP-OCRv6', 'åäöšž']]);
  assert.deepEqual(readers('eng+rus'), [['PP-OCRv6', ''], ['cyrillic', null]]);
  assert.deepEqual(readers('ell+kor'), [['PP-OCRv6', ''], ['el', null], ['korean', null]]);
  assert.deepEqual(readers('fin+jpn'), [['PP-OCRv6', null]]);
  assert.deepEqual(readers('eng+chi_sim'), readers('eng+chi'));
  assert.deepEqual(readers('srp_latn'), readers('hrv'));
  assert.throws(() => readersFor('eng+ara'), /^Error: no text recognition for ara; DOKTIMOI_OCR_LANGUAGES takes afr, aze, /);
  // The model lacks many of the Vietnamese letters, so reading it would lose them without a word.
  assert.throws(() => readersFor('vie'), /no text recognition for vie/);
  // The setting takes every code that the message offers.
  const saved = process.env.DOKTIMOI_OCR_LANGUAGES;
  try {
    process.env.DOKTIMOI_OCR_LANGUAGES = 'eng+chi_sim+srp_latn';
    assert.equal(extractionConfig().languages, 'eng+chi_sim+srp_latn');
    process.env.DOKTIMOI_OCR_LANGUAGES = 'eng+../fin';
    assert.throws(extractionConfig, /OCR languages must be codes/);
  } finally { if (saved === undefined) delete process.env.DOKTIMOI_OCR_LANGUAGES; else process.env.DOKTIMOI_OCR_LANGUAGES = saved; }
});

test('letters outside the chosen languages need a clearer picture; digits and signs do not', () => {
  const classes = ['', 'a', 'Ä', 'ā', '1', '§', '漢', ' '];
  assert.deepEqual([...letterWeights(classes, 'åäö')].map(weight => Math.round(10 * weight)), [10, 10, 10, 2, 10, 10, 2, 10]);
  assert.equal(letterWeights(classes, null), null);
});

/** The reader's output for one line: each step gives the probabilities of the named classes, the rest goes to "no character". */
function steps(classes, list) {
  const scores = new Float32Array(list.length * classes.length);
  for (const [step, given] of list.entries()) {
    let rest = 1;
    for (const [character, value] of Object.entries(given)) { scores[step * classes.length + classes.indexOf(character)] = value; rest -= value; }
    scores[step * classes.length] = rest;
  }
  return [scores, 0, list.length, classes.length, classes];
}

test('a line is decoded without repeats, with doubled letters, faint spaces and the certainty and place of each word', () => {
  const classes = ['', 'a', 'b', 'ä', 'ā', ' '];
  const line = decode(...steps(classes, [{ a: 1 }, { a: 1 }, {}, { a: 0.9 }, { ' ': 0.12 }, {}, { ' ': 0.12 }, { b: 0.8 }]), null);
  assert.equal(line.text, 'aa b');
  // The letters stand at the steps 0, 3 and 7: about 2.3 steps for each character, half of them beyond the first and last letter.
  assert.deepEqual(line.words.map(({ text, sure, from, to }) => [text, ...[100 * sure, 10 * from, 10 * to].map(Math.round)]), [['aa', 90, -7, 47], ['b', 80, 63, 87]]);
  assert.equal(Math.round(10 * line.said), 27);
  // Letters that stand further apart than the line is high are of two words, also when no space is seen.
  assert.deepEqual([7, 8].map(blank => decode(...steps(classes, [{ a: 1 }, ...Array(blank).fill({}), { b: 1 }]), null).text), ['ab', 'a b']);
  // The letters of a letter-spaced heading are joined to words. Cells that hold a letter stand further apart.
  const spread = (...gaps) => decode(...steps(classes, [{ a: 1 }, ...gaps.flatMap((gap, i) => [...Array(gap - 2).fill({}), { ' ': 1 }, { [i % 2 ? 'a' : 'b']: 1 }])]), null).words.map(({ text }) => text);
  assert.deepEqual(spread(5, 4, 5, 9, 5, 6), ['abab', 'aba']);
  assert.deepEqual([spread(5, 5), spread(9, 10, 9, 9)].map(({ length }) => length), [3, 5]);
  // A nearby Latin letter wins only when the picture is clear.
  const weights = letterWeights(classes, 'ä');
  assert.equal(decode(...steps(classes, [{ ä: 0.3, ā: 0.6 }]), weights).text, 'ä');
  assert.equal(decode(...steps(classes, [{ ä: 0.05, ā: 0.9 }]), weights).text, 'ā');
  assert.deepEqual(decode(...steps(classes, [{}, {}]), weights), { text: '', said: 0, score: 0, words: [] });
  assert.equal(decode(...steps(['', '4', '°', '°C', ' '], [{ 4: 1 }, { ' ': 1 }, { '°': 0.6 }, { '°C': 0.9 }]), null).text, '4 °C');
});

test('where poor print leaves a doubt, the letter of the chosen languages and the comma are read', () => {
  const classes = ['', 'a', 'ä', 'å', 'ã', 'A', '.', ',', '5', ' '], alike = lookAlikes(classes, 'åäö');
  const read = (list, letters = alike) => decode(...steps(classes, list), null, letters);
  assert.equal(read([{ a: 0.7, ä: 0.2, å: 0.1 }]).text, 'ä');
  assert.equal(read([{ ã: 0.7, å: 0.2, ä: 0.1 }]).text, 'å');
  // A clear picture outweighs it, and a letter of the chosen languages is never changed.
  assert.equal(read([{ a: 0.9, ä: 0.05 }, {}, { ã: 0.9, ä: 0.05 }, { ä: 0.6, å: 0.3 }]).text, 'aãä');
  // Only a point that parts one number can be a comma: not one of a date or version, of a file name or after a word.
  const five = { 5: 1 }, faint = { '.': 0.8, ',': 0.1 };
  const number = read([five, faint, five, {}, five, { '.': 1 }]);
  assert.deepEqual([number.text, Math.round(100 * number.words[0].sure)], ['5,55.', 10]);
  assert.deepEqual([[five, { '.': 0.9, ',': 0.05 }, five], [five, faint, five, faint, five], [five, faint, { a: 1 }], [five, faint]].map(list => read(list).text), ['5.5', '5.5.5', '5.a', '5.']);
  // Languages without marked letters keep the plain ones.
  assert.equal(read([{ a: 0.7, ä: 0.2 }], lookAlikes(classes, '')).text, 'a');
  // That text is there stays certain, so the piece is kept; its word is not, so the line asks for an image check.
  const { score, words: [word] } = read([{ a: 0.8, ä: 0.15 }]);
  assert.deepEqual([score, word.sure].map(value => Math.round(100 * value)), [80, 15]);
});

test('text areas become widened rectangles with their angle; specks and faint marks are left out', () => {
  const width = 160, height = 120, map = new Float32Array(width * height);
  const paint = (cx, cy, w, h, angle, value) => {
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const dx = x - cx, dy = y - cy;
      if (Math.abs(dx * Math.cos(angle) + dy * Math.sin(angle)) <= w / 2 && Math.abs(dy * Math.cos(angle) - dx * Math.sin(angle)) <= h / 2) map[y * width + x] = value;
    }
  };
  paint(60, 20, 80, 8, 0, 0.9);
  paint(80, 70, 90, 8, 0.2, 0.9);
  paint(20, 100, 40, 8, 0, 0.3);
  paint(150, 10, 1, 1, 0, 0.9);
  const boxes = textBoxes(map, width, height);
  assert.equal(boxes.length, 2);
  const [level, tilted] = boxes;
  assert.deepEqual([level.cx, level.cy, level.angle].map(Math.round), [60, 20, 0]);
  // 81 x 9 pixels, widened on all sides by area * 1.4 / (width + height).
  assert.deepEqual([level.w, level.h].map(Math.round), [92, 20]);
  assert.ok(Math.abs(tilted.angle - 0.2) < 0.02, String(tilted.angle));
  assert.ok(Math.abs(tilted.cx - 80) < 1 && Math.abs(tilted.cy - 70) < 1);
});

/** A read piece whose text starts at `left` on the line `row`; a character is 10 wide, a line 20 high. */
const piece = (text, left, row, angle = 0) => ({ text, w: text.length * 10, h: 20, cx: left + text.length * 5, cy: 100 + row * 30, angle,
  words: [...text.matchAll(/\S+/g)].map(({ 0: word, index }) => ({ text: word, sure: 1, from: index / text.length, to: (index + word.length) / text.length })) });
const texts = pieces => readingOrder(pieces).map(cellText);

test('labels keep their values and table rows stay whole, whatever the order the pieces were found in', () => {
  assert.deepEqual(texts([piece('8 400 €', 500, 1), piece('Sinetti:', 0, 0), piece('152512-080', 300, 0), piece('Enimmäismäärä', 0, 1)]),
    ['Sinetti: 152512-080', 'Enimmäismäärä 8 400 €']);
  const table = [['Nro', 'Tuote', 'Hinta'], ['1', 'Kahvi', '-252,52'], ['2', 'Tee', '25,5']];
  assert.deepEqual(texts(table.flatMap((row, y) => row.map((cell, x) => piece(cell, x * 200, y))).toReversed()),
    ['Nro | Tuote | Hinta', '1 | Kahvi | -252,52', '2 | Tee | 25,5']);
  // Three pieces after a label are one value, and pieces a word space apart are one cell.
  assert.deepEqual(texts([piece('Weight:', 0, 0), piece('12', 200, 0), piece('kg', 300, 0)]), ['Weight: 12 kg']);
  assert.deepEqual(texts([piece('Do not', 0, 0), piece('send', 65, 0)]), ['Do not send']);
});

test('letters that look alike are read as what the word around them allows', () => {
  const read = list => list.map(text => cellText([{ ...piece(text, 0, 0), words: [] }]));
  // An S with a case ending after a number is a section sign.
  assert.deepEqual(read(['Lain 7 S:n mukaan', '10 a S:ssä', 'Koko S: suuri', '3 b S:n 2 momentti', 'USB 3 S']),
    ['Lain 7 §:n mukaan', '10 a §:ssä', 'Koko S: suuri', '3 b §:n 2 momentti', 'USB 3 S']);
  // An l at the end of a word of capitals is an I, but for chlorine.
  assert.deepEqual(read(['APl:n OpenAPls', 'non-ASCll', 'HCl', 'PCl5', 'Al, Il', "WE'll", 'XMLlist']),
    ['API:n OpenAPIs', 'non-ASCII', 'HCl', 'PCl5', 'Al, Il', "WE'll", 'XMLlist']);
  // A lone I after a unit and a slash is a litre.
  assert.deepEqual(read(['10 mg/I, 5 kWh/I', 'I/O', 'liite/II', 'A/I']), ['10 mg/l, 5 kWh/l', 'I/O', 'liite/II', 'A/I']);
});

test('cells close beside each other stay apart, also when they were found as one piece', () => {
  // Eight units apart, as in a dense table: a letter is 10 wide. Joined, -3 and 787 784 would be one number.
  assert.deepEqual(texts([piece('Huolto', 0, 0), piece('-3', 200, 0), piece('787 784', 236, 0), piece('-87 744', 400, 0)]), ['Huolto | -3 | 787 784 | -87 744']);
  // The words of one piece with two letters between them.
  const joined = piece('45,30  11,55', 0, 0);
  assert.deepEqual(texts([piece('25,5', -200, 0), joined, piece('56,85', 300, 0)]), ['25,5 | 45,30 | 11,55 | 56,85']);
  assert.deepEqual(texts([joined]), ['45,30 | 11,55']);
  // Below a heading over two columns that was found as one piece.
  assert.deepEqual(texts([piece('ALV %', 0, 0), piece('Veroton', 100, 0), piece('Vero Verollinen', 230, 0),
    piece('25', 0, 1), piece('4 530', 120, 1), piece('1 155', 230, 1), piece('5 685', 320, 1)]).at(-1), '25 | 4 530 | 1 155 | 5 685');
});

test('an empty cell of a table keeps its place', () => {
  const rows = [['Yksikkö', 'Budjetti', 'Toteuma', 'Ero'], ['Myynti', '1 250', '1 198', '-52'], ['Koulutus', '80', '', '-80'], ['Edustus', '', '15', '15'], ['Vuokrat', '300', '300', '0']];
  assert.deepEqual(texts(rows.flatMap((row, y) => row.map((cell, x) => cell && piece(cell, x * 200, y)).filter(Boolean))),
    ['Yksikkö | Budjetti | Toteuma | Ero', 'Myynti | 1 250 | 1 198 | -52', 'Koulutus | 80 | | -80', 'Edustus | | 15 | 15', 'Vuokrat | 300 | 300 | 0']);
  // The only total of the last row stands under its column; a label with its value above the table stays one line.
  assert.deepEqual(texts([piece('Päiväys', 0, -1), piece('24.12.2026', 200, -1), ...rows.flatMap((row, y) => row.map((cell, x) => cell && piece(cell, x * 200, y)).filter(Boolean)),
    piece('Yhteensä', 0, 5), piece('-117', 600, 5)]).filter((_, y) => !y || y > 5), ['Päiväys 24.12.2026', 'Yhteensä | | | -117']);
});

test('columns of running text are read one after the other, also on a slightly turned scan', () => {
  const left = ['The deposit is returned', 'within thirty days, when', 'the room has been left', 'clean and the keys are', 'back at the desk.'];
  const right = ['Pets are allowed in the', 'rooms of the first floor', 'only. A fee of 20 euros', 'is charged for each', 'night and animal.'];
  const page = [piece('House rules', 200, -2), ...left.map((text, row) => piece(text, 0, row)), ...right.map((text, row) => piece(text, 400, row)), piece('Page 1', 365, 7)];
  const expected = ['House rules', '', ...left, '', ...right, '', 'Page 1'];
  assert.deepEqual(texts(page), expected);
  const turned = angle => page.map(({ cx, cy, ...rest }) => ({ ...rest, cx: cx * Math.cos(angle) - cy * Math.sin(angle), cy: cx * Math.sin(angle) + cy * Math.cos(angle), angle }));
  assert.deepEqual(texts(turned(0.05)), expected);
  assert.deepEqual(texts([]), []);
  // Short lines, as in a notice. A glossary has short lines too, but its rows belong together.
  const notice = [['Sauna on auki', 'maanantaista per-', 'jantaihin kello', '17–21. Lauantaina', 'sauna lämmitetään', 'jo kello 14.'],
    ['Pyykkitupa vara-', 'taan listasta,', 'joka on oven', 'vieressä. Yksi', 'vuoro kestää kaksi', 'tuntia ja maksaa'],
    ['Pihan talkoot', 'pidetään 9. touko-', 'kuuta. Haravat ja', 'hanskat saa huolto-', 'yhtiöltä. Tarjolla', 'on makkaraa ja']];
  const beside = columns => columns.flatMap((lines, x) => lines.map((text, y) => piece(text, x * 300, y)));
  assert.deepEqual(texts(beside(notice)).filter(Boolean), notice.flat());
  const glossary = [['bucket', 'object', 'access key', 'retention', 'versioning', 'lock mode'], ['folder in the store', 'file with metadata', 'name of an account', 'days to keep it', 'old copies are kept', 'who may delete it']];
  assert.deepEqual(texts(beside(glossary)), glossary[0].map((term, row) => `${term} ${glossary[1][row]}`));
});

test('columns with hardly a gap and lists in columns are read one after the other, a long table with long cells row by row', () => {
  // As in an encyclopedia: every line fills its column, and eight units part the two, less than a letter. The finder took both for one line in every third row.
  const line = (name, y) => (y % 3 ? `and so on, as ${name} goes ${y}` : `The start of ${name}, line ${y}`).padEnd(30, 'x');
  const rows = Array.from({ length: 15 }, (_, y) => [line('one', y), line('two', y)]);
  const found = rows.flatMap(([left, right], y) => y % 3 === 1 ? { ...piece(`${left} ${right}`, 0, y + 1), w: 608, cx: 304 } : [piece(left, 0, y + 1), piece(right, 308, y + 1)]);
  assert.deepEqual(texts([piece('HEADING OF THE PAGE', 200, 0), ...found]).filter(Boolean), ['HEADING OF THE PAGE', ...rows.map(([left]) => left), ...rows.map(([, right]) => right)]);
  // Hardly a line of these references starts in lower case, but the lines that end early end with a full stop.
  const list = name => Array.from({ length: 8 }, (_, y) => [`Author ${y}, A. ${name} Titles of Many`, 'Books That Go On to the Next Line', `${y % 4 ? 'With' : 'and'} an End. Town, 190${y}.`]).flat();
  const [left, right] = [list('Left'), list('Right')], sideBySide = (first, second) => [...first.map((text, y) => piece(text, 0, y)), ...second.map((text, y) => piece(text, 400, y))];
  assert.deepEqual(texts(sideBySide(left, right)).filter(Boolean), [...left, ...right]);
  // The cells of a table are as long, and some start in lower case, but after a full line only by chance.
  const setting = ['Days that a backup is kept', 'port of the web interface', 'Address that sends the messages', 'Largest size of an attachment', 'language of the user interface', 'Number of workers at the same time', 'Folder where the reports are written'];
  const value = ['thirty unless the contract says more', 'Not shown to users', 'Only addresses of the own domain', 'twenty megabytes in the free version', 'Finnish', 'as many as there are processors', 'Must exist before the first start'];
  const table = Array.from({ length: 28 }, (_, y) => [setting[y % 7], value[y * 3 % 7]]);
  assert.deepEqual(texts(sideBySide(...[0, 1].map(side => table.map(row => row[side])))).map(text => text.replace(' | ', ' ')), table.map(row => row.join(' ')));
});

test('the words of stretched lines stay together and in their column, the cells of a narrow table apart', () => {
  // A justified column: every line but the last of a paragraph fills the width, found as single words.
  const stretched = (text, left, row, width = 420) => {
    const words = text.split(' '), space = (width - words.join('').length * 10) / (words.length - 1);
    return words.map((word, k) => piece(word, left + words.slice(0, k).join('').length * 10 + k * space, row));
  };
  const left = ['The deposit is returned within thirty', 'days after the room has been left clean', 'and both keys have been brought back to', 'the desk. A fee is charged for each', 'missing key and for any broken window'];
  const right = ['Pets are allowed in the rooms of the', 'first floor only, on a leash and never', 'alone. The fee of twenty euros covers', 'one animal for one night and is paid', 'at the desk together with the room'];
  const lines = texts([...left.flatMap((text, row) => stretched(text, 0, row)), ...right.flatMap((text, row) => stretched(text, 460, row))]);
  // The first and last lines have rows on one side only: there a word space can be clear in all of them by chance.
  assert.deepEqual(lines.map(line => line.replaceAll(' | ', ' ')), [...left, '', ...right]);
  assert.ok(lines.join('').split(' | ').length < 5, lines.join('\n'));
  const settings = [['name', 'type', 'default'], ['max_connections', 'integer', '100'], ['work_mem', 'text', '4MB'], ['port', 'integer', '5432']];
  assert.deepEqual(texts(settings.flatMap((row, y) => row.map((cell, x) => piece(cell, [0, 180, 280][x], y)))), settings.map(row => row.join(' | ')));
});

/** Stands in for ocr-reader.mjs: answers with the picture's bytes as text, unless they tell it to fail. */
const FAKE_READER = `
process.on('disconnect', () => process.exit());
process.on('message', ({ settings, picture }) => {
  if (settings) { process.send(settings.fail ? { error: settings.fail } : { runtime: 'fake ' + process.pid }); return; }
  const text = Buffer.from(picture).toString();
  if (text === 'crash') { console.error('native failure'); process.exit(3); }
  process.send(text === 'odd' ? { error: 'odd picture' } : { result: { lines: [{ text, bbox: [0, 0, 9, 9], confidence: 97 }], confidence: 98 } });
});`;

test('a crash of the reading process costs one picture, an error stops the file, and closing ends the process', async t => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-reader-'));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  const script = path.join(dir, 'reader with spaces.mjs');
  await fs.writeFile(script, FAKE_READER);
  const saved = process.env.DOKTIMOI_OCR;
  process.env.DOKTIMOI_OCR = 'auto';
  t.after(() => { if (saved === undefined) delete process.env.DOKTIMOI_OCR; else process.env.DOKTIMOI_OCR = saved; });
  const started = [];
  const extraction = createExtraction(undefined, undefined, async languages => {
    const reader = await startReader({ languages }, script);
    started.push(reader);
    return reader;
  });
  const picture = text => extraction.ocr(Buffer.from(text));
  assert.deepEqual(await picture('first'), { text: 'first', confidence: 98, regions: [{ text: 'first', bbox: [0, 0, 9, 9], confidence: 97 }], visual: undefined });
  await assert.rejects(picture('odd'), /^Error: odd picture$/);
  const crashed = await picture('crash');
  assert.equal(crashed.unavailable, 'text recognition stopped (exit 3): native failure; build retries it');
  assert.equal(crashed.confidence, null);
  assert.equal((await picture('second')).text, 'second');
  assert.equal(started.length, 2);
  await extraction.close();
  assert.deepEqual(started.map(reader => reader.running), [false, false]);
  const gone = reader => { try { process.kill(Number(reader.runtime.split(' ')[1]), 0); return false; } catch { return true; } };
  assert.ok(started.every(gone), 'no reading process is left');
  // A process that cannot load its models says why and does not stay either.
  await assert.rejects(startReader({ fail: 'no runtime here' }, script), /^Error: no runtime here$/);
  await assert.rejects(startReader({}, path.join(dir, 'missing.mjs')), /^Error: text recognition stopped \(exit 1\)/);
});

test('the recognition runtime is told not to report its use to Microsoft', async t => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-reports-'));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  const saved = process.env.ORT_DISABLE_TELEMETRY;
  delete process.env.ORT_DISABLE_TELEMETRY;
  t.after(() => { if (saved !== undefined) process.env.ORT_DISABLE_TELEMETRY = saved; });
  const script = path.join(dir, 'reader.mjs');
  await fs.writeFile(script, `process.on('disconnect', () => process.exit());
    process.on('message', () => process.send({ runtime: process.env.ORT_DISABLE_TELEMETRY }));`);
  const reader = await startReader({}, script);
  assert.equal(reader.runtime, '1');
  await reader.close();
});

test('a native runtime that crashes while it loads is replaced by the WebAssembly one', async t => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-crash-'));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  const script = path.join(dir, 'reader.mjs');
  await fs.writeFile(script, `process.on('disconnect', () => process.exit());
    process.on('message', ({ settings }) => { if (settings.runtime !== 'wasm') { console.error('illegal instruction'); process.exit(4); }
      process.send(settings.none ? { error: 'run doktimoi install again' } : { runtime: 'wasm' }); });`);
  const reader = await startReader({}, script);
  assert.equal(reader.runtime, 'wasm');
  await reader.close();
  // Without it both reasons are given: the second says what to do. A runtime that was asked for is not replaced.
  await assert.rejects(startReader({ none: true }, script), /^Error: text recognition stopped \(exit 4\): illegal instruction; run doktimoi install again$/);
  await assert.rejects(startReader({ runtime: 'native' }, script), /\(exit 4\)/);
});

/** A white picture with something drawn on it, as PNG. */
async function drawn(width, height, draw = () => {}) {
  const { createCanvas } = await import('../plugin/skills/doktimoi/node_modules/@napi-rs/canvas/index.js');
  const canvas = createCanvas(width, height), context = canvas.getContext('2d');
  context.fillStyle = 'white'; context.fillRect(0, 0, width, height); context.fillStyle = 'black';
  draw(context);
  return canvas.toBuffer('image/png');
}

/** A page as a program would print it: a heading, a form, a paragraph sign, a table and a signed amount. */
const printedPage = () => drawn(1000, 560, context => {
  context.font = '30px sans-serif';
  const rows = [['Vastaanottokuitti'], ['Sinetti: 152512-080'], ['Enimmäismäärä', null, '8 400 €'], ['Älä hyväksy omaa pyyntöäsi (10 §).'],
    ['Tuote', 'Määrä', 'Hinta'], ['Kahvi', '12', '-252,52'], ['Öljy', '7', '25,5']];
  for (const [y, row] of rows.entries()) for (const [x, text] of row.entries()) if (text) context.fillText(text, 40 + x * 320, 60 + y * 72);
});

for (const runtime of ['native', 'wasm']) {
  test(`a printed page is read whole with the ${runtime} runtime`, { skip, timeout: 180000 }, async t => {
    const saved = process.env.DOKTIMOI_OCR_RUNTIME;
    process.env.DOKTIMOI_OCR_RUNTIME = runtime;
    t.after(() => { if (saved === undefined) delete process.env.DOKTIMOI_OCR_RUNTIME; else process.env.DOKTIMOI_OCR_RUNTIME = saved; });
    const reader = await startRecognition('eng+fin');
    try {
      assert.equal(reader.runtime, runtime);
      const { lines, confidence } = await reader.read(await printedPage());
      assert.deepEqual(lines.map(line => line.text).filter(Boolean), ['Vastaanottokuitti', 'Sinetti: 152512-080', 'Enimmäismäärä 8 400 €', 'Älä hyväksy omaa pyyntöäsi (10 §).',
        'Tuote | Määrä | Hinta', 'Kahvi | 12 | -252,52', 'Öljy | 7 | 25,5']);
      assert.ok(confidence > 95 && confidence <= 100, String(confidence));
      const [left, top, right, bottom] = lines.find(line => line.text.startsWith('Enimmäismäärä')).bbox;
      assert.ok(left > 20 && left < 45 && right > 700 && right < 850 && top > 160 && bottom < 230, [left, top, right, bottom].join(' '));
      // A picture without text is a result, not an error.
      for (const [width, height] of [[1, 1], [2000, 3], [300, 200]]) assert.deepEqual(await reader.read(await drawn(width, height)), { confidence: 0, lines: [] });
    } finally { await reader.close(); }
  });
}

test('reading leaves no usage report of the native runtime behind', { skip, timeout: 180000 }, async t => {
  // It keeps them here until they are sent, and writes none on a build machine, which it knows by these variables.
  const reports = () => Promise.all([process.env.XDG_CACHE_HOME || path.join(os.homedir(), '.cache'), path.join(os.homedir(), 'Library', 'Application Support'), path.join(os.homedir(), 'AppData', 'Local')]
    .map(folder => fs.stat(path.join(folder, 'Microsoft', 'DeveloperTools', '.onnxruntime', 'onnxruntime.db')).then(({ mtimeMs }) => mtimeMs, () => 'none')));
  const saved = Object.entries(process.env).filter(([name]) => ['ORT_DISABLE_TELEMETRY', 'DOKTIMOI_OCR_RUNTIME', 'CI', 'GITHUB_ACTIONS', 'TF_BUILD'].includes(name));
  for (const [name] of saved) delete process.env[name];
  process.env.DOKTIMOI_OCR_RUNTIME = 'native';
  t.after(() => { delete process.env.DOKTIMOI_OCR_RUNTIME; for (const [name, value] of saved) process.env[name] = value; });
  const before = await reports();
  const reader = await startRecognition('eng+fin');
  try { assert.equal((await reader.read(await printedPage())).lines[0].text, 'Vastaanottokuitti'); } finally { await reader.close(); }
  assert.deepEqual(await reports(), before);
});

test('single digits close above each other and the large letters of a photographed sign are read whole', { skip, timeout: 180000 }, async () => {
  const reader = await startRecognition('eng+fin');
  const read = async picture => (await reader.read(await picture)).lines.map(({ text }) => text).filter(Boolean);
  try {
    const rows = [['Kahvi', '2', '5', '7,95'], ['Tee', '1', '4', '4,20'], ['Mehu', '7', '3', '2,15'], ['Sokeri', '9', '1', '1,49'], ['Riisi', '3', '8', '2,99'], ['Suola', '4', '6', '0,89']];
    assert.deepEqual(await read(drawn(1000, 270, context => {
      context.font = '25px sans-serif';
      for (const [y, row] of rows.entries()) for (const [x, cell] of row.entries()) context.fillText(cell, x ? 100 + 250 * x - context.measureText(cell).width : 60, 60 + y * 29);
    })), rows.map(row => row.join(' | ')));
    assert.deepEqual(await read(drawn(4032, 3024, context => {
      context.font = 'bold 650px sans-serif'; context.fillText('400 V', 700, 1500);
      context.font = 'bold 260px sans-serif'; context.fillText('Hengenvaara', 700, 2150);
    })), ['400 V', 'Hengenvaara']);
  } finally { await reader.close(); }
});
