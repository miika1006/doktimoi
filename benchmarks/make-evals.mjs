#!/usr/bin/env node
// Writes a `claude plugin eval` suite into evals/ (proof plan, step 5): held-out questions with
// free graders only (regex on the answer's key value, its expected source or "NOT DOCUMENTED",
// and a with-only tool_used grader for the skill), run with and without the plugin.
// Each case's scaffold copies the corpus into the run's empty working directory as ./docs, so the
// Doktimoi arm builds its index on first use, as in real use, and the plain arm never sees one.
// The scaffold names this checkout's absolute path, so generate the suite on the machine that
// runs it; evals/ is not committed.
// Usage:
//   npm ci --prefix plugin/skills/doktimoi
//   node benchmarks/make-evals.mjs [--per-corpus 5] [--out evals]
//   claude plugin eval . --scaffold --allow-tools Bash --no-publish --json evals-result.json
import fs from 'node:fs/promises';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { fileURLToPath } from 'node:url';
import { numbers } from './corpora/check-answers.mjs';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// Text corpora with no converter dependencies beyond the skill's npm packages.
const CORPORA = ['mixed-notes', 'open-records'];

const escape = text => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const yamlString = text => `'${text.replace(/'/g, "''")}'`;

/** The questions a case is made from: per corpus, the first positives with a key value, then one negative. */
export function selectQuestions(questionFile, perCorpus) {
  const questions = questionFile.questions;
  const keyValue = q => { const asked = new Set(numbers(q.ask)); return numbers(q.answer).find(v => !asked.has(v)); };
  const positives = questions.filter(q => q.kind === 'positive' && keyValue(q) !== undefined).slice(0, perCorpus - 1);
  const negative = questions.find(q => q.kind === 'negative');
  return [...positives.map(q => ({ ...q, keyValue: keyValue(q) })), ...(negative ? [negative] : [])];
}

/** The files of one case: prompt.md, case.yaml, the scaffold and its graders. */
export function caseFiles(corpus, question, docsPath) {
  const prompt = [
    '---',
    'max_turns: 40',
    'timeout_seconds: 900',
    'allowed_tools: [Read, Glob, Grep, Skill, Bash]',
    `tags: [${corpus}, ${question.kind}]`,
    '---',
    '',
    'The folder ./docs holds a documentation collection. Using only those documents, answer:',
    '',
    question.ask,
    '',
    'Reply exactly in this form:',
    'Answer: <a concise answer>',
    'Sources: <document paths relative to ./docs with the line range or location you read>',
    '',
    'If the documents do not contain the answer, write "Answer: NOT DOCUMENTED".',
    '',
  ].join('\n');
  const caseYaml = [`schema_version: "1.1"`, `name: ${question.id}`, 'context:', '  scaffold_script: fixture.sh', ''].join('\n');
  const fixture = ['#!/usr/bin/env bash', 'set -euo pipefail', `cp -R ${JSON.stringify(docsPath)} ./docs`, ''].join('\n');
  const grader = (fields, body) => ['---', ...fields, '---', '', body, ''].join('\n');
  const graders = {
    'skill-used.md': grader(['type: tool_used', 'tool: Skill', `input_match: ${yamlString('"skill"\\s*:\\s*"(?:[\\w-]+:)?doktimoi"')}`, 'arm: with-only'], 'Doktimoi was loaded (an indicator, not scored).'),
  };
  if (question.kind === 'negative') {
    graders['absence.md'] = grader(['type: regex', `pattern: ${yamlString('NOT DOCUMENTED|not (?:documented|in the documents)')}`, 'flags: i', 'target: last_message'], 'The answer says the documents do not contain it.');
  } else {
    // A key value of "5" must not match inside "15" or "2025".
    graders['key-value.md'] = grader(['type: regex', `pattern: ${yamlString(`(?<![\\d.,])${escape(question.keyValue)}(?![\\d]|[.,]\\d)`)}`, 'target: last_message'], `The answer states the key value ${question.keyValue}.`);
    const sources = [...new Set(question.expected.map(e => e.source))];
    graders['source.md'] = grader(['type: regex', `pattern: ${yamlString(sources.map(escape).join('|'))}`, 'target: last_message'], `The answer cites ${sources.join(' or ')}.`);
    graders['no-false-absence.md'] = grader(['type: regex', `pattern: ${yamlString('NOT DOCUMENTED')}`, 'match: not_contains', 'target: last_message'], 'The answer does not call a documented point absent.');
  }
  return { 'prompt.md': prompt, 'case.yaml': caseYaml, 'fixture.sh': fixture, graders };
}

async function main() {
  const { values } = parseArgs({ options: { 'per-corpus': { type: 'string', default: '5' }, out: { type: 'string', default: path.join(repo, 'evals') } } });
  const out = path.resolve(values.out);
  await fs.rm(out, { recursive: true, force: true });
  let count = 0;
  for (const corpus of CORPORA) {
    const dir = path.join(repo, 'benchmarks', 'corpora', corpus);
    const questionFile = JSON.parse(await fs.readFile(path.join(dir, 'questions.json'), 'utf8'));
    for (const question of selectQuestions(questionFile, Number(values['per-corpus']))) {
      const files = caseFiles(corpus, question, path.join(dir, 'docs'));
      const caseDir = path.join(out, question.id);
      await fs.mkdir(path.join(caseDir, 'graders'), { recursive: true });
      for (const name of ['prompt.md', 'case.yaml', 'fixture.sh']) await fs.writeFile(path.join(caseDir, name), files[name], { mode: name.endsWith('.sh') ? 0o755 : 0o644 });
      for (const [name, text] of Object.entries(files.graders)) await fs.writeFile(path.join(caseDir, 'graders', name), text);
      count++;
    }
  }
  console.log(`wrote ${count} cases to ${out}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
