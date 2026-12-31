// This module also runs in the synchronous permission hook. Keep it dependency-free.
/** The file name extensions of the documents Doktimoi reads. */
export const formats = new Set('md markdown txt text mdx qmd rmd rst adoc asciidoc tex latex org wiki mediawiki textile caddyfile ipynb epub eml mbox vtt srt docx docm dotx dotm doc rtf odt xlsx xlsm xltx xltm xlsb xls ods pptx pptm potx potm ppsx ppsm ppt odp pdf png jpg jpeg webp bmp gif tif tiff drawio drawio.xml dio sduml svg mmd csv tsv yaml yml json html htm xml dita ditamap dbk docbook'.split(' '));
/** The most questions one v1 request takes; more would leave each a share too small to answer from. */
export const MAX_REQUEST_QUESTIONS = 40;
const legacyKeys = ['queries', 'paths', 'exclude', 'mode', 'limit', 'brief', 'budget', 'verify', 'strictPaths'];

function requireValue(valid, message) {
  if (!valid) throw new Error(message);
}

// Keys agents guessed in recorded runs, with the request shape they meant. An unknown key cost a
// round each; naming the fix and the valid keys lets the next request succeed.
const KEY_HINTS = {
  question: { in: 'scope a question with "paths": [...] at the question level; "in" selectors go inside lookup, compare, join and editions', scope: 'scope a question with "paths": [...]', path: 'use "paths": [...]', files: 'use "paths": [...]' },
  compare: { filter: 'use "where": {"<field>": "<value>"}' },
};

/** Only records whose fields hold these whole values take part (one year, one country); an empty filter keeps all. */
function recordFilter(where, key) {
  requireValue(where && typeof where === 'object' && !Array.isArray(where), `${key}.where must be an object of field: value`);
  const entries = Object.entries(where);
  requireValue(entries.length <= 4, `${key}.where takes at most 4 fields`);
  for (const [field, value] of entries) {
    literal(field, `${key}.where field`);
    requireValue(typeof value === 'string' || (typeof value === 'number' && Number.isFinite(value)), `${key}.where values are strings or numbers`);
    literal(String(value), `${key}.where value`);
  }
}

function object(value, keys, where) {
  requireValue(value && typeof value === 'object' && !Array.isArray(value), `Expected object at ${where}`);
  for (const key of Object.keys(value)) {
    const hint = Object.hasOwn(KEY_HINTS[where] ?? {}, key) ? KEY_HINTS[where][key] + '. ' : '';
    requireValue(keys.includes(key), `Unknown ${where} key "${key}": ${hint}${where} keys are ${keys.join(', ')}`);
  }
}

function literal(value, name) {
  requireValue(typeof value === 'string' && value.trim() && [...value].length <= 512 && !value.includes('\0'), `Invalid ${name}: expected 1–512 characters`);
}

function list(value, name, max, check, min = 1) {
  requireValue(Array.isArray(value) && value.length >= min && value.length <= max, `Invalid ${name}: expected ${min}–${max} entries`);
  for (const entry of value) check(entry, name);
}

function relative(value, name) {
  literal(value, name);
  requireValue(!/^[a-z]:/i.test(value) && !value.includes('\\') && value.split('/').every(part => part && part !== '.' && part !== '..'), `Invalid relative path in ${name}`);
}

/** Validates a folder or file prefix, accepting the trailing slash that `files` prints after folders. */
function prefix(value, name) {
  relative(typeof value === 'string' ? value.replace(/\/$/, '') : value, name);
}

function label(value, name) {
  if (Array.isArray(value)) list(value, name, 4, literal);
  else literal(value, name);
}

function selector(value) {
  object(value, ['paths', 'formats'], 'selector');
  requireValue('paths' in value || 'formats' in value, 'Selector needs paths or formats');
  if ('paths' in value) list(value.paths, 'paths', 20, prefix);
  if ('formats' in value) list(value.formats, 'formats', 20, item => requireValue(formats.has(item), 'Unsupported selector format'));
}

