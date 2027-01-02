/** The places of a PDF page that text recognition has to read, found in the operator list of today's pdf.js. */

import { createHash } from 'node:crypto';

/** Rows of at least five shapes of about one height, side by side like letters. The same row drawn at another place, such as a logo on every page, has the same `key`. */
export function rowsOfShapes(shapes) {
  const rows = [];
  let open = rows;
  for (const [n, b] of shapes.sort((x, y) => x[0] - y[0]).entries()) {
    const h = b[3] - b[1];
    // A map has tens of thousands of shapes: rows that ended too far to the left are not compared again.
    if (n % 64 === 0) open = open.filter(r => b[0] - r.b[2] < 3.6 * r.h);
    const row = open.find(
      r => Math.min(r.b[3], b[3]) - Math.max(r.b[1], b[1]) > 0.3 * Math.min(h, r.h) && b[0] - r.b[2] < 1.2 * Math.max(h, r.h) && h < 3 * r.h && r.h < 3 * h,
    );
    if (row) {
      row.b = [Math.min(row.b[0], b[0]), Math.min(row.b[1], b[1]), Math.max(row.b[2], b[2]), Math.max(row.b[3], b[3])];
      row.h = Math.max(row.h, h);
      row.shapes.push(b);
    } else {
      const added = { b: [...b], h, shapes: [b] };
      rows.push(added);
      open.push(added);
    }
  }
  return rows
    .filter(r => r.shapes.length >= 5)
    .map(r => ({
      box: [r.b[0] - r.h / 2, r.b[1] - r.h / 2, r.b[2] + r.h / 2, r.b[3] + r.h / 2],
      // The outlines themselves, because all digits have boxes of one size.
      key: createHash('sha1').update(r.shapes.map(b => (b.points ?? b).map((v, i) => Math.round(v - r.b[i % 2])).join(' ')).join()).digest('hex'),
    }));
}

const touch = (p, q, gap = 0) => p[0] <= q[2] + gap && p[2] >= q[0] - gap && p[1] <= q[3] + gap && p[3] >= q[1] - gap;
const join = (p, q) => [Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[2], q[2]), Math.max(p[3], q[3])];

/**
 * The fonts whose text is nonsense, such as "6HSWHPEHU" for "September": they have no Unicode table, so their text is the numbers of their
 * letters, while the page looks right. Their spaces and digits come out as control characters. In other text only a sign such as a bullet does.
 * shortcut: text without any space or digit in its font is not noticed, compare the codes of composite fonts when a file shows the need
 */
export function nonsense(items) {
  const fonts = new Map();
  for (const { str, fontName } of items) {
    const count = fonts.get(fontName) ?? { all: 0, control: [] };
    count.all += str?.length ?? 0;
    for (const [letter] of str?.matchAll(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g) ?? []) count.control.push(letter);
    fonts.set(fontName, count);
  }
  return new Set([...fonts].filter(([, { all, control }]) => (control.length > 2 || new Set(control).size > 1) && control.length > 0.05 * all).map(([name]) => name));
}

/** Boxes of the page's own text, in pixels of the drawn page. */
export const textBoxes = (items, { transform }) =>
  items
    .filter(item => item.str?.trim())
    .map(({ transform: t, width, height }) => {
      const k = Math.hypot(t[0], t[1]) || 1,
        [u, v] = [t[0] / k, t[1] / k],
        corners = [0, width]
          .flatMap(x => [-0.25 * height, height].map(y => [t[4] + x * u - y * v, t[5] + x * v + y * u]))
          .map(([x, y]) => [x * transform[0] + y * transform[2] + transform[4], x * transform[1] + y * transform[3] + transform[5]]);
      return [0, 1].map(i => Math.min(...corners.map(c => c[i]))).concat([0, 1].map(i => Math.max(...corners.map(c => c[i]))));
    });

/**
 * The places to read, from top to bottom. Joins boxes that touch, and drops those too small for a word, but none of `coded`, whose text is taken out. A box grows by the drawn letters and then
 * the text that cross its edge, because half a line is misread and then looks like new text.
 */
export function areas(boxes, coded, letters, text, W, H, scale) {
  const inside = list => list.map(b => [Math.max(0, b[0]), Math.max(0, b[1]), Math.min(W, b[2]), Math.min(H, b[3])]).filter(b => b[2] - b[0] >= 1 && b[3] - b[1] >= 1);
  const grow = list => {
    const groups = [];
    for (let g of list) {
      for (let k = 0; k < groups.length; k++)
        if (touch(groups[k], g, 3)) {
          g = join(groups.splice(k, 1)[0], g);
          k = -1;
        }
      groups.push(g);
    }
    return groups;
  };
  const large = [...grow(inside(boxes)).filter(g => g[2] - g[0] >= 20 * scale && g[3] - g[1] >= 8 * scale), ...inside(coded)];
  const including = (g, list) => list.filter(t => touch(t, g)).reduce(join, g);
  // The letters of a slanted word stand below one another, so each can bring in the next.
  const whole = g => {
    for (let next; (next = including(g, letters)).some((at, i) => at !== g[i]);) g = next;
    return including(g, text);
  };
  return grow(large.map(whole))
    .map(g => [Math.max(0, Math.floor(g[0])), Math.max(0, Math.floor(g[1])), Math.min(W, Math.ceil(g[2])), Math.min(H, Math.ceil(g[3]))])
    .sort((p, q) => p[1] - q[1] || p[0] - q[0]);
}

