/**
 * Scores the texts of read-pages.mjs against the known text of pages from make-pages.mjs.
 *
 *   node benchmarks/ocr/score-pages.mjs <output of make-pages>/office <result folder>...   words, and words with a digit
 *   node benchmarks/ocr/score-pages.mjs <output of make-pages, layouts> <result folder>...   order of lines and whole rows
 *
 * DETAIL=1 adds the score of each page.
 */
import fs from 'node:fs';
import path from 'node:path';

const [made, ...results] = process.argv.slice(2);
if (!results.length) throw new Error('Usage: node score-pages.mjs <pages> <result folder>...');
const textOf = (folder, id) => fs.readFileSync(path.join(folder, `${id}.txt`), 'utf8');
const share = (part, whole) => `${(100 * part / whole).toFixed(2)} %`;

/** Words found, each as often as it is printed; wherever on the page. Quotes and dashes count as their plain forms. */
function scoreWords(folder, truth) {
  const words = text => text.normalize('NFKC').replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/[\u2010-\u2015]/g, '-')
    .match(/[\p{L}\p{N}](?:[\p{L}\p{N}.,:/'@%-]*[\p{L}\p{N}%])?/gu) ?? [];
  const sum = { words: 0, found: 0, numbers: 0, numbersFound: 0, wrong: 0 }, detail = [];
  for (const [id, text] of Object.entries(truth)) {
    const left = new Map(), before = { ...sum };
    for (const word of words(textOf(folder, id))) left.set(word, (left.get(word) ?? 0) + 1);
    for (const word of words(text)) {
      const found = left.get(word) > 0, number = /\d/.test(word);
      if (found) left.set(word, left.get(word) - 1);
      sum.words++;
      sum.found += found;
      sum.numbers += number;
      sum.numbersFound += number && found;
    }
    for (const count of left.values()) sum.wrong += count;
    detail.push(`${id} ${sum.found - before.found}/${sum.words - before.words}, digits ${sum.numbersFound - before.numbersFound}/${sum.numbers - before.numbers}`);
  }
  return [`words ${share(sum.found, sum.words)} of ${sum.words}   with a digit ${share(sum.numbersFound, sum.numbers)} of ${sum.numbers}   words not on the page ${sum.wrong}`, detail];
}

/**
 * Running text: the share of neighbouring printed lines that follow each other in the result. Forms: rows whose
 * label and exact value share a line. Tables: rows whose number, limit, owner and first words share a line.
 */
function scoreOrder(folder, truth) {
  const words = text => text.replace(/ \| /g, ' ').match(/[\p{L}\p{N}§€%]+/gu) ?? [];
  const plain = text => text.replace(/[\u2010-\u2015]/g, '-').replace(/m²/g, 'm2').replace(/ \| /g, ' ').replace(/\s+/g, ' ').trim();
  const alike = (a, b) => {
    const left = [...b];
    const same = a.filter(word => { const at = left.indexOf(word); if (at >= 0) left.splice(at, 1); return at >= 0; }).length;
    return same / Math.max(a.length, b.length, 1);
  };
  const groups = {}, detail = [];
  for (const [id, rows] of Object.entries(truth)) {
    const group = id.split('-')[0], lines = textOf(folder, id).split('\n').map(plain).filter(Boolean);
    let good;
    if (group === 'form') good = rows.map(row => lines.some(line => line.includes(plain(row))));
    else if (group === 'table') {
      good = rows.map(([number, text, limit, owner]) => lines.some(line => line.startsWith(number) && line.includes(limit) && line.includes(owner)
        && words(text).slice(0, 3).every(word => words(line).includes(word))));
    } else {
      const read = lines.map(words);
      const places = rows.map(row => {
        const scores = read.map(line => alike(words(row), line)), best = Math.max(0.6, ...scores);
        return best > 0.6 ? scores.indexOf(best) : undefined;
      });
      good = places.slice(1).map((place, k) => place !== undefined && place === places[k] + 1);
    }
    const sum = groups[group] ??= { good: 0, all: 0 }, count = good.filter(Boolean).length;
    sum.good += count;
    sum.all += good.length;
    detail.push(`${id} ${count}/${good.length}`);
  }
  return [Object.entries(groups).map(([group, { good, all }]) => `${group} ${share(good, all)}`).join('   '), detail];
}

const layouts = path.join(made, 'truth.json');
const truth = fs.existsSync(layouts) ? JSON.parse(fs.readFileSync(layouts, 'utf8'))
  : Object.fromEntries(fs.readdirSync(path.join(made, 'truth')).sort().map(name => [path.basename(name, '.txt'), fs.readFileSync(path.join(made, 'truth', name), 'utf8')]));
for (const folder of results) {
  const [summary, detail] = (fs.existsSync(layouts) ? scoreOrder : scoreWords)(folder, truth);
  console.log(`${path.basename(folder)}: ${summary}`);
  if (process.env.DETAIL) console.log(detail.map(line => `  ${line}`).join('\n'));
}
