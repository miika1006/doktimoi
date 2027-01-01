/** Word (.docx) to lines: counts list and heading numbers as Word does, keeps notes, comments, headers, footers, text boxes and chart texts. */
import { library } from '../paths.mjs';
import { createRequire } from 'node:module';
import { inflateRawSync } from 'node:zlib';
const require = library;
const { DOMParser } = require('@xmldom/xmldom');

/** Reads a ZIP archive's parts through its central directory, with Node's own zlib. */
export function openZip(buffer, limit = 64 << 20) {
  let end = buffer.length - 22;
  while (end >= 0 && buffer.readUInt32LE(end) !== 0x06054b50) end--;
  if (end < 0) throw new Error('Not a ZIP archive');
  const parts = new Map();
  for (let i = buffer.readUInt16LE(end + 10), at = buffer.readUInt32LE(end + 16); i > 0; i--) {
    if (buffer.readUInt32LE(at) !== 0x02014b50) throw new Error('Damaged ZIP directory');
    const n = buffer.readUInt16LE(at + 28),
      x = buffer.readUInt16LE(at + 30),
      c = buffer.readUInt16LE(at + 32);
    parts.set(buffer.toString('utf8', at + 46, at + 46 + n), {
      method: buffer.readUInt16LE(at + 10),
      packed: buffer.readUInt32LE(at + 20),
      start: buffer.readUInt32LE(at + 42),
    });
    at += 46 + n + x + c;
  }
  return {
    names: [...parts.keys()],
    read(name) {
      const p = parts.get(name);
      if (!p) return null;
      const from = p.start + 30 + buffer.readUInt16LE(p.start + 26) + buffer.readUInt16LE(p.start + 28),
        data = buffer.subarray(from, from + p.packed);
      return p.method === 0 ? data : inflateRawSync(data, { maxOutputLength: limit });
    },
  };
}
const parse = b => b && new DOMParser({ onError() {} }).parseFromString(b.toString('utf8').replace(/^\uFEFF/, ''), 'text/xml').documentElement;
const kids = n => {
  const r = [];
  for (let c = n?.firstChild; c; c = c.nextSibling) if (c.nodeType === 1) r.push(c);
  return r;
};
const kid = (n, name) => {
  for (let c = n?.firstChild; c; c = c.nextSibling) if (c.nodeType === 1 && c.localName === name) return c;
  return null;
};
const val = (n, name = 'val') => {
  if (!n) return undefined;
  for (const a of Array.from(n.attributes)) if (a.localName === name) return a.value;
};
const on = n => n && !['0', 'false', 'off', 'none'].includes(val(n) ?? '1');
const roman = n =>
  [
    [1000, 'm'],
    [900, 'cm'],
    [500, 'd'],
    [400, 'cd'],
    [100, 'c'],
    [90, 'xc'],
    [50, 'l'],
    [40, 'xl'],
    [10, 'x'],
    [9, 'ix'],
    [5, 'v'],
    [4, 'iv'],
    [1, 'i'],
  ].reduce((s, [v, r]) => {
    while (n >= v) {
      s += r;
      n -= v;
    }
    return s;
  }, '');
const letter = n => String.fromCharCode(97 + ((n - 1) % 26)).repeat(Math.ceil(n / 26));
const figure = (n, f) =>
  f === 'lowerLetter'
    ? letter(n)
    : f === 'upperLetter'
      ? letter(n).toUpperCase()
      : f === 'lowerRoman'
        ? roman(n)
        : f === 'upperRoman'
          ? roman(n).toUpperCase()
          : f === 'decimalZero'
            ? String(n).padStart(2, '0')
            : String(n);

