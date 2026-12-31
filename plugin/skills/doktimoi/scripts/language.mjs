// Cheap, deterministic language detection without dependencies: the writing system decides
// non-Latin text, and frequent function words plus letter and suffix cues decide Latin text.
// It runs on every chunk at index time, so it reads at most SAMPLE characters and builds no n-gram model.
// shortcut: function-word profiles for seven Latin-script languages, add a trigram profile when
// a corpus in another Latin-script language (e.g. nl, da, it) needs telling apart from these.

const SAMPLE = 20000;

// The most frequent words of each language, from ordinary prose and legal or technical text.
// A word listed by several languages counts as evidence for each, divided between them.
const WORDS = {
  en: 'the of and to in is i am my me your he she his her that for it as with was on be by this are or from at an not which have has you can if will when use all more their there they we but been also these its into than other only such should must each any may would',
  fi: 'ja on ei se että tai kun jos ole oli ovat myös mutta voi tämä sen hän kuin niin joka jotka mukaan sekä eli vain kanssa tässä siitä ennen jälkeen kaikki nämä joiden jonka voidaan tulee olla ollut pitää saa sitä tätä mitä miten osalta lisäksi enintään vähintään ovat siten sekä yli alle tämän näiden hänen heidän nyt jo vielä sitten koska jotta kuten noin ilman kautta aikana vuonna eikä kuitenkin siis mikä joita jossa jota jolla olisi olevan',
  sv: 'och i att det som en är av för på med till den inte har de ett om var men ska kan från eller vid så sig efter också alla detta när under hur mot finns utan skall mellan enligt samt dessa eller där vilket blir',
  de: 'der die und in den von zu das mit sich des auf für ist im dem nicht ein eine als auch es an werden aus er hat dass sie nach wird bei einer um am sind noch wie einem über einen so zum kann oder durch wenn nur diese zur wurde',
  fr: 'le la les de des et un une du en est que qui dans pour pas par sur au avec ce il sont plus ne se ou aux son mais elle cette nous vous leur été être comme tout peut ces entre sans',
  es: 'el la de que y en los del se las por un para con no una su al es lo como más pero sus le ya o este sí porque esta entre cuando muy sin sobre también hasta hay donde desde todo nos durante ser son',
  et: 'ja on ei et see kui ka oma mis ta või aga oli mida siis nii kes tema selle seda olla ning peab võib kõik kuid pärast vastavalt kohta ainult juhul sellest nende ole ega veel ühe mille need tuleb enne',
};

export const LANGUAGES = Object.freeze(Object.keys(WORDS));

const lexicon = new Map();
for (const [lang, words] of Object.entries(WORDS)) for (const word of new Set(words.split(' '))) {
  lexicon.set(word, [...lexicon.get(word) ?? [], lang]);
}

// Letters and endings that only some of these languages use, weighted by how telling they are.
const CUES = [
  [/õ/, { et: 1 }],
  [/ß/, { de: 1 }],
  [/ü/, { de: 0.5, et: 0.5 }],
  [/å/, { sv: 1 }],
  [/[äö]/, { fi: 0.3, et: 0.2, sv: 0.2, de: 0.2 }],
  [/[ñ¿¡]|ción$/, { es: 1 }],
  [/[áíóú]/, { es: 0.8 }],
  [/é/, { fr: 0.5, es: 0.3 }],
  [/[èêàçùâîôûœëï]/, { fr: 1 }],
  [/(?:ssa|ssä|sta|stä|lla|llä|lta|ltä|ksi|aan|ään|iin|inen|isen|ista|istä|taan|tään|ttaa|ttää|tta|ttä|ksen)$/, { fi: 0.4 }],
  [/(?:mine|misel|tud|sse|tega)$/, { et: 0.3 }],
  // Finnish has long vowels, vowel harmony (y with ä or ö) and words ending in ä; German and Swedish rarely do.
  [/(?:aa|ää|ii|uu|yy|oo|öö|ee)/, { fi: 0.3, et: 0.2 }],
  [/y\p{L}*[äö]|[äö]\p{L}*y|ä$/u, { fi: 0.5 }],
  [/(?:sch|ung$|keit$|heit$|lich$)/, { de: 0.4 }],
  [/(?:ning$|het$|erna$|arna$|tion$)/, { sv: 0.2 }],
  [/(?:ing$|tion$|^th|ly$)/, { en: 0.3 }],
  [/(?:ment$|eux$|aux$|tion$)/, { fr: 0.2 }],
];

// Writing systems that by themselves name a language well enough for a search hint.
const SCRIPTS = [
  ['ja', /[\p{Script=Hiragana}\p{Script=Katakana}]/u],
  ['ko', /\p{Script=Hangul}/u],
  ['zh', /\p{Script=Han}/u],
  ['el', /\p{Script=Greek}/u],
  ['uk', /[іїєґІЇЄҐ]/u],
  ['ru', /\p{Script=Cyrillic}/u],
  ['ar', /\p{Script=Arabic}/u],
  ['he', /\p{Script=Hebrew}/u],
  ['th', /\p{Script=Thai}/u],
  ['hi', /\p{Script=Devanagari}/u],
];

