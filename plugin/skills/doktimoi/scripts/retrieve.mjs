import path from 'node:path';
import { isContinued } from './code.mjs';
import { headingId, positionalRow } from './output.mjs';
import { folded, recordQuestion } from './records.mjs';
import { analyse, applyPlan, focusedSteps, openingUnit, plan, proseSpan, queryTerms, runs, units } from './select.mjs';
import { byMostAdded, cutText, renderRetrieval, retrievalBudget, retrievalBytes } from './pack-retrieval.mjs';
import { matchesWhere, parseWhere } from './front-matter.mjs';
import { formatOf } from './sources.mjs';
import { asksForSetting, codeNames, namesIn, queryTokens, settingNames } from './terms.mjs';

// Ranked chunks a prose question selects from, as many as search considers by default.
const MAX_CHUNKS = 10;
// The pieces nearest in meaning that a question chooses from.
const NEAR_PIECES = 10;
// A name defined in more lines than this is common vocabulary, not a lookup worth pointing at.
const MAX_DEFINITIONS = 3;
// A section metadata comment: longer ones are not metadata, longer digests are cut.
const MAX_METADATA_LINES = 60;
const MAX_METADATA_CHARS = 240;
// A location counted in lines: of the source, or of the text converted from a document, page or image.
const LINE_RANGE = /(?:^|:)(?:extracted-|ocr-)?lines:(\d+)-(\d+)$/;
// A read hint names a passage up to this size whole, of a longer one only the lines left out.
const WHOLE_READ_TOKENS = 600;
// A top-level or listed `key: value` line of YAML-like metadata.
const METADATA_PAIR = /^(?:\s*-\s+)?[\w-]+:(?:\s|$)/;

