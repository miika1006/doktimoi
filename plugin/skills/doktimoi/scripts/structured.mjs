import { parse } from 'csv-parse/sync';
import { parseAllDocuments, LineCounter, isMap, isSeq, isScalar } from 'yaml';
import { utf8 } from './extraction.mjs';

// CRLF inside a quoted CSV field would count as two lines; LF keeps line numbers equal to the file's.
const decode = buffer => utf8(buffer).replace(/\r\n/g, '\n');

const fields = record => record.map((value, i) => `${i + 1}=${JSON.stringify(value)}`).join(' | ');

/** The most common number of values in a row, for rows with more than one, and how many rows have it. */
function usualWidth(rows) {
  const widths = new Map();
  for (const row of rows) if (row.length > 1) widths.set(row.length, (widths.get(row.length) ?? 0) + 1);
  return [...widths].sort((a, b) => b[1] - a[1])[0] ?? [1, 0];
}

export function csv(source, buffer) {
  const tsv = source.toLowerCase().endsWith('.tsv');
  let text, offset = 0;
  const warnings = [];
  // shortcut: Excel's plain "CSV" is in the system's own encoding, taken here for the Western European one; other systems need a file saved as UTF-8.
  try { text = decode(buffer); } catch {
    text = decode(Buffer.from(new TextDecoder('windows-1252').decode(buffer)));
    warnings.push('CSV: not UTF-8; read as Windows-1252, so letters outside Western European languages may be wrong.');
  }
  const directive = !tsv && text.match(/^sep=([,;\t|])\r?\n/i);
  if (directive) { text = text.slice(directive[0].length); offset = 1; }
  // Probe complete records with a real CSV parser so quoted separators/newlines do not count.
  let delimiter = tsv ? '\t' : directive?.[1];
  if (!delimiter) {
    // A title line above the table says nothing about the separator: the one that cuts most rows into the same number of values wins,
    // on a tie the one with more values, and then the comma loses, because it is also a decimal sign.
    const candidates = [';', '\t', '|', ','].map(value => {
      const usual = to => usualWidth(parse(text, { delimiter: value, bom: true, relax_quotes: true, to, skip_empty_lines: true, relax_column_count: true }));
      // An open quote among these rows fails the probe: the first row decides, and the whole file is then refused with its line.
      try { return { value, usual: usual(50) }; } catch { try { return { value, usual: usual(1) }; } catch { return { value, usual: [1, 0] }; } }
    });
    delimiter = candidates.sort((a, b) => b.usual[1] - a.usual[1] || b.usual[0] - a.usual[0])[0].value;
  }
  const records = parse(text, { delimiter, quote: tsv ? false : '"', bom: true, relax_quotes: true, info: true, skip_empty_lines: true, cast: false, relax_column_count: true });
  const chunks = [], rows = [];
  let headerLocation;
  // A title line has fewer values than most rows, or the same number with nearly all of them empty. The first row as wide as most, and filled
  // about as much as the rows after it, names the columns. A separator at the end of every row makes no column.
  let [columns] = usualWidth(records.map(({ record }) => record));
  const usual = records.filter(({ record }) => record.length === columns);
  while (columns > 2 && usual.every(({ record }) => !record[columns - 1].trim())) columns--;
  const filled = records.map(({ record }) => record.filter(value => value.trim()).length);
  const heads = Math.max(0, records.findIndex(({ record }, index) => {
    // Notes and subheadings fill one value.
    const after = filled.slice(index + 1, index + 31).filter(count => count > 1).sort((a, b) => a - b);
    return record.length >= columns && filled[index] >= (after[after.length >> 1] ?? 0) * 0.6;
  })), names = records[heads]?.record ?? [];
  const header = fields(names), uneven = records.find(({ record }, index) => index > heads && record.length !== names.length);
  // The title above the table, for every passage.
  const title = records.slice(0, heads).flatMap(({ record }) => record).find(value => /\p{L}/u.test(value))?.replace(/\s+/g, ' ').trim();
  let group = [], first = 1 + offset, previous = offset, size = 0;
  function flush(last) {
    if (!group.length) return;
    chunks.push({ source, location: `csv-lines:${first}-${last}`, heading: `${tsv ? 'TSV' : 'CSV'}${title ? ` > ${title.length > 120 ? `${title.slice(0, 120)}…` : title}` : ''}`,
      text: `${group[0].row > heads + 1 ? `columns: ${header}\n` : ''}${group.map(entry => entry.text).join('\n')}` });
    if (group.at(-1).row > heads) headerLocation ??= chunks.at(-1).location;
    for (const entry of group) {
      entry.location = chunks.at(-1).location;
      if (headerLocation && entry.location !== headerLocation) for (const field of entry.fields) field.headerLocation = headerLocation;
    }
    group = []; size = 0;
  }
  for (const [index, { record, info }] of records.entries()) {
    // A spreadsheet saved as CSV ends in rows of separators only.
    if (!filled[index]) continue;
    const line = `row ${index + 1}: ${fields(record)}`;
    if (size + line.length > 1600) flush(previous);
    if (!group.length) first = previous + 1;
    const entry = { row: index + 1, fields: record.map((value, column) => ({ label: names[column] ?? '',
      value, raw: value, coordinate: `R${index + 1}C${column + 1}`, header: `R${heads + 1}C${column + 1}` })), text: line };
    group.push(entry); size += line.length;
    if (index > heads) rows.push(entry);
    previous = info.lines + offset;
  }
  flush(previous);
  if (uneven) warnings.push(`CSV: rows of uneven length, the first ends at line ${uneven.info.lines + offset}; values beyond the columns have no name.`);
  return { chunks, records: rows.map(({ text, ...row }) => row), warnings };
}

