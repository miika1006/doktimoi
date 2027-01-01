/** The rules of .gitignore. */
const source = p => {
  let r = '',
    i = 0;
  while (i < p.length) {
    const c = p[i];
    if (c === '*') {
      if (p[i + 1] === '*' && (i === 0 || p[i - 1] === '/') && (i + 2 === p.length || p[i + 2] === '/')) {
        if (i + 2 === p.length) {
          r += '.+';
          i += 2;
        } else {
          r += '(?:[^/]+/)*';
          i += 3;
        }
      } else {
        while (p[i] === '*') i++;
        r += '[^/]*';
      }
    } else if (c === '?') {
      r += '[^/]';
      i++;
    } else if (c === '[') {
      let e = i + 1;
      if (p[e] === '!' || p[e] === '^') e++;
      if (p[e] === ']') e++;
      while (e < p.length && p[e] !== ']') e += p[e] === '\\' ? 2 : 1;
      if (e >= p.length) return null;
      let set = p
        .slice(i + 1, e)
        .replace(/^[!^]/, '^')
        .replace(/\[:(\w+):\]/g, (m, n) => ({ alpha: 'a-zA-Z', digit: '0-9', alnum: 'a-zA-Z0-9', upper: 'A-Z', lower: 'a-z', space: '\\s' })[n] ?? '')
        .replace(/(?<!\\)\[/g, '\\[');
      if (set.startsWith('^]')) set = '^\\]' + set.slice(2);
      else if (set.startsWith(']')) set = '\\]' + set.slice(1);
      r += `(?!/)[${set}]`;
      i = e + 1;
    } else if (c === '\\') {
      if (i + 1 >= p.length) return null;
      r += p[i + 1].replace(/[\\^$.*+?()[\]{}|/]/g, '\\$&');
      i += 2;
    } else {
      r += c.replace(/[\\^$.*+?()[\]{}|/]/g, '\\$&');
      i++;
    }
  }
  return r;
};
export function rules(text, insensitive = true) {
  const list = [];
  for (let l of text.replace(/^\uFEFF/, '').split(/\r?\n/)) {
    l = l.replace(/(?<!\\)((?:\\\\)*) +$/, '$1');
    if (!l || l[0] === '#') continue;
    const not = l[0] === '!';
    if (not) l = l.slice(1);
    const dir = l.endsWith('/');
    if (dir) l = l.slice(0, -1);
    if (!l) continue;
    const anchored = l.includes('/');
    const s = source(l.replace(/^\//, ''));
    if (s === null) continue;
    try {
      list.push({ not, dir, re: new RegExp(`^${anchored ? '' : '(?:.*/)?'}${s}$`, insensitive ? 'is' : 's') });
    } catch {
      /* an unusable range matches nothing */
    }
  }
  const test = (p, folder) => {
    let r = 0;
    for (const x of list) if ((!x.dir || folder) && x.re.test(p)) r = x.not ? -1 : 1;
    return r;
  };
  /** 1 when ignored, -1 when a rule takes it back, 0 when no rule speaks of it. A file below an ignored folder stays ignored. */
  return path => {
    const folder = path.endsWith('/'),
      parts = (folder ? path.slice(0, -1) : path).split('/');
    let r = 0;
    for (let i = 1; i <= parts.length; i++) {
      r = test(parts.slice(0, i).join('/'), i < parts.length || folder);
      if (r === 1) return 1;
    }
    return r;
  };
}