const mul = (a, b) => [
  a[0] * b[0] + a[1] * b[2],
  a[0] * b[1] + a[1] * b[3],
  a[2] * b[0] + a[3] * b[2],
  a[2] * b[1] + a[3] * b[3],
  a[4] * b[0] + a[5] * b[2] + b[4],
  a[4] * b[1] + a[5] * b[3] + b[5],
];

/**
 * Where a page has pictures, and filled shapes that could be letters, in pixels of the drawn page. Call it before the page is drawn.
 * @example const { pictures, shapes } = places(await page.getOperatorList(), pdfjs.OPS, viewport);
 */
export function places({ fnArray, argsArray }, OPS, { transform, scale }) {
  const pictures = [],
    shapes = [],
    stack = [];
  let m = transform;
  const picture = (...t) => {
    const [a, b, c, d, e, f] = mul(t.length ? t : [1, 0, 0, 1, 0, 0], m);
    const box = [e + Math.min(0, a) + Math.min(0, c), f + Math.min(0, b) + Math.min(0, d), e + Math.max(0, a) + Math.max(0, c), f + Math.max(0, b) + Math.max(0, d)];
    pictures.push(box);
    // Some programs draw every letter as a picture.
    const h = box[3] - box[1];
    if (h >= 3 * scale && h <= 80 * scale && box[2] - box[0] <= 2 * h) shapes.push(box);
  };
  const filled = new Set([OPS.fill, OPS.eoFill, OPS.fillStroke, OPS.eoFillStroke, OPS.closeFillStroke, OPS.closeEOFillStroke]);
  const outlines = data => {
    let p = [];
    const end = () => {
      if (p.length) shape(p);
      p = [];
    };
    for (let i = 0; i < data.length;) {
      const op = data[i++];
      if (op === 4) continue;
      if (op === 0) end();
      // Of a curve only the end points and handles count, which hold the shape within them.
      for (let k = [1, 1, 3, 2][op]; k > 0; k--, i += 2) p.push(data[i] * m[0] + data[i + 1] * m[2] + m[4], data[i] * m[1] + data[i + 1] * m[3] + m[5]);
    }
    end();
  };
  const shape = q => {
    const b = [Infinity, Infinity, -Infinity, -Infinity];
    let slanted = 0;
    for (let i = 0, n = q.length; i < n; i += 2) {
      b[0] = Math.min(b[0], q[i]);
      b[1] = Math.min(b[1], q[i + 1]);
      b[2] = Math.max(b[2], q[i]);
      b[3] = Math.max(b[3], q[i + 1]);
      if (Math.abs(q[i] - q[(i + 2) % n]) > 0.01 && Math.abs(q[i + 1] - q[(i + 3) % n]) > 0.01) slanted++;
    }
    const h = b[3] - b[1];
    if (h < 3 * scale || h > 80 * scale || b[2] - b[0] > 2 * h || (!slanted && q.length < 12)) return;
    shapes.push(Object.assign(b, { points: q }));
  };
  fnArray.forEach((op, i) => {
    const a = argsArray[i];
    if (op === OPS.save) stack.push(m);
    else if (op === OPS.restore || op === OPS.paintFormXObjectEnd) m = stack.pop() ?? m;
    else if (op === OPS.transform) m = mul(a, m);
    else if (op === OPS.paintFormXObjectBegin) {
      stack.push(m);
      if (a[0]) m = mul(a[0], m);
    } else if (op === OPS.beginAnnotation) {
      stack.push(m);
      m = mul(a[3] ?? [1, 0, 0, 1, 0, 0], mul(a[2] ?? [1, 0, 0, 1, 0, 0], transform));
    } else if (op === OPS.endAnnotation) m = stack.pop() ?? m;
    else if (op === OPS.paintImageXObject || op === OPS.paintInlineImageXObject || op === OPS.paintImageMaskXObject) picture();
    else if (op === OPS.paintImageXObjectRepeat) for (let k = 0; k < a[3].length; k += 2) picture(a[1], 0, 0, a[2], a[3][k], a[3][k + 1]);
    else if (op === OPS.paintImageMaskXObjectRepeat) for (let k = 0; k < a[5].length; k += 2) picture(a[1], a[2] ?? 0, a[3] ?? 0, a[4], a[5][k], a[5][k + 1]);
    else if (op === OPS.paintImageMaskXObjectGroup) for (const { transform: t } of a[0]) picture(...t);
    else if (op === OPS.paintInlineImageXObjectGroup) for (const { transform: t } of a[1]) picture(...t);
    else if (op === OPS.constructPath && filled.has(a[0]) && a[1][0]?.length) outlines(a[1][0]);
  });
  return { pictures, shapes };
}
