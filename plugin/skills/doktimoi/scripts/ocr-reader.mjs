/**
 * Reads the text of a picture with PaddleOCR's open models: a finder marks the text lines, a reader
 * turns each into characters. ocr.mjs runs this file as a process of its own, because recognition needs
 * half a gigabyte for a page and one for the largest pictures, and native code that crashes must cost
 * one picture, not the build or the search server.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { packageHome, registerPackageResolution, requirePackage, resolvePackage } from './dependencies.mjs';

// The models' own settings, from the configuration files published with them.
const TEXT_PIXEL = 0.2, TEXT_BOX = 0.4, WIDEN = 1.4, LINE_HEIGHT = 48, LONGEST_LINE = 3200;
/** Pixels the finder gets at most: more would need over a gigabyte of memory. Lines are read from the picture in full size. */
const MOST_PIXELS = 7_000_000;
/** Pieces read with less certainty than this are specks and drawings, not text. */
const READABLE = 0.5;
/** The share of a found line's height that is read: the reader was trained on lines cut closer than the finder marks them. */
const CLOSE_CUT = 0.92;
/** Lines read at a time. More need memory, not less time. */
const BATCH = 4;
/**
 * How much less likely a letter is that none of the chosen languages uses. A clear picture outweighs
 * it (Dvořák), a poor one does not turn ä into ā.
 */
