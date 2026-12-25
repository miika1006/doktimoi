#!/usr/bin/env node
// Blind reading and the decision of this comparison (rules: README.md beside this file).
//   node judge.mjs evidence       evidence.json for every finished run: what this script needs of a recording. The recordings themselves
//                                 hold long excerpts of documents without a licence, so they are not committed
//   node judge.mjs sheet          every answer, without its version, in review/sheet-FOLDER.md; verdicts and the closed key beside them
//   node judge.mjs result         counts the verdicts and applies the rules
// Another folder of runs with the same names (FOLDER-VERSION-ROUND) can be given as last argument.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { gradeAnswer, loadCorpus, sections } from '../../corpora/check-answers.mjs';
import { scrub } from '../../prereg-blind.mjs';
import { percentile, random } from '../../prereg-analyze.mjs';

const here = path.dirname(fileURLToPath(import.meta.url)), corpora = path.resolve(here, '../../corpora');
const MARGIN = 0.015, SEED = 20261231, RESAMPLES = 10000;
const mean = list => list.reduce((sum, value) => sum + value, 0) / list.length;
// The search may print a quote without the marks of bold text and escapes.
const flat = text => String(text).toLowerCase().replace(/[*\\]/g, '').replace(/\s+/g, ' ');

/** What each tool call of a run printed, joined. */
function printed(file) {
  const out = [];
  for (const line of fs.readFileSync(file, 'utf8').split('\n').filter(Boolean)) {
    const { type, message } = JSON.parse(line);
    if (type === 'user') for (const part of [message?.content ?? []].flat()) if (part.type === 'tool_result') out.push([part.content].flat().map(item => item?.text ?? item).join('\n'));
  }
  return out;
}

/** What the rules need of a recording: calls that printed added passages, and the needed places never printed, by question. */
function evidence(folder, stem, questions) {
  if (!fs.existsSync(`${stem}.events.jsonl`)) return JSON.parse(fs.readFileSync(path.join(folder, 'evidence.json'), 'utf8'));
  const outputs = printed(`${stem}.events.jsonl`), seen = flat(outputs.join('\n'));
  return { finished: true, added: outputs.filter(output => output.includes('Not shown to you before: ')).length,
    unseen: Object.fromEntries(questions.map(({ id, expected }) => [id, expected.filter(({ phrase }) => !seen.includes(flat(phrase))).map(({ phrase }) => phrase)])) };
}

/** Every recorded run with its answers: [{ folder, version, round, run, added, answers: [{ question, section, status, unseen }] }] */
async function load(root) {
  const runs = [];
  for (const name of fs.readdirSync(root).sort()) {
    const [, folder, version, round] = name.match(/^(.+)-(algorithm|development|files)-(\d+)$/) ?? [];
    if (!folder || !fs.existsSync(path.join(root, name, 'summary.json'))) continue;
    const { runs: [run] } = JSON.parse(fs.readFileSync(path.join(root, name, 'summary.json'), 'utf8'));
    const { questionFile, sources, lines } = await loadCorpus(path.join(corpora, folder)), stem = path.join(root, name, `${run.pair}-${run.mode}`);
    const text = fs.readFileSync(`${stem}.answer.md`, 'utf8'), { added, unseen } = evidence(path.join(root, name), stem, questionFile.questions);
    const parts = sections(text, questionFile.questions.map(({ id }) => id)), grades = new Map(gradeAnswer(text, questionFile, sources, lines).questions.map(({ id, status }) => [id, status]));
    runs.push({ name, folder, version, round, run, added,
      answers: questionFile.questions.map(question => ({ question, section: parts.get(question.id) ?? '', status: grades.get(question.id), unseen: unseen[question.id].length })) });
  }
  return runs;
}

async function keep(root) {
  for (const { name, folder, run } of await load(root)) {
    const { questionFile } = await loadCorpus(path.join(corpora, folder)), own = path.join(root, name);
    fs.writeFileSync(path.join(own, 'evidence.json'), `${JSON.stringify(evidence(own, path.join(own, `${run.pair}-${run.mode}`), questionFile.questions), null, 1)}\n`);
    console.log(name);
  }
}

async function sheet(root) {
  const review = path.join(root, 'review');
  fs.mkdirSync(review); // Never a second key for verdicts already given.
  const key = {}, verdicts = {}, items = Map.groupBy((await load(root)).flatMap(({ name, folder, answers }) => answers.map(answer => ({ ...answer, name, folder }))), ({ folder }) => folder);
  for (const [folder, list] of items) {
    const out = [`# Blind review: ${folder}`, ''];
    for (const [id, group] of Map.groupBy(list, ({ question }) => question.id)) {
      const { question } = group[0];
      out.push(`## ${id}`, '', `**Question:** ${question.ask}`, '', `**Reference${question.kind === 'negative' ? ' (not in the documents)' : ''}:** ${question.answer}`, '');
      for (const [code, item] of group.map(item => [`D-${crypto.randomBytes(3).toString('hex')}`, item]).sort(([a], [b]) => a.localeCompare(b))) {
        key[code] = `${item.name}|${id}`; verdicts[code] = null;
        out.push(`### ${code}`, '', ...scrub(item.section).split('\n').map(line => `> ${line}`), '');
      }
    }
    fs.writeFileSync(path.join(review, `sheet-${folder}.md`), `${out.join('\n')}\n`);
  }
  fs.writeFileSync(path.join(review, 'verdicts.json'), `${JSON.stringify(verdicts, null, 1)}\n`);
  fs.writeFileSync(path.join(review, 'key.json'), `${JSON.stringify(key, null, 1)}\n`);
  console.log(`${Object.keys(key).length} answers to read in ${review}; key.json stays closed until every verdict is written`);
}

