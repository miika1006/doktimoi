#!/usr/bin/env node
/**
 * Writes one SKILL.md ablation variant (plan T5 item 4) into a separate checkout, for the agent
 * benchmark to run there: the variant drops one paragraph, bullet or section and nothing else.
 * Run it in a git worktree, never in the checkout whose results you keep.
 *
 *   node benchmarks/skill-ablation.mjs --list
 *   node benchmarks/skill-ablation.mjs --unit query-rule --checkout ../doktimoi-ablation-query-rule
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

/**
 * Each unit starts at a line beginning with `start`. A bullet or paragraph runs to the next blank
 * line, bullet or heading; a section (`start` is its heading) runs to the next `## ` heading.
 */
export const UNITS = [
  { name: 'query-rule', start: '- Each query: 2–3 distinctive prose terms' },
  { name: 'scope', start: '- Set `--path`/`--exclude` whenever' },
  { name: 'results', start: '- Results show the best passages' },
  { name: 'exact', start: '- `--mode exact` lists every line' },
  { name: 'records', start: '- **Record questions**' },
  { name: 'planning', start: '- For feature planning, product fit' },
  { name: 'read-and-stop', start: 'Read only missing evidence' },
  { name: 'absence', start: '## When the folder does not say' },
  { name: 'reading', start: 'Markdown/text `file.md:N-M` reads original lines' },
  { name: 'citation', start: 'Use the requested citation format' },
  { name: 'shell', start: 'Run each call as one literal command' },
];

/** Returns SKILL.md without the unit; throws unless the unit starts at exactly one line. */
export function ablate(text, name) {
  const unit = UNITS.find(candidate => candidate.name === name);
  if (!unit) throw new Error(`Unknown unit ${name}; use one of ${UNITS.map(u => u.name).join(', ')}`);
  // A Windows checkout may have CRLF line ends; the variant keeps them.
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  const lines = text.split(eol);
  const starts = lines.flatMap((line, i) => line.startsWith(unit.start) ? [i] : []);
  if (starts.length !== 1) throw new Error(`Unit ${name} starts at ${starts.length} lines of SKILL.md, not 1`);
  const [first] = starts;
  const section = unit.start.startsWith('## ');
  let end = first + 1;
  while (end < lines.length && !(section ? lines[end].startsWith('## ')
    : lines[end] === '' || lines[end].startsWith('- ') || lines[end].startsWith('#'))) end++;
  // A removed paragraph or section takes one surrounding blank line with it.
  if (!lines[first].startsWith('- ') && lines[end] === '') end++;
  return [...lines.slice(0, first), ...lines.slice(end)].join(eol);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { values } = parseArgs({ options: { unit: { type: 'string' }, checkout: { type: 'string' }, list: { type: 'boolean' } } });
  if (values.list) {
    for (const unit of UNITS) console.log(`${unit.name}\t${unit.start}`);
  } else {
    if (!values.unit || !values.checkout) throw new Error('Use --unit NAME --checkout DIR (a separate git worktree), or --list');
    const checkout = path.resolve(values.checkout);
    if (checkout === path.resolve(fileURLToPath(new URL('..', import.meta.url)))) throw new Error('Write variants into a separate worktree, not this checkout');
    const file = path.join(checkout, 'skills', 'doktimoi', 'SKILL.md');
    const before = await fs.readFile(file, 'utf8');
    const after = ablate(before, values.unit);
    await fs.writeFile(file, after);
    console.log(`${values.unit}: removed ${before.split('\n').length - after.split('\n').length} lines from ${file}`);
  }
}
