/**
 * Reads the text of a picture with PaddleOCR's open models: a finder marks the text lines, a reader
 * turns each into characters. ocr.mjs runs this file as a process of its own, because recognition needs
 * about 0.7 GB for a page and up to 1.3 GB for the largest pictures, and native code that crashes must
 * cost one picture, not the build or the search server.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { packageHome, registerPackageResolution, requirePackage, resolvePackage } from './dependencies.mjs';

// The models' own settings, from the configuration files published with them.
const TEXT_PIXEL = 0.2, TEXT_BOX = 0.4, WIDEN = 1.4, LINE_HEIGHT = 48, LONGEST_LINE = 3200;
/** Pixels the finder gets at most: more would need over a gigabyte of memory. Lines are read from the picture in full size. */
const MOST_PIXELS = 7_000_000;
/** Height in the finder's copy from which it takes letters apart or does not see them; it finds them in a copy a quarter as large. */
const LARGE = 150;
/** Pieces read with less certainty than this are specks and drawings, not text. */
const READABLE = 0.5;
/** Signs that are one character for the models but not for anyone who searches. */
const SPELLED = { '\u2103': '°C', '\u2109': '°F', '\u212B': 'Å' };
/** The share of a found line's height that is read: the reader was trained on lines cut closer than the finder marks them. */
const CLOSE_CUT = 0.92;
/** Lines read at a time. More need memory, not less time. */
const BATCH = 4;
/**
 * How much less likely a letter is that none of the chosen languages uses. A clear picture outweighs
 * it (Dvořák), a poor one does not turn ä into ā.
 */
const FOREIGN_LETTER = 0.2;
/**
 * Poor print hides the dots of an ä and the tail of a comma, and the reader then prefers a, ã or a point. The
 * character of the chosen languages is read when it is at least this likely against the one that resembles it.
 */
const LOOK_ALIKE = 0.1;
/** Widest space between two words of a cell, in letters. A wider one parts two cells, or its line is stretched. */
const WORD_SPACE = 1.5;
/** How much a sign of a space counts where the reader sees no character: it is unsure of the wide ones in justified text. */
const SPACE = 10;
/** From this many steps on, two letters are not of one word: one and a half times the height of the line. */
const APART = 9;
/**
 * Signs that look alike in many typefaces, and the surroundings that tell which one it is: the section sign of "7 §:n",
 * the I of API (HCl and KCl do end in an l) and the litre of mg/l.
 */
const SURROUNDED = [
  [/(?<=\d(?: [a-z])? )S(?=:\p{Ll})/gu, '§'],
  [/(?<!\p{Lu})(?![HK]Cl(?!\p{L}))\p{Lu}{2,}l+(?=s?(?![\p{L}\d]))/gu, word => word.replaceAll('l', 'I')],
  [/(?<=\p{Ll}\/)I(?!\p{L})/gu, 'l'],
];

const skillDir = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

/**
 * Loads the recognition runtime: the native one, or its WebAssembly build where that does not load
 * (Intel Macs, musl Linux, Windows without the Visual C++ runtime) or DOKTIMOI_OCR_RUNTIME asks for it.
 */
async function loadRuntime(wanted, threads) {
  const reasons = [];
  if (wanted !== 'wasm') {
    try { return { name: 'native', ort: requirePackage(skillDir, 'onnxruntime-node') }; } catch (error) { reasons.push(error); }
  }
  if (wanted !== 'native') {
    try {
      const ort = await import(pathToFileURL(resolvePackage(skillDir, 'onnxruntime-web')).href);
      ort.env.wasm.numThreads = threads;
      return { name: 'wasm', ort };
    } catch (error) { reasons.push(error); }
  }
  throw new Error(`text recognition does not load here (${reasons.map(error => error.message.split('\n')[0]).join('; ')}); delete ${packageHome(skillDir)} and run doktimoi install again`);
}

/**
 * Loads the models and returns `read`, which gives the text lines of one picture and how sure they are, from 0 to 100.
 * @param {{ finder: string, readers: { model: string, characters: string, letters: string | null }[], threads: number, runtime?: string }} settings
 *   Files of the models; `characters` is the .yml that lists a reader's characters, `letters` the letters beyond a-z
 *   to expect, or null when any is as likely.
 */
