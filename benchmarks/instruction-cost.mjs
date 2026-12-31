#!/usr/bin/env node
/**
 * Measures the fixed instruction text Doktimoi puts in an agent's context (plan T5): the skill
 * description, SKILL.md, the session-start and subagent-start context, the per-prompt and per-tool
 * reminders, and the on-demand `files` and `--help` outputs. No agent or model is involved.
 *
 * Tokens are o200k counts (the offline metric's tokenizer), a stated approximation: Claude's own
 * tokenizer is not public, so absolute numbers differ, but before/after differences of the same
 * text are comparable. Paths are replaced by fixed placeholders before counting, so the result
 * does not depend on where the checkout or the temporary folders live.
 *
 *   node benchmarks/instruction-cost.mjs [--root CHECKOUT] [--output report.json]
 */
import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { countTokens } from './offline-metric.mjs';

const repo = fileURLToPath(new URL('..', import.meta.url));
const PLUGIN = '/home/user/.claude/plugins/cache/doktimoi/doktimoi/0.0.0';
const DOCS = '/home/user/project/docs';
const PROJECT = '/home/user/project';

/** Splits SKILL.md into its frontmatter description and its body, as the host loads them. */
export function skillParts(text) {
  const match = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/.exec(text.replace(/\r\n/g, '\n'));
  if (!match) throw new Error('SKILL.md has no frontmatter');
  const description = /^description: (.*)$/m.exec(match[1])?.[1] ?? '';
  return { description, body: match[2].trim() };
}

const measure = text => ({ chars: text.length, tokens: countTokens(text) });

async function hookTexts(root) {
  const { decide } = await import(pathToFileURL(path.join(root, 'hooks', 'pretooluse.mjs')));
  const base = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'doktimoi-cost-')));
  const project = path.join(base, 'project');
  const docs = path.join(project, 'docs');
  await fs.mkdir(path.join(docs, '.doktimoi'), { recursive: true });
  const placeholders = text => text.split(root).join(PLUGIN).split(docs).join(DOCS).split(project).join(PROJECT);
  const context = (event, cwd, extra = {}) => placeholders(decide({ hook_event_name: event, cwd, ...extra }, root)?.hookSpecificOutput?.additionalContext ?? '');
  const saved = process.env.CLAUDECODE;
  const texts = {};
  try {
    for (const [host, flag] of [['claude', '1'], ['codex', undefined]]) {
      if (flag === undefined) delete process.env.CLAUDECODE; else process.env.CLAUDECODE = flag;
      texts[host] = {
        sessionStartIndexed: context('SessionStart', docs),
        subagentStartIndexed: context('SubagentStart', docs),
        sessionStartAbove: context('SessionStart', project),
        promptReminder: context('UserPromptSubmit', docs, { prompt: 'What does the policy say?' }),
        grepReminder: placeholders(decide({ tool_name: 'Grep', tool_input: { pattern: 'x' }, cwd: docs }, root)?.hookSpecificOutput?.additionalContext ?? ''),
      };
    }
  } finally {
    if (saved === undefined) delete process.env.CLAUDECODE; else process.env.CLAUDECODE = saved;
    await fs.rm(base, { recursive: true, force: true });
  }
  return texts;
}

/** Builds a fresh copy of each corpus with the checkout's CLI and returns its `files` output. */
async function filesOutputs(root) {
  const cli = path.join(root, 'skills', 'doktimoi', 'scripts', 'doktimoi.mjs');
  const corpora = { kubernetes: path.join(repo, 'examples', 'kubernetes'), 'open-records': path.join(repo, 'benchmarks', 'corpora', 'open-records', 'docs') };
  const outputs = {};
  for (const [name, source] of Object.entries(corpora)) {
    const copy = await fs.mkdtemp(path.join(os.tmpdir(), `doktimoi-cost-${name}-`));
    try {
      await fs.cp(source, copy, { recursive: true });
      execFileSync(process.execPath, [cli, 'build', copy], { env: { ...process.env, DOKTIMOI_UPDATE_WAIT_MS: '3600000' }, stdio: 'ignore', windowsHide: true });
      outputs[name] = execFileSync(process.execPath, [cli, 'files', copy], { encoding: 'utf8', windowsHide: true }).replace(/\n$/, '');
    } finally {
      execFileSync(process.execPath, [cli, 'stop', copy], { stdio: 'ignore', windowsHide: true });
      await fs.rm(copy, { recursive: true, force: true });
    }
  }
  return outputs;
}

export async function instructionCost(root) {
  const { description, body } = skillParts(await fs.readFile(path.join(root, 'skills', 'doktimoi', 'SKILL.md'), 'utf8'));
  const hooks = await hookTexts(root);
  const help = execFileSync(process.execPath, [path.join(root, 'skills', 'doktimoi', 'scripts', 'doktimoi.mjs'), '--help'], { encoding: 'utf8', windowsHide: true }).replace(/\n$/, '');
  const files = await filesOutputs(root);
  const fixed = {
    description: measure(description),
    skillBody: measure(body),
    ...Object.fromEntries(Object.entries(hooks).flatMap(([host, texts]) => Object.entries(texts).map(([name, text]) => [`${host}.${name}`, measure(text)]))),
  };
  return {
    tokenizer: 'o200k_base (tiktoken), an approximation of Claude tokens',
    fixed,
    onDemand: { help: measure(help), ...Object.fromEntries(Object.entries(files).map(([name, text]) => [`files.${name}`, measure(text)])) },
    // Fixed context in MCP hosts only (W8): the tool list and server instructions they load.
    // Not part of the Claude Code or Codex cost, which do not register the server.
    mcpHost: await mcpCost(root),
    texts: { description, hooks },
  };
}

/** The tools/list schemas and initialize instructions of `doktimoi mcp`; {} before it existed. */
async function mcpCost(root) {
  const file = path.join(root, 'skills', 'doktimoi', 'scripts', 'mcp.mjs');
  if (!existsSync(file)) return {};
  const { TOOLS, handle } = await import(pathToFileURL(file).href);
  const init = await handle({ jsonrpc: '2.0', id: 1, method: 'initialize', params: {} });
  return { tools: measure(JSON.stringify(TOOLS)), instructions: measure(init.result.instructions) };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { values } = parseArgs({ options: { root: { type: 'string', default: repo }, output: { type: 'string' } } });
  const report = await instructionCost(pluginRoot(path.resolve(values.root)));
  const text = JSON.stringify(report, null, 2) + '\n';
  if (values.output) await fs.writeFile(values.output, text);
  for (const [group, entries] of [['fixed', report.fixed], ['on demand', report.onDemand], ['MCP host', report.mcpHost ?? {}]]) {
    for (const [name, { chars, tokens }] of Object.entries(entries)) console.log(`${group}\t${name}\t${chars} chars\t${tokens} tokens`);
  }
}

/** The plugin folder of a checkout: plugin/ since the plugin moved there, the checkout itself before. */
function pluginRoot(checkout) {
  return existsSync(path.join(checkout, 'plugin', 'hooks')) ? path.join(checkout, 'plugin') : checkout;
}
