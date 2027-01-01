#!/usr/bin/env node
// Blind reading and the figures of this comparison (rules: README.md beside this file).
//   node judge.mjs sheet [TASK ...]   of these tasks or all: every answer the checker does not confirm and that no earlier sheet holds, without its tool, in review-N/sheet.md; verdicts and the closed key beside it
//   node judge.mjs result    tokens, cost and accuracy of every tool on each task, and whether the stop rule is met
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { gradeAnswer, loadCorpus, sections } from '../../corpora/check-answers.mjs';
import { scrub } from '../../prereg-blind.mjs';
import { REUSED, TASKS, TOOLS as COMPARED } from './run.mjs';

// GNO told to start with its evidence bundles is read with the others and reported apart.
const TOOLS = [...COMPARED, 'gno-bundles'];

const here = path.dirname(fileURLToPath(import.meta.url)), corpora = path.resolve(here, '../../corpora'), earlier = path.resolve(here, '../qmd-2027-01-01-linux');
const sum = list => list.reduce((a, b) => a + b, 0), mean = list => sum(list) / list.length, median = list => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];
const json = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const reviews = () => fs.readdirSync(here).filter(name => /^review-\d+$/.test(name)).map(name => path.join(here, name));
// The names of the tools, which the scrubber of the older comparison does not know.
const hide = text => scrub(text).replace(/gno:\/\/docs\//g, '').replace(/\b(?:gno|rga|ripgrep-all|bm25s?)\b/gi, '[tool]');

/** Every recorded run: [{ name, task, tool, run, answers: [{ question, text, status }] }]; the Kubernetes review has no questions. */
async function load() {
  const runs = [];
  for (const [root, tools] of [[here, TOOLS], [earlier, ['doktimoi']]]) for (const name of fs.readdirSync(root).sort()) {
    const [, task, tool] = name.match(/^(.+?)-(doktimoi|gno-bundles|gno|rga|bm25s)-\d+$/) ?? [];
    if (!tools.includes(tool) || root === earlier && !REUSED.includes(task) || !fs.existsSync(path.join(root, name, 'summary.json'))) continue;
    const [run] = json(path.join(root, name, 'summary.json')).runs, text = fs.readFileSync(path.join(root, name, `1-${run.mode}.answer.md`), 'utf8');
    if (task === 'kubernetes') { runs.push({ name, task, tool, run, answers: [] }); continue; }
    const { questionFile, sources, lines } = await loadCorpus(path.join(corpora, task)), parts = sections(text, questionFile.questions.map(({ id }) => id));
    const grades = new Map(gradeAnswer(text, questionFile, sources, lines).questions.map(({ id, status }) => [id, status]));
    runs.push({ name, task, tool, run, answers: questionFile.questions.map(question => ({ question, text: parts.get(question.id) ?? '', status: grades.get(question.id) })) });
  }
  return runs;
}
const confirmed = ({ status }) => ['supported', 'absence_stated'].includes(status);

async function sheet(tasks) {
  const read = new Set(reviews().flatMap(review => Object.values(json(path.join(review, 'key.json'))))), review = path.join(here, `review-${reviews().length + 1}`);
  const key = {}, verdicts = {}, out = ['# Blind review', ''];
  const items = (await load()).filter(({ task }) => !tasks.length || tasks.includes(task)).flatMap(({ name, answers }) => answers.filter(answer => !confirmed(answer) && !read.has(`${name}|${answer.question.id}`)).map(answer => ({ ...answer, name })));
  for (const [id, group] of Map.groupBy(items, ({ question }) => question.id)) {
    const { question } = group[0];
    out.push(`## ${id}`, '', `**Question:** ${question.ask}`, '', `**Reference${question.kind === 'negative' ? ' (not in the documents)' : ''}:** ${question.answer}`, '');
    for (const [code, item] of group.map(item => [`G-${crypto.randomBytes(3).toString('hex')}`, item]).sort(([a], [b]) => a.localeCompare(b))) {
      key[code] = `${item.name}|${id}`; verdicts[code] = null;
      out.push(`### ${code} (${item.status})`, '', ...hide(item.text).split('\n').map(line => `> ${line}`), '');
    }
  }
  fs.mkdirSync(review);
  fs.writeFileSync(path.join(review, 'sheet.md'), `${out.join('\n')}\n`);
  fs.writeFileSync(path.join(review, 'verdicts.json'), `${JSON.stringify(verdicts, null, 1)}\n`);
  fs.writeFileSync(path.join(review, 'key.json'), `${JSON.stringify(key, null, 1)}\n`);
  console.log(`${Object.keys(key).length} answers to read in ${review}`);
}

async function result() {
  const runs = await load(), wrong = [], byItem = new Map();
  for (const review of reviews()) {
    const verdicts = json(path.join(review, 'verdicts.json'));
    for (const [code, item] of Object.entries(json(path.join(review, 'key.json')))) byItem.set(item, verdicts[code]);
  }
  for (const { name, task, tool, answers } of runs) for (const answer of answers) {
    const verdict = confirmed(answer) ? 'correct' : byItem.get(`${name}|${answer.question.id}`);
    if (!['correct', 'wrong'].includes(verdict)) { answer.open = true; continue; }
    if (verdict === 'wrong') { answer.wrong = true; wrong.push({ id: answer.question.id, task, tool }); }
  }
  console.log(['task', 'tool', 'runs', 'mean tokens', 'median', 'uncached', 'cost $', 'rounds', 'calls', 'right', 'not judged', 'audits passed', 'tokens of each run'].join('\t'));
  const clear = {};
  for (const task of Object.keys(TASKS)) {
    const range = {};
    for (const tool of TOOLS) {
      const list = runs.filter(run => run.task === task && run.tool === tool), tokens = list.map(({ run }) => run.totalTokens), answers = list.flatMap(run => run.answers);
      if (!list.length) continue;
      range[tool] = { count: list.length, low: Math.min(...tokens), high: Math.max(...tokens) };
      console.log([task, tool, list.length, Math.round(mean(tokens)), median(tokens), Math.round(mean(list.map(({ run }) => run.uncachedInputTokens))), mean(list.map(({ run }) => run.usage.cost_usd)).toFixed(3),
        mean(list.map(({ run }) => run.modelRounds)).toFixed(1), mean(list.map(({ run }) => run.commands?.length ?? run.commands)).toFixed(1), `${answers.filter(answer => !answer.wrong && !answer.open).length}/${answers.length}`,
        answers.filter(({ open }) => open).length, `${list.filter(({ run }) => run.audit.passed).length}/${list.length}`, tokens.join(' ')].join('\t'));
    }
    const { doktimoi, gno } = range;
    clear[task] = !doktimoi || !gno || Math.min(doktimoi.count, gno.count) < 2 ? 'too few runs' : doktimoi.high < gno.low ? 'doktimoi' : gno.high < doktimoi.low ? 'gno' : 'even';
  }
  for (const [id, group] of Map.groupBy(wrong, ({ id }) => id)) console.log(id, TOOLS.map(tool => `${tool} ${group.filter(item => item.tool === tool).length}`).join(', '));
  console.log('Every run with fewer tokens than any of the other tool:', Object.entries(clear).map(([task, tool]) => `${task} ${tool}`).join(', '));
}

const command = process.argv[2];
if (command === 'sheet') await sheet(process.argv.slice(3));
else if (command === 'result') await result();
else throw new Error('Usage: judge.mjs sheet|result');
