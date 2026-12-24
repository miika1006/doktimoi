/**
 * Scores the texts of read-pages.mjs against what the pages say.
 *
 *   node benchmarks/ocr/score-pages.mjs <scans of make-pages.mjs>/office <result folder>...   words, and words with a digit
 *   node benchmarks/ocr/score-pages.mjs <layouts of make-pages.mjs> <result folder>...        order of lines, whole rows
 *   node benchmarks/ocr/score-pages.mjs benchmarks/ocr/2026-12-24/known.json <result folder>...   listed strings and rows
 *   node benchmarks/ocr/score-pages.mjs <signs of make-pages.mjs>/lines.json <result folder>...
 *
 * DETAIL=1 adds the score of each page.
 */
import fs from 'node:fs';
import path from 'node:path';

const [made, ...results] = process.argv.slice(2);
if (!results.length) throw new Error('Usage: node score-pages.mjs <pages or list> <result folder>...');
const read = file => fs.readFileSync(file, 'utf8');
const textOf = (folder, id) => read(path.join(folder, `${id}.txt`));
const share = (part, whole) => `${(100 * part / whole).toFixed(2)} %`;

/** Quotes, dashes and raised numbers in their plain forms. */
const simple = text => text.normalize('NFKC').replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/[\u2010-\u2015]/g, '-');

/** Words found, each as often as it is printed; wherever on the page. */
function scoreWords(folder, truth) {
  const words = text => simple(text)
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
 * label and exact value share a line. Tables: rows whose number, limit, owner and first words share a line. Random
 * tables: rows with every value on one line, and those where each value is also a cell of its own in its own column.
 */
function scoreOrder(folder, truth) {
  const words = text => text.match(/[\p{L}\p{N}§€%]+/gu) ?? [];
  const tidy = text => text.replace(/[\u2010-\u2015]/g, '-').replace(/m²/g, 'm2').replace(/\s+/g, ' ').trim();
  const plain = text => tidy(text.replaceAll('|', ' '));
  const alike = (a, b) => {
    const left = [...b];
    const same = a.filter(word => { const at = left.indexOf(word); if (at >= 0) left.splice(at, 1); return at >= 0; }).length;
    return same / Math.max(a.length, b.length, 1);
  };
  const groups = {}, detail = [];
  for (const [id, rows] of Object.entries(truth)) {
    const group = id.split('-')[0], lines = textOf(folder, id).split('\n').map(plain).filter(Boolean);
    let good;
    const count = (name, results) => {
      const sum = groups[name] ??= { good: 0, all: 0 }, right = results.filter(Boolean).length;
      sum.good += right;
      sum.all += results.length;
      detail.push(`${id} ${name} ${right}/${results.length}`);
    };
    if (group === 'form') good = rows.map(row => lines.some(line => line.includes(plain(row))));
    else if (group === 'table') {
      good = rows.map(([number, text, limit, owner]) => lines.some(line => line.startsWith(number) && line.includes(limit) && line.includes(owner)
        && words(text).slice(0, 3).every(word => words(line).includes(word))));
    } else if (group === 'cells') {
      const cells = new Set(textOf(folder, id).split('\n').map(tidy));
      count('whole rows', rows.map(row => lines.includes(plain(row.join(' ')))));
      // Empty cells at the end show nowhere. Without them a row can have two cells, which stand side by side.
      good = rows.map(row => {
        const filled = row.slice(0, row.findLastIndex(Boolean) + 1);
        return cells.has(tidy(filled.join(' | '))) || filled.length === 2 && cells.has(tidy(filled.join(' ')));
      });
    } else {
      const read = lines.map(words);
      // Every place of the most similar line: a page can print the same line twice.
      const places = rows.map(row => {
        const scores = read.map(line => alike(words(row), line)), best = Math.max(...scores);
        return new Set(best > 0.6 ? scores.keys().filter(at => scores[at] === best) : []);
      });
      good = places.slice(1).map((next, k) => places[k].values().some(at => next.has(at + 1)));
    }
    count(group, good);
  }
  return [Object.entries(groups).map(([group, { good, all }]) => `${group} ${share(good, all)}`).join('   '), detail];
}

/** Exact strings, and rows whose parts share a line. */
function scoreKnown(folder, truth) {
  const plain = text => simple(text).replace(/[|\s]+/g, ' ').trim();
  const sum = { strings: 0, stringsFound: 0, rows: 0, rowsFound: 0 }, detail = [];
  for (const [id, { strings = [], rows = [] }] of Object.entries(truth)) {
    const text = textOf(folder, id), lines = text.split('\n').map(plain);
    const noString = strings.filter(string => !plain(text).includes(plain(string)));
    const noRow = rows.filter(row => !lines.some(line => row.every(part => line.includes(part))));
    sum.strings += strings.length;
    sum.stringsFound += strings.length - noString.length;
    sum.rows += rows.length;
    sum.rowsFound += rows.length - noRow.length;
    detail.push(`${id} strings ${strings.length - noString.length}/${strings.length}, rows ${rows.length - noRow.length}/${rows.length}${[...noString, ...noRow.map(row => row.join(' '))].map(missing => `; no "${missing}"`).join('')}`);
  }
  return [`strings ${sum.stringsFound}/${sum.strings}   rows ${sum.rowsFound}/${sum.rows}`, detail];
}

const layouts = path.join(made, 'truth.json');
const [scorer, truth] = made.endsWith('.json') ? [scoreKnown, JSON.parse(read(made))]
  : fs.existsSync(layouts) ? [scoreOrder, JSON.parse(read(layouts))]
    : [scoreWords, Object.fromEntries(fs.readdirSync(path.join(made, 'truth')).sort().map(name => [path.basename(name, '.txt'), read(path.join(made, 'truth', name))]))];
for (const folder of results) {
  const [summary, detail] = scorer(folder, truth);
  console.log(`${path.basename(folder)}: ${summary}`);
  if (process.env.DETAIL) console.log(detail.map(line => `  ${line}`).join('\n'));
}
