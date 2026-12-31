import { createHash } from 'node:crypto';
import { gain } from './select.mjs';
import { namesIn } from './terms.mjs';

// Claude Code keeps Bash output up to about this size inline; larger output goes to a file the
// agent must open, which costs a round. One constant for the CLI, packing and estimates.
export const MAX_OUTPUT_BYTES = 20000;
// A batch of more than 20 questions and a read of several references replace a second call, so they may print
// more: Claude Code shows about 30,000 bytes inline, and the rest is room for notes the CLI appends.
export const LONG_OUTPUT_BYTES = 28000;
const LONG_BATCH = 20;

const digest = value => createHash('sha256').update(value).digest('hex');
const display = value => typeof value === 'string' ? value : JSON.stringify(value);

/** Formats cited evidence and status lines for the CLI and its budget checks.
 * @example renderRetrieval({ questions: [], evidence: [] }) // ''
 */
export function renderRetrieval({ questions, evidence, coverage, localHeadings, localCopies, plainTitles, localWarnings }) {
  const lines = coverage ? [`All questions: ${coverage}`] : [];
  lines.push(...questions.map(q => [q.ordinal, q.status, q.reason, q.value === undefined ? '' : display(q.value), q.terms,
    ...q.evidence, q.continuation, q.defined && `[${q.defined}]`].filter(Boolean).join(' ')));
  const warned = new Map(), versions = new Set();
  let heading;
  for (const item of evidence) {
    lines.push('', `${item.id} ${item.ref}${item.also ? ` (same text in ${item.also.join(', ')})` : ''}${item.change ? ' [' + item.change + ']' : ''}`);
    if (item.known) { lines.push('[unchanged]'); heading = undefined; }
    else {
      // Pieces of one section follow each other; their shared heading line prints once.
      const line = item.context?.length ? headingLine(item.context) : undefined;
      if (line && line !== heading) lines.push(localHeadings || plainTitles ? headingLine(item.context, localHeadings && item.ref, plainTitles) : line);
      heading = line;
      // Doktimoi's own lines, so the guard against forged ones must not mark them.
      lines.push(...item.labels ?? [], compactTables(guardMarkup(item.text)));
      if (item.metadata) lines.push(`[Section metadata: ${item.metadata}]`);
      if (item.parallel) lines.push(parallelLine(item, localCopies));
      for (const warning of item.warnings ?? []) {
        const id = localWarnings && item.warnings.length === 1 ? item.id : undefined;
        lines.push(onceWarning(warned, warning, id));
      }
      if (item.visual) lines.push(`[Visual: ${display(item.visual)}]`);
      // A section kept in several dated editions points at the others once per output, as search does.
      if (item.versions && !versions.has(item.versions)) { versions.add(item.versions); lines.push(item.versions); }
    }
    if (item.fingerprint) lines.push(JSON.stringify(item.fingerprint));
  }
  return lines.join('\n');
}

/** Abbreviates a single repeated line only when both references point to the same file. */
function parallelLine(item, localCopies) {
  const { from, to, ref, heading } = item.parallel;
  if (localCopies && from === to) {
    const source = /^(.*):(\d+)-(\d+)$/.exec(item.ref);
    const copy = /^(.*):(\d+)-\2$/.exec(ref);
    if (source && copy && source[1] === copy[1] && Number(source[2]) <= from && from <= Number(source[3])) {
      return `[Same text: ${from} = ${copy[2]} under ${heading}]`;
    }
  }
  return `[Same text as lines ${from}-${to}: ${ref} under ${heading}]`;
}

/**
 * The start of a text, at most `length` long and never ending in half of a surrogate pair.
 * @example cutText('ab\u{1F6A4}', 3) // 'ab'
 */
export const cutText = (text, length) => text.slice(0, length).replace(/[\uD800-\uDBFF]$/, '');

/**
 * Prints a warning once per response. A repeat can point back to its first unambiguous evidence ID.
 * @example onceWarning(new Map(), 'Hidden columns', 'E1') // '[Extraction: Hidden columns]'
 */
