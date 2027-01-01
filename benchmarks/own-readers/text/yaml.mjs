/** YAML and JSON with the place of every value. */
const WS = c => c === ' ' || c === '\t',
  NL = c => c === '\n' || c === undefined,
  GAP = c => WS(c) || NL(c),
  FLOW = new Set(',[]{}');
const ESC = {
  0: '\0',
  a: '\x07',
  b: '\b',
  t: '\t',
  '\t': '\t',
  n: '\n',
  v: '\v',
  f: '\f',
  r: '\r',
  e: '\x1b',
  ' ': ' ',
  '"': '"',
  '/': '/',
  '\\': '\\',
  N: '\x85',
  _: '\xa0',
  L: '\u2028',
  P: '\u2029',
};
export function core(s) {
  if (/^(?:~|null|Null|NULL|)$/.test(s)) return null;
  if (/^(?:true|True|TRUE)$/.test(s)) return true;
  if (/^(?:false|False|FALSE)$/.test(s)) return false;
  if (/^[-+]?\d+$/.test(s)) return Number(s);
  if (/^0o[0-7]+$/.test(s)) return parseInt(s.slice(2), 8);
  if (/^0x[\da-fA-F]+$/.test(s)) return parseInt(s.slice(2), 16);
  if (/^[-+]?(?:\.\d+|\d+(?:\.\d*)?)(?:[eE][-+]?\d+)?$/.test(s)) return Number(s);
  if (/^[-+]?\.(?:inf|Inf|INF)$/.test(s)) return s[0] === '-' ? -Infinity : Infinity;
  if (/^\.(?:nan|NaN|NAN)$/.test(s)) return NaN;
  return s;
}
export function parseAll(text) {
  const s = text,
    docs = [];
  let p = text.charCodeAt(0) === 0xfeff ? 1 : 0,
    depth = 0;
  const col = q => q - (s.lastIndexOf('\n', q - 1) + 1);
  const fail = (m, at = p) => {
    const e = new Error(m);
    e.at = at;
    throw e;
  };
  const marker = q => (q === 0 || s[q - 1] === '\n') && (s.startsWith('---', q) || s.startsWith('...', q)) && GAP(s[q + 3]);
  // Passes blanks, line ends and comments; true when a line end was among them.
  const skip = () => {
    let nl = p === 0 || s[p - 1] === '\n';
    for (;;) {
      while (WS(s[p])) p++;
      if (s[p] === '#' && (p === 0 || GAP(s[p - 1]))) {
        while (!NL(s[p])) p++;
      }
      if (s[p] === '\n') {
        p++;
        nl = true;
        if (marker(p)) return true;
      } else return nl;
    }
  };
  const inline = () => {
    while (WS(s[p])) p++;
  };
  const tail = () => {
    const q = p;
    inline();
    if (s[p] === '#' && p > q) while (!NL(s[p])) p++;
    if (!NL(s[p])) fail('Unexpected text after a value');
  };
  const indentTabs = () => {
    const a = s.lastIndexOf('\n', p - 1) + 1;
    if (/^ *\t/.test(s.slice(a, p)) && !NL(s[p])) fail('Tabs are not allowed as indentation');
  };
  function props(n) {
    const o = {};
    for (;;) {
      if (s[p] === '&') {
        const a = ++p;
        while (!GAP(s[p]) && !FLOW.has(s[p])) p++;
        o.anchor = s.slice(a, p);
      } else if (s[p] === '!') {
        const a = p;
        if (s[p + 1] === '<') {
          while (s[p] !== '>' && !NL(s[p])) p++;
          p++;
        } else while (!GAP(s[p]) && !FLOW.has(s[p])) p++;
        o.tag = s.slice(a, p);
      } else break;
      if (!GAP(s[p]) && !FLOW.has(s[p])) fail('Text right after an anchor or tag');
      inline();
    }
    return o;
  }
  const scalar = (start, source, value, style) => ({ kind: 'scalar', start, end: p, source, value, style });
  function quoted(n, flow) {
    const q = s[p],
      start = p;
    let out = '',
      line = 0;
    p++;
    for (;;) {
      const c = s[p];
      if (c === undefined) fail('Missing closing quote', start);
      if (c === q) {
        if (q === "'" && s[p + 1] === "'") {
          out += "'";
          p += 2;
          continue;
        }
        p++;
        break;
      }
      if (c === '\n') {
        out = out.replace(/[ \t]+$/, m => (out.length - m.length < line ? out.slice(line) : ''));
        let k = 0;
        while (s[p] === '\n') {
          p++;
          k++;
          if (marker(p)) fail('Missing closing quote', start);
          while (WS(s[p])) p++;
          if (!NL(s[p]) && col(p) <= n && !flow) fail('Bad indentation in a quoted text');
        }
        out += k > 1 ? '\n'.repeat(k - 1) : ' ';
        line = out.length;
        continue;
      }
      if (c === '\\' && q === '"') {
        const e = s[p + 1];
        if (e === '\n') {
          p += 2;
          while (WS(s[p])) p++;
          let k = 0;
          while (s[p] === '\n') {
            p++;
            k++;
            while (WS(s[p])) p++;
          }
          out += '\n'.repeat(k);
          line = out.length;
          continue;
        }
        const w = { x: 2, u: 4, U: 8 }[e];
        if (w) {
          const h = s.slice(p + 2, p + 2 + w);
          if (!new RegExp(`^[\\da-fA-F]{${w}}$`).test(h)) fail('Bad escape');
          out += String.fromCodePoint(parseInt(h, 16));
          p += 2 + w;
        } else {
          if (!(e in ESC)) fail('Bad escape');
          out += ESC[e];
          p += 2;
        }
        line = out.length;
        continue;
      }
      out += c;
      p++;
    }
    return scalar(start, out, out, q);
  }
  function plain(n, flow, key) {
    const start = p;
    let out = '',
      end = p;
    for (;;) {
      let a = p;
      while (!NL(s[p])) {
        const c = s[p];
        if (c === ':' && (GAP(s[p + 1]) || (flow && FLOW.has(s[p + 1])))) break;
        if (c === '#' && WS(s[p - 1])) break;
        if (flow && FLOW.has(c)) break;
        p++;
      }
      let z = p;
      while (z > a && WS(s[z - 1])) z--;
      out += s.slice(a, z);
      end = z;
      if (key || !NL(s[p]) || s[p] === undefined) break;
      let k = 0,
        q = p;
      while (s[q] === '\n') {
        q++;
        k++;
        if (marker(q)) {
          k = -1;
          break;
        }
        while (WS(s[q])) q++;
      }
      if (k < 0 || s[q] === undefined || s[q] === '#' || (!flow && col(q) <= n) || (flow && FLOW.has(s[q])) || (s[q] === ':' && GAP(s[q + 1]) && flow)) break;
      if (!flow && implicit(q)) {
        p = q;
        fail('A key inside a text that runs over lines');
      }
      out += k > 1 ? '\n'.repeat(k - 1) : ' ';
      p = q;
    }
    p = end;
    const v = scalar(start, out, core(out), '');
    return v;
  }
  function literal(n) {
    const start = p,
      fold = s[p] === '>';
    p++;
    let chomp = '',
      ind = 0;
    for (let i = 0; i < 2; i++) {
      if (/[+-]/.test(s[p] ?? '')) chomp = s[p++];
      else if (/[1-9]/.test(s[p] ?? '')) ind = Number(s[p++]);
    }
    tail();
    const body = [];
    let q = p + 1,
      need = ind ? Math.max(0, n) + ind : 0,
      last = p,
      most = 0;
    while (q <= s.length && p < s.length) {
      if (q > s.length || (q === s.length && s[q - 1] === '\n')) break;
      if (marker(q)) break;
      let e = s.indexOf('\n', q);
      if (e < 0) e = s.length;
      const l = s.slice(q, e);
      let w = 0;
      while (l[w] === ' ') w++;
      if (w === l.length) {
        if (!need) most = Math.max(most, w);
        body.push(need && w > need ? l.slice(need) : '');
      } else {
        if (!need) {
          if (w <= n) break;
          if (most > w) fail('Empty lines before a text block are indented too far', q);
          need = w;
        }
        if (w < need) {
          if (w > n && l[w] !== '#' && l[w] !== '\t') fail('Bad indentation in a text block', q);
          break;
        }
        body.push(l.slice(need));
      }
      last = e;
      q = e + 1;
    }
    let trail = 0;
    while (body.length && body.at(-1) === '') {
      body.pop();
      trail++;
    }
    let out = '';
    if (!fold) out = body.join('\n');
    else {
      let prev = null,
        empties = 0;
      for (const l of body) {
        if (l === '') {
          empties++;
          continue;
        }
        const more = WS(l[0]);
        if (prev === null) out += '\n'.repeat(empties);
        else out += more || WS(prev[0]) ? '\n'.repeat(empties + 1) : empties ? '\n'.repeat(empties) : ' ';
        out += l;
        prev = l;
        empties = 0;
      }
    }
    const ended = s[last] === '\n';
    if (body.length) out += chomp === '-' ? '' : chomp === '+' ? '\n'.repeat(trail + (ended || trail ? 1 : 0)) : ended || trail ? '\n' : '';
    else out = chomp === '+' ? '\n'.repeat(trail) : '';
    p = Math.min(last, s.length);
    const v = scalar(start, out, out, fold ? '>' : '|');
    return v;
  }
  function flow(n) {
    if (++depth > 200) fail('Nested too deeply');
    const start = p,
      map = s[p] === '{',
      close = map ? '}' : ']';
    p++;
    const items = [];
    let comma = true;
    for (;;) {
      skip();
      if (s[p] === undefined || marker(p)) fail('Missing closing bracket', start);
      if (col(p) <= n && s[p] !== close && n >= 0) fail('Bad indentation in brackets');
      if (s[p] === close) {
        p++;
        break;
      }
      if (s[p] === ',') {
        if (comma) fail('Unexpected comma');
        comma = true;
        p++;
        continue;
      }
      if (!comma) fail('Missing comma between items');
      comma = false;
      const a = p;
      let explicit = false;
      if (s[p] === '?' && GAP(s[p + 1])) {
        explicit = true;
        p++;
        skip();
      }
      const k =
        (s[p] === ':' && (GAP(s[p + 1]) || FLOW.has(s[p + 1]))) || s[p] === ',' || s[p] === close
          ? { kind: 'scalar', start: p, end: p, source: '', value: null, style: '' }
          : flowNode(n);
      const back = p,
        nl = skip();
      const quotedKey = k.kind !== 'scalar' || k.style === '"' || k.style === "'";
      if (s[p] === ':' && (GAP(s[p + 1]) || FLOW.has(s[p + 1]) || (quotedKey && (map || back === p))) && (map || explicit || !s.slice(a, p).includes('\n'))) {
        p++;
        const at = p;
        skip();
        let v = s[p] === ',' || s[p] === close ? { kind: 'scalar', start: at, end: at, source: '', value: null, style: '' } : flowNode(n);
        if (v.start === at) p = Math.max(p, at);
        const pair = { key: k, value: v };
        items.push(map ? pair : { kind: 'map', start: a, end: v.end, items: [pair] });
      } else {
        p = back;
        items.push(
          map || explicit
            ? map
              ? { key: k, value: { kind: 'scalar', start: p, end: p, source: '', value: null, style: '' } }
              : { kind: 'map', start: a, end: p, items: [{ key: k, value: null }] }
            : k,
        );
      }
    }
    depth--;
    return { kind: map ? 'map' : 'seq', start, end: p, items, flow: true };
  }
  function flowNode(n) {
    const start = p,
      o = props(n);
    if (o.anchor !== undefined || o.tag) {
      skip();
      if (s[p] === ',' || s[p] === ']' || s[p] === '}' || (s[p] === ':' && GAP(s[p + 1])))
        return { kind: 'scalar', start: p, end: p, source: '', value: o.tag === '!!str' ? '' : null, style: '', ...o };
    }
    const c = s[p];
    let v;
    if (c === '[' || c === '{') v = flow(n);
    else if (c === '"' || c === "'") v = quoted(n, true);
    else if (c === '*') v = alias();
    else {
      if (/[%@`|>&!]/.test(c) || (c === '-' && (GAP(s[p + 1]) || FLOW.has(s[p + 1])))) fail('A text cannot start with this character');
      v = plain(n, true);
      if (!v.source) fail('Missing value');
    }
    return tagged(v, o);
  }
  function alias() {
    const start = p++;
    while (!GAP(s[p]) && !FLOW.has(s[p])) p++;
    return { kind: 'alias', start, end: p, source: s.slice(start + 1, p) };
  }
  const tagged = (v, o) => {
    if (o.anchor !== undefined) {
      v.anchor = o.anchor;
    }
    if (o.tag) {
      v.tag = o.tag;
      if (v.kind === 'scalar' && v.style === '') {
        if (o.tag === '!!str' || o.tag === '!' || !o.tag.startsWith('!!')) v.value = v.source;
      }
    }
    return v;
  };
  // Whether a key of a block map starts at q: one line, then a colon and a blank.
  function implicit(q) {
    const c = s[q];
    if (NL(c)) return false;
    if (c === '"' || c === "'") {
      let r = q + 1;
      while (!NL(s[r]) && s[r] !== c) r += c === '"' && s[r] === '\\' ? 2 : 1;
      while (c === "'" && s[r] === "'" && s[r + 1] === "'") {
        r += 2;
        while (!NL(s[r]) && s[r] !== c) r++;
      }
      if (s[r] !== c) return false;
      r++;
      while (WS(s[r])) r++;
      return s[r] === ':' && GAP(s[r + 1]);
    }
    if (c === '[' || c === '{') {
      const keep = p,
        dd = depth;
      try {
        p = q;
        flow(-1);
        if (s.slice(q, p).includes('\n')) return false;
        inline();
        return s[p] === ':' && GAP(s[p + 1]);
      } catch {
        return false;
      } finally {
        p = keep;
        depth = dd;
      }
    }
    if (c === '&' || c === '!') {
      const keep = p;
      try {
        p = q;
        props(-1);
        return !NL(s[p]) && (s[p] === ':' ? GAP(s[p + 1]) : implicit(p));
      } catch {
        return false;
      } finally {
        p = keep;
      }
    }
    if (/[,\]}#|>%@`]/.test(c)) return false;
    if (/[-?]/.test(c) && GAP(s[q + 1])) return false;
    for (let r = q; !NL(s[r]); r++) {
      if (s[r] === ':' && GAP(s[r + 1])) return true;
      if (s[r] === '#' && WS(s[r - 1])) return false;
    }
    return false;
  }
  // A node below indentation n; `same` lets a sequence start at n itself, as the value of a key may.
  function block(n, same) {
    if (++depth > 200) fail('Nested too deeply');
    try {
      let start = p;
      const nl0 = skip();
      let o = {};
      if (p >= s.length || marker(p)) return empty(start);
      let c = col(p);
      const seq = () => s[p] === '-' && GAP(s[p + 1]);
      if (nl0 && (c < n || (c === n && !(same && seq())))) return empty(start);
      if (nl0) indentTabs();
      let fresh = nl0 || (n < 0 && p === 0);
      const at = p;
      if ((s[p] === '&' || s[p] === '!') && !(nl0 || inSeq) | (s[p] === '&' || s[p] === '!') && !implicit(p)) {
        o = props(n);
        const mid = p,
          nl = NL(s[p]) || s[p] === '#' ? skip() : false;
        if (nl) {
          if (p >= s.length || marker(p)) {
            p = mid;
            return tagged({ ...empty(mid), start: at }, o);
          }
          c = col(p);
          if (c < n || (c === n && !(same && seq()))) {
            p = mid;
            return tagged({ ...empty(mid), start: at }, o);
          }
          indentTabs();
          fresh = true;
          if (s[p] === '&' || s[p] === '!') {
            if (!implicit(p)) {
              const more = props(n);
              o = { ...more, ...o };
              if (NL(s[p])) {
                skip();
                c = col(p);
              }
            }
          }
        } else if (seq()) fail('A list cannot start on the line of its anchor');
        else if (implicit(p)) fresh = false;
      }
      c = col(p);
      if (seq() && (fresh || inSeq)) {
        const items = [],
          a = p;
        for (;;) {
          const from = p;
          p++;
          const was = inSeq;
          inSeq = true;
          const v = block(c);
          inSeq = was;
          v.from = from;
          items.push(v);
          const end = p;
          skip();
          if (p >= s.length || marker(p) || col(p) < c) {
            p = end;
            break;
          }
          indentTabs();
          if (col(p) !== c || !seq()) {
            if (col(p) === c && same && c === n) {
              p = end;
              break;
            }
            fail('A list item must start at the same column');
          }
        }
        return tagged({ kind: 'seq', start: a, end: p, items }, o);
      }
      if ((fresh || inSeq) && (implicit(p) || (s[p] === '?' && GAP(s[p + 1])) || (s[p] === ':' && GAP(s[p + 1])))) {
        const items = [],
          a = p;
        const was = inSeq;
        for (;;) {
          let k, v;
          inSeq = false;
          if (s[p] === '?' && GAP(s[p + 1])) {
            p++;
            inSeq = true;
            k = block(c, true);
            inSeq = false;
            const end = p;
            skip();
            if (col(p) === c && s[p] === ':' && GAP(s[p + 1])) {
              p++;
              inSeq = true;
              v = block(c, true);
              inSeq = false;
            } else {
              p = end;
              v = empty(end);
            }
          } else {
            const q = props(n);
            k =
              s[p] === ':' && GAP(s[p + 1])
                ? empty(p)
                : s[p] === '"' || s[p] === "'"
                  ? quoted(-1)
                  : s[p] === '[' || s[p] === '{'
                    ? flow(-1)
                    : s[p] === '*'
                      ? alias()
                      : plain(-1, false, true);
            tagged(k, q);
            inline();
            if (s[p] !== ':') fail('Missing colon after a key');
            p++;
            v = block(c, true);
          }
          items.push({ key: k, value: v });
          const end = p;
          skip();
          if (p >= s.length || marker(p) || col(p) < c) {
            p = end;
            break;
          }
          indentTabs();
          if (col(p) > c) fail('All keys of a map must start at the same column');
          if (col(p) === n && !fresh && !was) {
            p = end;
            break;
          }
          if (!(implicit(p) || (/[?:]/.test(s[p]) && GAP(s[p + 1])))) fail('Missing colon after a key');
        }
        inSeq = was;
        return tagged({ kind: 'map', start: a, end: p, items }, o);
      }
      let v;
      const ch = s[p];
      if (ch === '|' || ch === '>') return tagged(literal(n), o);
      if (ch === '"' || ch === "'") {
        v = quoted(n);
      } else if (ch === '[' || ch === '{') v = flow(n);
      else if (ch === '*') {
        if (o.anchor !== undefined) fail('An alias cannot have an anchor');
        v = alias();
      } else {
        if ((/[%@`,\]}]/.test(ch) && ch !== '%') || (ch === '%' && nl0 && c === 0)) fail('A text cannot start with this character');
        if (seq()) fail('A list cannot start here');
        v = plain(n);
      }
      const end = p;
      tail();
      p = end;
      return tagged(v, o);
    } finally {
      depth--;
    }
  }
  let inSeq = false;
  const empty = at => ({ kind: 'scalar', start: at, end: at, source: '', value: null, style: '' });
  for (let first = true; ; first = false) {
    const doc = { errors: [], contents: null };
    try {
      let start = p;
      for (;;) {
        const a = p;
        skip();
        if (s[p] === '%' && col(p) === 0) {
          while (!NL(s[p])) p++;
          doc.directive = true;
          continue;
        }
        if (p < s.length) p = Math.max(a, s.lastIndexOf('\n', p - 1) + 1);
        break;
      }
      if (p >= s.length) {
        if (first || doc.directive) {
          if (doc.directive) fail('Missing document after directives');
          docs.push(doc);
        }
        break;
      }
      let explicit = false;
      if (s.startsWith('---', p) && marker(p)) {
        p += 3;
        explicit = true;
      } else if (doc.directive) fail('Missing --- after directives');
      if (marker(p) && s[p] === '.') {
        p += 3;
        tail();
        if (first && !explicit) {
        }
        continue;
      }
      if (!explicit || !marker(p)) {
        inSeq = false;
        const c0 = p;
        doc.contents = block(-1);
      }
      const q = p;
      skip();
      if (p < s.length && !marker(p)) fail('Unexpected text after the document');
      docs.push(doc);
      while (p < s.length && s.startsWith('...', p) && marker(p)) {
        p += 3;
        tail();
        skip();
      }
      if (p >= s.length) break;
    } catch (e) {
      if (e.at === undefined) throw e;
      doc.errors.push({ message: e.message, at: e.at });
      docs.push(doc);
      const m = /^(?:---|\.\.\.)(?=\s|$)/gm;
      m.lastIndex = Math.max(p, e.at) + 1;
      const r = m.exec(s);
      if (!r) break;
      p = r.index;
      if (s[p] === '.') p += 3;
    }
  }
  return docs;
}
export function toJS(node, anchors = new Map()) {
  if (!node) return null;
  const keep = v => {
    if (node.anchor !== undefined) anchors.set(node.anchor, v);
    return v;
  };
  if (node.kind === 'scalar') return keep(node.value);
  if (node.kind === 'alias') return anchors.has(node.source) ? anchors.get(node.source) : '*' + node.source;
  if (node.kind === 'seq') {
    const a = keep([]);
    for (const i of node.items) a.push(toJS(i, anchors));
    return a;
  }
  const m = keep({});
  for (const { key, value } of node.items) {
    const k = toJS(key, anchors);
    m[k === null ? '' : typeof k === 'object' ? JSON.stringify(k) : String(k)] = toJS(value, anchors);
  }
  return m;
}
