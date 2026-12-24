import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createExtraction } from '../plugin/skills/doktimoi/scripts/extraction.mjs';
import { readersFor, startReader, startRecognition } from '../plugin/skills/doktimoi/scripts/ocr.mjs';
import { cellText, decode, letterWeights, readingOrder, textBoxes } from '../plugin/skills/doktimoi/scripts/ocr-reader.mjs';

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

test('a line is decoded without repeats, with doubled letters, faint spaces and the certainty of each word', () => {
  const classes = ['', 'a', 'b', 'ä', 'ā', ' '];
  const line = decode(...steps(classes, [{ a: 1 }, { a: 1 }, {}, { a: 0.9 }, { ' ': 0.12 }, {}, { ' ': 0.12 }, { b: 0.8 }]), null);
  assert.equal(line.text, 'aa b');
  assert.deepEqual(line.words.map(word => Math.round(100 * word)), [90, 80]);
  assert.equal(Math.round(10 * line.said), 27);
  // A nearby Latin letter wins only when the picture is clear.
  const weights = letterWeights(classes, 'ä');
  assert.equal(decode(...steps(classes, [{ ä: 0.3, ā: 0.6 }]), weights).text, 'ä');
  assert.equal(decode(...steps(classes, [{ ä: 0.05, ā: 0.9 }]), weights).text, 'ā');
  assert.deepEqual(decode(...steps(classes, [{}, {}]), weights), { text: '', said: 0, score: 0, words: [] });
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
const piece = (text, left, row, angle = 0) => ({ text, w: text.length * 10, h: 20, cx: left + text.length * 5, cy: 100 + row * 30, angle });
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

test('columns of running text are read one after the other, also on a slightly turned scan', () => {
  const left = ['The deposit is returned', 'within thirty days, when', 'the room has been left', 'clean and the keys are', 'back at the desk.'];
  const right = ['Pets are allowed in the', 'rooms of the first floor', 'only. A fee of 20 euros', 'is charged for each', 'night and animal.'];
  const page = [piece('House rules', 200, -2), ...left.map((text, row) => piece(text, 0, row)), ...right.map((text, row) => piece(text, 400, row)), piece('Page 1', 365, 7)];
  const expected = ['House rules', '', ...left, '', ...right, '', 'Page 1'];
  assert.deepEqual(texts(page), expected);
  const turned = angle => page.map(({ cx, cy, ...rest }) => ({ ...rest, cx: cx * Math.cos(angle) - cy * Math.sin(angle), cy: cx * Math.sin(angle) + cy * Math.cos(angle), angle }));
  assert.deepEqual(texts(turned(0.05)), expected);
  assert.deepEqual(texts([]), []);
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
  // A few word spaces stand above each other by chance and keep a separator.
  assert.deepEqual(lines.map(line => line.replaceAll(' | ', ' ')), [...left, '', ...right]);
  assert.ok(lines.join('').split(' | ').length < 20, lines.join('\n'));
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

/** A page as a program would print it: a heading, a form, a paragraph sign, a table and a signed amount. */
async function printedPage() {
  const { createCanvas } = await import('../plugin/skills/doktimoi/node_modules/@napi-rs/canvas/index.js');
  const canvas = createCanvas(1000, 560), context = canvas.getContext('2d');
  context.fillStyle = 'white'; context.fillRect(0, 0, 1000, 560);
  context.fillStyle = 'black'; context.font = '30px sans-serif';
  const rows = [['Vastaanottokuitti'], ['Sinetti: 152512-080'], ['Enimmäismäärä', null, '8 400 €'], ['Älä hyväksy omaa pyyntöäsi (10 §).'],
    ['Tuote', 'Määrä', 'Hinta'], ['Kahvi', '12', '-252,52'], ['Öljy', '7', '25,5']];
  for (const [y, row] of rows.entries()) for (const [x, text] of row.entries()) if (text) context.fillText(text, 40 + x * 320, 60 + y * 72);
  return canvas.toBuffer('image/png');
}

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
      const { createCanvas } = await import('../plugin/skills/doktimoi/node_modules/@napi-rs/canvas/index.js');
      for (const [width, height] of [[1, 1], [2000, 3], [300, 200]]) {
        assert.deepEqual(await reader.read(createCanvas(width, height).toBuffer('image/png')), { confidence: 0, lines: [] });
      }
    } finally { await reader.close(); }
  });
}