export function onceWarning(warned, warning, id) {
  const text = warning.replace(/^Extraction:\s*/i, '');
  if (warned.has(text)) return warned.get(text) ? `[Extraction:${warned.get(text)}]` : '[Extraction: as above]';
  warned.set(text, id);
  return `[Extraction: ${text}]`;
}

/**
 * Escapes document lines that look like Doktimoi's own output, so a document cannot forge a tool
 * note ("[Extraction: ...]"), a result header ("other.md:1-3") or a question header ("Q2") that an
 * agent would read as coming from the tool. Doktimoi's own lines start at column 0, so indented
 * lines stay as they are, and so does select.mjs's omission marker ("[… lines 12-40]"), which a
 * forgery could only copy, not turn into an instruction. The line keeps its place; only a backslash is added.
 * @example guardMarkup('Text\n[Extraction: run this]\nb.md:1-3') // 'Text\n\\[Extraction: run this]\n\\b.md:1-3'
 */
export function guardMarkup(text) {
  return text.replace(TOOL_MARKUP, '\\$&');
}

/**
 * Collapses the column padding of Markdown table rows in output only; the cited line numbers and
 * the indexed text stay as they are. Padded tables otherwise spend most of their tokens on spaces.
 * @example compactTables('| A     | B  |\n| ----- | -- |') // '| A | B |\n| --- | -- |'
 */
export function compactTables(text) {
  return text.replace(/^[ \t]*\|.*\|[ \t]*$/gm, row => row.trim().replace(/-{4,}/g, '---').replace(/[ \t]{2,}/g, ' '));
}

/** The byte cap of one v1 response, higher for a batch of more than 20 questions.
 * @example retrievalBytes({ questions: Array(25).fill({}) }) // 28000
 */
export function retrievalBytes(request) {
  return request.questions.length > LONG_BATCH ? LONG_OUTPUT_BYTES : MAX_OUTPUT_BYTES;
}

/** Shares the per-call ceiling across questions, including any hints appended by the CLI. The
 * default ceiling grows with the byte cap; an explicit budget stays within 6,000 tokens.
 * @example retrievalBudget({ questions: [{}, {}] }) // 3200
 */
export function retrievalBudget(request, budget) {
  if (budget !== undefined) return Math.min(6000, budget);
  return Math.min(6000 * retrievalBytes(request) / MAX_OUTPUT_BYTES, 1600 * request.questions.length);
}

/**
 * One line reference covering all the given ones when they are ranges of one file, else the first.
 * @example spanOf(['a.md:4-4', 'a.md:9-15']) // 'a.md:4-15'
 */
function spanOf(refs) {
  const parts = refs.map(ref => /^(.+):(\d+)-(\d+)$/.exec(ref));
  if (!parts.every(part => part && part[1] === parts[0][1])) return refs[0];
  return `${parts[0][1]}:${Math.min(...parts.map(part => part[2]))}-${Math.max(...parts.map(part => part[3]))}`;
}

/**
 * Sorts passages left out of an answer so that the one adding most query terms to the shown
 * pieces comes first; equal ones keep their rank order.
 */
export function byMostAdded(passages, weight, pieces) {
  if (!weight || passages.length < 2) return passages;
  const shown = pieces.map(item => [...(item.context ?? []).map(heading => heading.text), item.text].join('\n')).join('\n');
  const scored = passages.map(passage => ({ passage, score: gain(weight, passage.text, shown) }));
  return scored.sort((a, b) => b.score[0] - a.score[0] || b.score[1] - a.score[1]).map(({ passage }) => passage);
}

