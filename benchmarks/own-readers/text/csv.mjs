/** CSV and TSV with the first line of every record; rows of uneven length are kept. */
export function csv(s, { delimiter: d, quote = '"', to = Infinity } = {}) {
  let p = s.charCodeAt(0) === 0xfeff ? 1 : 0,
    line = 1;
  const out = [],
    n = s.length;
  while (p < n && out.length < to) {
    const row = [];
    const from = p;
    for (;;) {
      let v = '';
      if (quote && s[p] === quote) {
        let q = p + 1,
          t = '';
        for (;;) {
          const e = s.indexOf(quote, q);
          if (e < 0) throw new Error(`Quote on line ${line} is never closed`);
          t += s.slice(q, e);
          if (s[e + 1] === quote) {
            t += quote;
            q = e + 2;
            continue;
          }
          q = e + 1;
          break;
        }
        if (q >= n || s[q] === d || s[q] === '\n' || (s[q] === '\r' && s[q + 1] === '\n')) {
          v = t;
          for (const c of s.slice(p, q)) if (c === '\n') line++;
          p = q;
        } else {
          let e = q;
          while (e < n && s[e] !== d && s[e] !== '\n') e++;
          v = quote + t + quote + s.slice(q, e);
          for (const c of s.slice(p, q)) if (c === '\n') line++;
          p = e;
        }
      } else {
        let e = p;
        while (e < n && s[e] !== d && s[e] !== '\n') e++;
        v = s.slice(p, e);
        p = e;
      }
      if (v.endsWith('\r') && (p >= n || s[p] === '\n')) v = v.slice(0, -1);
      row.push(v);
      if (s[p] === d) {
        p++;
        continue;
      }
      break;
    }
    const blank = row.length === 1 && row[0] === '' && p === from;
    if (!blank) out.push({ record: row, line });
    if (s[p] === '\n') {
      p++;
      line++;
    }
  }
  return out;
}
