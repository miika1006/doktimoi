/**
 * The search behind plain `batch` questions, made of standard parts instead of rules:
 *
 * 1. Sections are cut to short passages, and any word of a question, or any four-letter piece of one,
 *    may match (store.mjs). Pieces find inflected and compound words without knowing the language.
 * 2. A question's scores become chances: how likely each passage is to hold the answer.
 * 3. The output is packed like a knapsack: every question's best passage first, then whichever
 *    passage adds the most expected answers for its size.
 * 4. The best passage that does not fit is named by its whole section, to `read` it with the
 *    conditions it stands under.
 *
 * There are no word lists and no rules for a language or a document type; docs/coverage-search-plan.md
 * holds the measurements.
 */
import { renderRetrieval, retrievalBudget, retrievalBytes } from './pack-retrieval.mjs';

// UTF-8 bytes, which follow the token count across scripts better than characters do. In English
// 300, 600 and 1,200 showed the same share of evidence.
const PASSAGE = 600;
// The passages of a question that may be printed, and those that share its chances.
const CANDIDATES = 10, RANKED = 100;
// How fast the chance falls with the score. Learned, not set: the value that makes the passages known
// to hold an answer most likely, on seven folders of documents. Without any one of them it stays
// between 6.5 and 7.1.
const SHARPNESS = 7;
// Characters. Sections are cut at about half of this, so a longer one is a table or code that could
// not be cut, and reading it whole can take the output of a whole call.
const LONG_SECTION = 4800;
// The answer of a question whose sources changed while it was searched.
const CHANGED = { status: 'partial', reason: 'stale_inventory', continuation: 'retry after refresh' };

/**
 * Joins the text blocks of a section to passages of up to PASSAGE bytes, always whole lines, and
 * starts a new one before a block that no longer fits. A longer line is a passage of its own, and a
 * heading stays with the text below it.
 * @param {string[]} lines the section's text
 * @returns {{ first: number, last: number }[]} line indexes
 * @example passagesOf(['First block.', '', 'Second block.']) // [{ first: 0, last: 2 }]
 */
export function passagesOf(lines) {
  const passages = [], sizes = lines.map(line => line.trim() ? Buffer.byteLength(line) : 0);
  const heading = i => /^#{1,6}\s/.test(lines[i]);
  let first = -1, last = -1, size = 0;
  for (const [i, length] of sizes.entries()) {
    let block = length;
    if (!length) for (let k = i + 1; sizes[k] || (k < lines.length && heading(k - 1)); k++) block += sizes[k];
    if (first >= 0 && size + block > PASSAGE && !heading(last)) {
      passages.push({ first, last });
      first = -1;
      size = 0;
    }
    if (!length) continue;
    if (first < 0) first = i;
    last = i;
    size += length;
  }
  if (first >= 0) passages.push({ first, last });
  return passages;
}

/** Tells whether a v1 request only asks questions by their words: no records, dates, references or known evidence. */
export function isPlain(request) {
  return !request.known && !request.fingerprints
    && request.questions.every(question => Object.keys(question).every(key => ['ask', 'queries', 'paths', 'exclude'].includes(key)));
}

/**
 * Answers a plain v1 request in the shape renderRetrieval prints.
 * @param project the open index and the helpers of doktimoi.mjs it is read with; `stale` while
 *   another process changes the index, `finalAttempt` when a changed source cannot restart the request
 * @example renderRetrieval(await answerPlain({ v: 1, questions: [{ ask: 'return window' }] }, {}, project))
 */
