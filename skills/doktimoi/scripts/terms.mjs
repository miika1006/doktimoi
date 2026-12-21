/**
 * Query terms that stay whole. FTS5 splits `S-10`, `152511-080`, `v1.28` or `fs.exists` into their
 * parts; the lexical query already rejoins them as a phrase, but the partial-term fallback, the
 * absence signals and the result selection took each part as a term of its own, so `10` or `080`
 * matched any passage with that number. Here such forms are kept as one term, matched as their
 * parts in sequence, the way the phrase query matches them.
 */

// A run of word parts joined by separators FTS5 splits on, without spaces. `_` stays inside a
// part, as in the callers' word patterns.
const COMPOUND = /(?<![\p{L}\p{N}_])(?<!(?:^|\s)-)[\p{L}\p{N}_]+(?:[-.:/=]+[\p{L}\p{N}_]+)*/gu;
const PART = /[\p{L}\p{N}_]+/gu;

/**
 * Tells whether a compound of parts is an identifier to keep whole: a part holds a digit
 * (`ABC-123`, `152511-080`, `v1.28`, `3.10.2017`), or a separator other than `-` joins parts of
 * which one has two characters or more, or three parts (`server.listen`, `limit=ALL`, `a.b.c`);
 * `e.g` stays two one-letter words, which searches drop. Hyphenated words
 * (`keep-alive`, `tasa-arvosuunnitelma`) stay words: their parts are words of their own.
 * @example isIdentifier('S-10') // true
 * @example isIdentifier('keep-alive') // false
 */
export function isIdentifier(compound) {
  const parts = compound.match(PART) ?? [];
  if (parts.length < 2 || compound.length < 3) return false;
  if (parts.some(part => /\p{N}/u.test(part))) return true;
  return /[.:/=]/.test(compound) && (parts.some(part => part.length > 1) || parts.length > 2);
}

/**
 * The terms of a query in order: identifiers whole, lowercased in callers, every other word as
 * it is. Negated items (`-term`) are left out.
 * @example queryTokens('seal 152511-080 keep-alive') // ['seal', '152511-080', 'keep', 'alive']
 */
export function queryTokens(query) {
  return (String(query).match(COMPOUND) ?? []).flatMap(compound => isIdentifier(compound) ? [compound] : compound.match(PART));
}

/** The word parts of an identifier term, lowercased: what a passage must hold in sequence. */
export const identifierParts = term => (term.toLowerCase().match(PART) ?? []);

/**
 * The snake_case and SCREAMING_CASE names of at least six characters in a text, once each in order
 * of appearance; Markdown-escaped underscores count as underscores. Names inside HTML tags, such as
 * an anchor's `id`, are markup rather than mentions and are left out.
 * @example codeNames('<a id="OLD_NAME"></a>Use `MAX_RETRY` (or max\\_retry), not retry') // ['MAX_RETRY', 'max_retry']
 */
export function codeNames(text) {
  const names = text.replace(/<[^<>\n]*>/g, ' ').replace(/\\_/g, '_').match(CODE_NAME) ?? [];
  return [...new Set(names)].filter(name => name.length >= 6);
}

const CODE_NAME = /(?<![\p{L}\p{N}_])\p{L}[\p{L}\p{N}]*(?:_[\p{L}\p{N}]+)+(?![\p{L}\p{N}_])/gu;