export async function createReader({ finder, readers, threads, runtime: wanted }) {
  const { loadImage, createCanvas } = await import('@napi-rs/canvas');
  const { parse } = await import('yaml');
  const { name, ort } = await loadRuntime(wanted, threads);
  // Without its memory arena and patterns the runtime needs less than half the memory at the same speed.
  const options = { intraOpNumThreads: threads, graphOptimizationLevel: 'all', enableCpuMemArena: false, enableMemPattern: false, logSeverityLevel: 3 };
  const session = async file => ort.InferenceSession.create(new Uint8Array(await fs.readFile(file)), options);
  const find = await session(finder);
  const recognizers = [];
  for (const { model, characters, letters } of readers) {
    // Class 0 is "no character", the last one the space. The failsafe schema keeps `0` and `~` as text.
    const known = parse(await fs.readFile(characters, 'utf8'), { schema: 'failsafe' }).PostProcess.character_dict;
    const classes = ['', ...known.map(character => SPELLED[character] ?? character), ' '];
    recognizers.push({ session: await session(model), classes, weights: letterWeights(classes, letters), alike: lookAlikes(classes, letters ?? '') });
  }

  /** The text lines of a picture as rectangles: centre, size and angle. Those of large letters may lie over parts of them. */
  async function boxesIn(image) {
    const shrink = Math.min(1, Math.sqrt(MOST_PIXELS / (image.width * image.height)));
    const large = (await boxesAt(image, shrink / 4)).filter(({ w, h }) => Math.min(w, h) * shrink > LARGE);
    return [...await boxesAt(image, shrink), ...large.map(box => ({ ...box, large: true }))];
  }

  /** The text areas that the finder sees in a copy of the picture. */
  async function boxesAt(image, shrink) {
    const [width, height] = [image.width, image.height].map(side => Math.max(32, Math.round(side * shrink / 32) * 32));
    const pixels = drawn(createCanvas, width, height, context => context.drawImage(image, 0, 0, width, height));
    const size = width * height, input = new Float32Array(3 * size);
    for (let i = 0, p = 0; i < size; i++, p += 4) {
      input[i] = (pixels[p + 2] / 255 - 0.485) / 0.229;
      input[size + i] = (pixels[p + 1] / 255 - 0.456) / 0.224;
      input[2 * size + i] = (pixels[p] / 255 - 0.406) / 0.225;
    }
    const { [find.outputNames[0]]: map } = await find.run({ [find.inputNames[0]]: new ort.Tensor('float32', input, [1, 3, height, width]) });
    const [sx, sy] = [image.width / width, image.height / height];
    return textBoxes(map.data, width, height).map(box => ({ ...box, cx: box.cx * sx, cy: box.cy * sy, w: box.w * sx, h: box.h * sy }));
  }

  /** Reads each rectangle, cut out level. With several readers the one that says most counts: a letter it does not know is left out. */
  async function readBoxes(image, boxes) {
    const pieces = boxes.map(box => ({ ...box, text: '', score: 0, said: 0 }));
    const wide = ({ w, h }) => w / (h * CLOSE_CUT);
    const order = pieces.map((_, index) => index).sort((a, b) => wide(pieces[a]) - wide(pieces[b]));
    for (let start = 0; start < order.length; start += BATCH) {
      const group = order.slice(start, start + BATCH).map(index => pieces[index]);
      const widths = group.map(box => Math.max(16, Math.min(LONGEST_LINE, Math.ceil(LINE_HEIGHT * wide(box)))));
      const width = Math.ceil(Math.max(LINE_HEIGHT, ...widths) / 8) * 8, size = LINE_HEIGHT * width;
      const input = new Float32Array(group.length * 3 * size);
      for (const [n, { cx, cy, w, h, angle }] of group.entries()) {
        const pixels = drawn(createCanvas, widths[n], LINE_HEIGHT, context => {
          context.scale(widths[n] / w, LINE_HEIGHT / (h * CLOSE_CUT));
          context.translate(w / 2, h * CLOSE_CUT / 2); context.rotate(-angle); context.translate(-cx, -cy);
          context.drawImage(image, 0, 0);
        });
        for (let y = 0, p = 0; y < LINE_HEIGHT; y++) for (let x = 0; x < widths[n]; x++, p += 4) {
          const at = n * 3 * size + y * width + x;
          input[at] = pixels[p + 2] / 127.5 - 1; input[at + size] = pixels[p + 1] / 127.5 - 1; input[at + 2 * size] = pixels[p] / 127.5 - 1;
        }
      }
      for (const { session, classes, weights, alike } of recognizers) {
        const { [session.outputNames[0]]: result } = await session.run({ [session.inputNames[0]]: new ort.Tensor('float32', input, [group.length, 3, LINE_HEIGHT, width]) });
        const [, steps, count] = result.dims;
        if (count !== classes.length) throw new Error('the reader and its list of characters do not match');
        for (const [n, piece] of group.entries()) {
          const reading = decode(result.data, n * steps * count, steps, count, classes, weights, alike);
          const share = step => step * 8 / widths[n];
          if (reading.said > piece.said) Object.assign(piece, reading, { words: reading.words.map(word => ({ ...word, from: share(word.from), to: share(word.to) })) });
        }
      }
    }
    return pieces;
  }

  /** How surely the longest lines read, as they are or upside down. */
  async function certainty(image, boxes, turn) {
    const longest = boxes.toSorted((a, b) => b.w - a.w).slice(0, 6).map(box => ({ ...box, angle: box.angle + turn }));
    return mean(await readBoxes(image, longest));
  }

  async function read(picture) {
    let image = await loadImage(picture), quarters = 0;
    const { width, height } = image;
    const turnBy = count => { quarters += count; image = turned(createCanvas, image, count); };
    let boxes = await boxesIn(image);
    // A page on its side has more upright than level text. Which way it lies, only reading it tells.
    const length = (list, upright) => list.reduce((sum, { w, h }) => sum + (upright ? h > 1.5 * w && h : w > 1.5 * h && w), 0);
    if (length(boxes, true) > length(boxes, false)) {
      turnBy(1);
      boxes = await boxesIn(image);
      if (await certainty(image, boxes, Math.PI) > await certainty(image, boxes, 0)) { turnBy(2); boxes = await boxesIn(image); }
    }
    let pieces = await readBoxes(image, boxes);
    if (!quarters && boxes.length && mean(pieces) < 0.8 && await certainty(image, boxes, Math.PI) > await certainty(image, boxes, 0) + 0.1) {
      turnBy(2);
      boxes = await boxesIn(image);
      pieces = await readBoxes(image, boxes);
    }
    // An area of the small copy holds large letters, or lines of small ones melted together, which read as nothing. The large
    // copy often shows a part of the letters ("400" of "400 V"): the surer reading counts. Other text inside the area stays.
    for (const whole of pieces.filter(({ large }) => large)) {
      const inside = pieces.filter(piece => !piece.large && offset(whole, piece).every((distance, i) => distance < [whole.w, whole.h][i] / 2));
      const parts = inside.filter(piece => piece.h > whole.h / 3 && offset(whole, piece)[1] < whole.h / 4);
      const dropped = whole.score < (parts.length ? mean(parts) - 0.02 : mean(inside) - 0.1) ? [whole]
        : inside.filter(piece => parts.includes(piece) || piece.score < whole.score - 0.1);
      pieces = pieces.filter(piece => !dropped.includes(piece));
    }
    // A tall area is upright text on a level page (a margin note, a table's turned headings), or short cells close above
    // each other, such as single digits. The lines beside it tell where to cut those. The way that reads best counts.
    const usual = median(pieces.filter(({ w, h }) => w > h).map(({ h }) => h)) || Infinity, slope = Math.tan(skewOf(pieces)), level = [], upright = [];
    for (const piece of pieces) {
      const { w, h, cx, cy, angle } = piece, rows = [], ways = [[piece]];
      if (h > 1.5 * usual) {
        const beside = pieces.filter(other => other.w > other.h && other.h < 1.5 * usual).map(other => other.cy + (cx - other.cx) * slope);
        for (const y of beside.sort((a, b) => a - b)) if (Math.abs(y - cy) < h / 2 && !(y - rows.at(-1) < usual / 2)) rows.push(y);
        if (rows.length > 1) ways.push(await readBoxes(image, rows.map(y => ({ ...piece, cx: cx - (y - cy) * slope, cy: y, h: usual }))));
      }
      const turned = h > 1.5 * w && h > 2 * usual ? await readBoxes(image, [1, -1].map(turn => ({ ...piece, w: h, h: w, angle: angle + turn * Math.PI / 2 }))) : [];
      const best = [...ways, ...turned.map(one => [one])].reduce((best, way) => worth(way) > worth(best) ? way : best);
      (turned.includes(best[0]) ? upright : level).push(...best.filter(({ score, text }) => score >= READABLE && text.trim()));
    }
    const lines = [...readingOrder(level), ...upright.flatMap(piece => [[], [piece]])];
    // A page is as sure as its words on average, a line as sure as its worst word.
    const sure = cells => cells.flatMap(piece => piece.words.map(word => word.sure)), all = sure(lines.flat());
    return { confidence: all.length ? 100 * all.reduce((sum, word) => sum + word, 0) / all.length : 0, lines: lines.map(cells => ({
      text: cellText(cells), ...(cells.length && { bbox: around(cells, quarters % 4, width, height), confidence: Math.round(100 * Math.min(...sure(cells))) }) })) };
  }
  return { runtime: name, read };
}

