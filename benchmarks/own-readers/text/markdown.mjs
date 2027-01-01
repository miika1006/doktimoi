/** Markdown to its top-level blocks with their places, the only thing the chunker needs. */
const INDENT = /^[ \t]*/;
const width = s => {
  let w = 0;
  for (const c of s) w += c === '\t' ? 4 - (w % 4) : 1;
  return w;
};
const RULE = /^ {0,3}([-*_])[ \t]*(?:\1[ \t]*){2,}$/,
  ATX = /^ {0,3}(#{1,6})(?:[ \t]|$)/,
  FENCE = /^( {0,3})(`{3,}(?=[^`]*$)|~{3,})/,
  QUOTE = /^ {0,3}>/,
  ITEM = /^( {0,3})([-+*]|(\d{1,9})([.)]))(?=[ \t]|$)([ \t]*)/,
  SETEXT = /^ {0,3}(=+|-+)[ \t]*$/;
const BLOCK_TAGS =
  'address|article|aside|base|basefont|blockquote|body|caption|center|col|colgroup|dd|details|dialog|dir|div|dl|dt|fieldset|figcaption|figure|footer|form|frame|frameset|h[1-6]|head|header|hr|html|iframe|legend|li|link|main|menu|menuitem|nav|noframes|ol|optgroup|option|p|param|search|section|summary|table|tbody|td|tfoot|th|thead|title|tr|track|ul';
