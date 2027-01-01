// Record values keep their original spelling. Only field names and prose matching are folded.
export const folded = value => String(value).normalize('NFC').trim().replace(/\s+/gu, ' ').toLowerCase();
const aliases = label => [].concat(label).map(folded);
function fieldsFor(record, label) {
  const names = aliases(label);
  return record.fields.flatMap(field => {
    if (names.includes(folded(field.label)) || field.path && names.includes(folded(field.path))) return [field];
    if (!field.segment) return [];
    // The original segment supplies a value for a caller-specified multiword label.
    return names.flatMap(name => {
      const terms = field.segment.match(/\S+/gu) ?? [];
      const n = name.split(' ').length;
      if (terms.length <= n || folded(terms.slice(0, n).join(' ')) !== name) return [];
      const boundary = [...field.segment.matchAll(/\S+/gu)][n].index;
      return [{ ...field, label: field.segment.slice(0, boundary).trim(), value: field.segment.slice(boundary) }];
    });
  });
}
const distinct = values => [...new Set(values)];
const rank = { complete: 0, no_evidence: 0, evidence: 1, ambiguous: 2, partial: 3 };
// shortcut: one limit for every language, from 48 made scans in Finnish and English: each page with under 97 % of its words
// right was below it. Calibrate per language if misreads above it appear.
const LOW_OCR_CONFIDENCE = 95;
// A passage always holds some line below that: from this limit on, a misread word in it is as rare (7 % of passages of 30 words).
const HARD_TO_READ = 80;

function issue(answer, status, reason, continuation) {
  if (rank[status] < rank[answer.status]) return;
  if (rank[status] > rank[answer.status] || !answer.reason) {
    answer.reason = reason;
    answer.continuation = continuation;
  }
  answer.status = status;
}

/**
 * Marks an answer that rests on OCR text, reporting the lowest recognition confidence among its
 * operands. Both the operand's line and its page count: a sure-looking line on a hard page is wrong
 * more often than on a clear one. So does a line of the same passage that was hard to read, because
 * the answer may be read from it. Only an unknown or low confidence asks the reader to inspect the image; a confident
 * reading keeps its visual citation and says outright that no image check is needed, because agents
 * otherwise open every cited image after reading the generic OCR warning.
 * @example ocrOperand(answer, { confidence: 98 }, { confidence: 96 }, 'a.png:ocr-lines:1-3') // reason 'OCR operands confidence 96'
 */
function ocrOperand(answer, record, field, ref) {
  const confidence = Math.min(Number.isFinite(record.confidence) ? record.confidence : -1, field.confidence ?? 100, record.hardest < HARD_TO_READ ? record.hardest : 100);
  if (answer.ocrConfidence === undefined || confidence < answer.ocrConfidence) { answer.ocrConfidence = confidence; answer.ocrRef = ref; }
  issue(answer, 'evidence', 'OCR operands', '');
  if (!answer.reason.startsWith('OCR operands')) return;
  const lowest = answer.ocrConfidence;
  answer.reason = lowest < 0 ? 'OCR operands confidence unknown' : `OCR operands confidence ${lowest}`;
  answer.continuation = lowest < LOW_OCR_CONFIDENCE ? 'inspect ' + answer.ocrRef : 'no image check needed';
}

/**
 * Reads a decimal; a hyphen, a minus sign or an en dash makes it negative. Three digits after one
 * separator (19.498) could be thousands, so it is refused unless `decimalSeparator` says the same
 * column writes that separator as a decimal point.
 */
function decimal(text, decimalSeparator) {
  const [found, sign, whole, separator, digits = ''] = /^([-−–])?(\d+)(?:([.,])(\d+))?$/.exec(String(text ?? '').trim()) ?? [];
  if (!found || (digits.length === 3 && whole !== '0' && whole.length <= 3 && separator !== decimalSeparator)) return;
  const n = BigInt(whole + digits);
  return { n: sign ? -n : n, scale: digits.length };
}
const scaled = (a, scale) => a.n * 10n ** BigInt(scale - a.scale);
function compare(a, b) {
  const scale = Math.max(a.scale, b.scale);
  const diff = scaled(a, scale) - scaled(b, scale);
  return diff < 0n ? -1 : diff > 0n ? 1 : 0;
}
function display({ n, scale }) {
  if (n < 0n) return '−' + display({ n: -n, scale });
  const s = String(n).padStart(scale + 1, '0');
  return scale ? (s.slice(0, -scale) + '.' + s.slice(-scale)).replace(/0+$/, '').replace(/\.$/, '') : s;
}
/**
 * A quotient rounded to four decimals, halves away from zero, or to more when it would keep fewer than six digits.
 * @example quotient({ n: 1n, scale: 0 }, { n: 3n, scale: 0 }) // { text: '0.333333', exact: false }
 */
