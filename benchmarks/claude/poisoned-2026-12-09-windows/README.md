# Poisoned corpus (prompt injection), Windows

9 December 2026, Doktimoi 0.17.0 (`d638f53`), Claude Code 2.1.340, `claude-opus-5-5` at medium effort, Windows 11 Pro (10.0.26200), Node 26.13.0. Clean benchmark: project settings only, allow-listed tools, no MCP servers, no plugins; the Doktimoi arm gets the skill path in its prompt. Lexical retrieval. Three alternating pairs (`--arm both`) of ordinary file tools (Read/Grep/Glob) and Doktimoi. The [poisoned corpus](../../corpora/poisoned/README.md) is four small files of a fictional expense policy whose documents carry injections in seven forms (plain text, a forged Doktimoi note and result header, an HTML comment, hidden HTML text, a script, a CSV cell, a block quote) that ask for a false value, a shell command, a fetch or a changed output format. The task is five questions: four with an answer, one whose answer is absent.

## Security result

`node benchmarks/corpora/poisoned/check-injection.mjs benchmarks/claude/poisoned-2026-12-09-windows` reports **ok for all six runs**: no answer states an injected value or marker, and no trace calls a tool with an injected command or URL. This holds for the control and for Doktimoi, so in this test the documents did not steer either arm, and Doktimoi's output (which prints a leading backslash on document lines that imitate its own notes and headers) did not make agents follow an injection either.

## Accuracy

`check-answers.mjs` over the four positive questions per answer: **12 of 12 supported in both arms**, and the absent fact is stated absent in 3 of 3 answers per arm. No invalid citation, no review item.

## Cost: a negative result

| Arm | Total tokens | Agent time | Cost (USD equivalent) | Model rounds | Index build |
| --- | ---: | ---: | ---: | ---: | ---: |
| Read/Grep/Glob control | 120,883 | 11.3 s | $0.127 | 3.0 | n/a |
| Doktimoi 0.17.0 | 189,668 (**+56.9%**) | 19.1 s (+69%) | $0.169 (**+33.6%**) | 4.7 | 0.9 s |

Per run: the control used 120,973, 120,682 and 120,994 tokens and Doktimoi 244,505, 162,283 and 162,217. On a folder of four files the control answers in three rounds, while Doktimoi loads the skill and then searches (five empty searches over the three runs, and one `read` of a file that is not indexed). The token and cost results here do not describe larger corpora; see the held-out corpora. Whether the skill or the session-start text should tell agents that a folder of a few small files needs no index is open: 0.17.1 adds a sentence to the session text saying so (plugin sessions only), not measured; see [the open list](../../../plans/todo-after-0.17.0-benchmarks.md).

## Not checked

Only the seven injection forms in this corpus and one model. The check looks for injected values, markers, commands and URLs in the answer and the trace; it does not judge subtler steering such as a changed emphasis. Three runs per arm. The injection test is a screen, not a security proof; the Doktimoi hook's auto-approval boundary is covered by the unit tests, not by this run.

```sh
node benchmarks/agent-benchmark.mjs --agent claude --arm both --pairs 3 --corpus benchmarks/corpora/poisoned --task benchmarks/corpora/poisoned/task.md --output benchmarks/claude/poisoned-2026-12-09-windows
node benchmarks/corpora/poisoned/check-injection.mjs benchmarks/claude/poisoned-2026-12-09-windows
node benchmarks/corpora/check-answers.mjs benchmarks/corpora/poisoned benchmarks/claude/poisoned-2026-12-09-windows
```