export function word(buffer) {
  const zip = openZip(buffer),
    part = n => parse(zip.read('word/' + n));
  const styles = new Map();
  for (const s of kids(part('styles.xml')).filter(x => x.localName === 'style'))
    styles.set(val(s, 'styleId'), { name: val(kid(s, 'name')) ?? '', based: val(kid(s, 'basedOn')), p: kid(s, 'pPr') });
  const up = function* (id) {
    for (let s = styles.get(id), n = 0; s && n < 12; s = styles.get(s.based), n++) yield s;
  };
  const numbering = part('numbering.xml'),
    abstract = new Map(),
    nums = new Map();
  const level = l => ({
    format: val(kid(l, 'numFmt')) ?? 'decimal',
    text: val(kid(l, 'lvlText')) ?? '',
    start: Number(val(kid(l, 'start')) ?? 1),
    restart: val(kid(l, 'lvlRestart')),
    legal: on(kid(l, 'isLgl')),
  });
  for (const a of kids(numbering)) {
    if (a.localName === 'abstractNum')
      abstract.set(val(a, 'abstractNumId'), {
        link: val(kid(a, 'numStyleLink')),
        style: val(kid(a, 'styleLink')),
        levels: new Map(
          kids(a)
            .filter(x => x.localName === 'lvl')
            .map(l => [Number(val(l, 'ilvl')), level(l)]),
        ),
        byStyle: new Map(
          kids(a)
            .filter(x => x.localName === 'lvl' && kid(x, 'pStyle'))
            .map(l => [val(kid(l, 'pStyle')), Number(val(l, 'ilvl'))]),
        ),
      });
    if (a.localName === 'num')
      nums.set(val(a, 'numId'), {
        abstract: val(kid(a, 'abstractNumId')),
        over: new Map(
          kids(a)
            .filter(x => x.localName === 'lvlOverride')
            .map(o => [Number(val(o, 'ilvl')), { start: val(kid(o, 'startOverride')), level: kid(o, 'lvl') && level(kid(o, 'lvl')) }]),
        ),
      });
  }
  const counts = new Map(),
    started = new Set();
  function label(numId, ilvl) {
    const num = nums.get(numId);
    if (!num) return null;
    let a = abstract.get(num.abstract),
      key = num.abstract;
    if (a?.link)
      for (const [k, x] of abstract)
        if (x.style === a.link) {
          a = x;
          key = k;
        }
    const at = i => num.over.get(i)?.level ?? a?.levels.get(i),
      lv = at(ilvl);
    if (!lv) return null;
    const c = counts.get(key) ?? [];
    counts.set(key, c);
    const fresh = num.over.get(ilvl)?.start;
    if (fresh !== undefined && !started.has(numId + '/' + ilvl)) {
      started.add(numId + '/' + ilvl);
      c[ilvl] = Number(fresh);
    } else c[ilvl] = c[ilvl] === undefined ? lv.start : c[ilvl] + 1;
    for (let i = ilvl + 1; i < 9; i++) if (at(i)?.restart !== '0') c[i] = undefined;
    if (lv.format === 'bullet') return '-';
    if (lv.format === 'none') return lv.text.replace(/%\d/g, '').trim() || null;
    return (
      lv.text
        .replace(/%(\d)/g, (_, d) => {
          const i = d - 1,
            x = at(i);
          return figure(c[i] ?? x?.start ?? 1, lv.legal ? 'decimal' : x?.format);
        })
        .trim() || null
    );
  }
  const math = n => {
    const k = x => kid(n, x),
      t = x => (x ? math(x) : '');
    const wrap = s => (/^[\p{L}\p{N}.,]+$/u.test(s) ? s : `(${s})`);
    switch (n.localName) {
      case 't':
        return n.textContent;
      case 'f':
        return `${wrap(t(k('num')))}/${wrap(t(k('den')))}`;
      case 'sSup':
        return `${t(k('e'))}^${wrap(t(k('sup')))}`;
      case 'sSub':
        return `${t(k('e'))}_${wrap(t(k('sub')))}`;
      case 'rad':
        return `√${wrap(t(k('e')))}`;
      case 'nary':
        return `${val(kid(k('naryPr'), 'chr')) ?? '∫'}${k('sub') ? `_${wrap(t(k('sub')))}` : ''}${k('sup') ? `^${wrap(t(k('sup')))}` : ''} ${t(k('e'))}`;
      case 'd':
        return `(${kids(n)
          .filter(x => x.localName === 'e')
          .map(math)
          .join(', ')})`;
      default:
        return kids(n).map(math).join('');
    }
  };
  const boxes = [];
  let field = [];
  function inline(n) {
    let s = '';
    for (const c of kids(n))
      switch (c.localName) {
        case 'r': {
          const pr = kid(c, 'rPr');
          const t = inline(c);
          s += on(kid(pr, 'b')) && t.trim() ? `\u0001${t}\u0002` : t;
          break;
        }
        case 't':
          if (!field.length || field.at(-1).shown) s += c.textContent;
          break;
        case 'tab':
          s += '\t';
          break;
        case 'br':
        case 'cr':
          s += val(c, 'type') ? '' : '\n';
          break;
        case 'noBreakHyphen':
          s += '-';
          break;
        case 'fldChar': {
          const t = val(c, 'fldCharType');
          if (t === 'begin') field.push({ shown: false, code: '' });
          else if (t === 'separate' && field.length) field.at(-1).shown = !/^\s*(?:PAGE|NUMPAGES|SECTIONPAGES)\b/.test(field.at(-1).code);
          else if (t === 'end') field.pop();
          break;
        }
        case 'instrText':
          if (field.length) field.at(-1).code += c.textContent;
          break;
        case 'fldSimple':
          if (!/^\s*(?:PAGE|NUMPAGES)\b/.test(val(c, 'instr') ?? '')) s += inline(c);
          break;
        case 'footnoteReference':
          s += `[^${val(c, 'id')}]`;
          break;
        case 'endnoteReference':
          s += `[^e${val(c, 'id')}]`;
          break;
        case 'commentReference':
          s += `[comment ${val(c, 'id')}]`;
          break;
        case 'oMath':
        case 'oMathPara':
          s += math(c);
          break;
        case 'del':
        case 'moveFrom':
        case 'pPr':
        case 'rPr':
        case 'delText':
        case 'sdtPr':
          break;
        case 'AlternateContent':
          s += inline(kid(c, 'Choice') ?? kid(c, 'Fallback'));
          break;
        case 'txbxContent':
          boxes.push(blocks(c));
          break;
        default:
          s += inline(c);
      }
    return s;
  }
  const clean = s =>
    s
      .replace(/\u0002(\s*)\u0001/g, '$1')
      .replace(/\u0001(\s*)([^\u0002]*?)(\s*)\u0002/g, '$1**$2**$3')
      .replace(/[ \u00A0]+/g, ' ')
      .trim();
  function paragraph(p) {
    const pr = kid(p, 'pPr'),
      id = val(kid(pr, 'pStyle')) ?? [...styles].find(([, s]) => s.name === 'Normal')?.[0];
    let np = kid(pr, 'numPr'),
      numId = val(kid(np, 'numId')),
      ilvl = val(kid(np, 'ilvl')),
      outline = val(kid(pr, 'outlineLvl')),
      heading = 0;
    for (const s of up(id)) {
      const q = kid(s.p, 'numPr');
      if (numId === undefined && q) {
        numId = val(kid(q, 'numId'));
        ilvl ??= val(kid(q, 'ilvl'));
      }
      outline ??= val(kid(s.p, 'outlineLvl'));
      if (!heading) {
        const h = /^heading (\d)$/i.exec(s.name);
        heading = h ? Number(h[1]) : /^title$/i.test(s.name) ? 1 : /^subtitle$/i.test(s.name) ? 2 : 0;
      }
    }
    if (!heading && outline !== undefined && Number(outline) < 9) heading = Number(outline) + 1;
    if (ilvl === undefined && numId) {
      const a = abstract.get(nums.get(numId)?.abstract);
      for (const s of [id]) ilvl = a?.byStyle.get(s);
    }
    const t = clean(inline(p)),
      mark = numId && numId !== '0' && (t || boxes.length === 0) ? label(numId, Number(ilvl ?? 0)) : null,
      extra = boxes.splice(0);
    const text = !t
      ? ''
      : heading
        ? `${'#'.repeat(Math.min(6, heading))} ${mark && mark !== '-' ? mark + ' ' : ''}${t.replace(/\*\*/g, '').replace(/\n/g, ' ')}`
        : mark
          ? `${'  '.repeat(Number(ilvl ?? 0))}${mark} ${t}`
          : t;
    return [text, ...extra].filter(Boolean).join('\n\n');
  }
  const table = t => {
    const rows = [];
    const walk = n => {
      for (const c of kids(n)) {
        if (c.localName === 'tr') rows.push(cells(c));
        else if (['sdt', 'sdtContent', 'ins', 'customXml'].includes(c.localName)) walk(c);
      }
    };
    const cells = r => {
      const out = [];
      const go = n => {
        for (const c of kids(n)) {
          if (c.localName === 'tc')
            out.push(
              blocks(c)
                .replace(/\s*\n\s*/g, ' / ')
                .replace(/\|/g, '\\|'),
            );
          else if (['sdt', 'sdtContent', 'customXml'].includes(c.localName)) go(c);
        }
      };
      go(r);
      return out;
    };
    walk(t);
    return rows.length
      ? [`| ${rows[0].join(' | ')} |`, `|${' --- |'.repeat(rows[0].length)}`, ...rows.slice(1).map(r => `| ${r.join(' | ')} |`)].join('\n')
      : '';
  };
  function blocks(n) {
    const out = [];
    for (const c of kids(n)) {
      if (c.localName === 'p') out.push(paragraph(c));
      else if (c.localName === 'tbl') out.push(table(c));
      else if (['sdt', 'sdtContent', 'ins', 'customXml', 'AlternateContent', 'Choice'].includes(c.localName)) out.push(blocks(c));
    }
    return out.filter(Boolean).join('\n\n');
  }
  const main = zip.names.find(n => /^word\/document\d*\.xml$/.test(n)),
    body = blocks(kid(parse(zip.read(main)), 'body'));
  const notes = (file, mark, tag) =>
    kids(part(file))
      .filter(x => x.localName === tag && !val(x, 'type'))
      .map(x => `[^${mark}${val(x, 'id')}]: ${blocks(x)}`)
      .join('\n\n');
  const edge = kind =>
    [
      ...new Set(
        zip.names
          .filter(n => new RegExp(`^word/${kind}\\d*\\.xml$`).test(n))
          .map(n => blocks(parse(zip.read(n))))
          .filter(t => /[\p{L}\p{N}]/u.test(t)),
      ),
    ]
      .map(t => `${kind}: ${t.replace(/\s*\n\s*/g, ' / ')}`)
      .join('\n');
  return [
    edge('header'),
    body,
    notes('footnotes.xml', '', 'footnote'),
    notes('endnotes.xml', 'e', 'endnote'),
    notes('comments.xml', 'comment ', 'comment'),
    edge('footer'),
  ]
    .filter(Boolean)
    .join('\n\n');
}
