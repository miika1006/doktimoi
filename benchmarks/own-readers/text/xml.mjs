/** XML to the small tree the Office readers walk. */
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const NAME = /[^\s/>=<'"]+/y;
const text = (s, bad) =>
  s.includes('&')
    ? s.replace(/&(?:#x([\da-fA-F]+)|#(\d+)|([^;&\s]+));|&/g, (m, h, d, n) =>
        h ? String.fromCodePoint(parseInt(h, 16)) : d ? String.fromCodePoint(Number(d)) : n && Object.hasOwn(ENT, n) ? ENT[n] : bad(m),
      )
    : s;
class Node {
  constructor(parent, type) {
    this.parentNode = parent;
    this.nodeType = type;
  }
  get firstChild() {
    return this.childNodes?.[0] ?? null;
  }
}
class Text extends Node {
  constructor(parent, data) {
    super(parent, 3);
    this.data = data;
  }
  get nodeName() {
    return '#text';
  }
  get textContent() {
    return this.data;
  }
}
class Element extends Node {
  constructor(parent, name, ns) {
    super(parent, 1);
    this.nodeName = name;
    const c = name.indexOf(':');
    this.prefix = c < 0 ? null : name.slice(0, c);
    this.localName = c < 0 ? name : name.slice(c + 1);
    this.attributes = [];
    this.childNodes = [];
    this.ns = ns;
  }
  get namespaceURI() {
    return this.ns[this.prefix ?? ''] ?? null;
  }
  getAttribute(n) {
    return this.attributes.find(a => a.name === n)?.value ?? null;
  }
  hasAttribute(n) {
    return this.attributes.some(a => a.name === n);
  }
  get textContent() {
    let s = '';
    for (const c of this.childNodes) s += c.textContent;
    return s;
  }
  getElementsByTagName(n) {
    const out = [];
    const walk = e => {
      for (const c of e.childNodes)
        if (c.nodeType === 1) {
          if (n === '*' || c.nodeName === n) out.push(c);
          walk(c);
        }
    };
    walk(this);
    return out;
  }
}
export function parse(s) {
  const fail = m => {
    throw new Error(`Invalid XML: ${m}`);
  };
  if (s.charCodeAt(0) === 0xfeff) s = s.slice(1);
  s = s.includes('\r') ? s.replace(/\r\n?/g, '\n') : s;
  const doc = new Element(null, '#document', { xml: 'http://www.w3.org/XML/1998/namespace' });
  doc.nodeType = 9;
  let at = doc,
    p = 0;
  const ent = m => fail(`unknown entity ${m}`);
  const add = d => {
    if (!d) return;
    if (at === doc) {
      if (d.trim()) fail('text outside the root');
      return;
    }
    const l = at.childNodes.at(-1);
    if (l?.nodeType === 3) l.data += d;
    else at.childNodes.push(new Text(at, d));
  };
  while (p < s.length) {
    const o = s.indexOf('<', p);
    if (o < 0) {
      add(text(s.slice(p), ent));
      break;
    }
    if (o > p) add(text(s.slice(p, o), ent));
    p = o;
    const c = s[p + 1];
    if (c === '/') {
      const e = s.indexOf('>', p);
      if (e < 0) fail('unclosed tag');
      if (at === doc || s.slice(p + 2, e).trimEnd() !== at.nodeName) fail(`unexpected </${s.slice(p + 2, e)}>`);
      at = at.parentNode;
      p = e + 1;
      continue;
    }
    if (c === '!') {
      if (s.startsWith('<!--', p)) {
        const e = s.indexOf('-->', p + 4);
        if (e < 0) fail('unclosed comment');
        p = e + 3;
      } else if (s.startsWith('<![CDATA[', p)) {
        const e = s.indexOf(']]>', p);
        if (e < 0) fail('unclosed CDATA');
        add(s.slice(p + 9, e));
        p = e + 3;
      } else fail('a document type is not accepted');
      continue;
    }
    if (c === '?') {
      const e = s.indexOf('?>', p);
      if (e < 0) fail('unclosed instruction');
      p = e + 2;
      continue;
    }
    NAME.lastIndex = p + 1;
    const m = NAME.exec(s);
    if (!m) fail('bad tag');
    const el = new Element(at, m[0], at.ns);
    p = NAME.lastIndex;
    for (;;) {
      while (s.charCodeAt(p) <= 32) p++;
      if (s[p] === '>') {
        p++;
        at.childNodes.push(el);
        if (at === doc) {
          if (doc.documentElement) fail('two roots');
          doc.documentElement = el;
        }
        at = el;
        break;
      }
      if (s[p] === '/' && s[p + 1] === '>') {
        p += 2;
        at.childNodes.push(el);
        if (at === doc) {
          if (doc.documentElement) fail('two roots');
          doc.documentElement = el;
        }
        break;
      }
      NAME.lastIndex = p;
      const a = NAME.exec(s);
      if (!a) fail('bad attribute');
      p = NAME.lastIndex;
      while (s.charCodeAt(p) <= 32) p++;
      if (s[p] !== '=') fail('attribute without a value');
      p++;
      while (s.charCodeAt(p) <= 32) p++;
      const q = s[p];
      if (q !== '"' && q !== "'") fail('unquoted attribute');
      const e = s.indexOf(q, p + 1);
      if (e < 0) fail('unclosed attribute');
      const raw = s.slice(p + 1, e);
      if (raw.includes('<')) fail('< in an attribute');
      const value = text(/[\n\t]/.test(raw) ? raw.replace(/[\n\t]/g, ' ') : raw, ent);
      if (el.hasAttribute(a[0])) fail('an attribute twice');
      const k = a[0].indexOf(':');
      el.attributes.push({ name: a[0], nodeName: a[0], value, localName: k < 0 ? a[0] : a[0].slice(k + 1), prefix: k < 0 ? null : a[0].slice(0, k) });
      if (a[0] === 'xmlns' || a[0].startsWith('xmlns:')) {
        if (el.ns === at.ns) el.ns = { ...at.ns };
        el.ns[a[0] === 'xmlns' ? '' : a[0].slice(6)] = value;
      }
      p = e + 1;
    }
  }
  if (at !== doc) fail(`<${at.nodeName}> is not closed`);
  if (!doc.documentElement) fail('no root');
  return doc;
}
