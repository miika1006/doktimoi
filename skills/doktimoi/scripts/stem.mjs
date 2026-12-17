/**
 * Inflection-robust word keys for the normalized full-text index. FTS5's porter tokenizer stems
 * English only, and a prefix query covers suffixes but not stem changes: `tarjous*` misses
 * "tarjouksen", `kauppa*` misses "kaupan". Each word loses its inflectional endings by a light
 * suffix stripper per language, and for Finnish and Estonian the end of the stem is folded
 * further, so the strong and weak grades of consonant gradation (kaup/kaupa, tarjous/tarjouks)
 * share a key. Light stemming beats no normalization for Finnish retrieval and works about as well
 * as lemmatization (Kettunen et al. 2005, Airio 2006); keys only need to agree between a query
 * word and the document word, since searches prefix-match them.
 *
 * English is not handled here: the main index already stems it with porter.
 */

// Endings per language, tried longest first; a word keeps at least MIN_STEM letters with a vowel.
// Finnish: clitics, third-person possessives (-mme, -nne would cut nouns such as tallenne), then
// case and number endings. Others: inflection and the most
// frequent derivational endings.
const ENDINGS = {
  fi: [
    ['kin', 'kaan', 'kään', 'han', 'hän', 'pa', 'pä', 'ko', 'kö'],
    ['nsa', 'nsä'],
    ['itten', 'ineen', 'issa', 'issä', 'ista', 'istä', 'illa', 'illä', 'ilta', 'iltä', 'ille', 'iksi', 'ihin', 'iden', 'seen', 'siin',
      'ssa', 'ssä', 'sta', 'stä', 'lla', 'llä', 'lta', 'ltä', 'lle', 'ksi', 'tta', 'ttä', 'ine', 'ien', 'jen', 'hin', 'hen', 'han',
      'hon', 'hun', 'hyn', 'hän', 'hön', 'na', 'nä', 'ta', 'tä', 'n', 't', 'a', 'ä'],
  ],
  et: [
    ['desse', 'tesse', 'dega', 'tega', 'deni', 'teni', 'dena', 'tena', 'deks', 'teks', 'dest', 'test', 'delt', 'telt', 'dele', 'tele',
      'des', 'tes', 'del', 'tel', 'sse', 'ga', 'ni', 'na', 'ks', 'st', 'lt', 'le', 'de', 'te', 'id', 'l', 's', 'd', 't'],
  ],
  sv: [
    ['heterna', 'hetens', 'heten', 'arnas', 'ernas', 'ornas', 'andes', 'andet', 'arens', 'erna', 'arna', 'orna', 'ande', 'ende',
      'aste', 'ens', 'ets', 'ast', 'het', 'are', 'ade', 'ad', 'or', 'ar', 'er', 'en', 'et', 'es', 'at', 'an', 'as', 'a', 'e', 's'],
  ],
  de: [
    ['ungen', 'heiten', 'keiten', 'innen', 'heit', 'keit', 'ung', 'ern', 'em', 'en', 'er', 'es', 'e', 's', 'n'],
  ],
  fr: [
    ['issements', 'issement', 'atrices', 'ations', 'ements', 'aient', 'ation', 'ement', 'ments', 'euses', 'ances', 'ences', 'ables',
      'ismes', 'istes', 'ment', 'euse', 'ités', 'ance', 'ence', 'able', 'isme', 'iste', 'ives', 'ions', 'eux', 'ive', 'ifs', 'ité',
      'ées', 'ent', 'ait', 'ais', 'ons', 'ez', 'er', 'if', 'ée', 'és', 'é', 'es', 'e', 's', 'x'],
  ],
  es: [
    ['amientos', 'imientos', 'amiento', 'imiento', 'aciones', 'adoras', 'adores', 'idades', 'ancias', 'ación', 'adora', 'ancia',
      'mente', 'idad', 'ables', 'ibles', 'istas', 'ieron', 'iendo', 'ador', 'able', 'ible', 'ista', 'osos', 'osas', 'ando', 'aron',
      'ados', 'idos', 'adas', 'idas', 'oso', 'osa', 'ado', 'ido', 'ada', 'ida', 'ar', 'er', 'ir', 'es', 'os', 'as', 'a', 'o', 'e', 's'],
  ],
};
const MIN_STEM = 3;

/** Languages with a normalized index: chunks detected as one of these get word keys. */
export const STEM_LANGUAGES = Object.freeze(Object.keys(ENDINGS));

const HAS_VOWEL = /[aeiouyäöõüåéèêàâîôûáíóúœ]/u;

/** Removes the longest ending of one group that leaves a stem long enough to carry meaning. */
function stripGroup(word, endings) {
  for (const ending of endings) {
    if (!word.endsWith(ending)) continue;
    const stem = word.slice(0, -ending.length);
    if (stem.length >= MIN_STEM && HAS_VOWEL.test(stem)) return stem;
  }
  return word;
}