/** Upper end of the one-sided 95% interval of the mean difference, questions drawn again within their folder. */
export function upperLimit(differences, next = random(SEED)) {
  const groups = [...Map.groupBy(differences, ({ folder }) => folder).values()], draws = [];
  for (let i = 0; i < RESAMPLES; i++) draws.push(mean(groups.flatMap(group => group.map(() => group[Math.floor(next() * group.length)].value))));
  return percentile(draws.sort((a, b) => a - b), 0.95);
}

/** One-sided sign-flip test: how often chance alone makes the mean at least this far below zero. */
export function signFlip(values, next = random(SEED)) {
  const real = mean(values);
  let as = 0;
  for (let i = 0; i < RESAMPLES; i++) if (mean(values.map(value => next() < 0.5 ? value : -value)) <= real + 1e-12) as++;
  return (as + 1) / (RESAMPLES + 1);
}

async function result(root) {
  const review = name => JSON.parse(fs.readFileSync(path.join(root, 'review', `${name}.json`), 'utf8')), verdicts = review('verdicts');
  const byKey = new Map(Object.entries(review('key')).map(([code, item]) => [item, verdicts[code]])), runs = await load(root);
  for (const run of runs) for (const answer of run.answers) {
    const verdict = byKey.get(`${run.name}|${answer.question.id}`);
    if (!['correct', 'wrong'].includes(verdict)) throw new Error(`No verdict for ${run.name} ${answer.question.id}`);
    answer.wrong = +(verdict === 'wrong');
  }
  const of = (version, folder) => runs.filter(run => run.version === version && (!folder || run.folder === folder)), folders = [...new Set(runs.map(({ folder }) => folder))];
  const wrong = list => list.flatMap(({ answers }) => answers).reduce((sum, answer) => sum + answer.wrong, 0), tokens = list => list.map(({ run }) => run.totalTokens);
  for (const folder of folders) for (const version of ['algorithm', 'development', 'files']) {
    const list = of(version, folder);
    if (list.length) console.log([folder, version, `wrong ${wrong(list)}/${list.length * list[0].answers.length}`, `tokens ${tokens(list).join(' ')}`, `$${mean(list.map(({ run }) => run.usage.cost_usd)).toFixed(3)} a run`,
      ...(version === 'files' ? [] : [`places never on screen ${list.flatMap(({ answers }) => answers).reduce((sum, { unseen }) => sum + unseen, 0)}`]), `audits passed ${list.filter(({ run }) => run.audit.passed).length}/${list.length}`].join('\t'));
  }
  const perQuestion = pick => folders.flatMap(folder => of('algorithm', folder)[0].answers.map(({ question: { id } }) => {
    const value = version => mean(of(version, folder).map(({ answers }) => answers.find(({ question }) => question.id === id)[pick]));
    return { folder, id, value: value('algorithm') - value('development') };
  }));
  const misses = perQuestion('wrong'), places = perQuestion('unseen'), limit = upperLimit(misses), worse = folders.filter(folder => wrong(of('algorithm', folder)) - wrong(of('development', folder)) >= 3);
  const a = of('algorithm'), d = of('development'), ratio = mean(folders.map(folder => mean(tokens(of('algorithm', folder))) / mean(tokens(of('development', folder)))));
  const above = folders.flatMap(folder => of('algorithm', folder).filter(({ run }) => of('files', folder).some(files => run.totalTokens >= files.run.totalTokens)).map(({ name }) => name));
  const say = (rule, holds, text) => console.log(`${rule} ${holds ? 'HOLDS' : 'FAILS'}: ${text}`);
  console.log('');
  say('1 tested', a.filter(({ added }) => added).length >= a.length * 5 / 6, `${a.filter(({ added }) => added).length} of ${a.length} runs printed added passages`);
  say('2 not worse', limit < MARGIN && !worse.length, `wrong ${wrong(a)} against ${wrong(d)}; difference ${(100 * mean(misses.map(({ value }) => value))).toFixed(2)} points, upper 95% limit ${(100 * limit).toFixed(2)} (below ${100 * MARGIN}); folders with 3 or more extra wrong: ${worse.join(', ') || 'none'}`);
  say('3 sees more', mean(places.map(({ value }) => value)) < 0 && signFlip(places.map(({ value }) => value)) <= 0.05, `places never on screen a run ${mean(a.map(({ answers }) => answers.reduce((s, { unseen }) => s + unseen, 0))).toFixed(2)} against ${mean(d.map(({ answers }) => answers.reduce((s, { unseen }) => s + unseen, 0))).toFixed(2)}, p ${signFlip(places.map(({ value }) => value)).toFixed(3)}`);
  say('4 tokens', !above.length && (ratio <= 1.05 || wrong(a) < wrong(d)), `${ratio.toFixed(2)} times the development version; runs not below ordinary files: ${above.join(', ') || 'none'}`);
  console.log('\nquestions with a wrong answer');
  for (const { folder, id } of misses) {
    const counts = ['algorithm', 'development', 'files'].map(version => `${version} ${of(version, folder).reduce((sum, { answers }) => sum + answers.find(({ question }) => question.id === id).wrong, 0)}`);
    if (counts.some(count => !count.endsWith(' 0'))) console.log(id, counts.join(', '));
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [command, root = here] = process.argv.slice(2);
  if (command === 'evidence') await keep(path.resolve(root));
  else if (command === 'sheet') await sheet(path.resolve(root));
  else if (command === 'result') await result(path.resolve(root));
  else throw new Error('Usage: judge.mjs evidence|sheet|result [FOLDER]');
}