export async function answerPlain(request, options, project) {
  /** Runs `work`, or gives undefined when a source changed and the request cannot start over. */
  const settle = async work => {
    try { return await work(); }
    catch (error) { if (error.code !== 'DOKTIMOI_SOURCE_CHANGED' || !(project.stale || project.finalAttempt)) throw error; }
  };
  const texts = request.questions.map(question => (question.queries ?? [question.ask]).join(' '));
  // A word may be in the part of the index that another process is still writing.
  const missing = project.stale ? [] : project.index.missingWords(texts);
  const answers = [], items = new Map();
  for (const [i, question] of request.questions.entries()) {
    const found = await settle(() => search(question, texts[i], options, project, items)) ?? CHANGED;
    answers.push({ items: [], chances: new Map(), shown: [], ...found, ...(missing[i]?.length && { terms: `In no source as typed: ${missing[i].join(', ')}.` }) });
  }
  // A word can be missing because the text of its document is.
  const coverage = [noteGaps(answers, project.stale), missing.some(words => words.length) && project.partialText()].filter(Boolean).join('. ');
  const line = fill(answers, coverage, { maxTokens: retrievalBudget(request, options.budget), maxBytes: retrievalBytes(request), tokens: project.tokens });
  // Only what is printed is checked against its source file.
  for (const chunk of new Set(answers.flatMap(answer => answer.shown.flatMap(item => item.chunks)))) {
    if (await settle(() => project.verify(chunk))) continue;
    for (const answer of answers.filter(({ shown }) => shown.some(item => item.chunks.includes(chunk)))) {
      Object.assign(answer, CHANGED, { shown: answer.shown.filter(item => !item.chunks.includes(chunk)) });
    }
  }
  const ids = new Map();
  for (const item of answers.flatMap(answer => answer.shown)) if (!ids.has(item)) ids.set(item, `E${ids.size + 1}`);
  const questions = answers.map((answer, i) => line(answer, i, answer.shown.map(item => ids.get(item))));
  return { ...(coverage && { coverage }), questions, evidence: [...ids].map(([item, id]) => ({ ...item, id })),
    metrics: { questions: answers.map(({ items, shown }, i) => ({ ordinal: questions[i].ordinal, status: questions[i].status, omitted: items.length - shown.length })) } };
}

/**
 * Finds a question's candidates in its scope, best first, with the chance of each to hold the answer.
 * A passage that is found again, for another question or in a copy of the document, is the same item
 * of `known`, so it prints once.
 */
function search(question, text, options, project, known) {
  let wanted;
  try {
    if (options.scope) project.filter(undefined, [options.scope], []);
    wanted = project.filter(options.scope, question.paths ?? [], [...options.exclude ?? [], ...question.exclude ?? []], options.paths ?? []);
  } catch (error) {
    if (error.code !== 'UNKNOWN_SOURCE_PATH') throw error;
    return { status: 'partial', reason: `unknown_path ${error.prefix}`, continuation: `use an indexed path: ${project.nearest(error.prefix)}` };
  }
  const ranked = [];
  // shortcut: a scope walks all matches in order, about a second for a sentence in 10,000 files,
  // filter in the query when scoped questions in such folders are common.
  for (const row of project.index.passages(text, wanted ? -1 : RANKED)) {
    if ((!wanted || wanted(project.source(row.chunk))) && ranked.push(row) === RANKED) break;
  }
  const weights = ranked.map(({ score }) => Math.exp(SHARPNESS * (score - ranked[0].score))), all = weights.reduce((a, b) => a + b, 0);
  const chances = new Map();
  for (const [i, { chunk, first, last }] of ranked.entries()) {
    const section = project.section(chunk);
    // A copy has the same headings too: two sections can say the same about different things.
    const found = passage(section, first, last, project.breadcrumb), key = [section.heading, ...found.labels, found.text].join('\n');
    const item = known.get(key) ?? { ...found, chunks: [chunk] };
    known.set(key, item);
    if (item.ref !== found.ref && !item.also?.includes(found.ref) && !(item.also?.length > 3)) {
      item.also = [...item.also ?? [], item.also?.length === 3 ? 'more' : found.ref];
      item.chunks.push(chunk);
    }
    chances.set(item, (chances.get(item) ?? 0) + weights[i] / all);
    if (chances.size === CANDIDATES) break;
  }
  const gap = project.available.find(source => (!wanted || wanted(source)) && !(project.manifest.files[source]?.outcome === 'indexed' && !project.manifest.files[source].unextracted));
  const file = project.manifest.files[gap];
  return { items: [...chances.keys()], chances, ...(gap && { gap: { source: gap, reason: `${file?.outcome === 'indexed' ? 'unextracted' : file?.outcome ?? 'unsupported'} ${gap}` } }) };
}