function edition(value, question) {
  object(value, ['in', 'start', 'end', 'match', 'charge'], 'edition');
  selector(value.in);
  label(value.start, 'start');
  if ('end' in value) label(value.end, 'end');
  if ('match' in value) label(value.match, 'match');
  if ('charge' in value) {
    const charge = value.charge;
    object(charge, ['row', 'rate', 'cap', 'currency', 'group', 'quantity', 'unit'], 'charge');
    for (const key of ['row', 'rate', 'cap', 'group']) label(charge[key], key);
    literal(charge.currency, 'currency');
    requireValue(question.lookup || question.compare, 'charge requires lookup or compare');
    requireValue(('quantity' in charge) === ('unit' in charge), 'Supply charge.quantity and charge.unit together');
    if ('quantity' in charge) {
      label(charge.quantity, 'quantity');
      literal(charge.unit, 'unit');
    } else requireValue(question.compare, 'lookup charge requires quantity and unit');
  }
}

function validateQuestion(q) {
  // A question-level {"in": {"paths": [...]}} copies the selector of lookup and compare; agents
  // sent it in a third of the recorded open-records runs and lost a round to the error.
  if (q && typeof q === 'object' && !('paths' in q) && q.in && typeof q.in === 'object' && !Array.isArray(q.in)
    && Object.keys(q.in).length === 1 && Array.isArray(q.in.paths)) {
    q.paths = q.in.paths;
    delete q.in;
  }
  object(q, ['ask', 'paths', 'exclude', 'where', 'queries', 'refs', 'lookup', 'compare', 'join', 'calculate', 'asOf', 'editions'], 'question');
  literal(q.ask, 'ask');
  for (const key of ['paths', 'exclude']) if (key in q) list(q[key], key, 20, prefix);
  // Front-matter filters as on the command line (front-matter.mjs WHERE); kept here so the hook,
  // which uses only Node built-ins, validates requests without loading the converters.
  if ('where' in q) {
    // Agents wrote a record filter here as an object; it belongs inside lookup or compare.
    requireValue(Array.isArray(q.where), 'Question "where" filters Markdown front matter as ["key=value"]; to keep records with field values, put "where": {"<field>": "<value>"} inside lookup or compare');
    list(q.where, 'where', 8, (value, name) => requireValue(typeof value === 'string' && /^[\p{L}\p{N}_.-]{1,64}=[^\u0000-\u001f]{1,128}$/u.test(value), `${name} must be key=value`));
  }
  requireValue(['refs', 'lookup', 'compare'].filter(key => key in q).length <= 1, 'Select one base action: refs, lookup or compare. lookup and compare both take "where": {"<field>": "<value>"} to keep matching records; ask a second question for a second action');
  if ('queries' in q) {
    // refs read given ranges and queries search alongside them; record actions compute instead.
    requireValue(!('lookup' in q || 'compare' in q), 'queries cannot combine with lookup or compare');
    list(q.queries, 'queries', 4, literal);
  }
  if ('refs' in q) {
    list(q.refs, 'refs', 20, relative);
    requireValue(!('editions' in q), 'refs cannot select editions');
  }
  for (const key of ['compare', 'lookup']) if (key in q) {
    const op = q[key];
    object(op, key === 'compare' ? ['in', 'field', 'op', 'unit', 'where'] : ['in', 'field', 'value', 'where'], key);
    selector(op.in);
    label(op.field, 'field');
    if (key === 'compare') {
      requireValue(['min', 'max'].includes(op.op), 'compare.op must be min or max');
      if ('unit' in op) literal(op.unit, 'unit');
    } else literal(op.value, 'lookup.value');
    if ('where' in op) recordFilter(op.where, key);
  }
  if ('join' in q) {
    requireValue(q.compare || q.lookup, 'join requires a record action');
    object(q.join, ['in', 'left', 'right', 'where'], 'join');
    selector(q.join.in);
    label(q.join.left, 'left');
    label(q.join.right, 'right');
    // A target table with one row per year or category needs the same filter as the base action.
    if ('where' in q.join) recordFilter(q.join.where, 'join');
  }
  if ('calculate' in q) {
    requireValue(q.join, 'calculate requires a join: left is a field of the first record, right one of the joined record');
    object(q.calculate, ['op', 'left', 'right'], 'calculate');
    requireValue(['divide', 'subtract'].includes(q.calculate.op), 'calculate.op must be divide or subtract');
    label(q.calculate.left, 'calculate.left');
    label(q.calculate.right, 'calculate.right');
  }
  requireValue(('asOf' in q) === ('editions' in q), 'Supply asOf and editions together');
  if ('asOf' in q) {
    if (typeof q.asOf === 'string') {
      const time = Date.parse(q.asOf);
      requireValue(/^\d{4}-\d\d-\d\d$/.test(q.asOf) && Number.isFinite(time) && new Date(time).toISOString().startsWith(q.asOf), 'Invalid asOf date');
    } else {
      requireValue(q.compare || q.lookup, 'asOf.field requires a record action');
      object(q.asOf, ['field'], 'asOf');
      label(q.asOf.field, 'asOf.field');
    }
    list(q.editions, 'editions', 4, value => edition(value, q));
  }
}

