#!/usr/bin/env node
// Reviews which Finnish -si nouns (Kotus inflection type 27: vuosi, vuoden) the stemmer joins.
// For each type 27 word it shows whether the ordinary fold already gives the nominative and the
// -de- stem one key, and which other Kotus headwords a -de-/-te- stem rule for it would also catch.
// The decisions below are the hand review; --check fails when stem.mjs's SI_NOUN_STEMS differs
// from the included words or a word needing the rule has no decision.
//   node data/kotus/si-nouns.mjs [--check] [word-list]
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { SI_NOUN_STEMS, fold, stemWord } from '../../plugin/skills/doktimoi/scripts/stem.mjs';

// prefix (the noun without -si) → why it is in or out. 'include' means SI_NOUN_STEMS has it.
export const DECISIONS = {
  hii: 'include', // hiisi: only hiiteen, an inflected form of hiisi itself
  kä: 'include', // käsi: kätellä, etukäteen and jälkikäteen are derived from käsi
  marraske: 'include', // marraskesi: no other headword
  orvaske: 'include', // orvaskesi: no other headword
  paa: 'include', // paasi: no other headword
  rei: 'include', // reisi: only puolireisi forms; reitti keeps its own key
  ve: 'include', // vesi: also vedellä (to drag) and kovete, both rare
  vuo: 'include', // vuosi: vuode (bed) joins too, accepted for the frequent vuoden
  hei: 'exclude: heite and heitellä (throw) would join heisi',
  lie: 'exclude: liete (sludge) would join liesi',
  me: 'exclude: ihmetellä and ihmeteko would join mesi',
  nii: 'exclude: niiden, the genitive of the pronoun ne, would join niisi',
  to: 'exclude: todeta, todella and totella would join tosi',
  uu: 'exclude: 33 headwords such as puute and uute would join uusi',
  vii: 'exclude: viite (reference) would join viisi',
};

/** One row per type 27 word of a Kotus word list's text. */
export function review(text) {
  const rows = text.split('\n').slice(1).map(line => line.split('\t')).filter(row => row[0]);
  const words = rows.map(row => row[0].toLowerCase());
  const key = word => fold(stemWord(word, 'fi'));
  return rows.filter(row => /^27(\*|$)/u.test(row[3] ?? '')).map(([word]) => {
    const prefix = word.slice(0, -2);
    const rule = new RegExp(`${prefix}[dt]e+$`, 'u');
    return {
      word,
      prefix,
      needed: key(word) !== key(`${prefix}den`),
      hits: words.filter(other => !other.endsWith(word) && rule.test(stemWord(other, 'fi'))),
      decision: DECISIONS[prefix],
    };
  });
}

/** Problems --check reports: words needing the rule without a decision, or a stale SI_NOUN_STEMS. */
export function problems(rows) {
  const found = rows.filter(row => row.needed && !row.decision).map(row => `${row.word}: no decision`);
  const included = rows.filter(row => row.needed && row.decision === 'include').map(row => row.prefix).sort();
  if (included.join() !== [...SI_NOUN_STEMS].sort().join()) found.push(`SI_NOUN_STEMS should be ${included.join(', ')}`);
  return found;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const file = args.find(arg => arg !== '--check') ?? fileURLToPath(new URL('nykysuomensanalista2024.txt', import.meta.url));
  const rows = review(readFileSync(file, 'utf8'));
  for (const { word, needed, hits, decision } of rows) {
    console.log(`${word}\t${needed ? 'needs rule' : 'fold joins'}\t${decision ?? '-'}\t${hits.length} ${hits.slice(0, 6).join(' ')}`);
  }
  if (args.includes('--check')) {
    const found = problems(rows);
    for (const problem of found) console.error(problem);
    process.exitCode = found.length ? 1 : 0;
  }
}
