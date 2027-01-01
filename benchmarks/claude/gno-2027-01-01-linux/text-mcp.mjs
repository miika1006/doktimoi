#!/usr/bin/env node
// Starts GNO's MCP server and passes on everything but the structured copy of its answers. Claude Code gives an agent that copy
// instead of the text when there are both, and GNO's compact evidence bundle is only in the text. Without the output schemas, which
// promise the copy, a client accepts an answer that has only text.
//   node text-mcp.mjs GNO_COMMAND [ARGUMENTS]
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';

const [command, ...args] = process.argv.slice(2);
const server = spawn(command, args, { stdio: ['pipe', 'pipe', 'inherit'], shell: command.endsWith('.cmd') });
process.stdin.pipe(server.stdin);
createInterface({ input: server.stdout }).on('line', line => {
  let message;
  try { message = JSON.parse(line); } catch { return; }
  if (message.result?.content) delete message.result.structuredContent;
  for (const tool of message.result?.tools ?? []) delete tool.outputSchema;
  process.stdout.write(`${JSON.stringify(message)}\n`);
});
server.on('exit', code => process.exit(code ?? 1));
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.kill(signal));
