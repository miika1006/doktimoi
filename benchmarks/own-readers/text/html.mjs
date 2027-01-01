/** HTML to headings, paragraphs, list items, code and table rows. */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
const NAMED = new URL('../work/named-characters.json', import.meta.url);
if (!fs.existsSync(NAMED)) {
  fs.mkdirSync(new URL('.', NAMED), { recursive: true });
  fs.writeFileSync(NAMED, execFileSync('python3', ['-I', '-c', 'import json,html.entities as h; print(json.dumps(h.html5))']));
}
const ENT = JSON.parse(fs.readFileSync(NAMED));
const C1 = '€\x81‚ƒ„…†‡ˆ‰Š‹Œ\x8dŽ\x8f\x90‘’“”•–—˜™š›œ\x9džŸ';
const text = (s, attr) =>
  s.includes('&')
    ? s.replace(/&(?:#[xX]([\da-fA-F]+);?|#(\d+);?|([a-zA-Z][a-zA-Z\d]*);?)/g, (m, h, d, n, at) => {
        if (!n) {
          const c = h ? parseInt(h, 16) : Number(d);
          return c >= 128 && c < 160 ? C1[c - 128] : !c || c > 0x10ffff || (c >= 0xd800 && c < 0xe000) ? '\ufffd' : String.fromCodePoint(c);
        }
        if (m.endsWith(';') && ENT[n + ';']) return ENT[n + ';'];
        for (let k = n.length; k > 1; k--) {
          const e = ENT[n.slice(0, k)];
          if (e) {
            if (attr && (k < n.length || s[at + m.length] === '=')) return m;
            return e + n.slice(k) + (m.endsWith(';') ? ';' : '');
          }
        }
        return m;
      })
    : s;
const VOID = new Set('area base br col embed hr img input link meta param source track wbr basefont bgsound frame keygen'.split(' ')),
  RAW = new Set('script style xmp iframe noembed noframes'.split(' ')),
  RC = new Set(['textarea', 'title']);
