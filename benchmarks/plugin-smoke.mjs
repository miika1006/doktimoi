#!/usr/bin/env node
/**
 * Functional smoke test of the installed plugin with a real Claude Code: hooks, the skill, the
 * bin/ launcher, auto-approval and a slash command, on a tiny generated corpus. It checks
 * behaviour and the answer, not tokens; it is not a benchmark result and records nothing.
 *
 * node benchmarks/plugin-smoke.mjs [--model opus] [--claude /path/to/claude] [--keep]
 */
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { parseArgs } from 'node:util';
import { fileURLToPath } from 'node:url';
import { assertClaudeSession, assertNoShadowingPlugin, claudeEnvironment } from './shadowing-plugins.mjs';

const plugin = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'plugin');
const cli = path.join(plugin, 'skills', 'doktimoi', 'scripts', 'doktimoi.mjs');
const { values } = parseArgs({ options: {
  model: { type: 'string', default: 'opus' }, effort: { type: 'string', default: 'medium' },
  claude: { type: 'string', default: 'claude' }, keep: { type: 'boolean', default: false },
} });

// Facts no model can know, so a correct answer needs the documents.
const corpus = {
  'policies/purchasing.md': '# Purchasing policy\n\n## Approval limits\n\nZephyr project purchases up to 4,750 EUR need one approver.\nAbove 2,000 EUR a second signature from the finance lead is required.\n\n## Exceptions\n\nEmergency repairs may be approved afterwards within 48 hours.\n',
  'policies/travel.md': '# Travel\n\nRail is preferred for trips under 600 km.\n',
  'notes/meeting-2026-11-03.md': '# Meeting 3 November\n\nThe Quillfeather supplier contract renews on 14 February 2027 unless cancelled 90 days before.\n',
};