/** Draws on a white canvas and returns its pixels as RGBA bytes. */
function drawn(createCanvas, width, height, draw) {
  const context = createCanvas(width, height).getContext('2d');
  context.fillStyle = 'white'; context.fillRect(0, 0, width, height);
  context.imageSmoothingQuality = 'high';
  draw(context);
  return context.getImageData(0, 0, width, height).data;
}

/** The picture turned clockwise by quarter turns. */
function turned(createCanvas, image, quarters) {
  const [width, height] = quarters % 2 ? [image.height, image.width] : [image.width, image.height];
  const canvas = createCanvas(width, height), context = canvas.getContext('2d');
  context.translate(width / 2, height / 2); context.rotate(quarters * Math.PI / 2);
  context.drawImage(image, -image.width / 2, -image.height / 2);
  return canvas;
}

/** Certainty of the pieces, each counted by its length. */
const mean = pieces => pieces.reduce((sum, { text, score }) => sum + score * text.length, 0) / (pieces.reduce((sum, { text }) => sum + text.length, 0) || 1);
/** How far the middle of a piece is from the middle of a box, along the box and across it. */
const offset = ({ cx, cy, angle }, piece) => [[Math.cos(angle), Math.sin(angle)], [-Math.sin(angle), Math.cos(angle)]]
  .map(([x, y]) => Math.abs((piece.cx - cx) * x + (piece.cy - cy) * y));