/**
 * Strips a word's endings in `lang`, one ending per group in order. Finnish -nen adjectives and
 * nouns change to -s- before any ending (nainen, naisen), so both forms end in s.
 * @example stemWord('tarjouksia', 'fi') // 'tarjouksi'
 */
export function stemWord(word, lang) {
  let stem = word;
  if (lang === 'de') stem = stem.replace(/ß/g, 'ss');
  for (const group of ENDINGS[lang]) stem = stripGroup(stem, group);
  if (lang === 'fi' && word.endsWith('nen') && stem.endsWith('ne')) stem = `${stem.slice(0, -2)}s`;
  return stem;
}

// A word the way both index and query sides split text: runs of letters and digits.
export const WORD = /[\p{L}\p{N}]+/gu;
const VOWELS = 'aeiouyäöõü';
const TRAILING_VOWELS = new RegExp(`[${VOWELS}]+$`, 'u');
const DOUBLED = /(\p{L})\1+/gu;
// Nouns in -si whose other cases take -de-/-te- (vuosi, vuoden, vuotena, käteen): the stems that
// end in de/te map to the nominative's s before folding. Matched on the stem, not the folded key,
// so veto, vuoto and vuotaa keep their own keys. Matched at the stem's end, so compounds
// (lomanmääräytymisvuoden) join as well. Generated from Kotus inflection type 27 and reviewed by
// data/si-nouns.mjs, which also says why the other type 27 words are left out.
export const SI_NOUN_STEMS = ['hii', 'kä', 'marraske', 'orvaske', 'paa', 'rei', 've', 'vuo'];
const SI_NOUN = new RegExp(`(${SI_NOUN_STEMS.join('|')})[dt]e+$`, 'u');
const PLURAL_J = new RegExp(`(?<=[${VOWELS}])j$`, 'u');

/**
 * Maps the -de-/-te- stem of a listed -si noun to its nominative's s (vuode → vuos), Finnish only.
 * @example siNoun('lomanmääräytymisvuode') // 'lomanmääräytymisvuos'
 */
export function siNoun(stem) {
  return stem.replace(SI_NOUN, '$1s');
}

/**
 * Folds what Finnish and Estonian gradation and stem vowels change at the end of a stem, so the
 * strong and weak grades of a word get one key. Only the stem's last letters change: conflating
 * consonants anywhere would merge unrelated words.
 * shortcut: covers the frequent gradation pairs (kk/k, pp/p, tt/t, nt/nn, lt/ll, rt/rr, mp/mm,
 * nk/ng, t/d, p/v, ks/s, -us/-ude-), not k deletion (aika/ajan, laki/lain); add a lexicon-based lemmatizer
 * if a Finnish benchmark shows those misses matter.
 * @example fold('kaupa') // 'kaup'
 * @example fold('tarjouks') // 'tarjous'
 */
export function fold(stem) {
  if (stem.length <= 3) return stem;
  let key = stem.replace(DOUBLED, '$1');
  // The plural j of partitives (taloja, työntekijöitä) goes with the vowels around it.
  const bare = key.replace(TRAILING_VOWELS, '').replace(PLURAL_J, '').replace(TRAILING_VOWELS, '');
  if (bare.length >= 3) key = bare;
  return key.replace(/ks$/u, 's').replace(/d$/u, 't').replace(/v$/u, 'p').replace(/ng$/u, 'nk')
    .replace(/([nlr])t$/u, '$1').replace(/mp$/u, 'm').replace(/([uy])t$/u, '$1s');
}

const cache = new Map();

/**
 * Returns a function that maps a word to its key in `lang` (a STEM_LANGUAGES code), or undefined
 * for a language without a stemmer. Digits and words of one or two letters stay as they are.
 * @example keyFunction('fi')('kaupan') // 'kaup'
 */
export function keyFunction(lang) {
  if (!Object.hasOwn(ENDINGS, lang)) return undefined;
  let fn = cache.get(lang);
  if (fn) return fn;
  const folds = lang === 'fi' || lang === 'et';
  const keys = new Map();
  fn = word => {
    const lower = word.normalize('NFC').toLowerCase();
    let key = keys.get(lower);
    if (key !== undefined) return key;
    if (lower.length < 3 || /^\p{N}+$/u.test(lower)) key = lower;
    else {
      key = stemWord(lower, lang);
      if (lang === 'fi') key = siNoun(key);
      if (folds) key = fold(key);
    }
    // Bounded: a long build sees many distinct words, and keys are cheap to recompute.
    if (keys.size > 200000) keys.clear();
    keys.set(lower, key);
    return key;
  };
  cache.set(lang, fn);
  return fn;
}

/**
 * The normalized text of a chunk in `lang`: every word replaced by its key, space-separated.
 * @example normalizeText('Kaupan tarjoukset', 'fi') // 'kaup tarjous'
 */
export function normalizeText(text, lang) {
  const key = keyFunction(lang);
  if (!key) return '';
  const words = text.normalize('NFC').match(WORD) ?? [];
  return words.map(key).join(' ');
}