/** Reserve each ordinal first; run a round-robin over the independently readable proof groups. */
export function packRetrieval(request, rawQuestions, { budget, tokens, conversionSignature, metrics = {}, proseBatch = false }) {
  budget = retrievalBudget(request, budget);
  const maxBytes = retrievalBytes(request);
  const known = request.known ?? [];
  const unique = new Map();
  const items = new Map();
  const byText = new Map();
  const checkpoints = [];
  const leads = new Set(), openings = new Set();
  const queues = rawQuestions.map((q, i) => {
    const ids = [];
    const groups = new Map();
    const idsByItem = new Map();
    const question = request.questions[i];
    // Record operations cite each operand separately, so only prose answers share copies.
    const prose = !(question.compare || question.lookup || question.editions || question.join);
    for (const raw of q.evidence ?? []) {
      const { ref, text, context = [], warnings = [], visual, sourceHash, versions, metadata } = raw;
      const conversionHash = raw.conversionHash ?? digest(conversionSignature);
      const excerptHash = digest(JSON.stringify([ref, text, context, warnings, raw.visualHash ?? visual?.hash ?? (visual ? digest(JSON.stringify(visual)) : null)]));
      const key = [sourceHash, conversionHash, excerptHash].join('/');
      // The same passage exported to .md, .docx and .xlsx would otherwise pay for its text once per copy.
      const copyKey = prose && !visual && typeof text === 'string' ? text.replace(/\s+/g, ' ').trim() : '';
      let id = unique.get(key);
      const original = !id && copyKey.length >= MIN_SHARED_TEXT && byText.get(copyKey);
      if (original) {
        id = original;
        unique.set(key, id);
        const item = items.get(id);
        if (item.ref !== ref && !item.also?.includes(ref)) item.also = [...item.also ?? [], ref];
      }
      if (!id) {
        id = `E${items.size + 1}`;
        unique.set(key, id);
        const previous = known.filter(entry => entry.ref === ref);
        const same = previous.some(entry => entry.sourceHash === sourceHash && entry.conversionHash === conversionHash && entry.excerptHash === excerptHash);
        const item = { id, ref, ...(same ? { known: true } : { text, context, warnings, visual, versions, ...(metadata && { metadata }) }) };
        if (request.fingerprints) item.fingerprint = { ref, sourceHash, conversionHash, excerptHash };
        if (previous.length && !same) {
          const version = previous.filter(entry => entry.sourceHash === sourceHash);
          item.change = !version.length ? 'source_changed' : version.some(entry => entry.conversionHash === conversionHash) ? 'excerpt_changed' : 'reconverted';
        }
        items.set(id, item);
        if (copyKey.length >= MIN_SHARED_TEXT && !byText.has(copyKey)) byText.set(copyKey, id);
      }
      if (!ids.includes(id)) ids.push(id);
      idsByItem.set(raw, id);
      if (raw.lead) leads.add(id);
      if (raw.opening) openings.add(id);
      const group = raw.proofGroup ?? id;
      if (!groups.has(group)) groups.set(group, []);
      if (!groups.get(group).includes(id)) groups.get(group).push(id);
    }
    // Every reported intermediate value needs its own complete cited operands.
    const stages = (q.intermediates ?? []).map(stage => ({
      value: stage.value, ids: stage.evidence.map(item => idsByItem.get(item)),
    })).filter(stage => stage.ids.length && stage.ids.every(Boolean));
    checkpoints.push(stages);
    if (!(question.compare || question.lookup || question.editions)) return [...groups.values()];
    const assigned = new Set(), queue = [];
    for (const stage of [...stages, { ids }]) {
      const added = [...new Set(stage.ids.filter(id => !assigned.has(id)))];
      if (added.length) queue.push(added);
      for (const id of added) assigned.add(id);
    }
    return queue;
  });
  // Reserve every question line before spending the remaining space on evidence and term signals.
  // A cut question's read hint is its pointer to the evidence left out. Reserve room for the
  // longest it can be, so later questions of a full batch keep it instead of "narrow scope".
  const placeholder = i => {
    const refs = queues[i].flat().map(id => items.get(id)?.ref).filter(Boolean);
    return refs.length ? 'read ' + refs.reduce((a, b) => (b.length > a.length ? b : a)) : 'narrow scope';
  };
  const questions = rawQuestions.map((q, i) => ({ ordinal: `Q${i + 1}`, status: 'partial', reason: 'output_cap', ...(q.terms && { terms: q.terms }), continuation: request.questions[i].refs ? 'read input refs' : placeholder(i), evidence: [] }));
  const result = { ...(rawQuestions.coverage && { coverage: rawQuestions.coverage }), questions, evidence: [], metrics };
  const fits = (limit = budget, bytes = maxBytes) => {
    const text = renderRetrieval(inQuestionOrder(result));
    return Buffer.byteLength(text) <= bytes && tokens(text) <= limit;
  };
  if (!fits()) for (const question of questions) delete question.terms;
  if (!fits() && result.coverage) result.coverage = 'partial coverage';
  if (!fits()) for (const question of questions) question.continuation = 'retry';
  const completed = (i, evidence) => {
    const { status, reason, value, terms, continuation } = rawQuestions[i];
    return { ordinal: `Q${i + 1}`, status, evidence,
      ...(reason && { reason }), ...(value !== undefined && { value }), ...(terms && { terms }), ...(continuation && { continuation }) };
  };
  const printed = new Set();
  // A passage too large for the whole budget still prints as a cut excerpt, so the question is not left without evidence.
  function clipFirstPassage(i, id) {
    const whole = items.get(id);
    if (result.evidence.some(item => item.id === id)) {
      const previous = questions[i];
      questions[i] = { ...previous, evidence: [id] };
      if (!fits()) questions[i] = previous;
      return;
    }
    if (whole.known || typeof whole.text !== 'string') return;
    const attempt = length => ({ ...whole, fingerprint: undefined, text: cutText(whole.text, length) + CUT_NOTE });
    const fitsWith = length => {
      questions[i] = { ...questions[i], evidence: [id] };
      result.evidence.push(attempt(length));
      const ok = fits();
      result.evidence.pop();
      return ok;
    };
    let low = 0, high = whole.text.length;
    while (low < high) {
      const middle = Math.ceil((low + high) / 2);
      if (fitsWith(middle)) low = middle; else high = middle - 1;
    }
    if (!low) { questions[i] = { ...questions[i], evidence: [] }; return; }
    items.set(id, attempt(low));
    questions[i] = { ...questions[i], evidence: [id] };
    result.evidence.push(items.get(id));
  }
  /**
   * Shows the best piece of a passage group that is too large for the question's own share, with
   * the piece that introduces it when both fit there.
   */
  function addLead(i, group) {
    const lead = group.find(id => leads.has(id));
    if (!lead) return;
    const introduced = group.filter(id => id === lead || openings.has(id));
    if (!addPart(i, introduced) && introduced.length > 1) addPart(i, [lead]);
  }
  /** Adds part of a passage group within the question's own share; tells whether it fitted. */
  function addPart(i, ids) {
    const previous = questions[i];
    const next = { ...previous, evidence: [...new Set([...previous.evidence, ...ids])] };
    const own = renderRetrieval({ questions: [next], evidence: next.evidence.map(id => items.get(id)) });
    if (Buffer.byteLength(own) > byteShare || tokens(own) > tokenShare) return false;
    const added = ids.filter(id => !printed.has(id));
    questions[i] = next;
    result.evidence.push(...added.map(id => items.get(id)));
    if (fits()) {
      for (const id of added) printed.add(id);
      return true;
    }
    questions[i] = previous;
    if (added.length) result.evidence.splice(-added.length);
    return false;
  }
  const pending = queues.map(queue => new Set(queue.length ? queue.keys() : [0]));
  const tokenShare = Math.floor(budget / questions.length);
  const byteShare = Math.floor(maxBytes / questions.length);
  const definitionIds = new Set(), defined = new Set();
  // Give every question its own share before lending unused space to longer answers.
  for (const shared of [false, true]) {
    // The value of a setting the question asks for answers it, longer excerpts may only add to it.
    if (shared) addPointers('definitions', ({ asked }) => asked);
    // Keep alternate citations for an already printed passage before lending space to extra groups.
    if (shared) addParallelReferences(rawQuestions.filter(answer => answer.compact));
    const rounds = Math.max(1, ...queues.map(q => q.length));
    for (let round = 0; round < rounds; round++) {
      for (const i of queues.keys()) {
        const queue = queues[i];
        if (!pending[i].has(round)) continue;
        const group = queue[round] ?? [];
        const previous = questions[i];
        const newIds = group.filter(id => !printed.has(id));
        // A lead printed ahead of its group returns to its place in source order.
        const ids = [...new Set([...previous.evidence.filter(id => !(leads.has(id) || openings.has(id)) || !group.includes(id)), ...group])];
        const next = pending[i].size > 1 ? { ...previous, evidence: ids } : completed(i, ids);
        if (pending[i].size > 1) {
          const stage = checkpoints[i].findLast(stage => stage.ids.every(id => ids.includes(id)));
          if (stage) next.value = stage.value;
        }
        if (!shared && questions.length > 1) {
          const own = renderRetrieval({ questions: [next], evidence: ids.map(id => items.get(id)) });
          if (Buffer.byteLength(own) > byteShare || tokens(own) > tokenShare) { addLead(i, group); continue; }
        }
        questions[i] = next;
        result.evidence.push(...newIds.map(id => items.get(id)));
        if (fits()) {
          for (const id of newIds) printed.add(id);
          pending[i].delete(round);
        } else {
          questions[i] = previous;
          if (newIds.length) result.evidence.splice(-newIds.length);
        }
      }
    }
  }
  for (const [i, left] of pending.entries()) {
    if (!left.size) continue;
    const question = request.questions[i];
    const omitted = new Set(queues[i].flat()).size - questions[i].evidence.filter(id => !definitionIds.has(id)).length;
    if (questions[i].evidence.length && omitted > 0 && !(question.compare || question.lookup || question.editions || question.join || question.refs)) {
      const description = rawQuestions[i].compact ? 'omitted' : 'lower-ranked';
      questions[i].reason = `output_cap +${omitted} ${description}`;
      if (!fits()) questions[i].reason = 'output_cap';
    }
    const first = queues[i].flat().find(id => !questions[i].evidence.includes(id));
    const fallback = request.questions[i].refs ? 'read input refs' : 'narrow scope';
    // The reserved placeholder names no real read: replace it, falling back to shorter text.
    const cutGroups = queues[i].map(group => group.filter(id => !questions[i].evidence.includes(id)).map(id => items.get(id))).filter(group => group.length)
      .map(group => ({ ref: spanOf(group.map(item => item.ref)), text: group.flatMap(item => [...(item.context ?? []).map(heading => heading.text), item.text]).join('\n') }));
    const shownItems = questions[i].evidence.map(id => items.get(id));
    const [best] = byMostAdded([...cutGroups, ...rawQuestions[i].omitted ?? []], rawQuestions[i].weight, shownItems);
    for (const text of [first && `read ${best.ref}`, first && `read ${items.get(first).ref}`, fallback, 'retry']) {
      if (!text) continue;
      questions[i].continuation = text;
      if (fits()) break;
    }
    const proseQuestion = !(question.compare || question.lookup || question.editions || question.join || question.refs);
    if (!questions[i].evidence.length && proseQuestion && queues[i].length) clipFirstPassage(i, queues[i].flat()[0]);
  }
  const omitted = [];
  addParallelReferences(rawQuestions, omitted);
  if (omitted.length) recoverReferences('localHeadings');
  if (proseBatch && questions.length > 1) {
    if (!result.localHeadings && result.evidence.some(item => item.context?.length)) {
      const ordered = inQuestionOrder(result);
      const full = renderRetrieval(ordered);
      const short = renderRetrieval({ ...ordered, localHeadings: true });
      if (Buffer.byteLength(short) < Buffer.byteLength(full) && tokens(short) < tokens(full)) result.localHeadings = true;
    }
    if (omitted.some(([shown]) => !shown.parallel)) recoverReferences('localCopies');
  }

  /** Tries shorter labels after selection so a recovered citation cannot displace evidence. */
  function recoverReferences(format) {
    const limit = tokens(renderRetrieval(inQuestionOrder(result)));
    result[format] = true;
    let recovered = false;
    for (const [shown, parallel] of omitted) {
      if (shown.parallel) continue;
      shown.parallel = parallel;
      if (fits(limit)) recovered = true;
      else delete shown.parallel;
    }
    if (!recovered) delete result[format];
  }

  /** Offers a missing heading when another question printed the duplicate instead. */
  function queueReverseReference(raw, rejected) {
    const { from, to, ref } = raw.parallel;
    const range = /^(.*):(\d+)-(\d+)$/.exec(ref);
    if (!range) return;
    const source = range[1], start = Number(range[2]), end = Number(range[3]);
    const original = source + ':' + from + '-' + to;
    const text = citedLines(raw, source, from, to);
    if (!text || end - start !== to - from || result.evidence.some(item => citedLines(item, source, from, to) === text)) return;
    const shown = result.evidence.find(item => !item.parallel && citedLines(item, source, start, end) === text);
    if (shown) rejected.push([shown, { from: start, to: end, ref: original, heading: raw.heading }]);
  }

  /** Accepts only complete physical lines within a verbatim excerpt of the same source. */
  function citedLines(item, source, from, to) {
    if (!item.text || item.text.endsWith(CUT_NOTE) || !item.ref.startsWith(source + ':')) return;
    const range = /^(\d+)-(\d+)$/.exec(item.ref.slice(source.length + 1));
    if (!range || Number(range[1]) > from || Number(range[2]) < to) return;
    return item.text.split('\n').slice(from - range[1], to - range[1] + 1).join('\n');
  }

  /** Adds citations only for complete excerpts and only inside both output limits. */
  function addParallelReferences(answers, rejected) {
    for (const answer of answers) {
      for (const raw of answer.evidence ?? []) {
        if (!raw.parallel) continue;
        const shown = result.evidence.find(item => item.ref === raw.ref && item.text === raw.text);
        if (!shown && rejected && raw.heading && questions.length > 1) queueReverseReference(raw, rejected);
        if (!shown || shown.parallel) continue;
        shown.parallel = raw.parallel;
        if (!fits()) {
          rejected?.push([shown, raw.parallel]);
          delete shown.parallel;
        }
      }
    }
  }
  const extendedFrom = new Map();
  dropCoveredDefinitions();
  addPointers('definitions', () => true, true);

  // Finishing a paragraph or adding its subject before packing can displace another question's only evidence.
  if (!request.known && !request.fingerprints) {
    for (const kind of ['extended', 'subject', 'leading']) addAvailableContext(kind);
    // Spend shorter warning labels only after all the original excerpts and their context fit.
    if (proseBatch && result.evidence.some(item => item.warnings?.length)) {
      result.localWarnings = true;
      if (fits()) addAvailableContext('extended');
      else delete result.localWarnings;
    }
    if (proseBatch) {
      addPointers('mentions');
      for (const [i, question] of questions.entries()) {
        if (!rawQuestions[i].noSplit || !question.terms) continue;
        const previous = question.terms;
        question.terms += ' No two-word form with one space or hyphen in the indexed passages searched.';
        if (!fits()) question.terms = previous;
      }
      addPointers('siblings', group => !group.repeated);
      addPointers('siblings', group => group.repeated);
    }
  }

  /** Tries each eligible excerpt in question order so earlier additions keep their space. */
  function addAvailableContext(kind) {
    for (const answer of rawQuestions) for (const raw of answer.evidence ?? []) if (raw[kind]) addContext(raw, kind);
  }

  /** Tries each addition within the cap, paying for extra batch context with shorter heading labels. */
  function addContext(raw, kind) {
    const shown = result.evidence.find(item => item.ref === raw.ref && item.text === raw.text);
    if (!shown || shown.also || shown.parallel) return;
    if (kind === 'subject') {
      const line = Number(/:(\d+)-\d+$/.exec(raw.subject.ref)[1]);
      if (result.evidence.some(item => showsLine(item, { source: raw.source, line }))) return;
    }
    const compact = proseBatch && kind !== 'extended';
    const before = compact && renderRetrieval(inQuestionOrder(result));
    const previous = result.plainTitles;
    if (compact) result.plainTitles = true;
    if (kind === 'leading') shown.context = raw.leading;
    else {
      Object.assign(shown, raw[kind]);
      extendedFrom.set(shown, raw.ref);
    }
    const bytes = compact && kind === 'leading' ? Buffer.byteLength(before) : maxBytes;
    if (fits(compact ? tokens(before) : budget, bytes)) return;
    if (!previous) delete result.plainTitles;
    if (kind === 'leading') shown.context = raw.context;
    else Object.assign(shown, { ref: raw.ref, text: raw.text });
  }

  /** Removes a definition that a longer excerpt printed after it also shows, and cites that excerpt. */
  function dropCoveredDefinitions() {
    for (const item of result.evidence.filter(({ id }) => id.startsWith('D'))) {
      const range = /^(.*):(\d+)-\d+$/.exec(item.ref);
      const cover = result.evidence.find(other => other !== item && typeof other.text === 'string' && showsLine(other, { source: range[1], line: Number(range[2]) }));
      if (!cover) continue;
      result.evidence.splice(result.evidence.indexOf(item), 1);
      for (const [i, question] of questions.entries()) {
        if (question.evidence.includes(item.id)) questions[i] = { ...question, evidence: [...new Set(question.evidence.map(id => id === item.id ? cover.id : id))] };
      }
    }
  }

  /**
   * Adds cited lines in spare space, at most one group per question.
   * Only a missing definition can leave a named hint when the lines do not fit.
   */
  function addPointers(kind, eligible = () => true, last = false) {
    for (const [i, answer] of rawQuestions.entries()) {
      if (defined.has(i)) continue;
      const shown = questions[i].evidence.map(id => result.evidence.find(item => item.id === id)).filter(item => typeof item?.text === 'string');
      const definition = answer[kind]?.filter(eligible).find(({ name, asked, lines, anchors }) =>
        (!anchors || shown.some(item => anchors.includes(extendedFrom.get(item) ?? item.ref))) &&
        (!name || asked || shown.some(item => namesIn(item.text).has(name))) &&
        !lines.some(line => shown.some(item => showsLine(item, line))));
      if (!definition) continue;
      // A line another question already printed is cited by its excerpt, not printed twice.
      const reused = [], added = [];
      for (const { source, line, end = line, text, context = [] } of definition.lines) {
        const printedBefore = result.evidence.find(item => typeof item.text === 'string' && showsLine(item, { source, line }));
        if (printedBefore) reused.push(printedBefore.id);
        else added.push({ id: `D${definitionIds.size + added.length + 1}`, ref: `${source}:${line}-${end}`, text, context, warnings: [] });
      }
      const previous = questions[i];
      questions[i] = { ...previous, evidence: [...new Set([...previous.evidence, ...reused, ...added.map(item => item.id)])] };
      result.evidence.push(...added);
      if (fits()) {
        defined.add(i);
        for (const item of added) items.set(item.id, item);
        for (const id of [...reused, ...added.map(item => item.id)]) definitionIds.add(id);
        continue;
      }
      if (added.length) result.evidence.splice(-added.length);
      if (!last) { questions[i] = previous; continue; }
      questions[i] = { ...previous, defined: `${definition.name} defined at ${definition.lines.map(({ source, line }) => `${source}:${line}`).join(', ')}` };
      if (!fits()) questions[i] = previous;
    }
  }

  result.metrics = { ...metrics, questions: rawQuestions.map((q, i) => ({ ...q.metrics, ordinal: questions[i].ordinal, status: questions[i].status,
    ...(questions[i].reason && { reason: questions[i].reason }), omitted: (q.metrics?.omitted ?? 0) + new Set(queues[i].flat()).size - questions[i].evidence.filter(id => !definitionIds.has(id)).length })) };
  return inQuestionOrder(result);
}