/** How much of a text was read, and how surely: the measure between several readings of one place. */
const worth = pieces => mean(pieces) * pieces.reduce((sum, { said }) => sum + said, 0);
const median = values => values.toSorted((a, b) => a - b)[values.length >> 1];
/** The angle of a page's lines: that of its longest third, because short pieces have uncertain angles. */
const skewOf = pieces => median(pieces.toSorted((a, b) => b.w - a.w).slice(0, Math.ceil(pieces.length / 3)).map(({ angle }) => angle));

/** 1 for each character the chosen languages use, less for letters they do not; null when any letter is as likely. */
export function letterWeights(classes, letters) {
  if (letters === null) return null;
  const known = new Set([...letters, ...letters.toUpperCase(), ...'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ']);
  return Float32Array.from(classes, character => /^\p{L}/u.test(character) && !known.has(character) ? FOREIGN_LETTER : 1);
}

/** For each character, the letters of the chosen languages that it may be a misread form of: ä and å for a and ã. */
export function lookAlikes(classes, letters) {
  const plain = character => character.normalize('NFD')[0];
  const own = [...letters, ...letters.toUpperCase()].filter(letter => plain(letter) !== letter);
  return classes.map(character => own.includes(character) ? []
    : own.filter(letter => plain(letter) === plain(character)).map(letter => classes.indexOf(letter)).filter(index => index > 0));
}

/** Joins letter-spaced words, as in a heading (S O P I M U S): most words of the line are single letters, and the spaces between words are wider. */
function unspaced(words) {
  const letters = words.filter(({ text }) => /^[\p{Lu}\p{Ll}]$/u.test(text)).length;
  const spaces = words.slice(1).map((word, i) => word.from - words[i].to), usual = median(spaces);
  if (letters < 4 || letters < words.length / 2 || usual >= APART) return words;
  return words.reduce((joined, word, i) => {
    const before = joined.at(-1);
    if (before && spaces[i - 1] < 1.4 * usual && /^[\p{Lu}\p{Ll}]+ [\p{Lu}\p{Ll}]+$/u.test(`${before.text} ${word.text}`)) {
      Object.assign(before, { text: before.text + word.text, to: word.to, sure: Math.min(before.sure, word.sure) });
    } else joined.push(word);
    return joined;
  }, []);
}

/**
 * The text in the reader's output for one line: the likeliest character at each step, with repeats and
 * "no character" (class 0) left out. `said` adds up the certainty of its letters, `score` is their mean. Each of
 * `words` has the steps it reaches over and its certainty: that of its least sure letter, the best sign of a misread one.
 * @param {Float32Array} scores a probability for every class at every step, from offset `from`; the last class is the space
 */
export function decode(scores, from, steps, count, classes, weights, alike) {
  let said = 0, letters = 0, last = 0, word, words = [];
  const [point, comma] = ['.', ','].map(sign => classes.indexOf(sign));
  for (let step = 0, base = from; step < steps; step++, base += count) {
    let best = 0, value = scores[base];
    // The probabilities of a step add up to 1, so nothing beats more than a half.
    if (value <= 0.5) for (let c = 1; c < count; c++) {
      const weighted = weights ? scores[base + c] * weights[c] : scores[base + c];
      if (weighted > value) { value = weighted; best = c; if (value > 0.5) break; }
    }
    if (!best && scores[base + count - 1] * SPACE > value) best = count - 1;
    // The text stays as surely seen as before; only the word is less sure.
    const seen = scores[base + best], own = alike?.[best].reduce((a, b) => scores[base + b] > scores[base + a] ? b : a, alike[best][0]);
    if (own && scores[base + own] > seen * LOOK_ALIKE) best = own;
    if (best === count - 1) word = undefined;
    else if (best && best !== last) {
      // The reader can miss a wide space altogether.
      if (!word || step - word.to >= APART) words.push(word = { text: '', sure: 1, from: step });
      word.text += classes[best]; word.to = step; word.sure = Math.min(word.sure, scores[base + best]);
      if (best === point) word.point ??= base;
      said += seen; letters++;
    }
    last = best;
  }
  for (const word of words) {
    // The degree sign can be seen once more before the sign that holds it.
    word.text = word.text.replace('°°', '°');
    // A decimal comma. Dates, versions, addresses and file names have more points, or letters beside them.
    if (/^[^.,]*\d\.\d[^.,]*[.,]?$/.test(word.text) && scores[word.point + comma] > scores[word.point + point] * LOOK_ALIKE) {
      word.text = word.text.replace('.', ',');
      word.sure = Math.min(word.sure, scores[word.point + comma]);
    }
  }
  words = unspaced(words);
  const text = words.map(word => word.text).join(' ');
  // A letter is seen at one step, about its middle: a word reaches half a letter further on both sides.
  const half = text.length > 1 ? (words.at(-1).to - words[0].from) / (text.length - 1) / 2 : 1;
  for (const word of words) { word.from += 0.5 - half; word.to += 0.5 + half; }
  return { text, said, score: letters ? said / letters : 0, words };
}