// YAML's parsed Number has already lost lexical leading zeros and may have
// rounded a long identifier. The scalar source retains the author's spelling.
function scalarValue(node) {
  return { value: node.value === null ? null : node.source,
    raw: typeof node.value === 'number' && !Number.isSafeInteger(node.value) ? node.source : node.value };
}

export function structured(source, buffer, json = false) {
  const text = decode(buffer);
  if (json) JSON.parse(text);
  const counter = new LineCounter();
  const documents = parseAllDocuments(text, { lineCounter: counter, keepSourceTokens: true, uniqueKeys: false });
  const chunks = [];
  const covered = [], records = [];
  const isCovered = line => covered.some(([a, b]) => line >= a && line <= b);
  // The parser compares every key with all before it, about twenty seconds for 40,000 keys.
  /** Refuses a map that names a key twice. */
  function requireUniqueKeys(map) {
    const seen = new Set();
    for (const { key } of map.items) {
      if (!isScalar(key)) continue;
      if (seen.has(key.value)) {
        const { line, col } = counter.linePos(key.range[0]);
        throw new Error(`Invalid structured document: Map keys must be unique at line ${line}, column ${col}: ${JSON.stringify(String(key.value).slice(0, 80))}`);
      }
      seen.add(key.value);
    }
  }
  for (const [index, document] of documents.entries()) {
    if (document.errors.length) throw new Error(`Invalid structured document: ${document.errors[0].message}`);
    function visit(node, pointer, depth = 0, fieldStart, context = []) {
      if (!node?.range) return;
      if (depth > 100) throw new Error('Structured document nesting exceeds 100 levels');
      const start = fieldStart ?? node.range[0], end = node.range[2];
      const raw = text.slice(start, end);
      if (raw.length <= 1600 || (!isMap(node) && !isSeq(node)) || !node.items.length) {
        const first = counter.linePos(Math.min(start, ...context.map(c => c.start))).line, last = counter.linePos(Math.max(start, end - 1)).line;
        chunks.push({ source, location: `doc:${index + 1}:lines:${first}-${last}:path:${encodeURIComponent(pointer || '/')}`,
          heading: `Document ${index + 1} ${pointer || '/'}`, text: (context.length ? `context:\n${context.map(c => c.text).join('\n')}\n` : '') + raw });
        const prefixLength = chunks.at(-1).text.length - raw.length;
        const location = chunks.at(-1).location;
        function scalars(part, keyPath, level) {
          if (level > 100) throw new Error('Structured document nesting exceeds 100 levels');
          if (isMap(part)) requireUniqueKeys(part);
          const fields = [];
          for (const [ordinal, child] of (part?.items ?? []).entries()) {
            if (isMap(part) && !isScalar(child.key)) throw new Error('Complex YAML mapping keys are not supported');
            const key = isMap(part) ? String(child.key.value) : String(ordinal);
            const value = isMap(part) ? child.value : child;
            const path = `${keyPath}/${key.replaceAll('~', '~0').replaceAll('/', '~1')}`;
            if (isScalar(value)) fields.push({ label: key, path, ...scalarValue(value),
              span: [value.range[0] - start + prefixLength, value.range[1] - start + prefixLength] });
            else scalars(value, path, level + 1);
          }
          if (fields.length) records.push({ location, path: keyPath || '/', fields });
        }
        if (isScalar(node)) records.push({ location, path: pointer || '/', fields: [{ label: pointer.split('/').at(-1) || '/', path: pointer,
          ...scalarValue(node), span: [node.range[0] - start + prefixLength, node.range[1] - start + prefixLength] }] });
        else scalars(node, pointer, depth);
        covered.push([counter.linePos(start).line, last]);
        return;
      }
      if (isMap(node)) requireUniqueKeys(node);
      const prefix = text.slice(start, node.range[0]).trim();
      const inherited = prefix ? [...context, { text: prefix, start }] : context;
      for (const [i, child] of node.items.entries()) {
        if (isMap(node) && !isScalar(child.key)) throw new Error('Complex YAML mapping keys are not supported');
        const key = isMap(node) ? String(child.key.value) : String(i);
        visit(isMap(node) ? child.value : child, `${pointer}/${key.replaceAll('~', '~0').replaceAll('/', '~1')}`, depth + 1,
          isMap(node) ? child.key.range[0] : undefined, inherited);
      }
    }
    visit(document.contents, '');
  }
  if (!json) {
    const lines = text.split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      if (!/^\s*#/.test(lines[i]) || isCovered(i + 1)) continue;
      const first = i;
      while (i + 1 < lines.length && /^\s*#/.test(lines[i + 1]) && !isCovered(i + 2)) i++;
      chunks.push({ source, location: `lines:${first + 1}-${i + 1}`, heading: 'YAML comments', text: lines.slice(first, i + 1).join('\n') });
    }
  }
  return { chunks, records, warnings: json ? [] : ['YAML: aliases, merge keys and custom tags are not evaluated; inspect definitions and comments in the source.'] };
}

// Mermaid is indexed as source lines; subgraph titles become chunk headings so labels keep their context.
export function mermaid(source, buffer) {
  const lines = decode(buffer).replace(/^\uFEFF/, '').split(/\r?\n/);
  const chunks = [], stack = [];
  let group = [], first = 1, size = 0, heading = '';
  function flush(last) {
    if (group.some(line => line.trim())) chunks.push({ source, location: `lines:${first}-${last}`, heading: heading || 'Mermaid', text: group.join('\n') });
    group = []; size = 0;
  }
  for (const [index, line] of lines.entries()) {
    const number = index + 1;
    const subgraph = line.match(/^\s*subgraph\s+(.+?)\s*$/);
    if (subgraph) { flush(number - 1); stack.push(subgraph[1].replace(/^[^\s[]+\s*\[\s*"?(.*?)"?\s*\]$/, '$1')); }
    if (size + line.length > 1600) flush(number - 1);
    if (!group.length) { first = number; heading = stack.join(' > '); }
    group.push(line); size += line.length;
    if (/^\s*end\s*$/.test(line)) { flush(number); stack.pop(); }
  }
  flush(lines.length);
  return { chunks, warnings: ['Mermaid: indexed as source text; the diagram is not rendered, so arrow direction and layout require the original.'] };
}