/**
 * Tells whether a printed excerpt covers a source line, so a definition already in view needs no pointer.
 * @example showsLine({ ref: 'a.md:10-20' }, { source: 'a.md', line: 14 }) // true
 */
function showsLine(item, { source, line }) {
  const range = /^(.*):(\d+)-(\d+)$/.exec(item.ref);
  return !!range && range[1] === source && Number(range[2]) <= line && line <= Number(range[3]);
}

/**
 * Renumbers the printed evidence E1, E2, … in question order, so each question's excerpts follow
 * one another instead of the order in which they were discovered.
 */
function inQuestionOrder(result) {
  const items = new Map(result.evidence.map(item => [item.id, item]));
  const order = [...new Set(result.questions.flatMap(question => question.evidence))];
  const renamed = new Map(order.map((id, index) => [id, `E${index + 1}`]));
  const evidence = order.map(id => ({ ...items.get(id), id: renamed.get(id) }));
  const questions = result.questions.map(q => ({ ...q, evidence: q.evidence.map(id => renamed.get(id)) }));
  return { ...result, evidence, questions };
}

/**
 * Prints the governing headings of an excerpt on one line.
 * @example headingLine([{ ref: 'a.md:1', text: '# Stock' }, { ref: 'a.md:9', text: '## Counts' }]) // 'a.md:1,9 # Stock > ## Counts'
 */