/**
 * Text areas in the finder's map of text probabilities: each connected area's smallest rectangle,
 * widened by the ratio the model was trained with.
 */
export function textBoxes(map, width, height) {
  const seen = new Uint8Array(width * height), stack = new Int32Array(width * height), boxes = [];
  for (let start = 0; start < seen.length; start++) {
    if (seen[start] || map[start] <= TEXT_PIXEL) continue;
    const edge = [];
    let top = 0, size = 0;
    stack[top++] = start; seen[start] = 1;
    while (top) {
      const at = stack[--top], x = at % width, y = (at - x) / width;
      let border = false;
      size++;
      for (let ny = y - 1; ny <= y + 1; ny++) for (let nx = x - 1; nx <= x + 1; nx++) {
        const next = ny * width + nx;
        if (nx < 0 || ny < 0 || nx >= width || ny >= height || map[next] <= TEXT_PIXEL) border = true;
        else if (!seen[next]) { seen[next] = 1; stack[top++] = next; }
      }
      if (border) edge.push([x, y]);
    }
    if (size < 9) continue;
    const box = smallestRectangle(edge);
    if (Math.min(box.w, box.h) < 3 || meanInside(map, width, height, box) < TEXT_BOX) continue;
    const widen = box.w * box.h * WIDEN / (box.w + box.h);
    boxes.push({ ...box, w: box.w + widen, h: box.h + widen });
  }
  return boxes;
}

/** The smallest rectangle around the points, with its angle within an eighth of a turn from level. */
function smallestRectangle(points) {
  const hull = convexHull(points);
  let best = { area: Infinity };
  for (const [i, [ax, ay]] of hull.entries()) {
    const [bx, by] = hull[(i + 1) % hull.length], side = Math.hypot(bx - ax, by - ay);
    if (!side) continue;
    const ux = (bx - ax) / side, uy = (by - ay) / side;
    const along = hull.map(([x, y]) => x * ux + y * uy), across = hull.map(([x, y]) => y * ux - x * uy);
    const [u0, u1, v0, v1] = [Math.min(...along), Math.max(...along), Math.min(...across), Math.max(...across)];
    const w = u1 - u0 + 1, h = v1 - v0 + 1, u = (u0 + u1) / 2, v = (v0 + v1) / 2;
    if (w * h < best.area) best = { area: w * h, cx: u * ux - v * uy, cy: u * uy + v * ux, w, h, angle: Math.atan2(uy, ux) };
  }
  let { cx, cy, w, h, angle } = best;
  while (angle > Math.PI / 4) { angle -= Math.PI / 2; [w, h] = [h, w]; }
  while (angle <= -Math.PI / 4) { angle += Math.PI / 2; [w, h] = [h, w]; }
  return { cx, cy, w, h, angle };
}

/** The corners of the smallest convex shape around the points (Andrew's monotone chain). */
function convexHull(points) {
  const sorted = points.toSorted((a, b) => a[0] - b[0] || a[1] - b[1]);
  const turn = ([ox, oy], [ax, ay], [bx, by]) => (ax - ox) * (by - oy) - (ay - oy) * (bx - ox);
  const half = list => {
    const chain = [];
    for (const point of list) {
      while (chain.length > 1 && turn(chain.at(-2), chain.at(-1), point) <= 0) chain.pop();
      chain.push(point);
    }
    return chain.slice(0, -1);
  };
  return [...half(sorted), ...half(sorted.toReversed())];
}

/** Mean of the map inside a rectangle. */
function meanInside(map, width, height, { cx, cy, w, h, angle }) {
  const ux = Math.cos(angle), uy = Math.sin(angle);
  const rx = (Math.abs(ux) * w + Math.abs(uy) * h) / 2, ry = (Math.abs(uy) * w + Math.abs(ux) * h) / 2;
  let sum = 0, count = 0;
  for (let y = Math.max(0, Math.floor(cy - ry)); y <= Math.min(height - 1, Math.ceil(cy + ry)); y++) {
    for (let x = Math.max(0, Math.floor(cx - rx)); x <= Math.min(width - 1, Math.ceil(cx + rx)); x++) {
      const dx = x - cx, dy = y - cy;
      if (Math.abs(dx * ux + dy * uy) > w / 2 || Math.abs(dy * ux - dx * uy) > h / 2) continue;
      sum += map[y * width + x]; count++;
    }
  }
  return count ? sum / count : 0;
}

/**
 * Puts read pieces into reading order: a list of lines, each a list of cells from left to right, with an
 * empty line between paragraphs. Pieces at the same height make one line, so a label keeps its value and
 * a table row stays whole. Only where both sides of a free strip are running text does the left column
 * come before the right one.
 * @param {{ cx: number, cy: number, w: number, h: number, angle: number, text: string, words: { text: string, from: number, to: number }[] }[]} pieces
 *   `from` and `to` say where on the piece a word is, as shares of its width.
 */
