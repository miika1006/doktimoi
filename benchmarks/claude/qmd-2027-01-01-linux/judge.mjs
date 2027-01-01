#!/usr/bin/env node
// Blind reading and the figures of this comparison (rules: README.md beside this file).
//   node judge.mjs sheet             every answer the checker does not confirm, without its tool, in review/sheet.md; verdicts and the closed key beside it
//   node judge.mjs sheet semantic    the same for the second series in review-semantic/, with Doktimoi's answers read again so that the tool stays hidden
//   node judge.mjs result            tokens, cost and accuracy of both tools on each task
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { gradeAnswer, loadCorpus, sections } from '../../corpora/check-answers.mjs';
import { scrub } from '../../prereg-blind.mjs';
import { SEMANTIC, TASKS, TOOLS as FIRST } from './run.mjs';

const TOOLS = [...FIRST, SEMANTIC];
const here = path.dirname(fileURLToPath(import.meta.url)), corpora = path.resolve(here, '../../corpora'), REVIEWS = ['review', 'review-semantic'].map(name => path.join(here, name));
const sum = list => list.reduce((a, b) => a + b, 0), mean = list => sum(list) / list.length, median = list => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];
const json = file => JSON.parse(fs.readFileSync(file, 'utf8'));

/** Every recorded run: [{ name, task, tool, run, answers: [{ question, text, status }] }]; the Kubernetes review has no questions. */
async function load() {
  const runs = [];
  for (const name of fs.readdirSync(here).sort()) {
    const [, task, tool] = name.match(/^(.+?)-(doktimoi|qmd|qmd-semantic)-\d+$/) ?? [];
    if (!task || !fs.existsSync(path.join(here, name, 'summary.json'))) continue;
    const [run] = json(path.join(here, name, 'summary.json')).runs, text = fs.readFileSync(path.join(here, name, `1-${run.mode}.answer.md`), 'utf8');
    if (task === 'kubernetes') { runs.push({ name, task, tool, run, answers: [] }); continue; }
    const { questionFile, sources, lines } = await loadCorpus(path.join(corpora, task)), parts = sections(text, questionFile.questions.map(({ id }) => id));
    const grades = new Map(gradeAnswer(text, questionFile, sources, lines).questions.map(({ id, status }) => [id, status]));
    runs.push({ name, task, tool, run, answers: questionFile.questions.map(question => ({ question, text: parts.get(question.id) ?? '', status: grades.get(question.id) })) });
  }
  return runs;
}
const confirmed = ({ status }) => ['supported', 'absence_stated'].includes(status);

async function sheet(semantic) {
  const review = REVIEWS[semantic ? 1 : 0], shown = semantic ? [FIRST[0], SEMANTIC] : FIRST;
  fs.mkdirSync(review); // Never a second key for verdicts already given.
  const key = {}, verdicts = {}, out = ['# Blind review', ''];
  const items = (await load()).filter(({ tool }) => shown.includes(tool)).flatMap(({ name, answers }) => answers.filter(answer => !confirmed(answer)).map(answer => ({ ...answer, name })));
  for (const [id, group] of Map.groupBy(items, ({ question }) => question.id)) {
    const { question } = group[0];
    out.push(`## ${id}`, '', `**Question:** ${question.ask}`, '', `**Reference${question.kind === 'negative' ? ' (not in the documents)' : ''}:** ${question.answer}`, '');
    for (const [code, item] of group.map(item => [`Q-${crypto.randomBytes(3).toString('hex')}`, item]).sort(([a], [b]) => a.localeCompare(b))) {
      key[code] = `${item.name}|${id}`; verdicts[code] = null;
      out.push(`### ${code} (${item.status})`, '', ...scrub(item.text).split('\n').map(line => `> ${line}`), '');
    }
  }
  fs.writeFileSync(path.join(review, 'sheet.md'), `${out.join('\n')}\n`);
  fs.writeFileSync(path.join(review, 'verdicts.json'), `${JSON.stringify(verdicts, null, 1)}\n`);
  fs.writeFileSync(path.join(review, 'key.json'), `${JSON.stringify(key, null, 1)}\n`);
  console.log(`${Object.keys(key).length} answers to read`);
}

async function result() {
  const runs = await load(), wrong = [], byItem = new Map();
  for (const review of REVIEWS.filter(folder => fs.existsSync(folder))) {
    const verdicts = json(path.join(review, 'verdicts.json'));
    for (const [code, item] of Object.entries(json(path.join(review, 'key.json')))) {
      // The first verdict stands. A second reading of the same answer shows how steady the judging is.
      if (!byItem.has(item)) byItem.set(item, verdicts[code]);
      else if (byItem.get(item) !== verdicts[code]) console.log(`read differently the second time: ${item} ${byItem.get(item)} -> ${verdicts[code]}`);
    }
  }
  for (const { name, task, tool, answers } of runs) for (const answer of answers) {
    const verdict = confirmed(answer) ? 'correct' : byItem.get(`${name}|${answer.question.id}`);
    if (!['correct', 'wrong'].includes(verdict)) { answer.open = true; continue; }
    if (verdict === 'wrong') { answer.wrong = true; wrong.push({ id: answer.question.id, task, tool }); }
  }
  console.log(['task', 'tool', 'runs', 'mean tokens', 'median', 'uncached', 'cost $', 'rounds', 'calls', 'right', 'not judged', 'audits passed', 'tokens of each run'].join('\t'));
  for (const task of TASKS) for (const tool of TOOLS) {
    const list = runs.filter(run => run.task === task && run.tool === tool), tokens = list.map(({ run }) => run.totalTokens), answers = list.flatMap(run => run.answers);
    if (!list.length) continue;
    console.log([task, tool, list.length, Math.round(mean(tokens)), median(tokens), Math.round(mean(list.map(({ run }) => run.uncachedInputTokens))), mean(list.map(({ run }) => run.usage.cost_usd)).toFixed(3),
      mean(list.map(({ run }) => run.modelRounds)).toFixed(1), mean(list.map(({ run }) => run.commands?.length ?? run.commands)).toFixed(1), `${answers.filter(answer => !answer.wrong && !answer.open).length}/${answers.length}`,
      answers.filter(({ open }) => open).length, `${list.filter(({ run }) => run.audit.passed).length}/${list.length}`, tokens.join(' ')].join('\t'));
  }
  for (const [id, group] of Map.groupBy(wrong, ({ id }) => id)) console.log(id, TOOLS.map(tool => `${tool} ${group.filter(item => item.tool === tool).length}`).join(', '));
}

const command = process.argv[2];
if (command === 'sheet') await sheet(process.argv[3] === 'semantic');
else if (command === 'result') await result();
else throw new Error('Usage: judge.mjs sheet [semantic]|result');