const UNKNOWN = Object.freeze({ lang: 'unknown', confidence: 0 });

// Code, links, markup and template shortcodes are mostly English keywords whatever the prose language.
function prose(text) {
  return text.slice(0, SAMPLE)
    .replace(/```[\s\S]*?(?:```|$)|`[^`\n]*`/g, ' ')
    .replace(/\{\{[\s\S]*?\}\}|<[^>\n]*>|\b(?:https?|ftp):\/\/\S+|\S+@\S+\.\w+/g, ' ');
}

/**
 * Detects the main language of a text. Returns an ISO 639-1 code (fi, en, sv, de, fr, es, et,
 * or one named by its script, e.g. ru, zh, ja) and a confidence from 0 to 1; 'unknown' with
 * confidence 0 when the text holds too little evidence or the cues disagree.
 * @example detect('Laki tulee voimaan 1 päivänä tammikuuta 2026.') // { lang: 'fi', confidence: 0.73 }
 * @example detect('kubectl get pods') // { lang: 'unknown', confidence: 0 }
 */
export function detect(text) {
  if (typeof text !== 'string' || !text) return UNKNOWN;
  const sample = prose(text);
  const letters = sample.match(/\p{L}/gu) ?? [];
  if (letters.length < 8) return UNKNOWN;
  const latin = letters.filter(letter => /\p{Script=Latin}/u.test(letter)).length;
  if (latin < letters.length / 2) {
    let best = UNKNOWN;
    for (const [lang, pattern] of SCRIPTS) {
      const share = letters.filter(letter => pattern.test(letter)).length / letters.length;
      // Japanese mixes kana with Han, so a modest kana share already decides it.
      const enough = lang === 'ja' ? share >= 0.1 : lang === 'uk' ? share >= 0.02 : share >= 0.5;
      if (enough) { best = { lang, confidence: round(Math.min(1, lang === 'ja' || lang === 'uk' ? 0.9 : share)) }; break; }
    }
    return best;
  }
  const scores = Object.fromEntries(LANGUAGES.map(lang => [lang, 0]));
  let words = 0, functionWords = 0;
  const seen = new Set();
  for (const [token] of sample.matchAll(/\p{L}+/gu)) {
    // Acronyms and codes in capitals (SEN, DNS, VAT) are no function words of any language.
    if (token.length > 1 && token === token.toUpperCase()) continue;
    const word = token.toLowerCase();
    words++;
    const langs = lexicon.get(word);
    if (langs) { functionWords++; seen.add(word); }
    if (langs) for (const lang of langs) scores[lang] += 1 / langs.length;
    if (word.length < 3) continue;
    for (const [pattern, weights] of CUES) if (pattern.test(word)) for (const lang in weights) scores[lang] += weights[lang];
  }
  const ranked = Object.entries(scores).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const [[lang, top], [, second]] = ranked;
  const total = ranked.reduce((sum, [, score]) => sum + score, 0);
  // A short text needs a few cues; a long one needs cues and function words in proportion, as
  // prose in any of these languages has them, so code and tables of names or places stay unknown.
  // A repeated name that happens to be a function word (a column of one value) is not prose.
  if (top < 1.5 || top < words * 0.05 || words >= 30 && (functionWords < words * 0.04 || seen.size < 3)) return UNKNOWN;
  const confidence = round((top - second) / top * 0.5 + top / total * 0.5);
  return confidence < 0.3 ? UNKNOWN : { lang, confidence };
}

const round = value => Math.round(value * 100) / 100;

/**
 * Turns text weights per language (e.g. characters of detected chunks) into the shares a
 * folder summary prints: languages under MIN_SHARE are left out, at most three are named.
 * @example languageShares({ fi: 920, en: 80 }) // [['fi', 92], ['en', 8]]
 */
export function languageShares(weights, { minShare = 0.05, max = 3 } = {}) {
  const entries = Object.entries(weights ?? {}).filter(([lang, weight]) => lang !== 'unknown' && weight > 0);
  const total = entries.reduce((sum, [, weight]) => sum + weight, 0);
  if (!total) return [];
  return entries.map(([lang, weight]) => [lang, weight / total]).filter(([, share]) => share >= minShare)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, max)
    .map(([lang, share]) => [lang, Math.max(1, Math.round(share * 100))]);
}

/**
 * Adds the language of each text to a weight map, weighting by length so a folder's share
 * reflects how much text is in each language, not how many chunks.
 * @example addLanguage({}, 'Tämä on suomea ja vain suomea.') // { fi: 30 }
 */
export function addLanguage(weights, text) {
  const { lang } = detect(text);
  if (lang !== 'unknown') weights[lang] = (weights[lang] ?? 0) + text.length;
  return weights;
}