export function readingOrder(pieces) {
  if (!pieces.length) return [];
  // Heights are compared along the page's own lines, or a slightly turned scan would mix its rows.
  const skew = skewOf(pieces), [cos, sin] = [Math.cos(skew), Math.sin(skew)];
  const level = pieces.map(piece => {
    const left = piece.cx * cos + piece.cy * sin - piece.w / 2;
    return { ...piece, y: piece.cy * cos - piece.cx * sin, left, right: left + piece.w,
      words: piece.words.map((word, i) => ({ ...word, first: !i, left: left + word.from * piece.w, right: left + word.to * piece.w })) };
  });
  return markEmptyCells(paragraphs(inColumns(joinWords(cutCells(rowsOf(level))))));
}

/** Rows of pieces whose middles are at the same height, from the top. */
function rowsOf(pieces) {
  const rows = [];
  for (const piece of pieces.toSorted((a, b) => a.y - b.y)) {
    const row = rows.at(-1);
    if (row && piece.y - row.y < Math.min(piece.h, row.h) / 2) {
      row.cells.push(piece);
      row.y += (piece.y - row.y) / row.cells.length;
      row.h = Math.min(row.h, piece.h);
    } else rows.push({ y: piece.y, h: piece.h, cells: [piece] });
  }
  for (const row of rows) row.cells.sort((a, b) => a.left - b.left);
  return rows;
}

/**
 * Cuts each row at its wide spaces, and joins pieces with less than one between them: the finder takes two cells for one
 * piece when they are closer than about a letter and a half, and now and then cuts a cell in two.
 */
function cutCells(rows) {
  return rows.map(({ cells: pieces, ...row }) => {
    const letter = median(pieces.map(({ words, text }) => (words.at(-1).right - words[0].left) / text.length)), cells = [];
    for (const piece of pieces) for (const [i, word] of piece.words.entries()) {
      const last = cells.at(-1), end = last?.words.at(-1).right, right = i < piece.words.length - 1 ? word.right : piece.right;
      if (last && word.left - end < WORD_SPACE * letter) { last.words.push(word); last.right = Math.max(last.right, right); continue; }
      const left = i ? (end + word.left) / 2 : piece.left;
      if (i) last.right = left;
      cells.push({ piece, words: [word], left, right });
    }
    return { ...row, letter, cells: cells.map(({ piece, words, left, right }) => partOf(piece, words, left, right)) };
  });
}

/** The part of a piece or cell that holds the given words and reaches from left to right. */
function partOf(piece, words, left, right) {
  const shift = (left + right - piece.left - piece.right) / 2;
  return { ...piece, words, left, right, text: words.map(({ text }) => text).join(' '), w: right - left,
    cx: piece.cx + shift * Math.cos(piece.angle), cy: piece.cy + shift * Math.sin(piece.angle) };
}

/**
 * Marks the cells that go on the line of the cell before them. A stretched line, as in a narrow justified column, has
 * word spaces as wide as the gaps of a table. Those fall elsewhere on every row, while the gaps between the cells of a
 * table or between columns stand above each other: they are clear in the rows nearby. One of several alike spaces may be
 * clear in most of those rows by chance; a space unlike the others of its line needs one more row against it.
 */
function joinWords(rows) {
  const wordsOf = ({ cells }) => cells.flatMap(({ words }) => words);
  for (const [k, row] of rows.entries()) {
    const line = wordsOf(row), space = i => line[i]?.left - line[i - 1]?.right;
    let at = 0;
    for (const cell of row.cells) {
      const from = line[at - 1]?.right, to = line[at].left;
      const alike = [space(at - 1), space(at + 1)].some(other => Math.abs(other - space(at)) <= row.letter);
      const beside = ({ cells }) => cells.length > 1 && cells[0].left < from && cells.at(-1).right > to;
      const near = [...rows.slice(Math.max(0, k - 5), k).filter(beside).slice(-2), ...rows.slice(k + 1, k + 6).filter(beside).slice(0, 2)].map(wordsOf);
      const clear = x => near.filter(words => words.every(({ left, right }) => right <= x || left > x)).length;
      const places = [from, ...near.flat().map(({ right }) => right).filter(x => x > from && x < to)];
      cell.goesOn = near.length > 0 && Math.max(...places.map(clear)) <= near.length * 0.75 - (alike ? 0 : 1);
      at += cell.words.length;
    }
  }
  return rows;
}

/** Rows in which the words of two close columns must stand apart at the same place. Word spaces do so in fewer rows by chance. */
const CLOSE_ROWS = 12;

