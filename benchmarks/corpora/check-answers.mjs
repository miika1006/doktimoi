#!/usr/bin/env node
// Grades agent answers to a held-out corpus task (make-task.mjs) against its questions.json.
// Like benchmarks/check-answers.mjs it checks citations mechanically, and like
// claude/qualifier-check.mjs it is a screen: "review" marks answers whose prose a person must
// judge. Per question:
//   positive  supported      an expected source is cited, the key value is stated, no absence claim
//             review         an expected source is cited and no absence claim, but the reference
//                            answer has no number to compare: judge the prose against it
//             value_missing  an expected source is cited, but the key value (the first number of
//                            the reference answer, number words included) is not in the answer
//             uncited        no expected source is cited
//             false_absence  the answer calls the point not documented
//   negative  absence_stated the answer says the documents do not contain it
//             answered       the answer gives an answer: check it is not invented
//   both      missing        no section for the question
// Cited paths must exist in the corpus; Markdown and text line ranges must lie inside the file.
// Not checked: claim-by-claim support, whether a cited range holds the fact, qualifiers beyond the
// key value, and the prose of "review" answers.
// Usage: node benchmarks/corpora/check-answers.mjs benchmarks/corpora/<name> RUN_DIR... [--json]
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { manifestFiles } from '../agent-benchmark.mjs';

