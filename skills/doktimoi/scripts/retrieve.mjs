import path from 'node:path';
import { folded, recordQuestion } from './records.mjs';

const under = (source, prefix) => source === prefix || source.startsWith(prefix + '/');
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

// A paragraph longer than this may not fit the budget (a ledger, log or long table). It carries the
// lines around its best match, which print instead of its top when it is cut (pack-retrieval).
const LONG_PARAGRAPH = 4000;

/**
 * The lines of a block that hold its best-matching snippet, as search excerpts a passage that does
 * not fit; the whole block when the snippet cannot be placed.
 */
function matchedLines(block, queries, selectExcerpt) {
  const snippet = selectExcerpt(block, queries.join(' ')).split(' … ').map(part => part.trim()).find(Boolean);
  const at = snippet ? block.text.indexOf(snippet) : -1;
  if (at < 0) return block;
  const start = block.text.lastIndexOf('\n', at) + 1;
  const end = block.text.indexOf('\n', at + snippet.length);
  return piece(block, block.text.slice(start, end < 0 ? undefined : end), start);
}

// Keep the governing paragraph intact; tokenized matching and line locators come from the same verified chunk.
function rankedParagraphs(item, queries, selectExcerpt) {
  const blocks = paragraphs(item);
  if (!blocks.length) return [];
  const terms = [...new Set(queries.flatMap(words))];
  const snippet = selectExcerpt(item, queries.join(' ')).replace(/^\s*…\s*|\s*…\s*$/g, '').trim();
  const best = blocks.map(block => {
    const body = folded(block.text);
    const score = terms.reduce((sum, term) => sum + (body.includes(term) ? 1 : 0), 0);
    return { block, score: score + (snippet && block.text.includes(snippet) ? 1 : 0) };
  }).sort((a, b) => b.score - a.score);
  const selected = best.filter(e => e.score >= Math.max(1, best[0].score - 1) || e === best[0]).map(e => e.block);
  for (const block of selected) {
    if (block.text.length <= LONG_PARAGRAPH) continue;
    const lines = matchedLines(block, queries, selectExcerpt);
    if (lines.text.length < block.text.length) block.narrow = { ref: lines.ref, text: lines.text };
  }
  const qualifier = /^(?:except\b|exception\b|unless\b|only (?:if|when)\b|however\b|provided that\b|poikkeus\b|edellytyksenä\b)/iu;
  for (const seed of [...selected]) {
    const next = blocks[blocks.indexOf(seed) + 1];
    if (!next || !(qualifier.test(next.text) || /:\s*$/.test(seed.text) && /^\s*(?:[-*]|\d+[.)])\s/.test(next.text))) continue;
    seed.proofGroup ??= seed.ref;
    next.proofGroup = seed.proofGroup;
    if (!selected.includes(next)) selected.push(next);
  }
  return selected;
}

export async function retrieveQuestions(request, options, project) {
  const result = [], checks = [];
  for (const question of request.questions) {
    try { result.push(await run(question)); }
    catch (error) {
      if (error.code !== 'DOKTIMOI_SOURCE_CHANGED' || !(project.stale || project.finalAttempt)) throw error;
      result.push({ status: 'partial', evidence: [], reason: 'stale_inventory', continuation: 'retry after refresh' });
    }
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
  return result;

  async function run(q) {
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
        location: item.location, heading: item.heading, ...(item.warning && { warnings: [item.warning.replace(/^Extraction: /, '')] }),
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
    } else if (!q.compare && !q.lookup) {
      const wanted = source => allow(source) && (!q.editions || answer.selected.includes(source));
      const queries = q.queries ?? [q.ask];
      const { found, vector, note, signal } = await project.rank(queries, wanted);
      const ranks = [], related = [];
      for (const [rank, row] of found.entries()) {
        if (ranks.length >= 10) break;
        const item = await evidence(row.id);
        const [best, ...associated] = rankedParagraphs(item, queries, project.selectExcerpt);
        related.push(...associated);
        if (!best) continue;
        answer.evidence.push(best);
        ranks.push(rank + 1);
      }
      answer.evidence.push(...related);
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
        answer.evidence.push({ ...linked, proofGroup: seed.proofGroup });
      }
      answer.metrics = { ...answer.metrics, ranks, omitted: Math.max(0,found.length-ranks.length), mode: vector ? 'hybrid' : 'lexical', vector, fallback: note };
      if (note?.startsWith('Vector fallback failed')) {
        answer.status = 'partial'; answer.reason = note; answer.continuation = 'retry semantic search';
      }
      if (!answer.evidence.length && answer.status !== 'partial' && answer.status !== 'ambiguous') answer.status = 'no_evidence';
      else if (answer.status === 'complete') answer.status = 'evidence';
      // Absent and rare query terms tell a missing fact from a wording mismatch (see termSignal).
      // v1 shows paragraphs of a ranked chunk, so what the first shown chunk lacks they lack too.
      const terms = signal?.(ranks.length ? [found[ranks[0] - 1].id] : []);
      if (terms) answer.terms = terms;
      delete answer.selected;
    }
    if (coverage || project.stale) {
      answer.status = 'partial';
      answer.reason = project.stale ? 'stale_inventory' : (fileFor(coverage)?.outcome === 'indexed' ? 'unextracted' : fileFor(coverage)?.outcome ?? 'unsupported') + ' ' + coverage;
      answer.continuation = project.stale ? 'retry after refresh' : 'inspect ' + coverage;
    } else if (finite) checks.push({ ordinal: result.length, wanted: coverageWanted });
    return answer;
  }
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