/**
 * One passage as evidence: its lines with their reference, under the section's headings and the
 * header row of a table that starts above it. `section` is what to read for the text around it.
 * @example passage({ source: 'a.md', location: 'lines:8-10', heading: 'Fees', text: '| Zone | Fee |\n| --- | --- |\n| A | 5 |' }, 2, 2, item => item.heading)
 *   // { source: 'a.md', ref: 'a.md:10-10', section: 'a.md:8-10', labels: ['[Section: Fees]', '[Table header: | Zone | Fee |]'], text: '| A | 5 |', warnings: [], visual: undefined }
 */
function passage({ source, location, heading, text, warning, visual }, first, last, breadcrumb) {
  const lines = text.split('\n'), shown = lines.slice(first, last + 1).join('\n');
  const [, kind, start] = /^(.*(?:lines|!rows):)(\d+)-\d+$/.exec(location) ?? [];
  // Rows of CSV files and sheets carry their own numbers, and a first line with the column names.
  const tabular = /(?:csv-lines|!rows):$/.test(kind);
  const cite = (from, to) => {
    const numbers = tabular ? lines.slice(from, to + 1).map(line => /^(?:row |[A-Z]+)(\d+)[:=]/.exec(line)?.[1]).filter(Boolean) : [Number(start) + from, Number(start) + to];
    return `${source}:${kind && numbers.length ? `${kind.replace(/^lines:$/, '')}${numbers[0]}-${numbers.at(-1)}` : location}`;
  };
  const header = !tabular ? tableHeader(lines, first) : first > 0 ? lines[0].replace(/^(?:columns|context|row \d+): /, '') : undefined;
  const ref = cite(first, last), section = text.length > LONG_SECTION ? ref : cite(0, lines.length - 1);
  const label = (name, value) => value && !ref.toLowerCase().includes(value.toLowerCase()) ? [`[${name}: ${value.replace(/\s+/g, ' ').trim()}]`] : [];
  return { source, ref, section, labels: [...label('Section', breadcrumb({ heading, text: shown.replaceAll('\r', '') })), ...label('Table header', header)],
    text: shown, warnings: warning ? [warning.replace(/^Extraction: /, '')] : [], visual };
}

/**
 * The header row of the table that line `first` continues, if any.
 * @example tableHeader(['| Zone | Fee |', '| --- | --- |', '| A | 5 |'], 2) // '| Zone | Fee |'
 */
function tableHeader(lines, first) {
  let top = first;
  while (top > 0 && lines[top].includes('|') && lines[top - 1].includes('|')) top--;
  return top < first && /^(?=.*-)[\s|:-]+$/.test(lines[top + 1]) ? lines[top] : undefined;
}

/**
 * Marks the questions whose scope has a source that is not, or not fully, in the index: nothing
 * found there is not proof of absence. Returns the gap as one line when every question shares it.
 */
function noteGaps(answers, stale) {
  if (stale) for (const answer of answers) if (!answer.status) Object.assign(answer, CHANGED);
  const open = answers.filter(answer => !answer.status), shared = open[0]?.gap;
  if (shared && open.every(answer => answer.gap?.source === shared.source)) {
    for (const answer of open) if (!answer.items.length) Object.assign(answer, { status: 'partial', reason: 'coverage' });
    return `partial ${shared.reason} inspect ${shared.source}`;
  }
  for (const answer of open) if (answer.gap) Object.assign(answer, { status: 'partial', reason: answer.gap.reason, continuation: `inspect ${answer.gap.source}` });
}

