import path from 'node:path';
import { folded, recordQuestion } from './records.mjs';
import { analyse, applyPlan, plan, runs } from './select.mjs';
import { renderRetrieval } from './pack-retrieval.mjs';

// Ranked chunks a prose question selects from, as many as search considers by default.
const MAX_CHUNKS = 10;

const under = (source, prefix) => {
  [source, prefix] = [source.normalize('NFC'), prefix.normalize('NFC')];
  return source === prefix || source.startsWith(prefix + '/');
};
const refOf = item => item.source + ':' + item.location.replace(/^lines:/, '');
const words = text => folded(text).match(/[\p{L}\p{N}_]+/gu) ?? [];
const slug = heading => folded(heading).replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s+/g, '-');
const cleanHeading = text => text.replace(/^#{1,6}\s*/, '').trim();

function piece(item, text, offset) {
  const ref = item.ref;
  const line = /^(.*):(\d+)-(\d+)$/.exec(ref);
  if (!line || !/^lines:/.test(item.location)) return { ...item, text };
  const first = Number(line[2]) + item.text.slice(0, offset).split('\n').length - 1;
  return { ...item, ref: line[1] + ':' + first + '-' + (first + text.split('\n').length - 1), text };
}

function paragraphs(item) {
  const blocks = [];
  for (const m of item.text.matchAll(/[^\n](?:[^\n]|\n(?![ \t]*\n))*/g)) {
    if (!m[0].trim() || /^\s*#{1,6} [^\n]+$/.test(m[0])) continue;
    blocks.push(piece(item, m[0], m.index));
  }
  return blocks;
}

export async function retrieveQuestions(request, options, project) {
  const result = [], checks = [], spent = [];
  let headingOf;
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
  return hoistCoverage(result);

  // Questions share the output budget in order; an answer that needs less lends the rest to later ones.
  function shareFor() {
    const total = Math.min(6000, options.budget ?? 1600 * request.questions.length);
    const left = total - spent.reduce((sum, value) => sum + value, 0);
    const remaining = request.questions.length - spent.length;
    return Math.max(256, Math.floor(left / Math.max(1, remaining))) - 60;
  }

  /** Tokens of one question's evidence rendered alone, as the packer prints it. */
  function estimate(evidence, terms) {
    const items = evidence.map((item, k) => ({ id: 'E' + (k + 1), ref: item.ref, text: item.text, context: item.context, warnings: item.warnings, visual: item.visual }));
    const text = renderRetrieval({ questions: [{ ordinal: 'Q1', status: 'evidence', evidence: items.map(item => item.id), ...(terms && { terms }) }], evidence: items });
    return Buffer.byteLength(text) > 20000 ? Infinity : project.tokens(text);
  }

  /**
   * Picks verbatim pieces of the ranked chunks with the shared plan (select.mjs), within `share`
   * tokens. Each piece is a run of whole source lines, so it reads back exactly; the pieces of one
   * chunk form one proof group and print in source order.
   */
  async function selectPieces(items, queries, share, terms) {
    const analysed = analyse(items, queries, project.tokens);
    const contexts = [];
    for (const item of items) contexts.push(await headingOf(item));
    const piecesOf = selection => [...selection.keys()].sort((a, b) => a - b).flatMap(index => {
      const entry = analysed[index], item = items[index];
      const own = new Set((item.heading ?? '').split(' > ').map(cleanHeading));
      // The heading line above the piece already names the chunk's own headings.
      const lines = [...selection.get(index)].filter(line => !(/^#{1,6}\s/.test(entry.lines[line]) && own.has(cleanHeading(entry.lines[line]))));
      return runs(entry, new Set(lines)).map(([from, to]) => {
        const offset = entry.lines.slice(0, from).reduce((sum, line) => sum + line.length + 1, 0);
        return { ...piece(item, entry.lines.slice(from, to + 1).join('\n'), offset), proofGroup: 'chunk ' + item.ref, context: contexts[index] };
      });
    });
    const steps = plan(analysed, share);
    const selection = applyPlan(steps, selection => estimate(piecesOf(selection), terms) <= share);
    // A share too small for any unit still gets the first one: the packer cuts it to fit, so the
    // answer shows evidence or reports output_cap instead of looking like no evidence.
    if (!selection.size && steps.length) selection.set(steps[0].chunk, new Set(steps[0].lines));
    const pieces = piecesOf(selection);
    const cut = steps.find(step => !step.optional && step.lines.some(line => !selection.get(step.chunk)?.has(line)));
    return { pieces, cut: cut && items[cut.chunk].ref, tokens: pieces.length ? estimate(pieces, terms) : 0, first: selection.size ? Math.min(...selection.keys()) : undefined };
  }

  async function run(q) {
    let chosen;
    const names = project.available;
    const normalize = list => (list ?? []).map(project.prefixOf);
    const cli = normalize(options.paths), question = normalize(q.paths);
    const excluded = normalize([...(options.exclude ?? []), ...(q.exclude ?? [])]);
    const scope = options.scope && project.prefixOf(options.scope);
    const allow = source => (!scope || under(source, scope)) && [cli, question].every(list => !list.length || list.some(p => under(source, p)))
      && !excluded.some(p => under(source, p));
    const selectors = [q.lookup?.in, q.compare?.in, q.join?.in, ...(q.editions ?? []).map(e => e.in)].filter(Boolean);
    const missing = [...(scope ? [scope] : []), ...cli, ...question, ...selectors.flatMap(s => normalize(s.paths))].find(p => !names.some(source => under(source, p)));
    if (missing) return { status: 'partial', reason: 'unknown_path ' + missing, continuation: 'use an indexed path: ' + nearestPaths(missing, names), evidence: [] };
    const selected = (s, source) => allow(source) && (!s?.paths || normalize(s.paths).some(p => under(source, p)))
      && (!s?.formats || s.formats.some(format => source.toLowerCase().endsWith('.' + format)));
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
          if (!depth || fenced.has(offset) || first + offset > start || depth >= level || cleanHeading(lines[offset]) !== headings.at(-1)) continue;
          headings.pop();
          level = depth;
          context.unshift({ ref: item.source + ':' + (first + offset), text: lines[offset] });
        }
      }
      headingCache.set(key, context);
      return context;
    }
    headingOf = headingContext;
    const coverageWanted = source => allow(source) && (q.refs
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
          return piece(item, item.text.slice(first, last === -1 ? undefined : last), first);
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
        const file = ref.replace(/:[^/]*$/, '');
        if (!chunks.length && !fileFor(file) && !fileFor(ref)) {
          answer.status = 'partial'; answer.reason = 'unknown_path ' + file; answer.continuation = 'use an indexed path: ' + nearestPaths(file, names);
          continue;
        }
        if (!chunks.length || chunks.some(c => !allow(project.metadata.get(c.id).source))) {
          answer.status = 'partial'; answer.reason = 'obsolete_ref ' + ref; answer.continuation = 'search the selected scope';
          continue;
        }
        const range = /:(\d+)(?:-(\d+))?$/.exec(ref);
        for (const chunk of chunks) {
          let item = await evidence(chunk.id);
          if (range && /^lines:/.test(item.location)) {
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
      const { found, vector, note, signal, termless } = await project.rank(queries, wanted);
      const ranks = [], items = [];
      for (const [rank, row] of found.entries()) {
        if (items.length >= MAX_CHUNKS) break;
        items.push(await evidence(row.id));
        ranks.push(rank + 1);
      }
      const share = shareFor();
      // The question line carries the term signal of the first shown chunk, usually the top one;
      // counting it keeps the packer from cutting the last selected piece.
      chosen = await selectPieces(items, queries, share, found.length ? signal?.([found[0].id]) : undefined);
      answer.evidence.push(...chosen.pieces);
      spent.push(chosen.tokens);
      // Matching passages left out for the budget: say so, and where to read on.
      if (chosen.cut) { answer.status = 'partial'; answer.reason = 'output_cap'; answer.continuation = 'read ' + chosen.cut; }
      for (const seed of [...answer.evidence]) {
        seed.context = await headingContext(seed);
        // Follow explicit dependencies only, and at most one reference for each hit.
        if (!/(?:except|prerequisit|requir|unless|subject to|depend|see also|poikkeu|edellyt)/iu.test(seed.text)) continue;
        const link = /\[[^\]]+\]\(([^()\s]+)(?:\s+"[^"]*")?\)/.exec(seed.text);
        if (!link || /^(?:[a-z]+:|\/|\{)/i.test(link[1])) continue;
        const [file, anchor] = link[1].split('#');
        let decoded, fragment;
        try { decoded = decodeURIComponent(file); fragment = anchor && decodeURIComponent(anchor); } catch { continue; }
        const target = decoded ? path.posix.normalize(path.posix.join(path.posix.dirname(seed.source), decoded)) : seed.source;
        const destination = wanted(target) && fileFor(target)?.chunks.find(c => !fragment || c.heading?.split(' > ').some(h => slug(cleanHeading(h)) === folded(fragment)));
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
      delete answer.linked;
      answer.metrics = { ...answer.metrics, ranks, omitted: Math.max(0,found.length-ranks.length), mode: vector ? 'hybrid' : 'lexical', vector, fallback: note, termless };
      if (note?.startsWith('Vector fallback failed')) {
        answer.status = 'partial'; answer.reason = note; answer.continuation = 'retry semantic search';
      }
      if (!answer.evidence.length && answer.status !== 'partial' && answer.status !== 'ambiguous') answer.status = 'no_evidence';
      else if (answer.status === 'complete') answer.status = 'evidence';
      // Absent and rare query terms tell a missing fact from a wording mismatch (see termSignal).
      // v1 shows paragraphs of a ranked chunk, so what the first shown chunk lacks they lack too.
      // The signal describes the first chunk the answer shows.
      const terms = signal?.(chosen?.first !== undefined ? [found[ranks[chosen.first] - 1].id] : []);
      if (terms) answer.terms = terms;
      delete answer.selected;
      if (refGap) Object.assign(answer, { status: 'partial' }, refGap);
    }
    if (coverage || project.stale) {
      // Kept so a coverage gap shared by every prose question can be printed once (hoistCoverage).
      if (!finite && !project.stale) answer.uncovered = { status: answer.status, reason: answer.reason, continuation: answer.continuation, hasEvidence: !!answer.evidence?.length };
      answer.status = 'partial';
      answer.reason = project.stale ? 'stale_inventory' : (fileFor(coverage)?.outcome === 'indexed' ? 'unextracted' : fileFor(coverage)?.outcome ?? 'unsupported') + ' ' + coverage;
      answer.continuation = project.stale ? 'retry after refresh' : 'inspect ' + coverage;
    } else if (finite) checks.push({ ordinal: result.length, wanted: coverageWanted });
    return answer;
  }
}

/**
 * Prints a coverage gap that makes every prose question of a request partial once, as the
 * request's `coverage` line, instead of repeating it on each question line; search prints it once
 * per call too. Each question keeps its own status, except that a question without evidence stays
 * partial (`coverage`), because its miss is not exhaustive. Record questions keep the per-question
 * form: a missing record can change their computed value.
 * @example hoistCoverage([a, b]).coverage // 'partial unsupported LICENSE inspect LICENSE' when both share it
 */
function hoistCoverage(result) {
  const line = answer => answer.uncovered && `partial ${answer.reason} ${answer.continuation}`;
  const shared = line(result[0]);
  if (result.length < 2 || !shared || !result.every(answer => line(answer) === shared)) {
    for (const answer of result) delete answer.uncovered;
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