const under = (source, prefix) => {
  [source, prefix] = [source.normalize('NFC'), prefix.normalize('NFC')];
  return source === prefix || source.startsWith(prefix + '/');
};
const refOf = item => item.source + ':' + item.location.replace(/^lines:/, '');
const words = text => folded(text).match(/[\p{L}\p{N}_]+/gu) ?? [];
const slug = heading => folded(heading).replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s+/g, '-');
const cleanHeading = text => text.replace(/^#{1,6}\s*/, '').trim();

/** Reuses known line numbers for selected runs and derives them from character offsets for paragraphs and records. */
function piece(item, text, { lineOffset, offset }) {
  const ref = item.ref;
  const line = /^(.*):(\d+)-(\d+)$/.exec(ref);
  if (!line || !LINE_RANGE.test(item.location)) return { ...item, text };
  const first = Number(line[2]) + (lineOffset ?? item.text.slice(0, offset).split('\n').length - 1);
  return { ...item, ref: line[1] + ':' + first + '-' + (first + text.split('\n').length - 1), text };
}

/**
 * The reference of lines from..to (indexes) of a passage; the whole passage when it has no line numbers.
 * @example rangeOf({ ref: 'a.pdf:page:2:extracted-lines:10-40', location: 'page:2:extracted-lines:10-40' }, 2, 5) // 'a.pdf:page:2:extracted-lines:12-15'
 */
function rangeOf(item, from, to) {
  const first = Number(LINE_RANGE.exec(item.location)?.[1]);
  return first ? item.ref.replace(/\d+-\d+$/, `${first + from}-${first + to}`) : item.ref;
}

/** Keeps each non-heading paragraph tied to its source lines. */
function paragraphs(item) {
  const blocks = [];
  for (const m of item.text.matchAll(/[^\n](?:[^\n]|\n(?![ \t]*\n))*/g)) {
    if (!m[0].trim() || /^\s*#{1,6} [^\n]+$/.test(m[0])) continue;
    blocks.push(piece(item, m[0], { offset: m.index }));
  }
  return blocks;
}

/** Clips only when physical lines correspond to row numbers, keeping the column labels. */
function clipCsvReference(item, start, end) {
  const [, first, last] = item.location.match(/^csv-lines:(\d+)-(\d+)$/).map(Number);
  if (start <= first && end >= last) return item;
  const lines = item.text.split('\n');
  const header = lines[0].replace(/^row 1: /, 'columns: ');
  if (lines[0].startsWith('columns: ')) lines.shift();
  if (lines.length !== last - first + 1 || !lines[0]?.startsWith(`row ${first}: `)) return null;
  const from = Math.max(start, first), to = Math.min(end, last);
  const rows = lines.slice(from - first, to - first + 1);
  if (from > 1) rows.unshift(header);
  return { ...item, ref: item.source + ':csv-lines:' + from + '-' + to, text: rows.join('\n') };
}

/** Retrieves scoped answers and rechecks participating sources before returning their evidence.
 * @example await retrieveQuestions(request, { budget: 1600 }, project)
 */
export async function retrieveQuestions(request, options, project) {
  const result = [], checks = [], spent = [];
  let headingOf;
  const prepared = new Map();
  const overhead = 60;
  const budget = retrievalBudget(request, options.budget);
  const maxBytes = retrievalBytes(request);
  const share = Math.floor(budget / request.questions.length);
  const singleSearch = request.questions.length === 1 && !request.questions[0].refs && !request.questions[0].editions &&
    !request.known && !request.fingerprints;
  const tightLimit = 800;
  const adaptive = share > tightLimit && (request.questions.length >= 4 || budget < retrievalBudget(request));
  const allowance = adaptive ? tightLimit : share;
  const focus = await prepareTightBatch();
  for (const question of request.questions) {
    try { result.push(await run(question)); }
    catch (error) {
      if (error.code !== 'DOKTIMOI_SOURCE_CHANGED' || !(project.stale || project.finalAttempt)) throw error;
      result.push({ status: 'partial', evidence: [], reason: 'stale_inventory', continuation: 'retry after refresh' });
    }
    if (spent.length < result.length) spent.push(result.at(-1).evidence?.length ? estimate(result.at(-1).evidence) : 0);
  }
  // A later question may run long enough for a losing file from an earlier
  // comparison to change. Recheck their union at the end of the request.
  if (checks.length) {
    try { await project.checkInventory(source => checks.some(check => check.wanted(source))); }
    catch (error) {
      if (error.code !== 'DOKTIMOI_SOURCE_CHANGED' || !project.finalAttempt) throw error;
      for (const { ordinal } of checks) {
        const answer = result[ordinal];
        answer.status = 'partial'; answer.reason = 'stale_inventory'; answer.continuation = 'retry after refresh';
      }
    }
  }
  attachDefinitions(result, project, request.questions, request.questions.map(sourcesInScope));
  attachMetadata(result);
  prioritizeOpenings(result);
  return hoistCoverage(result);

  /** The sources a question may cite: the CLI scope, --path and --exclude of both levels, and its where. */
  function sourcesInScope(q) {
    const normalize = list => (list ?? []).map(project.prefixOf);
    const cli = normalize(options.paths), question = normalize(q.paths);
    const excluded = normalize([...(options.exclude ?? []), ...(q.exclude ?? [])]);
    const scope = options.scope && project.prefixOf(options.scope);
    const where = q.where ? parseWhere(q.where) : null;
    return source => (!scope || under(source, scope)) && [cli, question].every(list => !list.length || list.some(p => under(source, p)))
      && !excluded.some(p => under(source, p)) && (!where || matchesWhere(project.manifest.files[source]?.meta, where));
  }

  /** Keep the context-first plan if any question needs broad, nonliteral or structured evidence. */
  async function prepareTightBatch() {
    if (request.questions.length < 2 || allowance > tightLimit || project.stale || options.mode && options.mode !== 'lexical') return false;
    if (!request.questions.every(q => q.queries?.length === 1 && !q.refs && !q.lookup && !q.compare && !q.editions && !q.join)) return false;
    const passages = new Map();
    for (const q of request.questions) {
      if (prepared.has(q)) continue;
      if (queryTerms(q.queries).length < 2) return false;
      try {
        await run(q, true);
      } catch (error) {
        if (error.code !== 'DOKTIMOI_SOURCE_CHANGED' || !project.finalAttempt) throw error;
        return false;
      }
      const candidates = prepared.get(q);
      if (!candidates?.focused.length) return false;
      // A lookup can match the table header while the answer is in a different row.
      if (adaptive) {
        for (const { chunk, units, tokens } of candidates.analysed) {
          if (units.some(unit => unit.kind === 'header')) return false;
          passages.set(chunk.ref, tokens);
        }
      }
    }
    return !adaptive || [...passages.values()].reduce((sum, count) => sum + count, 0) > budget;
  }

  /** Lends any unused part of earlier answers' shares to the remaining questions. */
  function shareFor() {
    const left = budget - spent.reduce((sum, value) => sum + value, 0);
    const remaining = request.questions.length - spent.length;
    return Math.max(256, Math.floor(left / Math.max(1, remaining))) - overhead;
  }

  /** Tokens of one question's evidence rendered alone, as the packer prints it. */
  function estimate(evidence, terms, byteLimit = maxBytes, status) {
    const items = evidence.map((item, k) => ({ id: 'E' + (k + 1), ref: item.ref, text: item.text, context: item.context, warnings: item.warnings, visual: item.visual }));
    const question = { ordinal: 'Q1', status: 'evidence', ...status, evidence: items.map(item => item.id), ...(terms && { terms }) };
    const text = renderRetrieval({ questions: [question], evidence: items });
    return Buffer.byteLength(text) > byteLimit ? Infinity : project.tokens(text);
  }

  /**
   * Picks verbatim pieces of the ranked chunks with the shared plan (select.mjs), within `share`
   * tokens. Each piece is a run of whole source lines, so it reads back exactly; the pieces of one
   * chunk form one proof group and print in source order.
   */
  async function selectPieces({ items, analysed, focused, near, byWords }, share, terms) {
    const contexts = [];
    for (const item of items) contexts.push(await headingOf(item));
    // Two terms alone often identify a topic without its conditions. Keep their surrounding text.
    let compact = focus && focused[0].termCount >= 3;
    /** Defers compact headers and optional sentence endings until the selection is stable. */
    const piecesOf = (selection, final = false) => (compact ? [...selection.keys()] : [...selection.keys()].sort((a, b) => a - b)).flatMap(index => {
      const entry = analysed[index], item = items[index];
      const own = new Set((item.heading ?? '').split(' > ').map(cleanHeading));
      // The heading line above the piece already names the chunk's own headings.
      const lines = [...selection.get(index)].filter(line => !(/^#{1,6}\s/.test(entry.lines[line]) && own.has(cleanHeading(entry.lines[line]))));
      return runs(entry, new Set(lines)).map(([from, to]) => {
        const shown = (entry.rows ?? entry.lines).slice(from, to + 1);
        if (final && entry.rows && from === 0) shown[0] = positionalRow(shown[0], true) ?? shown[0];
        const result = { ...piece(item, shown.join('\n'), { lineOffset: from }), proofGroup: 'chunk ' + item.ref, context: contexts[index] };
        const span = final && !request.known && !request.fingerprints && proseSpan(entry, from, to);
        if (span) result.extended = { ref: rangeOf(item, ...span), text: entry.lines.slice(span[0], span[1] + 1).join('\n') };
        return result;
      });
    });
    const steps = plan(analysed.slice(0, byWords), share);
    // Offer spare candidates to the packer's second pass. Its first pass reserves each question's share.
    const bytes = Math.floor(maxBytes / request.questions.length);
    let selection;
    if (compact) {
      selection = applyPlan(focused, candidate => candidate.size === 1 &&
        estimate(piecesOf(candidate), terms, bytes) <= allowance - overhead);
      applyPlan(focused, candidate => candidate.size <= 3 &&
        estimate(piecesOf(candidate), terms, 2 * bytes) <= Math.max(share, 2 * allowance - overhead), selection);
      compact = selection.size > 0;
      if (adaptive && options.budget !== undefined) {
        applyPlan(steps, candidate => estimate(piecesOf(candidate), terms, bytes) <= share, selection);
      } else {
        const context = steps.filter(step => selection.has(step.chunk));
        applyPlan(context, candidate =>
          estimate(piecesOf(candidate), terms, bytes * 0.7) <= Math.min(share, allowance - overhead), selection);
      }
    }
    if (!selection?.size) {
      const fits = candidate => estimate(piecesOf(candidate), terms) <= share;
      // The piece nearest in meaning comes first: after the words' own plan no room was left for it.
      selection = applyPlan(near.slice(0, 1), fits);
      applyPlan(steps, fits, selection);
      // A share too small for the best unit still gets it: the packer cuts it to fit, so the
      // answer shows evidence or reports output_cap instead of looking like no evidence.
      const best = steps[0] ?? near[0];
      if (!selection.size && best) selection.set(best.chunk, new Set(best.lines));
      applyPlan(near, fits, selection);
    }
    const csvRows = singleSearch && [...selection.keys()].some(index => items[index].location.startsWith('csv-lines:'));
    if (csvRows) {
      // Keep every selected row before spending the space saved by positional cells.
      for (const entry of analysed) {
        if (entry.chunk.location.startsWith('csv-lines:')) entry.rows = entry.lines.map(line => positionalRow(line) ?? line);
      }
      const remaining = steps.filter(step => !step.optional && items[step.chunk].location.startsWith('csv-lines:'));
      applyPlan(remaining, candidate => estimate(piecesOf(candidate), terms) <= share, selection);
    }
    const pieces = piecesOf(selection, true);
    for (const [index, item] of items.entries()) markLead(pieces.filter(each => each.proofGroup === 'chunk ' + item.ref), item, analysed[index]);
    attachParallelReferences(pieces, analysed);
    /** Tests the tentative selection while the planner adds and rolls back lines. */
    const missing = step => !step.optional && step.lines.some(line => !selection.get(step.chunk)?.has(line));
    /**
     * The matching passages a selection leaves out, one entry per chunk, the one adding most to
     * the shown pieces first, so the read hint names what the answer lacks.
     */
    const leftOut = shown => {
      const byChunk = new Map();
      for (const { chunk, lines } of steps.filter(missing)) {
        const left = byChunk.get(chunk) ?? byChunk.set(chunk, new Set()).get(chunk);
        for (const line of lines) if (!selection.get(chunk)?.has(line)) left.add(line);
      }
      return byMostAdded([...byChunk].map(([index, left]) => {
        const at = [...left].sort((a, b) => a - b), item = items[index];
        return { ref: analysed[index].tokens <= WHOLE_READ_TOKENS ? item.ref : rangeOf(item, at[0], at.at(-1)), text: [item.heading ?? '', ...at.map(line => analysed[index].lines[line])].join('\n') };
      }), analysed[0]?.weight, shown);
    };
    const omitted = leftOut(pieces);
    const first = compact ? selection.keys().next().value : Math.min(...selection.keys());
    return { pieces, compact, omitted, weight: analysed[0]?.weight, tokens: pieces.length ? estimate(pieces, terms) : 0,
      first: selection.size ? first : undefined, fillContext };

    /** Offers another matching paragraph once the status, links and term hints have a known cost. */
    function fillContext(answer) {
      if (csvRows || answer.reason !== 'output_cap' || answer.evidence.length !== pieces.length ||
          pieces.some(item => item.parallel || item.versions || item.visual || item.warnings)) return;
      const remaining = steps.filter(missing).filter(({ chunk, lines }) => {
        const entry = analysed[chunk];
        return selection.has(chunk) && items[chunk].location.startsWith('lines:') && !items[chunk].text.includes('](') &&
          entry.units.some(unit => unit.score > 0 && (unit.kind === 'text' || unit.kind === 'note') &&
            lines.includes(unit.start) && !selection.get(chunk).has(unit.start));
      });
      applyPlan(remaining, candidate => {
        const [first] = leftOut(piecesOf(candidate));
        const status = first
          ? { status: 'partial', reason: 'output_cap', continuation: 'read ' + first.ref }
          : { status: 'evidence', reason: undefined, continuation: answer.linked && 'read ' + answer.linked[0] };
        const expanded = piecesOf(candidate);
        if (pieces.some(item => !expanded.some(next => next.ref === item.ref))) return false;
        if (estimate(expanded, answer.terms, bytes, status) > budget) return false;
        Object.assign(answer, status, { evidence: expanded });
        return true;
      }, selection);
    }
  }

  /**
   * The pieces nearest in meaning to a question as steps of a plan: their lines, with the table
   * header or list lead those need. A passage the word search did not find joins the candidates
   * after the ones it found, unless another passage already holds the same text.
   */
  async function nearSteps(pieces, queries, { rows, items, analysed }, evidence) {
    const { piecesOf: cut } = await import('../semantic/index.mjs');
    const steps = [];
    for (const { id, pos } of pieces) {
      let chunk = rows.findIndex(row => row.id === id);
      const item = items[chunk] ?? await evidence(id);
      const { from, to } = cut(item.text).find(piece => piece.from === pos);
      if (chunk < 0) {
        const text = item.text.split('\n').slice(from, to + 1).join('\n');
        if (items.some(other => other.text.includes(text))) continue;
        rows.push({ id });
        chunk = items.push(item) - 1;
        analysed.push(...analyse([item], queries, project.tokens));
      }
      const shown = analysed[chunk].units.filter(unit => unit.start <= to && unit.end >= from && unit.kind !== 'comment' && unit.kind !== 'heading');
      const lines = shown.flatMap(unit => [...unit.ctx, ...Array.from({ length: Math.min(unit.end, to) - Math.max(unit.start, from) + 1 }, (_, i) => Math.max(unit.start, from) + i)]);
      if (lines.length) steps.push({ chunk, lines });
    }
    return steps;
  }

  /** Loads each question's ranked chunks once, even when a weak match cancels compact selection. */
  async function run(q, preparing = false) {
    let chosen;
    const names = project.available;
    const normalize = list => (list ?? []).map(project.prefixOf);
    const cli = normalize(options.paths), question = normalize(q.paths);
    const scope = options.scope && project.prefixOf(options.scope);
    const where = q.where ? parseWhere(q.where) : null;
    const allow = sourcesInScope(q);
    const selectors = [q.lookup?.in, q.compare?.in, q.join?.in, ...(q.editions ?? []).map(e => e.in)].filter(Boolean);
    const missing = [...(scope ? [scope] : []), ...cli, ...question, ...selectors.flatMap(s => normalize(s.paths))].find(p => !names.some(source => under(source, p)));
    if (missing) return { status: 'partial', reason: 'unknown_path ' + missing, continuation: 'use an indexed path: ' + nearestPaths(missing, names), evidence: [] };
    // A where that no source in scope satisfies is not an absence of evidence: say which filter.
    if (where && !names.some(allow)) return { status: 'partial', reason: `no_source_matches where ${q.where.join(' ')}`, continuation: 'files ROOT --fields lists the values', evidence: [] };
    const selected = (s, source) => allow(source) && (!s?.paths || normalize(s.paths).some(p => under(source, p)))
      && (!s?.formats || s.formats.some(format => formatOf(source) === '.' + format || source.toLowerCase().endsWith('.' + format)));
    const finite = !!(q.compare || q.lookup || q.editions);
    const sources = sel => Object.keys(project.manifest.files).filter(source => selected(sel, source));
    const fileFor = source => project.manifest.files[source];
    const evidence = async id => {
      const item = await project.readChunk(id);
      return { ref: refOf(item), text: item.text, sourceHash: fileFor(item.source).hash, source: item.source,
        location: item.location, heading: item.heading, ...(project.versionsLine && { versions: project.versionsLine(item) }), ...(item.warning && { warnings: [item.warning.replace(/^Extraction: /, '')] }),
        ...(item.visual && { visual: item.visual, visualHash: path.posix.basename(item.visual, '.png') }) };
    };
    const passages = async source => {
      const items = [];
      for (const c of fileFor(source).chunks) items.push(await evidence(c.id));
      return items;
    };
    const headingCache = new Map();
    async function headingContext(item) {
      if (!item.heading || !/^lines:/.test(item.location)) return [];
      const key = item.source + ':' + item.location;
      if (headingCache.has(key)) return headingCache.get(key);
      const chunks = fileFor(item.source).chunks;
      let index = chunks.findIndex(c => c.location === item.location);
      const headings = item.heading.split(' > ');
      const context = [];
      const start = Number(/:(\d+)(?:-\d+)?$/.exec(item.ref)?.[1]) || Infinity;
      let level = 7;
      // Take the nearest preceding heading line of each level by position: the same heading text can
      // recur under other parents, so a lookup by text alone points at the wrong section.
      while (index >= 0 && headings.length) {
        const original = await evidence(chunks[index--].id);
        const first = Number(/^lines:(\d+)/.exec(original.location)?.[1]);
        if (!first) continue;
        const lines = original.text.split('\n');
        const fenced = fencedLines(lines);
        for (let offset = lines.length - 1; offset >= 0 && headings.length; offset--) {
          const depth = /^(#{1,6})\s/.exec(lines[offset])?.[1].length;
          if (!depth || fenced.has(offset) || depth >= level || cleanHeading(lines[offset]) !== headings.at(-1)) continue;
          // A chunk can start with stacked headings. Retry from the selected lines before using a title in an earlier chapter.
          if (first + offset > start) return [];
          // The section's own heading may carry a metadata comment (versions, status) that excerpts drop.
          const metadata = !context.length ? sectionMetadata(lines.slice(offset + 1)) : undefined;
          headings.pop();
          level = depth;
          context.unshift({ ref: item.source + ':' + (first + offset), text: lines[offset], ...(metadata && { metadata }) });
        }
      }
      headingCache.set(key, context);
      return context;
    }
    headingOf = headingContext;
    const coverageWanted = source => allow(source) && (q.refs && !q.queries
      ? q.refs.some(ref => ref === source || ref.startsWith(source + ':') || project.metadata.get(ref)?.source === source)
      : !selectors.length || selectors.some(s => selected(s, source)));
    const coverage = names.find(source => coverageWanted(source) &&
      (!fileFor(source) || fileFor(source).unextracted || /^(failed|skipped)$/.test(fileFor(source).outcome)));
    const ctx = {
      sources, paragraphs, passages,
      exactCandidates: (needle, selector) => project.exactCandidates(needle, source => selected(selector, source)),
      records: async source => (await project.loadRecords(source)).map(r => ({ ...r, source })),
      recordEvidence: async record => {
        const chunk = fileFor(record.source).chunks.find(c => c.location === record.location);
        if (!chunk) throw new Error('Record refers to missing chunk in ' + record.source);
        const item = await evidence(chunk.id);
        if (/^csv-lines:/.test(item.location)) {
          // A matched row needs only the header line and itself, not the whole chunk of rows.
          const lines = item.text.split('\n');
          const wanted = [lines[0], ...(record.row ? [lines.find(line => line.startsWith(`row ${record.row}:`))] : [])];
          if (wanted.every(Boolean)) return { ...item, text: [...new Set(wanted)].join('\n'), rows: true };
        }
        if (record.sheet && record.row && /!rows:/.test(item.location)) {
          // Like a CSV row: the sheet line, the header row and the matched row. The whole
          // 14-row passage per match filled the output before a two-row lookup could print.
          const lines = item.text.split('\n');
          const rowOf = line => Number(line.match(/^[A-Z]+(\d+)=/)?.[1]);
          const headerRow = Number(record.fields.find(f => f.header)?.header.match(/\d+$/)?.[0]);
          const wanted = lines.filter((line, i) => i === 0 && !rowOf(line) || rowOf(line) === record.row || headerRow && rowOf(line) === headerRow);
          if (wanted.some(line => rowOf(line) === record.row)) return { ...item, text: wanted.join('\n'), rows: true };
        }
        if (record.line != null && /^lines:/.test(item.location)) {
          const first = Number(item.location.match(/^lines:(\d+)/)[1]);
          const line = item.text.split('\n')[record.line - first];
          if (line == null) throw new Error('Record line outside chunk in ' + record.source);
          return { ...item, ref: record.source + ':' + record.line, text: line };
        }
        if (!record.ocr && record.fields.length && record.fields.every(f => f.span)) {
          const start = Math.min(...record.fields.map(f => f.span[0]));
          const end = Math.max(...record.fields.map(f => f.span[1]));
          const first = item.text.lastIndexOf('\n', start - 1) + 1;
          const last = item.text.indexOf('\n', end);
          return piece(item, item.text.slice(first, last === -1 ? undefined : last), { offset: first });
        }
        return item;
      },
    };
    const answer = finite ? await recordQuestion(q, ctx) : { status: 'evidence', evidence: [], metrics: {} };
    if (q.refs) {
      for (const given of q.refs) {
        const ref = project.rootRelative(given);
        const chunks = project.chunksForReference(ref, true);
        if (!chunks.length && fileFor(ref)?.chunks.length) chunks.push(fileFor(ref).chunks[0]);
        const file = ref.replace(/(?::csv-lines)?:[^/]*$/, '');
        if (!chunks.length && !fileFor(file) && !fileFor(ref)) {
          answer.status = 'partial'; answer.reason = 'unknown_path ' + file; answer.continuation = 'use an indexed path: ' + nearestPaths(file, names);
          continue;
        }
        if (!chunks.length || chunks.some(c => !allow(project.metadata.get(c.id).source)) ||
            (chunks.checkEnd && !await project.hasLine(project.metadata.get(chunks[0].id).source, chunks.checkEnd))) {
          answer.status = 'partial'; answer.reason = 'obsolete_ref ' + ref; answer.continuation = 'search the selected scope';
          // A guessed sheet range: point to the passage holding its first row, or name the
          // sheet's last row, instead of a bare obsolete_ref that sends the agent searching.
          const sheet = ref.match(/^(.+)!rows:(\d+)-\d+$/);
          const ranges = sheet ? (fileFor(file)?.chunks ?? []).map(c => (file + ':' + c.location).match(/^(.+)!rows:(\d+)-(\d+)$/))
            .filter(found => found && found[1] === sheet[1]).map(found => [Number(found[2]), Number(found[3])]) : [];
          if (ranges.length) {
            const start = Number(sheet[2]);
            const holding = ranges.find(([first, last]) => first <= start && start <= last);
            const end = Math.max(...ranges.map(([, last]) => last));
            if (holding) answer.continuation = `read ${sheet[1]}!rows:${holding[0]}-${holding[1]}`;
            else if (start > end) { answer.reason = `obsolete_ref ${ref} (sheet ends at row ${end})`; answer.continuation = 'answer from the rows read'; }
          }
          continue;
        }
        const range = /:(\d+)(?:-(\d+))?$/.exec(ref);
        for (const chunk of chunks) {
          let item = await evidence(chunk.id);
          if (range?.[2] && /^csv-lines:/.test(item.location)) {
            const clipped = clipCsvReference(item, Number(range[1]), Number(range[2]));
            if (!clipped) {
              answer.status = 'partial'; answer.reason = 'ambiguous_rows'; answer.continuation = 'read ' + item.ref;
              continue;
            }
            item = clipped;
          } else if (range && /^lines:/.test(item.location)) {
            const [, first, last] = /lines:(\d+)-(\d+)/.exec(item.location).map(Number);
            const start = Math.max(first, Number(range[1])), end = Math.min(last, Number(range[2] ?? range[1]));
            item = { ...item, ref: item.source + ':' + start + '-' + end, text: item.text.split('\n').slice(start-first, end-first+1).join('\n') };
          }
          answer.evidence.push(item);
        }
      }
    }
    // A ref that no longer resolves outranks what the question's own search reports.
    const refGap = q.refs && answer.status === 'partial' ? { reason: answer.reason, continuation: answer.continuation } : null;
    if (!q.compare && !q.lookup && (!q.refs || q.queries)) {
      const wanted = source => allow(source) && (!q.editions || answer.selected.includes(source));
      const queries = q.queries ?? [q.ask];
      let candidates = prepared.get(q);
      if (!candidates) {
        const ranked = await project.rank(queries, wanted);
        const rows = ranked.found.slice(0, MAX_CHUNKS), items = [];
        for (const row of rows) items.push(await evidence(row.id));
        const analysed = analyse(items, queries, project.tokens);
        candidates = { ...ranked, rows, items, analysed, focused: preparing ? focusedSteps(analysed, queryTerms(queries)) : [], byWords: items.length };
        // Hybrid always searches by meaning too, auto only where no passage has every term.
        const byMeaning = project.near && (options.mode === 'hybrid' || !ranked.matched);
        candidates.near = byMeaning ? await nearSteps(await project.near(q.ask, NEAR_PIECES, wanted), queries, candidates, evidence) : [];
        if (preparing) {
          prepared.set(q, candidates);
          return;
        }
      }
      const { found, rows, near, note, signal, termless } = candidates;
      const ranks = rows.map((_, i) => i + 1);
      const share = shareFor();
      // The question line carries the term signal of the first shown chunk, usually the top one;
      // counting it keeps the packer from cutting the last selected piece.
      chosen = await selectPieces(candidates, share, found.length ? signal?.([found[0].id]) : undefined);
      if (chosen.compact) answer.compact = true;
      answer.evidence.push(...chosen.pieces);
      spent.push(chosen.tokens);
      // Matching passages left out for the budget: say so, and where to read on.
      if (chosen.omitted.length) { answer.status = 'partial'; answer.reason = 'output_cap'; answer.continuation = 'read ' + chosen.omitted[0].ref; }
      Object.assign(answer, { omitted: chosen.omitted, weight: chosen.weight });
      for (const seed of [...answer.evidence]) {
        const context = await headingContext(seed);
        if (seed.context?.length === 0 && context.length) seed.leading = context;
        else seed.context = context;
        if (options.proseBatch && !request.known && !request.fingerprints) {
          seed.subject = await precedingParagraph(seed, fileFor(seed.source).chunks, evidence, project.tokens);
        }
        // Follow explicit dependencies only, and at most one reference for each hit.
        if (!/(?:except|prerequisit|requir|unless|subject to|depend|see also|poikkeu|edellyt)/iu.test(seed.text)) continue;
        const link = /\[[^\]]+\]\(([^()\s]+)(?:\s+"[^"]*")?\)/.exec(seed.text);
        if (!link || /^(?:[a-z]+:|\/|\{)/i.test(link[1])) continue;
        const [file, anchor] = link[1].split('#');
        let decoded, fragment;
        try { decoded = decodeURIComponent(file); fragment = anchor && decodeURIComponent(anchor); } catch { continue; }
        const target = decoded ? path.posix.normalize(path.posix.join(path.posix.dirname(seed.source), decoded)) : seed.source;
        const destination = wanted(target) && await linkedChunk(fileFor(target)?.chunks, fragment, evidence);
        if (!destination) {
          answer.status = 'partial'; answer.reason = 'missing_link ' + link[1]; answer.continuation = 'check the linked section from ' + seed.ref;
          continue;
        }
        const linked = await evidence(destination.id);
        seed.proofGroup ??= seed.ref;
        const candidate = { ...linked, proofGroup: seed.proofGroup, context: await headingContext(linked) };
        // The selection already filled this question's share; a linked passage that does not fit
        // would only turn the answer into a cut one, so it is offered as a read instead.
        if (estimate([...answer.evidence, candidate]) <= share) answer.evidence.push(candidate);
        else answer.linked = (answer.linked ?? []).concat(linked.ref);
      }
      if (answer.linked && !answer.continuation) answer.continuation = 'read ' + answer.linked[0];
      answer.metrics = { ...answer.metrics, ranks, omitted: Math.max(0,found.length-ranks.length), mode: near.length ? 'hybrid' : 'lexical', vector: !!near.length, fallback: note, termless };
      if (!answer.evidence.length && answer.status !== 'partial' && answer.status !== 'ambiguous') answer.status = 'no_evidence';
      else if (answer.status === 'complete') answer.status = 'evidence';
      // Absent and rare query terms tell a missing fact from a wording mismatch (see termSignal).
      // v1 shows paragraphs of a ranked chunk, so what the first shown chunk lacks they lack too.
      // The signal describes the first chunk the answer shows.
      const terms = signal?.(chosen?.first !== undefined ? [rows[chosen.first].id] : []);
      if (terms) answer.terms = terms;
      if (options.proseBatch && !coverage && !project.stale && !request.known && !request.fingerprints) {
        if (candidates.hints?.noSplit) answer.noSplit = true;
        for (const { id, term } of candidates.hints?.mentions ?? []) {
          const item = await evidence(id);
          if (!wanted(item.source)) continue;
          const line = soleMention(item, term, project.tokens);
          if (!line) continue;
          line.context = await headingContext(item);
          (answer.mentions ??= []).push({ lines: [line] });
        }
        answer.siblings = await adjacentLeads(chosen.pieces, queryTerms(queries), fileFor, evidence, headingContext, project.tokens);
      }
      if (singleSearch && !project.stale && !coverage) chosen.fillContext(answer);
      delete answer.linked;
      delete answer.selected;
      if (refGap) Object.assign(answer, { status: 'partial' }, refGap);
    }
    if (coverage || project.stale) {
      // Kept so a coverage gap shared by every prose question can be printed once (hoistCoverage).
      if (!finite && !project.stale) answer.uncovered = { status: answer.status, reason: answer.reason, continuation: answer.continuation, hasEvidence: !!answer.evidence?.length, refGap };
      answer.status = 'partial';
      answer.reason = project.stale ? 'stale_inventory' : (fileFor(coverage)?.outcome === 'indexed' ? 'unextracted' : fileFor(coverage)?.outcome ?? 'unsupported') + ' ' + coverage;
      answer.continuation = project.stale ? 'retry after refresh' : '(source not fully indexed)';
    } else if (finite) checks.push({ ordinal: result.length, wanted: coverageWanted });
    return answer;
  }
}

/** Gives distinctive openings priority over repeated introductions to sections in different sources. */
function prioritizeOpenings(answers) {
  const groups = answers.flatMap(answer => answer.siblings ?? []);
  const sources = new Map();
  /** Groups similar wording without assuming the rest of the paragraph is identical. */
  const opening = line => words(line.text).slice(0, 4).join(' ');
  for (const { lines } of groups) for (const line of lines) {
    const key = opening(line);
    if (!sources.has(key)) sources.set(key, new Set());
    sources.get(key).add(line.source);
  }
  for (const group of groups) {
    const fresh = group.lines.filter(line => sources.get(opening(line)).size === 1);
    if (fresh.length) group.lines = fresh;
    else group.repeated = true;
  }
}

/** Offers the opening of a neighbouring section when heading and passage identify a shared topic. */
async function adjacentLeads(pieces, terms, fileFor, evidence, headingContext, tokens) {
  let best, tied = false, weight = 0;
  for (const piece of pieces) {
    if (!piece.heading?.includes(' > ') || !piece.location.startsWith('lines:') ||
        !/\.(?:md|markdown)$/i.test(piece.source) || piece.warnings || piece.visual || piece.versions) continue;
    const topic = piece.heading.slice(0, piece.heading.lastIndexOf(' > '));
    const title = words(topic), body = words(piece.text.split(/\n\s*\n/, 1)[0]);
    const matches = terms.filter(term => term.length > 2 && title.includes(term));
    if (!matches.length) continue;
    const extra = terms.filter(term => !title.includes(term) && body.includes(term));
    if (matches.length + extra.length < 2) continue;
    const first = body.findIndex(word => extra.includes(word));
    const score = matches.length * 2 + extra.length + (first < 0 ? 0 : 1 / (first + 1));
    if (score === weight && best.piece.source !== piece.source) tied = true;
    if (score <= weight) continue;
    tied = false;
    best = { piece, topic };
    weight = score;
  }
  if (!best || tied) return;
  const { piece, topic } = best, chunks = fileFor(piece.source).chunks;
  const related = pieces.filter(item => item.source === piece.source && item.heading?.startsWith(topic + ' > '));
  const shown = new Set(related.map(item => item.location));
  const leads = [];
  for (const [i, other] of chunks.entries()) {
    if (shown.has(other.location) || !shown.has(chunks[i - 1]?.location) && !shown.has(chunks[i + 1]?.location)) continue;
    if (other.heading?.split(' > ').slice(0, -1).join(' > ') !== topic || other.heading === piece.heading || !other.location.startsWith('lines:')) continue;
    const item = await evidence(other.id);
    if (item.visual || item.warnings || item.versions || !/^#{1,6}\s/.test(item.text)) continue;
    const unitsHere = units(item.text, tokens, isContinued(item.heading));
    const start = unitsHere.find(unit => unit.kind !== 'heading');
    if (start?.kind !== 'text' || start.tokens > 90) continue;
    const text = item.text.split('\n').slice(start.start, start.end + 1).join('\n');
    if (/^\s*(?:[#>|]|<)|\||:\s*$/m.test(text)) continue;
    const line = Number(LINE_RANGE.exec(item.location)[1]) + start.start;
    const context = await headingContext(item);
    leads.push({ source: item.source, line, end: line + start.end - start.start, text, context });
    if (leads.length === 2) break;
  }
  if (leads.length) return [{ lines: leads, anchors: related.map(item => item.ref) }];
}

/** Returns an exact one-line occurrence from plain prose only when it is unambiguous. */
function soleMention(item, term, tokens) {
  if (item.warnings || item.visual || item.versions || !item.location.startsWith('lines:') ||
      !/\.(?:md|markdown|txt)$/i.test(item.source)) return;
  const range = LINE_RANGE.exec(item.location);
  if (!range) return;
  let found;
  for (const [i, text] of item.text.split('\n').entries()) {
    for (const word of queryTokens(text)) {
      if (word.toLowerCase() !== term) continue;
      if (found || text.length > 250 || text.includes('|') || text.includes('<!--')) return;
      found = { source: item.source, line: Number(range[1]) + i, text };
    }
  }
  if (!found) return;
  const at = found.line - Number(range[1]);
  const part = units(item.text, tokens, isContinued(item.heading)).find(unit => unit.start <= at && at <= unit.end);
  if ((part?.paragraph ?? part)?.kind === 'text') return found;
}

/** Restores the preceding paragraph when an explanation refers back to a named setting across a chunk boundary. */
async function precedingParagraph(item, chunks, evidence, count) {
  if (!item.heading || !item.location.startsWith('lines:') || !/\.(?:md|markdown)$/i.test(item.source)) return;
  if (!/^(?:\p{L}+ ){0,2}(?:this|these|such|tämä|tämän|tässä|tätä|nämä|näitä|näiden|tästä) /iu.test(item.text)) return;
  const first = Number(LINE_RANGE.exec(item.location)?.[1]);
  if (!item.ref.startsWith(item.source + ':' + first + '-')) return;
  const prior = chunks[chunks.findIndex(chunk => chunk.location === item.location) - 1];
  if (!prior || prior.heading !== item.heading || !prior.location.endsWith('-' + (first - 2))) return;
  const names = namesIn(item.text);
  if (!names.size) return;
  const current = units(item.text, count);
  if (current.length !== 1 || current[0].kind !== 'text') return;
  const previous = await evidence(prior.id);
  const lines = previous.text.split('\n'), last = units(previous.text, count).at(-1);
  if (last?.kind !== 'text' || last.tokens > 140 || last.end !== lines.length - 1) return;
  const before = lines.slice(last.start).join('\n');
  if (![before, item.text].every(text => /[.!?]\s*$/.test(text) && !/^(?:\s|[#>+*|-]|\d+[.)] |<[!\w])|\|/m.test(text))) return;
  if (![...namesIn(before)].some(name => names.has(name))) return;
  const start = first - 2 - (last.end - last.start);
  return { ref: item.ref.replace(/:\d+-(?=\d+$)/, ':' + start + '-'), text: before + '\n\n' + item.text };
}

/**
 * Gives each answer the code-like names its evidence mentions together with the lines that define
 * them (a heading or table row), so the packer can point at a definition the evidence only names.
 * camelCase settings count only when the question asks for them, because API text is full of them;
 * they are marked `asked`, so the packer shows their value before it lends space to longer answers.
 * Only lines in the answer's own scope (`inScope[i]`) count. Names defined nowhere in scope, or in
 * more than MAX_DEFINITIONS lines, carry no pointer.
 */
function attachDefinitions(answers, project, questions, inScope) {
  if (!project.definingLines) return;
  const named = answers.map((answer, i) => {
    const text = (answer.evidence ?? []).map(item => typeof item.text === 'string' ? item.text : '').join('\n');
    const asked = [questions[i].ask, ...(questions[i].queries ?? [])].join(' ');
    return [...settingNames(text).filter(name => asksForSetting(asked, name)).map(name => ({ name, asked: true })), ...codeNames(text).map(name => ({ name }))];
  });
  const all = [...new Set(named.flat().map(({ name }) => name.toLowerCase()))];
  if (!all.length) return;
  const lines = project.definingLines(all, source => inScope.some(allow => allow(source)));
  answers.forEach((answer, i) => {
    const definitions = named[i].map(({ name, asked }) => ({ name, asked, lines: (lines.get(name.toLowerCase()) ?? []).filter(({ source }) => inScope[i](source)) }))
      .filter(definition => definition.lines.length && definition.lines.length <= MAX_DEFINITIONS);
    if (definitions.length) answer.definitions = definitions;
  });
}

/**
 * Gives each answer's first excerpt the metadata comment of its section, such as the versions a
 * setting was added or changed in, so "did it change" is answered with the evidence. One per
 * answer keeps the cost bounded; it is printed and packed as part of that excerpt.
 */
function attachMetadata(answers) {
  // shortcut: a file small enough to be one chunk has no heading context, so its metadata is not shown; derive it from the excerpt's own lines if such files matter.
  for (const answer of answers) {
    const first = answer.evidence?.[0];
    const metadata = typeof first?.text === 'string' && first.context?.at(-1)?.metadata;
    if (metadata) answer.evidence[0] = { ...first, metadata };
  }
}

/**
 * The metadata comment right under a heading as one line: a multi-line HTML comment whose lines
 * are `key: value` pairs, list items or their indented continuations, as documentation generators
 * keep added, changed and deprecated versions. URLs and commit hashes are left out. undefined when the section
 * starts otherwise.
 * @example sectionMetadata(['', '<!-- YAML', 'added: v1.2.0', 'changes:', '  - version: v2.0.0', '    pr-url: https://x/1', '    description: Raised the limit.', '-->'])
 * // 'added: v1.2.0; changes: v2.0.0 Raised the limit.'
 */
export function sectionMetadata(lines) {
  let start = 0;
  while (start < lines.length && !lines[start].trim()) start++;
  const open = /^\s*<!--\s*(\S*)\s*$/.exec(lines[start] ?? '');
  if (!open || /-->/.test(open[1])) return undefined;
  const end = lines.findIndex((line, k) => k > start && /-->/.test(line));
  if (end < 0 || end - start > MAX_METADATA_LINES || lines[end].trim() !== '-->') return undefined;
  const body = lines.slice(start + 1, end).filter(line => line.trim());
  if (!body.length || !METADATA_PAIR.test(body[0]) || !body.every(line => METADATA_PAIR.test(line) || /^\s/.test(line))) return undefined;
  const segments = [];
  for (const line of body) {
    const text = line.trim().replace(/^-\s*/, '');
    const pair = /^([\w-]+):\s*(.*)$/.exec(text);
    const value = (pair ? pair[2] : text).replace(/^(['"])(.*)\1$/, '$2');
    // Links and commit hashes name where a change was made, not what changed.
    if (/^https?:\/\//.test(value) || /^[0-9a-f]{12,40}$/i.test(value) || pair && /url$/i.test(pair[1])) continue;
    if (!/^\s/.test(line)) segments.push(pair ? (pair[1] + ':' + (value ? ' ' + value : '')) : value);
    else if (segments.length && value) segments[segments.length - 1] += (/^\s*-/.test(line) && !segments.at(-1).endsWith(':') ? ';' : '') + ' ' + value;
  }
  const digest = segments.join('; ').replace(/[[\]]/g, '').replace(/\s+/g, ' ').trim();
  return digest.length > MAX_METADATA_CHARS ? cutText(digest, MAX_METADATA_CHARS - 1) + '…' : digest || undefined;
}

/** Resolves a heading slug or one literal Markdown ID, ignoring inherited headings and fenced examples. */
async function linkedChunk(chunks, fragment, evidence) {
  if (!chunks || !fragment) return chunks?.[0];
  const name = folded(fragment);
  const ordinary = chunks.find(c => c.heading?.split(' > ').some(h => slug(cleanHeading(h)) === name));
  if (ordinary) return ordinary;
  const marker = '{#' + fragment + '}';
  let found;
  for (const chunk of chunks) {
    if (!chunk.location.startsWith('lines:') || !chunk.heading?.includes(marker)) continue;
    const lines = (await evidence(chunk.id)).text.split('\n');
    const fenced = fencedLines(lines);
    for (const [index, line] of lines.entries()) {
      if (fenced.has(index) || !/^ {0,3}#/.test(line) || headingId(line) !== fragment) continue;
      if (found) return;
      found = chunk;
    }
  }
  return found;
}

/**
 * Marks the piece holding a chunk's best match and the one holding the text that introduces it, so
 * a question whose share cannot take all of the chunk's pieces still shows those.
 */
function markLead(pieces, item, entry) {
  const start = Number(LINE_RANGE.exec(item.location)?.[1]);
  if (pieces.length < 2 || !start) return;
  const pieceWith = unit => unit && pieces.find(each => {
    const [, first, last] = /:(\d+)-(\d+)$/.exec(each.ref) ?? [];
    return start + unit.start >= first && start + unit.start <= last;
  });
  const best = entry.units.reduce((a, b) => (b.score > a.score ? b : a));
  let lead = pieceWith(best), opening = pieceWith(openingUnit(entry, best));
  // A table header says nothing without a row: when the match's piece ends there, a row leads instead.
  const header = lead && entry.units.find(unit => unit.kind === 'header' && lead.ref.endsWith('-' + (start + unit.end)));
  const rows = header ? entry.units.filter(unit => unit.table === header.start && unit !== header && pieceWith(unit)) : [];
  if (rows.length) [lead, opening] = [pieceWith(rows.reduce((a, b) => (b.score > a.score ? b : a))), lead];
  if (lead) lead.lead = true;
  if (lead && opening && opening !== lead) opening.opening = true;
}

/** Points to an identical matching passage omitted under another heading in the same source. */
function attachParallelReferences(pieces, analysed) {
  for (const { chunk, lines, units } of analysed) {
    if (!chunk.heading || !chunk.location.startsWith('lines:')) continue;
    const copies = units.filter(unit => unit.copy && unit.matched.length);
    for (const unit of copies.sort((a, b) => b.matched.length - a.matched.length)) {
      const text = lines.slice(unit.start, unit.end + 1).join('\n');
      const original = pieces.find(item => !item.parallel && item.source === chunk.source && item.heading !== chunk.heading &&
        ('\n' + item.text + '\n').includes('\n' + text + '\n'));
      if (!original) continue;
      const first = Number(chunk.location.slice(6).split('-')[0]) + unit.start;
      const offset = ('\n' + original.text + '\n').indexOf('\n' + text + '\n');
      const from = Number(/:(\d+)-\d+$/.exec(original.ref)[1]) + original.text.slice(0, offset).split('\n').length - 1;
      original.parallel = { from, to: from + unit.end - unit.start,
        ref: chunk.source + ':' + first + '-' + (first + unit.end - unit.start), heading: chunk.heading };
    }
  }
}

/**
 * Prints a coverage gap that makes every prose question of a request partial once, as the
 * request's `coverage` line, instead of repeating it on each question line; search prints it once
 * per call too. Each question keeps its own status, except that a question without evidence stays
 * partial (`coverage`), because its miss is not exhaustive. Record questions keep the per-question
 * form: a missing record can change their computed value.
 * @example hoistCoverage([a, b]).coverage // 'partial unsupported LICENSE (source not fully indexed)'
 */
function hoistCoverage(result) {
  const line = answer => answer.uncovered && `partial ${answer.reason} ${answer.continuation}`;
  const shared = line(result[0]);
  if (result.length < 2 || !shared || !result.every(answer => line(answer) === shared)) {
    for (const answer of result) {
      const gap = answer.uncovered?.refGap;
      if (gap) {
        answer.continuation = gap.continuation + ' / ' + line(answer);
        answer.reason = gap.reason;
      }
      delete answer.uncovered;
    }
    return result;
  }
  for (const answer of result) {
    const { status, reason, continuation, hasEvidence } = answer.uncovered;
    delete answer.uncovered;
    delete answer.reason;
    delete answer.continuation;
    if (status === 'partial') Object.assign(answer, { status, reason, ...(continuation && { continuation }) });
    else if (!hasEvidence && status !== 'ambiguous') Object.assign(answer, { status: 'partial', reason: 'coverage' });
    else answer.status = status;
    if (!answer.reason) delete answer.reason;
  }
  return Object.assign(result, { coverage: shared });
}

/**
 * Lists up to five indexed paths beside a path that matched nothing, those containing its last
 * part first, so the agent can correct the scope without listing files.
 * @example nearestPaths('plans/rate', ['plans/rates-2026.csv', 'plans/notes.md']) // 'plans/rates-2026.csv, plans/notes.md'
 */
function nearestPaths(missing, names) {
  const parts = missing.split('/');
  const name = parts.pop().toLowerCase();
  while (parts.length && !names.some(source => under(source, parts.join('/')))) parts.pop();
  const depth = parts.length + 1;
  const children = [...new Set(names.filter(source => !parts.length || under(source, parts.join('/'))).map(source => source.split('/').slice(0, depth).join('/')))];
  const unlike = child => Number(!child.split('/').at(-1).toLowerCase().includes(name));
  return children.sort((a, b) => unlike(a) - unlike(b) || a.localeCompare(b)).slice(0, 5).join(', ') || 'none indexed';
}

/**
 * Returns the indexes of lines inside a fenced code block, where a leading # is a comment, not a heading.
 * shortcut: a chunk that starts inside a fence is not recognised, split fences are rare in documentation.
 * @example [...fencedLines(['# Title', '```sh', '# comment', '```'])] // [1, 2, 3]
 */
function fencedLines(lines) {
  const fenced = new Set();
  let open = false;
  lines.forEach((line, index) => {
    const marker = /^\s*(```|~~~)/.test(line);
    if (marker || open) fenced.add(index);
    if (marker) open = !open;
  });
  return fenced;
}