/**
 * Refuses a v1 request over 16 KiB. Questions in the form --ask makes, which hold their text twice,
 * do not count: their number and length limits bound them already.
 */
function limitSize(json, { questions }) {
  const asks = Array.isArray(questions) ? questions.filter(q => q && Object.keys(q).length === 2 && q.queries?.length === 1 && q.queries[0] === q.ask) : [];
  const exempt = asks.reduce((sum, q) => sum + Buffer.byteLength(JSON.stringify(q)), 0);
  requireValue(Buffer.byteLength(json) - exempt <= 16384, 'v1 request exceeds 16 KiB');
}

export function validateV1(request, options = {}) {
  object(request, ['v', 'questions', 'fingerprints', 'known'], 'request');
  requireValue(request.v === 1, 'Unsupported batch request version (expected v:1)');
  limitSize(JSON.stringify(request), request);
  list(request.questions, 'questions', MAX_REQUEST_QUESTIONS, validateQuestion);
  if ('fingerprints' in request) requireValue(typeof request.fingerprints === 'boolean', 'fingerprints must be boolean');
  if ('known' in request) list(request.known, 'known', 20, entry => {
    object(entry, ['ref', 'sourceHash', 'conversionHash', 'excerptHash'], 'fingerprint');
    relative(entry.ref, 'ref');
    for (const key of ['sourceHash', 'conversionHash', 'excerptHash']) requireValue(typeof entry[key] === 'string' && /^[0-9a-f]{64}$/.test(entry[key]), `Invalid ${key}`);
  }, 0);
  for (const key of ['brief', 'limit', 'questions', 'next', 'query', 'from', 'lines']) {
    requireValue(options[key] === undefined || (key === 'brief' && options.brief === false), `--${key === 'questions' ? 'next' : key} is incompatible with v1`);
  }
  requireValue(options.mode === undefined || ['lexical', 'auto', 'hybrid'].includes(options.mode), `--mode ${options.mode} is incompatible with v1`);
  for (const key of ['paths', 'path', 'exclude']) if (options[key] !== undefined) list(options[key], key, 20, literal, 0);
  if (options.budget !== undefined) requireValue(Number.isSafeInteger(Number(options.budget)) && Number(options.budget) >= 256, '--budget must be an integer >= 256');
  return request;
}

/**
 * Converts repeated --ask terms to independent v1 questions without shell-embedded JSON.
 * With relativeFilters, restricts automatic approval to filters copied from index-relative paths and
 * to 16 KiB. Throws on mixed payloads, incompatible options or a request outside the usual v1 limits.
 * @example proseRequest({ ask: ['shipping charge', 'return window'] })
 */
export function proseRequest(options, { relativeFilters = false } = {}) {
  requireValue(options.requests === undefined && !options.small, 'Use --ask without --requests or --small');
  requireValue(Array.isArray(options.ask), 'Expected a list of --ask values');
  if (relativeFilters) {
    for (const key of ['path', 'exclude']) {
      if (options[key] !== undefined) list(options[key], key, 20, prefix);
    }
  }
  requireValue(options.ask.length <= MAX_REQUEST_QUESTIONS, `A batch takes at most ${MAX_REQUEST_QUESTIONS} --ask values (got ${options.ask.length}); send the first ${MAX_REQUEST_QUESTIONS} and the rest as a second batch in the same round`);
  const questions = options.ask.map(ask => ({ ask, queries: [ask] }));
  const request = { v: 1, questions };
  // Automatic approval stays at the size of an ordinary request; a longer one is left to the user.
  if (relativeFilters) requireValue(Buffer.byteLength(JSON.stringify(request)) <= 16384, 'v1 request exceeds 16 KiB');
  return validateV1(request, options);
}