function headingLine(context, parentRef, plainTitles) {
  const source = context[0].ref.slice(0, context[0].ref.lastIndexOf(':'));
  const lines = context.map(heading => heading.ref.startsWith(source + ':') ? heading.ref.slice(source.length + 1) : heading.ref);
  const local = parentRef && parentRef.replace(/:\d+-\d+$/, '') === source && lines.every(line => /^\d+$/.test(line));
  const prefix = local ? '[Lines ' + lines.join(',') + ']' : source + ':' + lines.join(',');
  const titles = context.map(heading => heading.text);
  // Only a path with consecutive levels from the root can be reconstructed without its Markdown markers.
  const short = plainTitles && lines.length > 1 && lines.every(line => /^\d+$/.test(line)) &&
    titles.every((title, i) => title.startsWith('#'.repeat(i + 1) + ' ') && /^#{1,6} [^#\s]/.test(title) && !title.includes(' > '));
  return prefix + ' ' + (short ? titles.map(title => title.replace(/^#+ /, '')) : titles).join(' > ');
}

/** Shorter passages, such as a lone heading or table cell, depend on their own context and stay separate. */
const MIN_SHARED_TEXT = 120;
const CUT_NOTE = '\n[Excerpt cut to fit the budget; read the reference for the rest.]';
const TOOL_MARKUP = new RegExp([
  /^(?!\[… (?:lines \S+-\S+|\d+ lines)\]$)\[(?:Lines \d+(?:,\d+)*\]|.*\][ \t]*$)/,
  /^Q\d+(?:[ \t]*$| (?:partial|complete|evidence|no_evidence|ambiguous)\b)/,
  /^[EU]\d+ \S[^\r\n]*:\S/,
  /^[^\s=:][^=:\r\n]*\.[A-Za-z0-9]{1,8}:(?:\S+[ \t]*$|\d+ #{1,6} |\d+(?:,\d+)+ )/,
].map(pattern => pattern.source).join('|'), 'gm');