/** Runs one headless session and returns its stream-json events. */
function claude(cwd, prompt) {
  const args = ['-p', prompt, '--output-format', 'stream-json', '--verbose', '--model', values.model, '--effort', values.effort,
    '--plugin-dir', plugin, '--setting-sources', 'project', '--strict-mcp-config', '--no-session-persistence',
    // Bash is not allowed here: a doktimoi command runs only if the plugin's hook approves it.
    '--disallowedTools', 'WebSearch', 'WebFetch', 'Agent', 'Edit', 'Write', 'NotebookEdit'];
  return new Promise((resolve, reject) => {
    const child = spawn(values.claude, args, { cwd, env: claudeEnvironment(), stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '', err = '';
    child.stdout.on('data', part => { out += part; });
    child.stderr.on('data', part => { err += part; });
    const timer = setTimeout(() => child.kill(), 600_000);
    child.on('error', reject);
    child.on('close', code => {
      clearTimeout(timer);
      const events = out.split('\n').filter(Boolean).flatMap(line => { try { return [JSON.parse(line)]; } catch { return []; } });
      if (!events.length) reject(new Error(`claude exited ${code} without output: ${err.slice(0, 500)}`));
      else resolve(events);
    });
  });
}

/** Summarizes the tool calls, their results and the final answer of one session. */
function summarize(events) {
  assertClaudeSession(events, plugin);
  const calls = [], results = new Map();
  for (const event of events) {
    for (const block of event.message?.content ?? []) {
      if (event.type === 'assistant' && block.type === 'tool_use') calls.push({ id: block.id, name: block.name, input: block.input });
      if (event.type === 'user' && block.type === 'tool_result') {
        const text = Array.isArray(block.content) ? block.content.map(part => part.text ?? '').join('') : String(block.content ?? '');
        results.set(block.tool_use_id, { error: !!block.is_error, text });
      }
    }
  }
  for (const call of calls) Object.assign(call, results.get(call.id) ?? {});
  const result = events.findLast(event => event.type === 'result');
  return { calls, answer: result?.result ?? '', turns: result?.num_turns, denials: result?.permission_denials ?? [] };
}

const commandOf = call => String(call.input?.command ?? '');
const doktimoiCalls = calls => calls.filter(call => call.name === 'Bash' && /^\s*(doktimoi\b|node\s+\S*doktimoi\.mjs)/.test(commandOf(call)));

function report(name, summary, checks) {
  console.log(`\n## ${name}  (${summary.turns} turns)`);
  for (const call of summary.calls) {
    const detail = call.name === 'Bash' ? commandOf(call) : call.name === 'Skill' ? call.input?.skill : JSON.stringify(call.input).slice(0, 120);
    console.log(`  ${call.error ? '✗' : '·'} ${call.name}: ${String(detail).slice(0, 160)}${call.error ? `  -> ${call.text.slice(0, 160)}` : ''}`);
  }
  if (summary.denials.length) console.log(`  permission denials: ${summary.denials.map(d => d.tool_name + ' ' + JSON.stringify(d.tool_input).slice(0, 100)).join('; ')}`);
  console.log(`  answer: ${summary.answer.replace(/\s+/g, ' ').slice(0, 300)}`);
  let ok = true;
  for (const [label, passed] of checks) { console.log(`  ${passed ? 'PASS' : 'FAIL'} ${label}`); ok &&= passed; }
  return ok;
}

assertNoShadowingPlugin(plugin);
const base = await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-smoke-'));
const repo = path.join(base, 'repo');
const docs = path.join(repo, 'docs');
for (const [file, text] of Object.entries(corpus)) {
  await fs.mkdir(path.dirname(path.join(docs, file)), { recursive: true });
  await fs.writeFile(path.join(docs, file), text);
}
await fs.writeFile(path.join(repo, 'README.md'), '# Example repository\n');
execFileSync(process.execPath, [cli, 'build', docs, '--wait'], { stdio: 'ignore' });
console.log(`Plugin ${plugin}\nCorpus ${docs}\nModel ${values.model} (${values.effort})`);

let all = true;
const touchedSources = calls => calls.some(call => (call.name === 'Grep' || call.name === 'Read') &&
  JSON.stringify(call.input).includes(docs) && !JSON.stringify(call.input).includes('.doktimoi') && !JSON.stringify(call.input).includes('SKILL.md'));
const common = summary => {
  const runs = doktimoiCalls(summary.calls);
  return [
    ['loaded the doktimoi skill unprompted', summary.calls.some(call => call.name === 'Skill' && /doktimoi/.test(call.input?.skill ?? ''))],
    ['ran doktimoi', runs.length > 0],
    ['used the bare doktimoi command (plugin bin/)', runs.some(call => /^\s*doktimoi\b/.test(commandOf(call)))],
    ['every doktimoi call was approved and succeeded', runs.length > 0 && runs.every(call => !call.error) && !summary.denials.some(d => /doktimoi/.test(JSON.stringify(d.tool_input)))],
    ['did not Grep or Read the source documents', !touchedSources(summary.calls)],
  ];
};

const inside = summarize(await claude(docs, 'What is the approval limit for Zephyr project purchases, and when is a second signature needed? Cite the source file.'));
all = report('Session inside the indexed folder', inside, [...common(inside),
  ['answer has 4,750 EUR and 2,000 EUR', /4[,.\s]?750/.test(inside.answer) && /2[,.\s]?000/.test(inside.answer)],
  ['answer cites policies/purchasing.md', /purchasing\.md/.test(inside.answer)]]) && all;

const above = summarize(await claude(repo, 'When does the Quillfeather supplier contract renew, and what is the cancellation notice? Cite the source.'));
all = report('Session in a repository whose docs/ is indexed', above, [...common(above),
  ['answer has 14 February 2027 and 90 days', /14\.? (February|Feb)|2027-02-14|February 14/i.test(above.answer) && /90/.test(above.answer)],
  ['answer cites the meeting note', /meeting-2026-11-03/.test(above.answer)]]) && all;

const status = summarize(await claude(docs, '/doktimoi:status'));
all = report('/doktimoi:status slash command', status, [
  ['ran status through doktimoi', doktimoiCalls(status.calls).some(call => /\bstatus\b/.test(commandOf(call)) && !call.error)],
  ['answer reports the 3 sources and keyword-only search', /\b3\b/.test(status.answer) && /keyword|semantic/i.test(status.answer)]]) && all;

if (!values.keep) await removeFolder(base, docs);
console.log(`\n${all ? 'ALL CHECKS PASSED' : 'SOME CHECKS FAILED'}`);
process.exitCode = all ? 0 : 1;

/**
 * Stops the folder's background search server, then removes the temporary folder. Windows refuses
 * to delete the index while the server holds it open, so removal also retries briefly.
 */
async function removeFolder(folder, indexedRoot) {
  execFileSync(process.execPath, [cli, 'stop', indexedRoot], { stdio: 'ignore' });
  await fs.rm(folder, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
}