/** Splits the longest stretch of rows set in columns of running text, then looks again above, below and inside it. */
function inColumns(rows) {
  let best;
  // Columns can be so close that the finder takes their lines for one: then the places where words start show them.
  for (const close of [false, true]) {
    const starts = rows.flatMap(({ cells }) => close ? cells.flatMap(({ words }) => words) : cells);
    for (const edge of new Set(starts.map(({ left }) => Math.round(left)))) for (let start = 0; start < rows.length; start++) {
      let end = start;
      while (end < rows.length && isParted(rows[end], edge, close)) end++;
      // A heading above close columns can have a word space at that place too: a stretch starts and ends with a gap that the finder saw.
      while (close && start < end && isCut(rows[start], edge)) start++;
      const next = end;
      while (close && start < end && isCut(rows[end - 1], edge)) end--;
      if (end - start > (best ? best.end - best.start : 0)) {
        const parted = rows.slice(start, end).map(row => partedAt(row, edge, close));
        const [before, after] = [0, 1].map(side => parted.map((cells, k) => ({ ...rows[start + k], cells: cells[side] })).filter(({ cells }) => cells.length));
        // Word spaces that happen to stand above each other are no column: the rows at both ends show it.
        const across = parted.flatMap(([left, right]) => left.length && right.length ? right[0] : []);
        const apart = close ? across.length >= CLOSE_ROWS : across.filter(({ goesOn }) => goesOn).length <= across.length / 4;
        if (apart && runningText(close, before, after)) best = { start, end, before, after };
      }
      start = next;
    }
  }
  if (!best) return rows;
  return [...inColumns(rows.slice(0, best.start)), COLUMN, ...inColumns(best.before), COLUMN, ...inColumns(best.after), COLUMN, ...inColumns(rows.slice(best.end))];
}

/** Whether a column can start at the edge in this row: no cell reaches into the strip before it, or for close columns no word lies across it. */
function isParted({ h, cells }, edge, close) {
  if (!close) return cells.every(({ left, right }) => right <= edge - h / 2 || left >= edge - 1);
  return cells.every(({ words }) => words.every(({ left, right }) => right <= edge - h / 4 || left >= edge - h / 4));
}

/** Whether the finder saw no gap at the edge of a close column: the first word after it stands inside a piece. */
const isCut = ({ h, cells }, edge) => cells.some(({ words }) => {
  const at = words.findIndex(({ left }) => left >= edge - h / 4);
  return at > 0 && !words[at].first;
});

/** The cells of a row before and after the edge. One that lies across it is cut between its words. */
function partedAt({ h, cells }, edge, close) {
  const from = close ? edge - h / 4 : edge - 1, before = [], after = [];
  for (const cell of cells) {
    const { words, left, right } = cell, cut = close ? words.findIndex(word => word.left >= from) : left >= from ? 0 : -1;
    if (cut <= 0) (cut ? before : after).push(cell);
    else { before.push(partOf(cell, words.slice(0, cut), left, words[cut - 1].right)); after.push(partOf(cell, words.slice(cut), words[cut].left, right)); }
  }
  return [before, after];
}

/** Marks where a column starts or ends. */
const COLUMN = { column: true };

/**
 * Whether both sides are running text or a list of long entries, not cells of a table. Text goes on from line to line: lines
 * start in lower case, and their first word had no room on the line before. In a table that is chance. In a list most lines
 * that end early end an entry, with a full stop.
 */
function runningText(close, ...sides) {
  const columns = sides.map(rows => {
    // In stretched lines most gaps are word spaces; the few that stand above each other by chance are too.
    const gaps = rows.flatMap(({ cells }) => cells.slice(1)), stretched = gaps.filter(({ goesOn }) => goesOn).length > gaps.length / 2;
    return rows.map(({ cells }) => stretched ? { text: cells.map(({ text }) => text).join(' '), left: cells[0].left, right: cells.at(-1).right }
      : cellsOf(cells).reduce((long, cell) => cell.text.length > long.text.length ? cell : long, { text: '', left: 0, right: 0 }));
  });
  const letters = Math.min(...columns.map(lines => median(lines.map(({ text }) => text.length))));
  const signs = columns.map(lines => {
    // The longest line can be a heading that reaches out of the column.
    const count = lines.length, edge = lines.map(({ right }) => right).sort((a, b) => b - a)[Math.min(count - 1, Math.max(1, Math.floor(count / 10)))];
    const noRoom = lines.map(({ text, left, right }, i) => i > 0 && lines[i - 1].right + (right - left) * `${text} `.indexOf(' ') / text.length > edge);
    const lower = lines.map(({ text }) => /^\p{Ll}/u.test(text)), early = lines.filter((line, i) => noRoom[i + 1] === false);
    const list = count >= 12 && early.length >= 3 && early.length <= count / 2 && early.filter(({ text }) => /[.:;!?]\P{L}?$/u.test(text)).length >= early.length * 2 / 3;
    return { count, list, lower: lower.filter(Boolean).length, on: lower.filter((is, i) => is && noRoom[i]).length };
  });
  if (letters >= 20) return signs[0].on + signs[1].on >= (signs[0].lower + signs[1].lower) / 2
    && signs.every(({ count, list, lower, on }) => count >= 4 && (list || on >= Math.max(5, count / 10) || !close && lower >= count / 3));
  // Short lines must also have several words and punctuation, or a glossary would be read as columns, and be six at least: word spaces stand above each other in fewer rows by chance.
  const texts = columns.flat().map(({ text }) => text), share = sign => texts.filter(text => sign.test(text)).length / texts.length;
  return !close && letters >= 10 && signs.every(({ count, lower }) => count >= 6 && lower >= count / 3) && share(/ /) >= 1 / 2 && share(/[-,.;:]$|[,.;:] /) >= 1 / 5;
}

