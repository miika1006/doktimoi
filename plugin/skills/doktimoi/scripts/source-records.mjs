// A first line of ---, a YAML key on the next line and a closing --- or ... line.
export const FRONT_MATTER = /^---[ \t]*\r?\n(?=[A-Za-z_][\w-]*:)[\s\S]*?\r?\n(?:---|\.\.\.)[ \t]*(?=\r?\n|$)/;

// Spans are UTF-16 offsets into the owning chunk, the same units as String.slice.
// Records from YAML front matter (`meta`), fenced code (`code`) or a paragraph that is mostly
// not label: value lines (`prose`) stay available to record operations but are flagged, so a
// folder listing names only the fields of forms and tables.
export function textRecords(chunk) {
  const records = [];
  const ocr = /(?:^|:)ocr-lines:/.test(chunk.location);
  // The certainty of the least sure line, for answers that print the whole passage.
  let hardest = 100;
  const base = { location: chunk.location, ...(ocr && { ocr: true }), ...(ocr && Number.isFinite(chunk.confidence) && { confidence: chunk.confidence }),
    ...(chunk.visual && { visual: chunk.visual }) };
  const first = Number(/^lines:(\d+)/.exec(chunk.location)?.[1]);
  let form = [], dates = [], dateCount = 0, lastEnd = 0, offsetLine = 0;
  // Lines of the current block: all non-blank, non-table lines, and those that held a label: value pair.
  let blockLines = 0, pairLines = 0, indented = 0, fence = null, area = null;
  const frontEnd = ocr ? 0 : FRONT_MATTER.exec(chunk.text)?.[0].length ?? 0;
  // A Markdown table is a delimited row followed by a |---| rule; its rows take the header cells as labels.
  let headers = null, previousRow = null;
  const numbered = /^[ \t]*0*1[.)]\s/m.exec(chunk.text)?.index;
  const flush = () => {
    if (form.length || dates.length) records.push({ ...base, fields: [...form, ...(dateCount === 1 ? dates : [])],
      ...(area === 'meta' && { meta: true }), ...((area === 'code' || !area && indented === blockLines) && { code: true }),
      ...(!area && indented < blockLines && pairLines * 2 < blockLines && { prose: true }) });
    form = []; dates = []; dateCount = 0; blockLines = pairLines = indented = 0;
  };
  for (const match of chunk.text.matchAll(/[^\r\n]+/g)) {
    const gap = chunk.text.slice(lastEnd, match.index);
    offsetLine += gap.split('\n').length - 1;
    if (!ocr && /\n[ \t\r]*\n/.test(gap)) { flush(); headers = previousRow = null; }
    lastEnd = match.index + match[0].length;
    const line = match[0];
    // Front matter, fences and their contents are their own blocks, whatever blank lines they hold.
    const nextArea = match.index < frontEnd ? 'meta' : fence ? 'code' : null;
    const marker = !ocr && /^[ \t]*(`{3,}|~{3,})/.exec(line)?.[1];
    if (nextArea !== area) { flush(); headers = previousRow = null; area = nextArea; }
    if (marker && !fence) { flush(); headers = previousRow = null; fence = marker; area = 'code'; continue; }
    if (marker && fence && marker[0] === fence[0] && marker.length >= fence.length && !line.trim().slice(marker.length)) {
      flush(); fence = null; area = null; continue;
    }
    const delimited = !ocr && /\s\|\s/.test(line);
    const rule = !ocr && line.includes('|') && line.includes('---') && /^[\s|:-]*$/.test(line);
    if (!delimited && !rule) headers = previousRow = null;
    if (rule) {
      if (previousRow) {
        headers = previousRow.cells;
        Object.assign(previousRow.record, { kind: 'header', fields: [] });
      }
      previousRow = null;
      continue;
    }
    const fields = [], lineDates = [];
    let lineDateCount = 0;
    // OCR column boundaries cannot be inferred from runs of whitespace.
    const regions = chunk.regions?.filter(region => region.text === line.trim()) ?? [];
    hardest = Math.min(hardest, ...regions.map(region => region.confidence ?? 100));
    const multipleColumns = ocr && /\S\s{3,}\S|\s\|\s/.test(line);
    if (multipleColumns) continue;
    const cells = [];
    for (const part of (delimited ? line.matchAll(/[^|]+/g) : [{ 0: line, index: 0 }])) {
      const text = part[0].trim();
      cells.push(text);
      const start = match.index + part.index + part[0].indexOf(text);
      const dateMatches = [...text.matchAll(/(?<![\p{L}\p{N}_-])\d{4}-\d{2}-\d{2}(?![\p{L}\p{N}_-])/gu)];
      lineDateCount += dateMatches.length;
      const standalone = /^(?:\d+[.)]\s+)?\d{4}-\d{2}-\d{2}$/.test(text);
      if (standalone) for (const found of dateMatches) lineDates.push({ label: '@date', value: found[0], span: [start + found.index, start + found.index + 10] });
      if (headers) {
        const label = headers[cells.length - 1];
        if (label && text) fields.push({ label, value: text, span: [start, start + text.length] });
        continue;
      }
      let pair = /^([\p{L}][^:=|]{0,127}?)\s*[:=]\s*(.*)$/u.exec(text);
      const whitespace = !pair && (delimited || /^[\p{L}][^|:=]{0,126}\s+\d+(?:[.,]\d+|-[0-9-]+)?(?:\s+[\p{L}]+)?$/u.test(text));
      if (whitespace) pair = /^([\p{L}][\p{L}\p{N}_-]*)\s+(.+)$/u.exec(text);
      if (!pair) continue;
      // A checkbox or two OCR labels on one printed line require visual interpretation.
      const uncertain = ocr && (/[☐-☒✓-✘□■▢○◉●◻◼⬜⬛√✅❌❎]|\[[ xX]\]/u.test(text) || /\s[\p{L}][\p{L}\d_-]*:\s/u.test(pair[2]));
      const at = start + text.length - pair[2].length;
      fields.push({ label: pair[1].trim(), value: uncertain ? null : pair[2], ...(whitespace && { segment: text }), span: [at, at + pair[2].length],
        ...(ocr && { ocr: true }), ...(regions.length === 1 && { region: regions[0].bbox }),
        ...(regions.length && { confidence: Math.min(...regions.map(region => region.confidence ?? 100)) }) });
    }
    if (delimited) {
      flush();
      if (lineDateCount === 1 && lineDates.length === 1) fields.push(lineDates[0]);
      // Keep even an unbound row so an extremum cannot silently omit it.
      records.push({ ...base, ...(Number.isFinite(first) && { line: first + offsetLine }), fields, table: true, ...(area && { [area]: true }),
        ...(match.index < numbered && !lineDateCount && !/[:=]/.test(line) && { kind: 'header' }) });
      if (!headers) previousRow = { cells, record: records.at(-1) };
    } else {
      blockLines++;
      if (fields.length) pairLines++;
      // An indented code block: every line of the paragraph starts with a tab or four spaces.
      if (!ocr && /^(?: {4}|\t)/.test(line)) indented++;
      form.push(...fields); dates.push(...lineDates); dateCount += lineDateCount;
    }
  }
  flush();
  if (!records.length && ocr) records.push({ ...base, fields: [] });
  if (hardest < 100) for (const record of records) record.hardest = hardest;
  return records;
}

export function tableRecords(sheet, rows, merges = []) {
  if (!rows.length) return [];
  const result = [];
  let headers, headerLocation, groups = [];
  const firstPair = rows.find(row => row.cells.length === 2)?.cells;
  const typedValue = firstPair && (/^\d{4}-\d\d-\d\d$/.test(firstPair[1].value) ||
    firstPair[1].raw != null && typeof firstPair[1].raw !== 'string');
  const pairSheet = rows.every(row => row.cells.length <= 2) && (rows.length === 1 || typedValue);
  for (const { row, location, cells } of rows) {
    if (pairSheet) {
      if (cells.length === 2) result.push({ sheet, row, location, fields: [{ ...cells[1], label: cells[0].value, header: cells[0].coordinate }] });
      continue;
    }
    const merged = merges.filter(range => range.s.r === row - 1 && range.s.c !== range.e.c);
    if (merged.length) {
      groups = merged.map(range => ({ range, location, cell: cells.find(cell => cell.column === range.s.c) })).filter(group => group.cell);
      headers = undefined;
      continue;
    }
    if (!headers || cells.length === headers.length && cells.every(cell => headers.some(head => head.column === cell.column && head.value === cell.value))) {
      headers = cells; headerLocation = location;
      continue;
    }
    const fields = cells.map(cell => {
      const head = headers.find(h => h.column === cell.column);
      const group = groups.find(({ range }) => range.s.c <= cell.column && cell.column <= range.e.c);
      return { ...cell, label: head?.value ?? '', header: head?.coordinate,
        ...(head && headerLocation !== location && { headerLocation }), ...(group && { groupHeader: group.cell.coordinate,
          groupHeaderLocation: group.location, groupLabel: group.cell.value }) };
    });
    result.push({ sheet, row, location, fields });
  }
  return result;
}