const FOREIGN_LETTER = 0.2;
/** Widest space between the words of a stretched line, in heights of a piece. Wider gaps are always between cells. */
const WORD_SPACE = 3;
/** How much a sign of a space counts where the reader sees no character: it is unsure of the wide ones in justified text. */
const SPACE = 10;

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
    const classes = ['', ...parse(await fs.readFile(characters, 'utf8'), { schema: 'failsafe' }).PostProcess.character_dict, ' '];
    recognizers.push({ session: await session(model), classes, weights: letterWeights(classes, letters) });
  }

  /** The text lines of a picture as rectangles: centre, size and angle. */
  async function boxesIn(image) {
    const shrink = Math.min(1, Math.sqrt(MOST_PIXELS / (image.width * image.height)));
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
      for (const { session, classes, weights } of recognizers) {
        const { [session.outputNames[0]]: result } = await session.run({ [session.inputNames[0]]: new ort.Tensor('float32', input, [group.length, 3, LINE_HEIGHT, width]) });
        const [, steps, count] = result.dims;
        if (count !== classes.length) throw new Error('the reader and its list of characters do not match');
        for (const [n, piece] of group.entries()) {
          const reading = decode(result.data, n * steps * count, steps, count, classes, weights);
          if (reading.said > piece.said) Object.assign(piece, reading);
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
    // Upright text on a level page (a margin note, a table's turned headings) is read both ways.
    const usual = median(pieces.filter(({ w, h }) => w > h).map(({ h }) => h)) || Infinity;
    const upright = pieces.filter(({ w, h }) => h > 1.5 * w && h > 2 * usual);
    const [down, up] = [Math.PI / 2, -Math.PI / 2].map(turn => upright.map(box => ({ ...box, w: box.h, h: box.w, angle: box.angle + turn })));
    const [readDown, readUp] = [await readBoxes(image, down), await readBoxes(image, up)];
    const level = pieces.filter(piece => !upright.includes(piece));
    const readable = list => list.filter(piece => piece.score >= READABLE && piece.text.trim());
    const lines = [...readingOrder(readable(level)), ...readable(readDown.map((piece, k) => piece.score >= readUp[k].score ? piece : readUp[k]))
      .flatMap(piece => [[], [piece]])];
    // A page is as sure as its words on average, a line as sure as its worst word.
    const words = cells => cells.flatMap(piece => piece.words), all = words(lines.flat());
    return { confidence: all.length ? 100 * all.reduce((sum, word) => sum + word, 0) / all.length : 0, lines: lines.map(cells => ({
      text: cellText(cells), ...(cells.length && { bbox: around(cells, quarters % 4, width, height), confidence: Math.round(100 * Math.min(...words(cells))) }) })) };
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
const median = values => values.toSorted((a, b) => a - b)[values.length >> 1];

/** 1 for each character the chosen languages use, less for letters they do not; null when any letter is as likely. */
export function letterWeights(classes, letters) {
  if (letters === null) return null;
  const known = new Set([...letters, ...letters.toUpperCase(), ...'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ']);
  return Float32Array.from(classes, character => /^\p{L}/u.test(character) && !known.has(character) ? FOREIGN_LETTER : 1);
}

/**
 * The text in the reader's output for one line: the likeliest character at each step, with repeats and
 * "no character" (class 0) left out. `said` adds up the certainty of its letters, `score` is their mean and
 * `words` holds the certainty of each word: that of its least sure letter, the best sign of a misread one.
 * @param {Float32Array} scores a probability for every class at every step, from offset `from`; the last class is the space
 */
export function decode(scores, from, steps, count, classes, weights) {
  let text = '', said = 0, letters = 0, last = 0, word;
  const words = [];
  for (let step = 0, base = from; step < steps; step++, base += count) {
    let best = 0, value = scores[base];
    // The probabilities of a step add up to 1, so nothing beats more than a half.
    if (value <= 0.5) for (let c = 1; c < count; c++) {
      const weighted = weights ? scores[base + c] * weights[c] : scores[base + c];
      if (weighted > value) { value = weighted; best = c; if (value > 0.5) break; }
    }
    if (!best && scores[base + count - 1] * SPACE > value) best = count - 1;
    if (best && best !== last && !(best === count - 1 && text.endsWith(' '))) {
      text += classes[best];
      if (best < count - 1) { said += scores[base + best]; letters++; word = Math.min(word ?? 1, scores[base + best]); }
      else if (word !== undefined) { words.push(word); word = undefined; }
    }
    last = best;
  }
  if (word !== undefined) words.push(word);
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
 * @param {{ cx: number, cy: number, w: number, h: number, angle: number, text: string }[]} pieces
 */
export function readingOrder(pieces) {
  if (!pieces.length) return [];
  // Heights are compared along the page's own lines, or a slightly turned scan would mix its rows.
  const longest = pieces.toSorted((a, b) => b.w - a.w), skew = median(longest.slice(0, Math.ceil(longest.length / 3)).map(({ angle }) => angle));
  const [cos, sin] = [Math.cos(skew), Math.sin(skew)];
  const level = pieces.map(piece => {
    const x = piece.cx * cos + piece.cy * sin;
    return { ...piece, y: piece.cy * cos - piece.cx * sin, left: x - piece.w / 2, right: x + piece.w / 2 };
  });
  return paragraphs(inColumns(joinWords(rowsOf(level))));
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
 * Marks the pieces that go on the line of the piece before them. The finder cuts a line with wide word spaces, as in
 * a narrow justified column, into words. Those spaces fall elsewhere on every row, while the gaps between the cells
 * of a table or between columns stand above each other: they are clear in most of the two rows above and two below.
 */
function joinWords(rows) {
  for (const [k, { cells }] of rows.entries()) for (const [c, cell] of cells.entries()) {
    const from = cells[c - 1]?.right, to = cell.left;
    if (from === undefined || to - from > WORD_SPACE * cell.h) continue;
    const beside = row => row.cells.length > 1 && row.cells[0].left < from && row.cells.at(-1).right > to;
    const near = [...rows.slice(Math.max(0, k - 5), k).filter(beside).slice(-2), ...rows.slice(k + 1, k + 6).filter(beside).slice(0, 2)];
    const clear = x => near.filter(row => row.cells.every(({ left, right }) => right <= x || left > x)).length;
    const places = [from, ...near.flatMap(row => row.cells.map(({ right }) => right)).filter(x => x > from && x < to)];
    cell.goesOn = near.length > 0 && Math.max(...places.map(clear)) <= near.length / 2;
  }
  return rows;
}

/** Splits the longest stretch of rows set in columns of running text, then looks again above, below and inside it. */
function inColumns(rows) {
  let best;
  for (const edge of new Set(rows.flatMap(({ cells }) => cells.map(({ left }) => Math.round(left))))) {
    // A column starts at the edge when nothing reaches into the strip before it.
    for (let start = 0; start < rows.length; start++) {
      let end = start;
      while (end < rows.length && rows[end].cells.every(({ left, right }) => right <= edge - rows[end].h / 2 || left >= edge - 1)) end++;
      if (end - start > (best ? best.end - best.start : 0)) {
        const side = keep => rows.slice(start, end).map(row => ({ ...row, cells: row.cells.filter(keep) })).filter(({ cells }) => cells.length);
        const [before, after] = [side(({ left }) => left < edge - 1), side(({ left }) => left >= edge - 1)];
        // Word spaces that happen to stand above each other are no column: the rows at both ends show it.
        const across = rows.slice(start, end).map(({ cells }) => cells.find(({ left }, c) => c && left >= edge - 1)).filter(Boolean);
        if (across.filter(({ goesOn }) => goesOn).length <= across.length / 4 && runningText(before) && runningText(after)) best = { start, end, before, after };
      }
      start = end;
    }
  }
  if (!best) return rows;
  return [...inColumns(rows.slice(0, best.start)), COLUMN, ...inColumns(best.before), COLUMN, ...inColumns(best.after), COLUMN, ...inColumns(rows.slice(best.end))];
}

/** Marks where a column starts or ends. */
const COLUMN = { column: true };

/** Lines of text that go on from one to the next: long, and often starting in lower case, unlike the cells of a table. */
function runningText(rows) {
  // In stretched lines most gaps are word spaces; the few that stand above each other by chance are too.
  const gaps = rows.flatMap(({ cells }) => cells.slice(1)), stretched = gaps.filter(({ goesOn }) => goesOn).length > gaps.length / 2;
  const texts = rows.map(({ cells }) => stretched ? cells.map(({ text }) => text).join(' ') : phrases(cells).reduce((long, text) => text.length > long.length ? text : long, ''));
  return texts.length >= 4 && median(texts.map(text => text.length)) >= 20 && texts.filter(text => /^\p{Ll}/u.test(text)).length >= texts.length / 3;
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

/**
 * The texts of a row's cells. Pieces no further apart than a usual word space belong together (a piece is about one
 * and a half letters high), and so do the words of a stretched line.
 */
function phrases(cells) {
  const texts = [];
  let previous;
  for (const cell of cells) {
    if (previous && (cell.goesOn || cell.left - previous.right < Math.min(cell.h, previous.h) / 2)) texts.push(`${texts.pop()} ${cell.text.trim()}`);
    else texts.push(cell.text.trim());
    previous = cell;
  }
  return texts;
}

/** One line of text. Three or more cells are a table row and get separators, unless they start with a label (`Weight: 12 kg`). */
export function cellText(cells) {
  const texts = phrases(cells);
  return texts.join(texts.length > 2 && !/[:=]$/.test(texts[0]) ? ' | ' : ' ');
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