/** Puts an empty line between columns and where the step to the next line is clearly longer than those around it. */
function paragraphs(rows) {
  const lines = [];
  const steps = rows.map((row, k) => row.column || !k || rows[k - 1].column ? undefined : row.y - rows[k - 1].y);
  for (const [k, row] of rows.entries()) {
    const nearby = steps.slice(Math.max(0, k - 4), k + 5).filter(step => step !== undefined);
    if ((row.column || steps[k] > 1.25 * median(nearby)) && lines.at(-1)?.length) lines.push([]);
    if (!row.column) lines.push(row.cells);
  }
  while (lines.length && !lines.at(-1).length) lines.pop();
  return lines;
}

/** The cells of a line: a piece that goes on the line of the piece before it is one cell with it. */
function cellsOf(pieces) {
  const cells = [];
  for (const { text, left, right, h, goesOn, empty } of pieces) {
    if (goesOn && cells.length) { cells.at(-1).text += ` ${text}`; cells.at(-1).right = right; }
    else cells.push({ text, left, right, h, empty });
  }
  return cells;
}

/**
 * Counts the empty cells before each cell of a table, or a value would seem to stand under another heading: as many as
 * the most cells that another row has at that gap. A row of two cells is part of a table between longer rows and right
 * below them, where the total stands.
 */
function markEmptyCells(lines) {
  const over = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0.3 * Math.min(a.h, b.h);
  for (let start = 0, end; start < lines.length; start = end + 1) {
    for (end = start; lines[end]?.length; end++);
    const table = lines.slice(start, end).map(cellsOf), long = table.map(row => row.length > 2);
    const [from, to] = [long.indexOf(true), long.lastIndexOf(true)];
    // The place of the only cell of a row that stands over or under this one.
    const place = (cell, row) => { const at = row.findIndex(other => over(cell, other)); return at < 0 || row[at + 1] && over(cell, row[at + 1]) ? NaN : at; };
    for (const [k, row] of table.entries()) if (long[k] || row.length === 2 && k > from && k <= to + 1) {
      const first = lines[start + k].filter(({ goesOn }, c) => !c || !goesOn);
      for (const [c, cell] of row.entries()) first[c].empty = Math.max(0, ...table.map(other => place(cell, other) - (c ? place(row[c - 1], other) : -1) - 1 || 0));
    }
  }
  return lines;
}

/** Whether only a space between two texts would make one number of two. */
const numbers = (before, after) => /\d$/.test(before) && /^[\p{Pd}\u2212+]?\d/u.test(after);

/** One line of text. Three or more cells are a table row and get separators, unless they start with a label (`Weight: 12 kg`). */
export function cellText(pieces) {
  const cells = cellsOf(pieces), row = cells.length + cells.reduce((sum, { empty = 0 }) => sum + empty, 0) > 2 && !/[:=]$/.test(cells[0].text);
  const line = cells.map(({ text, empty = 0 }, c) => (!c ? '' : row || numbers(cells[c - 1].text, text) ? ' | ' : ' ') + (row ? '| '.repeat(empty) : '') + text).join('');
  return SURROUNDED.reduce((text, [sign, right]) => text.replace(sign, right), line);
}

/** The upright rectangle around the cells in the picture as given, before it was turned by quarters. */
function around(cells, quarters, width, height) {
  const back = [([x, y]) => [x, y], ([x, y]) => [y, height - x], ([x, y]) => [width - x, height - y], ([x, y]) => [width - y, x]][quarters];
  const corners = cells.flatMap(({ cx, cy, w, h, angle }) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => {
    const dx = a * w / 2, dy = b * h / 2;
    return back([cx + dx * Math.cos(angle) - dy * Math.sin(angle), cy + dx * Math.sin(angle) + dy * Math.cos(angle)]);
  }));
  const [xs, ys] = [corners.map(([x]) => x), corners.map(([, y]) => y)];
  const within = (value, limit) => Math.max(0, Math.min(limit, value));
  return [within(Math.floor(Math.min(...xs)), width), within(Math.floor(Math.min(...ys)), height), within(Math.ceil(Math.max(...xs)), width), within(Math.ceil(Math.max(...ys)), height)];
}

/** Answers ocr.mjs: the first message holds the settings, each later one a picture. */
function serve() {
  registerPackageResolution([skillDir]);
  let reader;
  // The channel closes when the starting process ends, also when it is killed.
  process.on('disconnect', () => process.exit());
  process.on('message', async ({ settings, picture }) => {
    try {
      if (settings) { reader = await createReader(settings); process.send({ runtime: reader.runtime }); }
      else process.send({ result: await reader.read(picture) });
    } catch (error) { process.send({ error: error.message }); }
  });
}

if (process.channel && process.argv[2] === 'read-pictures') serve();
