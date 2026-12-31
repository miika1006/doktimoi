#!/usr/bin/env node
/**
 * Notes that a model writes once about every section of a page, before any question is known, and a way to put
 * them under the passages of a recorded run, as a search that had them would have printed them.
 *
 * node benchmarks/replay/notes.mjs --docs FOLDER --page a.md... --output notes.json --model MODEL --effort LEVEL [--go]
 *
 * Without --go it only says how much text would be sent. --go uses the subscription.
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const PROMPT = `Below are documentation pages with line numbers. Write notes for a reader who will later design, configure, run or use something that rests on them and who sees only parts of the pages.

For each section, note in your own words what such a reader must not overlook: conditions under which a statement holds or a setting works, what has to be enabled or installed first, defaults, limits, exceptions, and effects that are easy to miss.

- Each note stands alone: it names the thing it is about and says what follows from it in practice.
- At most 25 words a note and three notes a section, the most important first. Write none for a section without anything of the kind.
- Only what the page states. Do not add knowledge of your own.

Answer with one JSON object a line and nothing else: {"page": "...", "first": 12, "last": 15, "note": "..."}. "first" and "last" are the lines the note rests on.`;

/** The sections of a page as { first, last }, 1-based, each from its heading to the next. */
export function sectionsOf(text) {
  const lines = text.split(/\r?\n/), starts = [1];
  let fence;
  for (const [i, line] of lines.entries()) {
    const mark = line.match(/^\s*(`{3,}|~{3,})/)?.[1];
    if (mark && (!fence || (mark[0] === fence[0] && mark.length >= fence.length))) fence = fence ? undefined : mark;
    else if (!fence && i && /^#{1,6}\s/.test(line)) starts.push(i + 1);
  }
  return starts.map((first, i) => ({ first, last: (starts[i + 1] ?? lines.length + 1) - 1 }));
}

/**
 * A function that adds to every tool output the notes of the sections it shows, each section's once per session.
 * @param notes `[{ page, first, last, note }]`
 * @param sections `Map` of page to its sections
 */
export function withNotes(notes, sections) {
  const used = new Set();
  return output => {
    const lines = output.split('\n'), out = [];
    let shown;
    const close = () => {
      if (!shown) return;
      const found = [];
      for (const section of sections.get(shown.page) ?? []) {
        const key = `${shown.page}:${section.first}`;
        if (section.last < shown.first || section.first > shown.last || used.has(key)) continue;
        used.add(key);
        found.push(...notes.filter(note => note.page === shown.page && note.first >= section.first && note.first <= section.last));
      }
      shown = undefined;
      if (!found.length) return;
      const blank = [];
      while (out.length && !out.at(-1).trim()) blank.push(out.pop());
      out.push('[Notes on this section, written beforehand by a model; the document decides]', ...found.map(({ first, last, note }) => `- ${note} (lines ${first}-${last})`), ...blank);
    };
    for (const line of lines) {
      const reference = line.match(/^(?:[EU]\d+ )?([^\s:]+\.\w+):(\d+)-(\d+)$/);
      if (reference || line.startsWith('Not shown to you before: ')) close();
      out.push(line);
      if (reference) shown = { page: reference[1], first: +reference[2], last: +reference[3] };
    }
    close();
    return out.join('\n');
  };
}

function ask(prompt, { model, effort, cwd }) {
  return new Promise((resolve, reject) => {
    const child = spawn('claude', ['-p', '--output-format', 'json', '--model', model, '--effort', effort, '--setting-sources', 'project', '--strict-mcp-config', '--max-turns', '1', '--tools', ''], { cwd, stdio: ['pipe', 'pipe', 'inherit'] });
    let out = '';
    child.stdout.on('data', data => { out += data; });
    child.on('error', reject);
    child.on('close', () => {
      try {
        const parsed = JSON.parse(out), result = Array.isArray(parsed) ? parsed.findLast(event => event.type === 'result') : parsed;
        if (result.is_error || !result.result) throw new Error(result.result);
        resolve(result);
      } catch (error) { reject(new Error(`${error.message}\n${out.slice(0, 500)}`)); }
    });
    child.stdin.end(prompt);
  });
}

async function main() {
  const { values } = parseArgs({ options: { docs: { type: 'string' }, page: { type: 'string', multiple: true }, output: { type: 'string' }, model: { type: 'string' }, effort: { type: 'string', default: 'medium' }, go: { type: 'boolean' } } });
  if (!values.docs || !values.page || !values.output || (values.go && !values.model)) throw new Error('Usage: node benchmarks/replay/notes.mjs --docs FOLDER --page a.md... --output notes.json --model MODEL [--effort LEVEL] [--go]');
  const groups = Array.from({ length: Math.min(4, values.page.length) }, () => ({ size: 0, text: '' }));
  for (const page of values.page) {
    const text = await fs.readFile(path.join(values.docs, page), 'utf8'), group = groups.sort((a, b) => a.size - b.size)[0];
    group.text += `\n\n=== ${page}\n${text.split(/\r?\n/).map((line, i) => `${i + 1}\t${line}`).join('\n')}`;
    group.size += text.length;
  }
  console.log(`${values.page.length} pages in ${groups.length} requests of ${groups.map(({ size }) => size).join(', ')} characters`);
  if (!values.go) return;
  const cwd = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-notes-'));
  const results = await Promise.all(groups.map(({ text }) => ask(PROMPT + text, { model: values.model, effort: values.effort, cwd })));
  const notes = results.flatMap(({ result }) => result.split('\n').filter(line => line.startsWith('{')).map(line => JSON.parse(line)));
  await fs.writeFile(values.output, `[\n${notes.map(note => JSON.stringify(note)).join(',\n')}\n]\n`);
  console.log(`${notes.length} notes, list price $${results.reduce((sum, { total_cost_usd }) => sum + total_cost_usd, 0).toFixed(2)}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