/**
 * Chooses what each question shows within both caps, in `answer.shown`. Every question's best passage
 * comes first, shortened only when they do not all fit. The rest is a knapsack: a passage is worth
 * its chances over all questions, so those with the most worth for their size go in until it is full.
 * Returns the function that writes a question's line, for which room is set aside first.
 */
function fill(answers, coverage, { maxTokens, maxBytes, tokens }) {
  // Counting text without spaces takes time by the square of its length. In pieces it is quick and
  // gives at most a few tokens more.
  const count = text => text.length > 2000 ? tokens(text.slice(0, 1000)) + count(text.slice(1000)) : tokens(text);
  // One measure for both caps: the part of the tighter one that a text takes. Text over the byte cap
  // needs no token count, and one line can be megabytes long.
  const share = text => {
    const bytes = Buffer.byteLength(text) / maxBytes;
    return bytes > 1 ? bytes : Math.max(bytes, count(text) / maxTokens);
  };
  let brief = false;
  const line = (answer, i, evidence, rest = answer.items.find(item => item.cut || !answer.shown.includes(item))?.section) => ({ ordinal: `Q${i + 1}`, evidence, ...(!brief && { terms: answer.terms }),
    ...(answer.status ? { status: answer.status, reason: answer.reason, continuation: answer.continuation }
      : rest ? { status: 'partial', reason: 'output_cap', ...(!brief && { continuation: `read ${rest}` }) } : { status: answer.items.length ? 'evidence' : 'no_evidence' }) });
  // By its cost: a short name in another script can take several times the tokens of a longer one.
  const sizes = new Map(answers.flatMap(({ items }) => items).map(({ section }) => [section, share(` ${section}`)]));
  const longest = ({ items }) => items.map(item => item.section).reduce((a, b) => sizes.get(b) > sizes.get(a) ? b : a, items[0]?.section);
  const space = () => 1 - share(`${renderRetrieval({ coverage, questions: answers.map((answer, i) => line(answer, i, [], longest(answer))), evidence: [] })}\n`);
  let room = space();
  if (room < 0) {
    brief = true;
    room = space();
  }
  const warned = new Set(), printed = new Set(), id = share(' E999');
  const cost = item => share(`${renderRetrieval({ questions: [], evidence: [{ ...item, id: 'E999', warnings: item.warnings.map(text => warned.has(text) ? 'as above' : text) }] })}\n`);
  const best = [...new Set(answers.flatMap(answer => answer.items.slice(0, 1)))], costs = best.map(cost);
  let limit = 1;
  while (limit > 0.001 && costs.reduce((sum, value) => sum + Math.min(value, limit), answers.length * id) > room) limit *= 0.95;
  for (const [i, item] of best.entries()) if (costs[i] > limit) shorten(item, limit, cost);
  const worth = new Map();
  for (const { chances } of answers) for (const [item, chance] of chances) worth.set(item, (worth.get(item) ?? 0) + chance);
  for (const [item, chances] of worth) worth.set(item, chances / cost(item));
  const pairs = rank => answers.flatMap(answer => answer.items.slice(...rank).map(item => [answer, item]));
  for (const [answer, item] of [...pairs([0, 1]), ...pairs([1]).sort((a, b) => worth.get(b[1]) - worth.get(a[1]))]) {
    const price = id + (printed.has(item) ? 0 : cost(item));
    if (price > room) continue;
    room -= price;
    answer.shown.push(item);
    printed.add(item);
    for (const text of item.warnings) warned.add(text);
  }
  return line;
}

/** Cuts a passage's text between words until its cost is at most `limit`, or leaves it when little would remain. */
function shorten(item, limit, cost) {
  const cut = { ...item, cut: true }, less = size => Math.floor(size * Math.min(0.9, limit / cost(cut)));
  for (let size = less(item.text.length); size > 40; size = less(size)) {
    // A number or word cut in two would read as another one.
    cut.text = item.text.slice(0, size).replace(/(?:\s+\S{0,40}|[\p{L}\p{N}.,]{1,40})$/u, '');
    if (cost(cut) <= limit) return Object.assign(item, cut);
  }
}