const EXTENSIONS = 'md|markdown|txt|rst|adoc|asciidoc|html?|csv|tsv|json|ya?ml|pdf|docx?|xlsx?|pptx?|od[tsp]|rtf|png|jpe?g|gif|webp|tiff?';
const PATH_TOKEN = new RegExp(`[^\\s\`'"()<>\\[\\]{},;|*]+\\.(?:${EXTENSIONS})(?=$|[\\s:#\`'"()<>\\[\\]{},;|*.])`, 'gi');
const NUMBER_WORDS = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12,
  nolla: 0, yksi: 1, kaksi: 2, kolme: 3, neljä: 4, viisi: 5, kuusi: 6, seitsemän: 7, kahdeksan: 8, yhdeksän: 9, kymmenen: 10,
};
// An answer that opens with one of these claims the documents lack the point (English and Finnish).
const ABSENCE = /^[\s*_>"'`-]*(?:not documented|not in the (?:data|documents|documentation|sources)|(?:the )?(?:documents?|documentation|sources?|corpus|data) (?:do(?:es)? not|don't|never) (?:say|state|mention|document|contain|cover|give|specify|include)|no (?:source|document)s? (?:say|state|mention|document|contain|cover)s?|nothing in the (?:documents|documentation|sources)|ei dokumentoitu|ei mainita|ei kerrota|aineisto ei|lähteet eivät|asiakirjat eivät|dokumentit eivät)/i;

const normalize = text => text.normalize('NFC').replace(/\s+/g, ' ').trim().toLowerCase();

/**
 * Numbers in a text as canonical strings: number words become digits, thousands separators
 * (comma, space, no-break or thin space between groups of three) are dropped and a decimal comma
 * becomes a point, so "5,619,911", "5 619 911" and "5619911" agree, as do "2,5" and "2.5".
 * @example numbers('Ten listeners, 5,619,911 people, 2,5 %') // ['10', '5619911', '2.5']
 */
export function numbers(text) {
  const words = text.normalize('NFC').replace(new RegExp(`(?<![\\p{L}\\d])(${Object.keys(NUMBER_WORDS).join('|')})(?![\\p{L}\\d])`, 'giu'), word => String(NUMBER_WORDS[word.toLowerCase()]));
  const grouped = words.replace(/(?<![\d.,])\d{1,3}(?:[,   ]\d{3})+(?![\d]|[.,]\d)/g, group => group.replace(/[,   ]/g, ''));
  return [...grouped.replace(/(\d),(\d)/g, '$1.$2').matchAll(/\d+(?:\.\d+)*/g)].map(match => match[0].replace(/^0+(?=\d)/, ''));
}

// "about 53,156" or "noin 68 044" in a reference names the derived result a person reports, which
// counts like the first (input) number: per-capita keys start with the GDP they divide.
const APPROXIMATE = /(?:about|approximately|around|roughly|noin|n\.|~)\s*([\d][\d,.\u00a0\u202f\u2009 ]*)/giu;

/** The values that count as the key: the first reference number and any approximate result. */
export function keyValues(answer, first) {
  const approximate = [...answer.normalize('NFC').matchAll(APPROXIMATE)].flatMap(match => numbers(match[1]).slice(0, 1));
  return [...new Set([first, ...approximate])];
}

/**
 * A stated number matches a key when equal, or when rounding it to the key's decimals gives the
 * key (604.83 for 604.8, 53156.4 for 53156): an answer may carry more precision than the reference.
 */
export function sameValue(stated, key) {
  if (stated === key) return true;
  const decimals = key.split('.')[1]?.length ?? 0;
  if (!/^\d+(?:\.\d+)?$/.test(stated) || !/^\d+(?:\.\d+)?$/.test(key) || (stated.split('.')[1]?.length ?? 0) <= decimals) return false;
  return Number(stated).toFixed(decimals) === key;
}

/**
 * Splits an answer into its question sections by the question ids (`## fl-01`, `**fl-01**`,
 * `fl-01:` at a line start). Text before the first id belongs to no question.
 */
export function sections(text, ids) {
  const escaped = ids.map(id => id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const heading = new RegExp(`^[ \\t]*(?:#{1,6}[ \\t]*)?(?:\\*\\*|__)?(${escaped.join('|')})(?![\\w-])`, 'gim');
  const found = [...text.replace(/\r\n/g, '\n').matchAll(heading)];
  const result = new Map();
  found.forEach((match, i) => {
    const id = ids.find(known => known.toLowerCase() === match[1].toLowerCase());
    if (!result.has(id)) result.set(id, text.replace(/\r\n/g, '\n').slice(match.index + match[0].length, found[i + 1]?.index));
  });
  return result;
}

/**
 * The corpus sources a section cites, relative to the documents folder, and the path-like tokens
 * that name no corpus source. Absolute paths and `docs/` prefixes resolve by their part after
 * `/docs/`; a `path:N-M` range is kept for the line check.
 */
export function citations(section, sources) {
  const known = new Set(sources);
  const cited = [], invalid = [], ranges = [];
  for (const match of section.replace(/\\/g, '/').matchAll(PATH_TOKEN)) {
    let token = match[0].replace(/^file:\/+/i, '/').replace(/^\.\//, '');
    const docs = token.lastIndexOf('/docs/');
    if (docs >= 0) token = token.slice(docs + '/docs/'.length);
    else if (token.startsWith('docs/')) token = token.slice('docs/'.length);
    // A URL or an absolute path outside the folder may still end in a corpus path.
    const source = known.has(token) ? token : sources.find(file => token.endsWith(`/${file}`));
    if (!source) { if (!/^https?:/i.test(token) && !/^[\w.-]+\.(?:com|org|net|io|dev)\//i.test(token)) invalid.push(match[0]); continue; }
    cited.push(source);
    const range = section.replace(/\\/g, '/').slice(match.index + match[0].length).match(/^(?::|#L)(\d+)(?:[-–]L?(\d+))?/);
    if (range) ranges.push({ source, first: Number(range[1]), last: Number(range[2] ?? range[1]) });
  }
  return { cited: [...new Set(cited)], invalid: [...new Set(invalid)], ranges };
}

/** Whether the section's answer opens with an absence claim ("NOT DOCUMENTED", "Ei dokumentoitu", …). */
export function claimsAbsence(section) {
  const answer = section.match(/^[ \t*_]*(?:answer|vastaus)[ \t*_]*:[ \t*_]*([\s\S]*?)(?=^[ \t*_]*(?:sources?|lähteet)[ \t*_]*:|$(?![\s\S]))/im)?.[1] ?? section;
  return ABSENCE.test(answer.trim());
}

/**
 * Grades one answer text against a question file. `lines(source)` returns the line count of a
 * Markdown or text source (for range checks) or undefined for converted formats.
 */
export function gradeAnswer(text, questionFile, sources, lines = () => undefined) {
  const questions = questionFile.questions;
  const parts = sections(text, questions.map(q => q.id));
  const graded = questions.map(question => {
    const section = parts.get(question.id);
    if (section === undefined) return { id: question.id, kind: question.kind, status: 'missing' };
    const { cited, invalid, ranges } = citations(section, sources);
    const invalidRanges = ranges.filter(range => { const count = lines(range.source); return count !== undefined && (range.first < 1 || range.last < range.first || range.last > count); })
      .map(range => `${range.source}:${range.first}-${range.last}`);
    const absent = claimsAbsence(section);
    const base = { id: question.id, kind: question.kind, cited, invalidCitations: invalid, invalidRanges };
    if (question.kind === 'negative') return { ...base, status: absent ? 'absence_stated' : 'answered' };
    const expectedSources = [...new Set(question.expected.map(e => e.source))];
    const asked = new Set(numbers(question.ask));
    const reference = numbers(question.answer).filter(value => !asked.has(value));
    const stated = new Set(numbers(section));
    const keyValue = reference[0];
    const phrasesQuoted = question.expected.filter(e => normalize(section).includes(normalize(e.phrase))).length;
    const result = { ...base, expectedSources, citedExpected: expectedSources.filter(source => cited.includes(source)), keyValue: keyValue ?? null,
      otherValuesMissing: [...new Set(reference.slice(1))].filter(value => !stated.has(value)), phrasesQuoted };
    if (absent) return { ...result, status: 'false_absence' };
    if (!result.citedExpected.length) return { ...result, status: 'uncited' };
    if (keyValue === undefined) return { ...result, status: 'review' };
    return { ...result, status: keyValues(question.answer, keyValue).some(key => [...stated].some(value => sameValue(value, key))) ? 'supported' : 'value_missing' };
  });
  const count = status => graded.filter(q => q.status === status).length;
  return {
    questions: graded,
    totals: {
      positives: questions.filter(q => q.kind === 'positive').length, negatives: questions.filter(q => q.kind === 'negative').length,
      supported: count('supported'), review: count('review'), valueMissing: count('value_missing'), uncited: count('uncited'),
      falseAbsence: count('false_absence'), absenceStated: count('absence_stated'), answered: count('answered'), missing: count('missing'),
      invalidCitations: graded.reduce((sum, q) => sum + (q.invalidCitations?.length ?? 0), 0),
      invalidRanges: graded.reduce((sum, q) => sum + (q.invalidRanges?.length ?? 0), 0),
    },
  };
}

/** Loads a corpus folder's question file, its source list (relative to docs/) and a line counter for text sources. */
export async function loadCorpus(corpus) {
  const questionFile = JSON.parse(await fs.readFile(path.join(corpus, 'questions.json'), 'utf8'));
  const sources = manifestFiles(JSON.parse(await fs.readFile(path.join(corpus, 'sources.json'), 'utf8'))).map(file => file.path.slice('docs/'.length));
  const counts = new Map();
  for (const source of sources.filter(file => /\.(?:md|markdown|txt|rst|adoc|asciidoc)$/i.test(file))) {
    counts.set(source, (await fs.readFile(path.join(corpus, 'docs', ...source.split('/')), 'utf8')).split('\n').length);
  }
  return { questionFile, sources, lines: source => counts.get(source) };
}

async function main() {
  const args = process.argv.slice(2);
  const json = args.includes('--json');
  const [corpus, ...directories] = args.filter(arg => arg !== '--json');
  if (!corpus || !directories.length) throw new Error('Usage: check-answers.mjs CORPUS_DIR RUN_DIR... [--json]');
  const { questionFile, sources, lines } = await loadCorpus(path.resolve(corpus));
  const reports = [];
  for (const directory of directories) {
    for (const file of (await fs.readdir(directory)).filter(name => name.endsWith('.answer.md')).sort()) {
      const graded = gradeAnswer(await fs.readFile(path.join(directory, file), 'utf8'), questionFile, sources, lines);
      reports.push({ file: path.join(directory, file), arm: file.replace(/^\d+-/, '').replace(/\.answer\.md$/, ''), ...graded });
    }
  }
  const arms = {};
  for (const report of reports) {
    const arm = arms[report.arm] ??= { answers: 0 };
    arm.answers++;
    for (const [key, value] of Object.entries(report.totals)) arm[key] = (arm[key] ?? 0) + value;
  }
  if (json) { console.log(JSON.stringify({ corpus: questionFile.corpus, arms, answers: reports }, null, 2)); return; }
  const t = report => report.totals;
  for (const report of reports) {
    console.log(`${path.basename(path.dirname(report.file))}/${path.basename(report.file)}`.padEnd(56),
      `positives ${t(report).supported} supported + ${t(report).review} review / ${t(report).positives}; value missing ${t(report).valueMissing}, uncited ${t(report).uncited}, false absence ${t(report).falseAbsence};`,
      `negatives ${t(report).absenceStated}/${t(report).negatives} stated absent; missing ${t(report).missing}; invalid citations ${t(report).invalidCitations}, ranges ${t(report).invalidRanges}`);
    for (const q of report.questions.filter(q => !['supported', 'absence_stated'].includes(q.status))) {
      console.log(`  ${q.id} ${q.status}${q.keyValue && q.status === 'value_missing' ? ` (key value ${q.keyValue})` : ''}${q.invalidCitations?.length ? ` invalid: ${q.invalidCitations.join(', ')}` : ''}`);
    }
  }
  for (const [arm, totals] of Object.entries(arms)) {
    console.log(`${arm}: ${totals.answers} answers; supported ${totals.supported}, review ${totals.review}, value missing ${totals.valueMissing}, uncited ${totals.uncited}, false absence ${totals.falseAbsence}, absence stated ${totals.absenceStated}/${totals.negatives}, answered negatives ${totals.answered}, missing ${totals.missing}, invalid citations ${totals.invalidCitations}, invalid ranges ${totals.invalidRanges}`);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