const BLOCK = new Set(
  'address article aside blockquote body center details dialog dd div dl dt fieldset figcaption figure footer form h1 h2 h3 h4 h5 h6 header hgroup hr html legend li main menu nav ol p pre section summary table tbody td tfoot th thead tr ul caption title noscript'.split(
    ' ',
  ),
);
const CLOSE_P = new Set(
  'address article aside blockquote center details dialog dir div dl fieldset figcaption figure footer form h1 h2 h3 h4 h5 h6 header hgroup hr main menu nav ol p pre section summary table ul li dd dt listing'.split(
    ' ',
  ),
);
/** A tree of { name, attrs, kids } and strings, with the tags HTML lets an author leave out. */
export function tree(s) {
  const root = { name: '#', attrs: {}, kids: [], up: null };
  let at = root,
    p = 0;
  const open = (names, stop) => {
    for (let e = at; e !== root; e = e.up) {
      if (names.includes(e.name)) return e;
      if (stop.includes(e.name)) return null;
    }
    return null;
  };
  const close = (names, stop) => {
    const e = open(names, stop);
    if (e) at = e.up;
    return !!e;
  };
  const ATTR = /[\s/]*([^\s=>/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]*)))?/y;
  const T = ['table', 'td', 'th', 'caption', 'html', 'template'];
  while (p < s.length) {
    const o = s.indexOf('<', p);
    if (o < 0) {
      at.kids.push(text(s.slice(p)));
      break;
    }
    const c = s[o + 1];
    if (!/[a-zA-Z/!?]/.test(c ?? '') || (c === '/' && !/[a-zA-Z]/.test(s[o + 2] ?? ''))) {
      if (c === '/') {
        at.kids.push(text(s.slice(p, o)));
        const e = s.indexOf('>', o);
        p = e < 0 ? s.length : e + 1;
        continue;
      }
      at.kids.push(text(s.slice(p, o + 1)));
      p = o + 1;
      continue;
    }
    if (o > p) at.kids.push(text(s.slice(p, o)));
    if (c === '!' || c === '?') {
      if (s.startsWith('<!--', o)) {
        const e = s.indexOf('-->', o + 4);
        p = s.startsWith('<!-->', o) ? o + 5 : e < 0 ? s.length : e + 3;
      } else if (s.startsWith('<![CDATA[', o)) {
        const e = s.indexOf(']]>', o);
        if (/^(svg|math)$/.test(at.name) || open(['svg', 'math'], [])) at.kids.push(s.slice(o + 9, e < 0 ? s.length : e));
        p = e < 0 ? s.length : e + 3;
      } else {
        const e = s.indexOf('>', o);
        p = e < 0 ? s.length : e + 1;
      }
      continue;
    }
    if (c === '/') {
      const m = /[^\s/>]+/y;
      m.lastIndex = o + 2;
      const n = m.exec(s)[0].toLowerCase();
      const e = s.indexOf('>', o);
      p = e < 0 ? s.length : e + 1;
      if (n === 'p' && !open(['p'], T)) {
        at.kids.push({ name: 'p', attrs: {}, kids: [], up: at });
        continue;
      }
      if (n === 'br') {
        at.kids.push({ name: 'br', attrs: {}, kids: [], up: at });
        continue;
      }
      if (/^h[1-6]$/.test(n)) {
        close(['h1', 'h2', 'h3', 'h4', 'h5', 'h6'], T);
        continue;
      }
      if (/^(table|tr|td|th|tbody|thead|tfoot|caption)$/.test(n)) {
        close([n], n === 'table' ? [] : ['table']);
        continue;
      }
      if (BLOCK.has(n)) {
        close([n], n === 'li' ? ['ul', 'ol', ...T] : T);
        continue;
      }
      const f = open([n], [...T, 'div', 'p', 'li', 'section', 'article', 'blockquote', 'pre', 'dd', 'dt']);
      if (f) at = f.up;
      else {
        const g = open([n], T);
        if (g) {
          /* formatting that crosses a block: close it where it is, keep the block open */ g.dead = true;
        }
      }
      continue;
    }
    const m = /[^\s/>]+/y;
    m.lastIndex = o + 1;
    const n = m.exec(s)[0].toLowerCase();
    ATTR.lastIndex = m.lastIndex;
    const attrs = {};
    let self = false;
    for (;;) {
      const save = ATTR.lastIndex;
      while (/[\s/]/.test(s[ATTR.lastIndex] ?? '')) {
        self = s[ATTR.lastIndex] === '/' && s[ATTR.lastIndex + 1] === '>';
        ATTR.lastIndex++;
        if (self) break;
      }
      if (self || s[ATTR.lastIndex] === '>' || ATTR.lastIndex >= s.length) {
        p = ATTR.lastIndex + 1;
        break;
      }
      const a = ATTR.exec(s);
      if (!a) {
        const e = s.indexOf('>', save);
        p = e < 0 ? s.length : e + 1;
        break;
      }
      const k = a[1].toLowerCase();
      if (!(k in attrs)) attrs[k] = text(a[2] ?? a[3] ?? a[4] ?? '', true);
    }
    const foreign = !!open(['svg', 'math'], []);
    if (!foreign) {
      if (CLOSE_P.has(n)) close(['p'], T.concat('button'));
      if (n === 'li') close(['li'], ['ul', 'ol', 'menu', ...T]);
      else if (n === 'dd' || n === 'dt') close(['dd', 'dt'], ['dl', ...T]);
      else if (n === 'option') close(['option'], ['select']);
      else if (n === 'tr') {
        close(['tr'], ['table']);
      } else if (n === 'td' || n === 'th') {
        close(['td', 'th'], ['table', 'tr']);
      } else if (/^(tbody|thead|tfoot)$/.test(n)) close(['tbody', 'thead', 'tfoot'], ['table']);
      else if (/^h[1-6]$/.test(n) && /^h[1-6]$/.test(at.name)) at = at.up;
      else if (n === 'a') {
        const f = open(['a'], [...T, 'div', 'li', 'p']);
        if (f) at = f.up;
      }
    }
    const el = { name: n, attrs, kids: [], up: at };
    at.kids.push(el);
    if (foreign ? self : VOID.has(n)) continue;
    if (!foreign && (RAW.has(n) || RC.has(n))) {
      const re = new RegExp(`</${n}(?=[\\s/>])`, 'ig');
      re.lastIndex = p;
      const e = re.exec(s),
        z = e ? e.index : s.length;
      el.kids.push(RC.has(n) ? text(s.slice(p, z)) : s.slice(p, z));
      const g = s.indexOf('>', z);
      p = g < 0 ? s.length : g + 1;
      continue;
    }
    at = el;
    if (n === 'pre' || n === 'textarea' || n === 'listing') {
      if (s[p] === '\n') p++;
      else if (s[p] === '\r') p += s[p + 1] === '\n' ? 2 : 1;
    }
  }
  return root;
}
export function blocks(s) {
  const out = [];
  const cur = { t: '' };
  let ctx = { h: 0, li: '', cell: null };
  const ws = t => t.replace(/[ \t\n\f\r]+/g, ' ');
  const flush = () => {
    const t = cur.t.replace(/ *\n */g, '\n').trim();
    cur.t = '';
    if (!t) return;
    if (ctx.cell) ctx.cell.push(t);
    else out.push({ h: ctx.h, text: ctx.li + t });
    if (ctx.li) ctx = { ...ctx, li: '' };
  };
  const plain = e => (typeof e === 'string' ? e : e.name === 'br' ? '\n' : /^(script|style|template)$/.test(e.name) ? '' : e.kids.map(plain).join(''));
  const walk = e => {
    if (typeof e === 'string') {
      const t = ws(e);
      cur.t += cur.t === '' || /\s$/.test(cur.t) ? t.trimStart() : t;
      return;
    }
    const n = e.name;
    if (/^(script|style|template)$/.test(n)) return;
    if (n === 'br') {
      cur.t += '\n';
      return;
    }
    if (n === 'img') {
      const src = e.attrs.src ?? '';
      cur.t += `[image: ${JSON.stringify(e.attrs.alt ?? '')}; ${/^data:/i.test(src) ? 'embedded data' : JSON.stringify(src)}]`;
      return;
    }
    if (n === 'input' && e.attrs.type?.toLowerCase() === 'checkbox') {
      cur.t += 'checked' in e.attrs ? '[x] ' : '[ ] ';
      return;
    }
    if (n === 'math') {
      cur.t += plain(e);
      return;
    }
    if (n === 'pre') {
      flush();
      const t = plain(e).replace(/\n$/, '');
      if (t.trim()) {
        if (ctx.cell) ctx.cell.push(t);
        else out.push({ code: true, text: t });
      }
      return;
    }
    if (n === 'tr') {
      flush();
      const keep = ctx,
        cells = [];
      for (const c of e.kids)
        if (c.name === 'td' || c.name === 'th') {
          ctx = { h: 0, li: '', cell: [] };
          for (const k of c.kids) walk(k);
          flush();
          cells.push({ head: c.name === 'th', text: ctx.cell.join('\n') });
        }
      ctx = keep;
      if (cells.length) out.push({ row: cells });
      return;
    }
    const block = BLOCK.has(n);
    if (block) flush();
    const keep = ctx;
    if (/^h[1-6]$/.test(n)) ctx = { ...ctx, h: Number(n[1]) };
    else if (n === 'title') ctx = { ...ctx, h: 1 };
    else if (n === 'li') ctx = { ...ctx, li: '- ' };
    if (n === 'sup' || n === 'sub') cur.t += `<${n}>`;
    for (const k of e.kids) walk(k);
    if (n === 'sup' || n === 'sub') cur.t += `</${n}>`;
    if (block) flush();
    if (block) ctx = keep;
  };
  for (const k of tree(s).kids) walk(k);
  flush();
  return out;
}