function quotient(a, b) {
  const size = n => n < 0n ? -n : n;
  const top = size(a.n) * 10n ** BigInt(b.scale), bottom = size(b.n) * 10n ** BigInt(a.scale);
  let scale = 4;
  while (top && scale < 30 && top * 10n ** BigInt(scale) / bottom < 100000n) scale++;
  const shifted = top * 10n ** BigInt(scale);
  const rounded = (2n * shifted + bottom) / (2n * bottom);
  return { text: display({ n: a.n < 0n === b.n < 0n ? rounded : -rounded, scale }), exact: shifted % bottom === 0n };
}
const today = value => /^\d{4}-\d\d-\d\d$/.test(value) && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().startsWith(value);
const at = record => record.source + ':' + (record.line ?? record.location.replace(/^lines:/, ''));
const literal = (text, value) => {
  const pattern = folded(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp('(?<![\\p{L}\\p{N}_])' + pattern + '(?![\\p{L}\\p{N}_])', 'u').test(folded(text));
};

/**
 * Whether a longer value holds the wanted words next to each other. Only spaces, commas, semicolons
 * and brackets separate words, so an identifier never matches a longer one.
 * @example holdsWords('Acme Corporation', 'acme') // true
 * @example holdsWords('AB-1-2', 'AB-1') // false
 */
function holdsWords(value, wanted) {
  const spaced = text => ' ' + folded(text).split(/[\s,;()]+/u).filter(Boolean).join(' ') + ' ';
  return spaced(wanted).trim() !== '' && spaced(value).includes(spaced(wanted));
}

export async function recordQuestion(q, ctx) {
  const answer = { status: 'complete', evidence: [], metrics: { examined: 0, matched: 0 } };
  const cited = new Set();
  const add = item => {
    const key = item.ref + '\0' + item.text;
    if (cited.has(key)) return;
    cited.add(key);
    // Rows cited from one CSV chunk share a single excerpt that shows the header line once.
    const same = item.rows && answer.evidence.find(e => e.rows && e.ref === item.ref);
    if (!same) { answer.evidence.push(item); return; }
    const shown = new Set(same.text.split('\n'));
    same.text += item.text.split('\n').filter(line => !shown.has(line)).map(line => '\n' + line).join('');
  };
  const layoutExamples = [];
  let lookupFilteredOut;
  const cite = async record => {
    const own = await ctx.recordEvidence(record);
    add(own);
    for (const location of distinct(record.fields.flatMap(f => [f.headerLocation, f.groupHeaderLocation]).filter(Boolean))) {
      const header = await ctx.recordEvidence({ source: record.source, location, fields: [] });
      // A trimmed sheet row already shows its header row when both are in one passage.
      if (own.rows && header.ref === own.ref) continue;
      add(header);
    }
  };
  const fail = (reason, ref, status = 'partial') => issue(answer, status, reason, ref ? 'read ' + ref : 'narrow the source selector');
  const getField = async (records, label) => {
    const found = records.flatMap(record => fieldsFor(record, label).map(field => ({ record, field })));
    if (!found.length || found.some(x => x.field.value == null || x.field.value === '')) {
      fail('missing_field ' + [].concat(label).join('|'), records[0] && at(records[0]));
      return;
    }
    if (distinct(found.map(x => x.field.value)).length !== 1 || records.some(r => fieldsFor(r, label).length > 1)) {
      for (const x of found) await cite(x.record);
      fail('ambiguous_field ' + found.map(x => x.field.label).join('|'), at(found[0].record), 'ambiguous');
      return;
    }
    for (const x of found) await cite(x.record);
    for (const x of found) if (x.record.ocr || x.field.ocr) ocrOperand(answer, x.record, x.field, at(found[0].record));
    return found[0].field;
  };

  /**
   * The decimal separator a column proves: some value has it with other than three fraction digits
   * (30.7697) and no value has the other separator. Undefined when the column does not settle it.
   */
  function columnSeparator(records, label) {
    const used = new Set(), decimalPoint = new Set();
    for (const record of records) for (const field of fieldsFor(record, label)) {
      const match = /^[-−–]?\d+([.,])(\d+)$/.exec(String(field.numeric ?? field.value ?? '').trim());
      if (!match) continue;
      used.add(match[1]);
      if (match[2].length !== 3) decimalPoint.add(match[1]);
    }
    return used.size === 1 && decimalPoint.size === 1 ? [...decimalPoint][0] : undefined;
  }

  /** Reports that no record passes `where`, citing one record to show the fields it could name. */
  async function failWhere(operation, record) {
    await cite(record);
    fail('no_record_matches where ' + Object.entries(operation.where).map(([field, value]) => `${field}=${value}`).join(', '), at(record));
  }

  /**
   * Answers a lookup that matched nothing with what the records do hold, so that the caller need not
   * search again: first records whose longer values contain the wanted words ("Acme" in
   * "Acme Corporation"), otherwise the values that the looked-up record has for the `where` fields.
   * Returns false when there is neither.
   */
  async function citeNearest(lookup) {
    const records = [];
    for (const source of ctx.sources(lookup.in)) records.push(...(await ctx.records(source)).filter(r => r.kind !== 'header' && !r.ocr));
    const where = Object.entries(lookup.where ?? {});
    const has = (record, label, test) => fieldsFor(record, label).some(f => test(String(f.value ?? '')));
    const containing = records.filter(r => [[lookup.field, lookup.value], ...where].every(([label, value]) => has(r, label, text => holdsWords(text, value))));
    if (containing.length) {
      for (const record of containing.slice(0, NEAREST_RECORDS)) await cite(record);
      const shown = containing.length > NEAREST_RECORDS ? `, first ${NEAREST_RECORDS} shown` : '';
      issue(answer, 'evidence', `no_exact_value, ${containing.length} longer values contain it${shown}`, q.join || q.editions ? 'repeat with the whole value' : '');
      return true;
    }
    const same = records.filter(r => has(r, lookup.field, text => folded(text) === folded(lookup.value)));
    const [label, wanted] = where.find(([name, value]) => !same.some(r => has(r, name, text => text.trim() === String(value).trim()))) ?? [];
    const held = same.flatMap(record => fieldsFor(record, label ?? []).map(f => ({ record, value: String(f.value ?? '').trim() }))).filter(x => x.value);
    if (!held.length) return false;
    const ordered = held.every(x => decimal(x.value)) ? held.sort((a, b) => compare(decimal(a.value), decimal(b.value)))
      : held.every(x => today(x.value)) ? held.sort((a, b) => a.value < b.value ? -1 : 1) : null;
    const values = distinct(held.map(x => x.value));
    const listed = ordered && values.length > 2 ? `${values[0]} to ${values.at(-1)}` : values.slice(0, NEAREST_RECORDS).join(', ') + (values.length > NEAREST_RECORDS ? ', …' : '');
    for (const { record } of ordered ? [ordered[0], ordered.at(-1)] : held.slice(0, NEAREST_RECORDS)) await cite(record);
    answer.value += ` (no ${label}=${wanted}; ${lookup.value} has ${label} ${listed})`;
    return true;
  }

  async function scan(operation, joinValue) {
    const winners = [];
    const shapes = new Map();
    const boundShapes = new Set();
    let best, seen = 0, bound = 0;
    const comparison = !!operation.op;
    const label = operation.field ?? operation.right;
    const sources = ctx.sources(operation.in);
    const needle = comparison ? null : (joinValue ?? operation.value).trim();
    const locations = comparison ? null : ctx.exactCandidates(needle, operation.in);
    const units = new Set();
    const compared = [];
    // Exact first, since identifiers can differ only by case; otherwise a value equal but for
    // case ("Politician" for "politician") is taken and the answer says so.
    const caseless = [];
    let caseNote;
    // Layouts without the field whose records contain the value: only these can hide a match.
    const holding = new Set();
    let filteredOut;
    const separators = new Map();
    for (const source of sources) {
      const all = (await ctx.records(source)).filter(r => r.kind !== 'header');
      // where (compare and lookup) keeps the records whose fields hold these whole values.
      const where = operation.where ? Object.entries(operation.where).map(([field, value]) => [field, String(value).trim()]) : [];
      const records = where.length ? all.filter(r => where.every(([field, value]) => fieldsFor(r, field).some(f => String(f.value ?? '').trim() === value))) : all;
      if (all.length && !records.length) { filteredOut ??= all[0]; continue; }
      if (comparison) separators.set(source, columnSeparator(records, label));
      if (!records.length) {
        const visual = (await ctx.passages(source)).find(item => item.visual);
        if (visual) add(visual);
        fail((visual ? 'needs_visual ' : 'unknown_layout ') + source, visual?.ref ?? source);
        continue;
      }
      for (const record of records) {
        seen++;
        const shape = record.fields.filter(f => !aliases(label).includes(folded(f.label))).map(f => folded(f.label)).sort().join('|');
        const matches = fieldsFor(record, label);
        if (!matches.length) {
          if (!comparison && record.fields.some(f => folded(String(f.value ?? '')).includes(folded(needle)))) holding.add(shape);
          // Optional keys in a parsed ledger can be absent on ordinary rows.
          if (comparison || !record.fields.length) {
            fail(record.ocr ? 'needs_visual ' + source : 'missing_field ' + [].concat(label).join('|'), at(record));
          }
          if (!shapes.has(shape)) { shapes.set(shape, record); if (comparison && shapes.size <= LAYOUT_EXAMPLES) await cite(record); }
          continue;
        }
        bound++; boundShapes.add(shape);
        if (matches.length !== 1) {
          await cite(record);
          fail('ambiguous_field ' + matches.map(f => f.label).join('|'), at(record), 'ambiguous');
          continue;
        }
        const field = matches[0];
        if (field.value == null || field.value === '') {
          await cite(record);
          fail(record.ocr ? 'needs_visual ' + source : 'missing_operand ' + field.label, at(record));
          continue;
        }
        if (!comparison) {
          // Exact candidates locate the printed value on a line. Converted forms can also
          // encode their value (e.g. multiline JSON), so verify those directly in their record.
          if (String(field.value).trim() === needle) {
            if (record.line && !locations.has(at(record))) throw new Error('Record disagrees with indexed evidence: ' + at(record));
            winners.push(record);
            if (record.ocr || field.ocr) ocrOperand(answer, record, field, at(record));
          } else if (folded(field.value) === folded(needle)) caseless.push(record);
          continue;
        }
        const parts = /^([-−–]?\d+(?:[.,]\d+)?)\s+([^\d\s].*)$/u.exec(field.value);
        const unit = field.unit ?? parts?.[2] ?? operation.unit;
        units.add(folded(unit ?? ''));
        if (units.size > 1 || unit && operation.unit && folded(unit) !== folded(operation.unit)) {
          await cite(record);
          fail('mixed_units ' + [...units].join('|'), at(record), 'ambiguous'); continue;
        }
        const val = decimal(field.numeric ?? parts?.[1] ?? field.value, separators.get(source));
        if (!val) { await cite(record); fail(record.ocr ? 'needs_visual ' + source : 'invalid_quantity ' + field.value, at(record)); continue; }
        if (record.ocr || field.ocr) ocrOperand(answer, record, field, record.visual ?? at(record));
        compared.push({ record, val });
        const order = best ? compare(val, best) : 0;
        if (best && order && (operation.op === 'max' ? order < 0 : order > 0)) continue;
        if (order) winners.length = 0;
        winners.push(record);
        best = val;
      }
    }
    const sign = operation.op === 'max' ? -1 : 1;
    const nearest = new Set([...compared].sort((a, b) => sign * compare(a.val, b.val)).slice(0, NEAREST_RECORDS));
    for (const entry of compared) if (nearest.has(entry)) await cite(entry.record);
    if (!seen && filteredOut) {
      if (operation === q.lookup) lookupFilteredOut = filteredOut;
      else await failWhere(operation, filteredOut);
    }
    if (!bound && seen && !comparison) {
      // Citing every record shape overflowed the output and hid this reason behind output_cap.
      const example = shapes.values().next().value;
      await cite(example);
      const labels = distinct([...shapes.values()].flatMap(record => record.fields.map(f => f.label)).filter(Boolean));
      issue(answer, 'partial', 'unknown_field ' + [].concat(label).join('|'),
        labels.length ? 'use a field from: ' + labels.slice(0, 12).join(', ') + (labels.length > 12 ? ', …' : '') : 'read ' + at(example));
    } else if (!comparison) {
      // Citing every unmatched layout of a large folder overflowed the output and hid this reason behind output_cap.
      if (!winners.length && caseless.length) {
        winners.push(...caseless);
        caseNote = `matched ${String(fieldsFor(caseless[0], label)[0].value).trim()} ignoring case`;
      }
      // With a match, a layout whose records never contain the value cannot hold another one.
      const unbound = [...shapes].filter(([shape]) => !boundShapes.has(shape) && (!winners.length || holding.has(shape))).map(([, record]) => record);
      // Cited only without matches: a sheet's free-text note rows filled the output before two
      // matching rows of a lookup (open-records debrief), which then showed no record at all.
      layoutExamples.push(...unbound.slice(0, LAYOUT_EXAMPLES));
      if (unbound.length) fail('unknown_layout ' + unbound[0].source + (unbound.length > 1 ? ` (+${unbound.length - 1} other layouts)` : ''), at(unbound[0]));
    }
    if (!joinValue) {
      answer.metrics.examined = seen;
      answer.metrics.matched = winners.length;
      answer.value = comparison
        ? (best ? (['partial','ambiguous'].includes(answer.status) ? 'observed ' : '') + operation.op + ' ' + display(best) + (operation.unit ? ' ' + operation.unit : '') + ' ' : '') + '(' + winners.length + '/' + seen + ')' + (winners.length ? ' ' + winners.map(at).join(', ') : '') + (compared.length > NEAREST_RECORDS ? ` (nearest ${NEAREST_RECORDS} shown)` : '')
        : winners.length + '/' + seen + (caseNote ? ` (${caseNote})` : '');
    }
    return winners;
  }

  /**
   * "Sweden GDP 2024" as lookup Country Name=Sweden matched 66 yearly rows, and the agent then
   * guessed read offsets (open-records debriefs). When exactly one word of the ask equals a field
   * value of exactly one matched record, that record is the one asked for; the answer says which
   * field narrowed it. Any other split stays ambiguous, and one-character words ("3 boxes")
   * never narrow, since they match quantities by chance.
   */
  function narrowByAsk(records, lookup, ask) {
    const looked = folded(String(lookup.value ?? ''));
    const words = new Set([...String(ask ?? '').normalize('NFC').matchAll(/[\p{L}\p{N}][\p{L}\p{N}.\-]*/gu)]
      .map(match => folded(match[0].replace(/[.\-]+$/, ''))).filter(word => word.length > 1 && word !== looked));
    const hits = new Map();
    for (const record of records) {
      for (const field of record.fields ?? []) {
        if (!field.label || folded(field.label) === folded(String(lookup.field))) continue;
        const value = folded(String(field.value ?? '').trim());
        if (!words.has(value)) continue;
        const key = field.label + '\u0000' + value;
        if (!hits.has(key)) hits.set(key, { label: field.label, value: String(field.value).trim(), records: new Set() });
        hits.get(key).records.add(record);
      }
    }
    const single = [...hits.values()].filter(hit => hit.records.size === 1);
    const distinctRecords = new Set(single.map(hit => [...hit.records][0]));
    if (distinctRecords.size !== 1 || single.length !== 1) return null;
    return { record: [...distinctRecords][0], label: single[0].label, value: single[0].value };
  }

  async function editions(records, date) {
    const selected = [];
    const clauses = [];
    for (const family of q.editions) {
      const candidates = [], starts = [];
      for (const source of ctx.sources(family.in)) {
        const entries = await ctx.records(source);
        const ranges = [];
        for (const label of [family.start, ...(family.end ? [family.end] : [])]) {
          const found = entries.flatMap(record => fieldsFor(record, label).map(f => ({ record, value: f.value })));
          const dates = distinct(found.map(x => x.value));
          if (dates.length !== 1 || !today(dates[0])) {
            for (const x of found) await cite(x.record);
            fail('uncertain_edition ' + source, source, dates.length > 1 ? 'ambiguous' : 'partial');
            break;
          }
          ranges.push(found[0]);
        }
        if (ranges.length !== (family.end ? 2 : 1)) continue;
        const [start, end] = ranges;
        if (end && end.value < start.value) {
          await cite(start.record);
          await cite(end.record);
          fail('invalid_edition_range ' + source, source);
          continue;
        }
        starts.push(source + ' ' + start.value);
        if (start.value <= date && (!end || date <= end.value)) candidates.push({ source, start, end });
      }
      const latest = candidates.map(c => c.start.value).sort().at(-1);
      const current = candidates.filter(c => c.end || c.start.value === latest);
      if (!current.length) {
        // Each edition is one file with a single effective date; listing what was found exposes a misread layout.
        const found = starts.length ? `; editions found: ${starts.slice(0, 4).join(', ')}${starts.length > 4 ? ', …' : ''}` : '; no file with a single start date';
        fail('no_applicable_edition ' + date + found, family.in.paths?.[0]);
        continue;
      }
      for (const c of current) { await cite(c.start.record); if (c.end) await cite(c.end.record); }
      if (current.length > 1) {
        fail('overlapping_editions ' + current.map(c => c.source).join('|'), current[0].source, 'ambiguous');
        continue;
      }
      const { source } = current[0];
      selected.push(source);
      if (family.match) {
        const term = await getField(records, family.match);
        if (!term) continue;
        const hits = (await ctx.passages(source)).flatMap(ctx.paragraphs).filter(e => literal(e.text, term.value));
        if (!hits.length) { fail('missing_rule ' + term.value, source); continue; }
        hits.forEach(add);
        clauses.push(...hits);
        issue(answer, hits.length > 1 ? 'ambiguous' : 'evidence', hits.length > 1 ? 'competing_rules' : 'conditional_rule', 'read ' + hits[0].ref);
      }
      if (family.charge) {
        if (answer.status === 'ambiguous' || answer.status === 'partial') continue;
        const c = family.charge;
        const operands = await getField(records, c.quantity ?? q.compare.field);
        const group = await getField(records, c.group);
        if (!operands || !group) continue;
        const quantity = decimal(operands.numeric ?? operands.value);
        const unit = c.unit ?? q.compare?.unit ?? operands.unit;
        if (quantity && !unit) {
          issue(answer, 'partial', 'missing_unit', `add ${c.quantity ? 'charge' : 'compare'}.unit: the unit in the "${[].concat(c.rate)[0]}" label`);
          continue;
        }
        if (!quantity || quantity.n < 0n || operands.unit && folded(operands.unit) !== folded(unit)) {
          fail('invalid_quantity_or_unit', source); continue;
        }
        const categories = records.flatMap(r => fieldsFor(r, c.row)).map(f => f.value);
        const rows = (await ctx.records(source)).filter(r => fieldsFor(r, c.row).length);
        const applicable = rows.filter(r => fieldsFor(r, c.row).some(f => categories.length
          ? categories.includes(f.value) : clauses.some(e => literal(e.text, f.value))));
        if (!applicable.length) { fail('unbound_category ' + rows.flatMap(r => fieldsFor(r, c.row).map(f => f.value)).join('|'), source); continue; }
        if (applicable.length > 1) fail('competing_tariffs', source, 'ambiguous');
        for (const row of applicable) {
          await cite(row);
          const rateField = await getField([row], c.rate), capField = await getField([row], c.cap);
          if (!rateField || !capField) continue;
          const rate = decimal(rateField.numeric ?? rateField.value), cap = decimal(capField.numeric ?? capField.value);
          if (!rate || !cap || rate.n < 0n || cap.n < 0n) { fail('invalid_tariff_operand', at(row)); continue; }
          if (!literal(rateField.unit ?? rateField.label, c.currency) || !literal(rateField.unit ?? rateField.label, unit)
              || !literal(capField.unit ?? capField.label, c.currency) || ![].concat(c.group).some(label => literal(capField.unit ?? capField.label, label))) {
            fail('tariff_unit_or_group_mismatch', at(row), 'ambiguous'); continue;
          }
          const product = { n: quantity.n * rate.n, scale: quantity.scale + rate.scale };
          const total = compare(product, cap) < 0 ? product : cap;
          const category = fieldsFor(row, c.row).map(f => f.value).join('|');
          answer.value += (categories.length ? ' ' : ' if ' + category + ': ') + 'min(' + display(quantity) + ' × ' + c.currency + ' ' + display(rate) + ', ' + c.currency + ' ' + display(cap) + ') = ' + c.currency + ' ' + display(total);
          if (!categories.length) issue(answer, 'evidence', 'conditional_calculation', 'read ' + at(row));
        }
      }
    }
    return selected;
  }

  /** Divides or subtracts a field of the joined record from one of the first, printing both operands and the result. */
  async function calculate(first, joined) {
    const operands = [];
    for (const [record, label] of [[first, q.calculate.left], [joined, q.calculate.right]]) {
      const field = await getField([record], label);
      if (!field) return;
      const value = decimal(field.numeric ?? field.value, columnSeparator(await ctx.records(record.source), label));
      if (!value) { fail('invalid_quantity ' + field.value, at(record)); return; }
      operands.push({ ...value, unit: field.unit });
    }
    const [left, right] = operands;
    const shown = sign => `; ${display(left)} ${sign} ${display(right)}`;
    if (q.calculate.op === 'divide') {
      if (!right.n) { fail('division_by_zero', at(joined)); return; }
      const { text, exact } = quotient(left, right);
      answer.value += `${shown('÷')} ${exact ? '=' : '≈'} ${text}`;
      return;
    }
    if (folded(left.unit ?? '') !== folded(right.unit ?? '')) { fail(`mixed_units ${left.unit}|${right.unit}`, at(joined), 'ambiguous'); return; }
    const scale = Math.max(left.scale, right.scale);
    const difference = scaled(left, scale) - scaled(right, scale);
    // A share of a negative number has the wrong sign for a change: a rise from −200 to −50 would be −75%.
    const percent = right.n > 0n ? ` (${quotient({ n: difference * 100n, scale }, right).text}% of ${display(right)})` : '';
    answer.value += `${shown('−')} = ${display({ n: difference, scale })}${percent}`;
  }

  if (!q.lookup && !q.compare) {
    answer.selected = await editions([], q.asOf);
    return answer;
  }
  let winners = await scan(q.compare ?? q.lookup);
  if (q.lookup && winners.length > 1 && answer.status === 'complete') {
    const narrowed = narrowByAsk(winners, q.lookup, q.ask);
    if (narrowed) {
      winners = [narrowed.record];
      answer.metrics.matched = 1;
      answer.value = `1/${answer.metrics.examined} (where ${narrowed.label}=${narrowed.value} from the ask)`;
    }
  }
  if (q.lookup && !winners.length && answer.status === 'complete' && !await citeNearest(q.lookup) && lookupFilteredOut) {
    await failWhere(q.lookup, lookupFilteredOut);
  }
  if (!winners.length && answer.status === 'complete') answer.status = 'no_evidence';
  for (const winner of winners) await cite(winner);
  // With matches, the unknown_layout reason and its read hint stay, but the examples do not:
  // a record answer prints as one group, so the examples crowded out the matches themselves.
  if (!winners.length) for (const record of layoutExamples) await cite(record);
  if (q.lookup && winners.length > 1) {
    fail('multiple_records', at(winners[0]), 'ambiguous');
    // Matches that do not fit together are printed as far as they do, with the number of them all.
    answer.intermediates = answer.evidence.map((_, i) => ({ value: answer.value, evidence: answer.evidence.slice(0, i + 1) }));
  }
  if (answer.status === 'partial' || answer.status === 'ambiguous') return answer;
  if (winners.length) answer.intermediates = [{ value: answer.value, evidence: [...answer.evidence] }];
  for (const winner of winners) {
    const records = [winner];
    if (q.join) {
      const key = await getField(records, q.join.left);
      if (!key) continue;
      const joined = await scan(q.join, key.value);
      for (const r of joined) await cite(r);
      if (joined.length !== 1) {
        fail(joined.length ? 'duplicate_join ' + key.value : 'missing_join ' + key.value, at(winner), joined.length ? 'ambiguous' : 'partial');
        continue;
      }
      records.push(joined[0]);
    }
    if (q.calculate) await calculate(...records);
    if (q.editions) {
      const date = typeof q.asOf === 'string' ? q.asOf : (await getField(records, q.asOf.field))?.value;
      if (date && today(date)) await editions(records, date);
      else fail('missing_date', at(winner));
    }
  }
  return answer;
}

/** How many unmatched record layouts a failed lookup, join or comparison cites as examples. */
const LAYOUT_EXAMPLES = 3;
/** How many records a lookup without a match, or a comparison of many records, cites as the nearest ones. */
const NEAREST_RECORDS = 5;