/**
 * Checks the options of `unread`: statements from --ask, a --draft file or both, and what to list.
 * With relativeFilters, restricts automatic approval to filters copied from index-relative paths.
 * @returns {{ limit: number, budget: number }} titles a statement, and tokens in all
 * @example unreadOptions({ ask: ['Which port is open? Port 22.'] }) // { limit: 3, budget: 2000 }
 */
export function unreadOptions({ ask, draft, mode, limit = '3', budget = '2000', path, exclude, ...others }, { relativeFilters = false } = {}) {
  const other = Object.keys(others).find(key => others[key]);
  requireValue(!other, `--${other} does not apply to unread`);
  requireValue(ask || draft, 'Use unread ROOT --ask "question and answer so far", once per question, or --draft FILE');
  if (ask) list(ask, '--ask', MAX_REQUEST_QUESTIONS, value => requireValue(value.trim() && value.length <= 4000, 'Each --ask of unread takes 1–4000 characters'));
  requireValue([undefined, 'lexical', 'hybrid'].includes(mode), 'unread takes --mode lexical or hybrid');
  requireValue(/^\d+$/.test(limit) && limit >= 1 && limit <= 20, '--limit of unread takes 1–20 titles per statement');
  requireValue(/^\d+$/.test(budget) && budget >= 256 && budget <= 6000, '--budget of unread takes 256–6000 tokens');
  if (relativeFilters) for (const filters of [path, exclude]) if (filters) list(filters, 'path', 20, prefix);
  return { limit: Number(limit), budget: Number(budget) };
}

/**
 * Preserves the terms and scope of prose searches. Returns undefined when the
 * batch has no prose scope in which to offer earlier passages.
 * @example passageQuestions({ questions: [{ ask: 'ticket', where: ['state=current'] }] })
 */
export function passageQuestions(request) {
  // Legacy batches record no questions and can override the call's paths per search.
  if (Array.isArray(request)) return request.every(q => q.paths?.length || q.exclude?.length) ? undefined : [];
  const prose = request.questions.filter(q => !q.lookup && !q.compare && !q.editions && (!q.refs || q.queries));
  if (!prose.length) return;
  return prose.map(({ ask, queries, paths, exclude, where }) => ({ text: (queries ?? [ask]).join(' '), paths, exclude, where }));
}

export function parseBatch(input, options = {}) {
  if (typeof input !== 'string') throw new Error('Expected a JSON batch payload');
  const request = JSON.parse(input);
  if (input.trimStart().startsWith('{')) limitSize(input, request);
  if (!Array.isArray(request)) return validateV1(request, options);
  requireValue(request.length >= 1 && request.length <= 20, 'Batch requires 1–20 search requests');
  for (const item of request) {
    const unknown = Object.keys(item ?? {}).find(key => !legacyKeys.includes(key));
    if (unknown) throw new Error(`Unknown batch request key "${unknown}"; use ${legacyKeys.join(', ')}`);
    object(item, legacyKeys, 'batch request');
    if ('strictPaths' in item) requireValue(typeof item.strictPaths === 'boolean', 'strictPaths must be boolean');
  }
  return request;
}

/**
 * Lets the text after `--ask` start with a dash, as a question about a command-line flag does. Node's
 * parser refuses that form and wants `--ask=TEXT`. The name of an option of this program stays an option.
 * @example joinDashedAsks(['--ask', '--max-old-space-size default']) // ['--ask=--max-old-space-size default']
 */
export function joinDashedAsks(args) {
  const joined = [];
  for (let i = 0; i < args.length; i++) {
    const text = args[i] === '--ask' ? args[i + 1] : undefined;
    if (text && DASHED.test(text) && !OPTION.test(text)) { joined.push(`--ask=${text}`); i++; } else joined.push(args[i]);
    if (args[i] === '--') return [...joined, ...args.slice(i + 1)];
  }
  return joined;
}

// A letter or digit follows the dashes, so PowerShell's own `--%` is never taken for a text.
const DASHED = /^--?[\p{L}\p{N}]/u;
// Every option of the command line, alone or with its value.
const OPTION = /^(?:-h|--|--(?:query|mode|next|requests|ask|small|draft|path|exclude|budget|limit|brief|strict|from|lines|metrics|verify|usage|days|where|fields|help)(?:=[^]*)?)$/;