const HTML = [
  [/^ {0,3}<(?:script|pre|style|textarea)(?:[ \t>]|$)/i, /<\/(?:script|pre|style|textarea)>/i],
  [/^ {0,3}<!--/, /-->/],
  [/^ {0,3}<\?/, /\?>/],
  [/^ {0,3}<![a-z]/i, />/],
  [/^ {0,3}<!\[CDATA\[/, /\]\]>/],
  [new RegExp(`^ {0,3}</?(?:${BLOCK_TAGS})(?:[ \\t>]|/>|$)`, 'i'), null],
  [
    /^ {0,3}(?:<[a-z][a-z0-9-]*(?:[ \t]+[a-z_:][\w.:-]*(?:[ \t]*=[ \t]*(?:[^ \t"'=<>`]+|'[^']*'|"[^"]*"))?)*[ \t]*\/?>|<\/[a-z][a-z0-9-]*[ \t]*>)[ \t]*$/i,
    null,
  ],
];
const html = (l, paragraph) => HTML.findIndex(([a], i) => a.test(l) && !(paragraph && i === 6));
/** A link definition that fills whole lines stays a block of its own kind; its lines are returned. */
const DEF =
  /^ {0,3}\[(?!\s*\])((?:\\.|[^\\\[\]]){1,999})\]:[ \t]*(?:<(?:\\.|[^<>\\])*>|[^\s<]\S*)(?:[ \t]+(?:"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\((?:\\.|[^()\\])*\)))?[ \t]*$/;
// Whether a line continues the lazy paragraph text inside a container.
const opens = (l, inList) =>
  RULE.test(l) ||
  ATX.test(l) ||
  FENCE.test(l) ||
  QUOTE.test(l) ||
  (m => m && m[5].length > 0 && l.slice(m[0].length).trim() && (!m[3] || Number(m[3]) === 1 || inList))(ITEM.exec(l)) ||
  html(l, true) >= 0;
export function blocks(text) {
  const lines = [];
  for (let at = 0; at <= text.length;) {
    let e = text.indexOf('\n', at);
    if (e < 0) e = text.length;
    let z = e;
    if (text[z - 1] === '\r' && z > at) z--;
    lines.push({ t: text.slice(at, z), from: at, to: z });
    at = e + 1;
  }
  const out = [];
  const blank = i => i >= lines.length || !lines[i].t.trim();
  const L = i => lines[i].t;
  const add = (type, a, b, more) => {
    const s = lines[a],
      first = INDENT.exec(s.t)[0];
    const lead = type === 'html' || more?.indented ? 0 : first.length;
    const last = lines[b];
    const end = last.to;
    out.push({ type, ...more, position: { start: { line: a + 1, offset: s.from + lead }, end: { line: b + 1, offset: end } } });
  };
  for (let i = 0; i < lines.length;) {
    if (blank(i)) {
      i++;
      continue;
    }
    const l = L(i),
      ind = width(INDENT.exec(l)[0]);
    let m;
    if (ind >= 4) {
      let b = i;
      for (let j = i + 1; j < lines.length; j++) {
        if (blank(j)) continue;
        if (width(INDENT.exec(L(j))[0]) < 4) break;
        b = j;
      }
      add('code', i, b, { indented: true });
      i = b + 1;
      continue;
    }
    if ((m = ATX.exec(l))) {
      add('heading', i, i, { depth: m[1].length });
      i++;
      continue;
    }
    if (RULE.test(l)) {
      add('thematicBreak', i, i);
      i++;
      continue;
    }
    if ((m = FENCE.exec(l))) {
      const close = new RegExp(`^ {0,3}${m[2][0]}{${m[2].length},}[ \\t]*$`);
      let b = i + 1;
      while (b < lines.length && !close.test(L(b))) b++;
      if (b >= lines.length) {
        b = lines.length - 1;
        if (!lines[b].t && b > i) b--;
      }
      add('code', i, b);
      i = b + 1;
      continue;
    }
    const h = html(l, false);
    if (h >= 0) {
      let b = i;
      const end = HTML[h][1];
      if (end) {
        while (b < lines.length - 1 && !end.test(L(b))) b++;
      } else while (b < lines.length - 1 && !blank(b + 1)) b++;
      while (b > i && !L(b).trim()) b--;
      add('html', i, b);
      i = b + 1;
      continue;
    }
    if (QUOTE.test(l)) {
      let b = i,
        lazy = true;
      for (let j = i; j < lines.length; j++) {
        if (QUOTE.test(L(j))) {
          const inner = L(j).replace(/^ {0,3}> ?/, '');
          lazy = !!inner.trim() && !FENCE.test(inner) && !ATX.test(inner) && !RULE.test(inner) && !/^(?: {4}|\t)/.test(inner);
          b = j;
        } else if (!blank(j) && lazy && !opens(L(j), false)) b = j;
        else break;
      }
      add('blockquote', i, b);
      i = b + 1;
      continue;
    }
    if ((m = ITEM.exec(l))) {
      const r = list(i);
      add('list', i, r.end, {
        children: r.items.map(([a, b, lead]) => ({
          type: 'listItem',
          position: { start: { line: a + 1, offset: lines[a].from + lead }, end: { line: b + 1, offset: lines[b].to } },
        })),
      });
      i = r.end + 1;
      continue;
    }
    // paragraph, setext heading or link definitions
    let b = i,
      head = 0;
    while (b + 1 < lines.length && !blank(b + 1)) {
      const n = L(b + 1);
      const s = SETEXT.exec(n);
      if (s) {
        head = s[1][0] === '=' ? 1 : 2;
        b++;
        break;
      }
      if (opens(n, false)) break;
      b++;
    }
    let a = i;
    while (a <= b - (head ? 1 : 0) && DEF.test(L(a))) {
      add('definition', a, a);
      a++;
    }
    if (a > b) {
      i = b + 1;
      continue;
    }
    if (head && a === b) head = 0;
    add(head ? 'heading' : 'paragraph', a, b, head ? { depth: head } : {});
    i = b + 1;
  }
  return out;
  // A list: its items, each with the lines that belong to it.
  function list(i) {
    const items = [];
    const kind = m => (m[3] === undefined ? m[2] : m[4]);
    const first = ITEM.exec(L(i)),
      k = kind(first);
    let end = i,
      j = i;
    while (j < lines.length) {
      const m = ITEM.exec(L(j));
      if (!m || kind(m) !== k || RULE.test(L(j))) break;
      const start = j,
        rest = L(j).slice(m[0].length);
      const pre = width(L(j).slice(0, m[0].length - m[5].length));
      const gap = width(L(j).slice(0, m[0].length)) - pre;
      const need = !rest.trim() ? pre + 1 : gap > 4 ? pre + 1 : pre + gap;
      let b = j,
        fence = null,
        para = false;
      const look = s => {
        const f = FENCE.exec(s);
        if (fence) {
          if (f && f[2][0] === fence[0] && f[2].length >= fence.length && !s.slice(f[0].length).trim()) fence = null;
          para = false;
          return;
        }
        if (f) {
          fence = f[2];
          para = false;
          return;
        }
        const it = ITEM.exec(s);
        if (it && !RULE.test(s)) return look(s.slice(it[0].length));
        const q = /^ {0,3}> ?/.exec(s);
        if (q) return look(s.slice(q[0].length));
        para = !!s.trim() && !ATX.test(s) && !RULE.test(s) && html(s, false) < 0;
      };
      look(rest);
      const emptyStart = !rest.trim();
      j++;
      for (; j < lines.length; j++) {
        if (blank(j)) {
          if (emptyStart && j === start + 1) {
            para = false;
            let n = j;
            while (n < lines.length && blank(n)) n++;
            j = n;
            break;
          }
          if (!fence) para = false;
          continue;
        }
        const s = L(j),
          w = width(INDENT.exec(s)[0]);
        if (w >= need) {
          let cut = 0,
            q = 0;
          while (q < need) {
            q += s[cut] === '\t' ? 4 - (q % 4) : 1;
            cut++;
          }
          const inner = ' '.repeat(Math.max(0, q - need)) + s.slice(cut);
          const wasPara = para;
          if (wasPara && width(INDENT.exec(inner)[0]) >= 4) {
            b = j;
            continue;
          }
          look(/^ {4}/.test(inner) && !wasPara ? '' : inner.replace(/^ +/, x => (x.length > 3 ? x : x)));
          if (/^ {4,}/.test(inner) && !wasPara) {
            const t = inner.trim();
            nested(t, inner);
          }
          b = j;
          continue;
        }
        if (para && !opens(s, true) && !(b !== j - 1)) {
          b = j;
          continue;
        }
        break;
      }
      function nested(t, inner) {
        para = ITEM.test(t) || para ? true : false;
      }
      items.push([start, b, INDENT.exec(L(start))[0].length]);
      end = b;
      if (j < lines.length && !blank(j)) {
        const n = ITEM.exec(L(j));
        if (!n || kind(n) !== k || width(INDENT.exec(L(j))[0]) > 3 || RULE.test(L(j))) break;
      }
    }
    return { items, end };
  }
}
