# Held-out node-api corpus, Windows

9 December 2026, Doktimoi 0.17.0 (`d638f53`), Claude Code 2.1.340, `claude-opus-5-5` at medium effort, Windows 11 Pro (10.0.26200), Node 26.13.0. Clean benchmark: project settings only, allow-listed tools, no MCP servers, no plugins; the Doktimoi arm gets the skill path in its prompt. Lexical retrieval. Three alternating pairs (`--arm both`) of ordinary file tools (Read/Grep/Glob) and Doktimoi, neither with a batching instruction. The [node-api corpus](../../corpora/node-api/README.md) is the 62-file Node.js API reference (3.3 MB, many code blocks and tables); the task is 25 questions, 20 with an answer and 5 whose answer is absent.

| Arm | Total tokens | Agent time | Cost (USD equivalent) | Model rounds | Index build |
| --- | ---: | ---: | ---: | ---: | ---: |
| Read/Grep/Glob control | 449,654 | 66.1 s | $0.474 | 9.0 | n/a |
| Doktimoi 0.17.0 | 246,999 (−45.1%) | 40.8 s (−38.2%) | $0.474 (−0.1%) | 4.3 | 3.0 s |

Per run: the control used 437,906, 454,724 and 456,331 tokens (cost $0.43, $0.49, $0.50) and Doktimoi 221,502, 298,772 and 220,723 (cost $0.46, $0.50, $0.46).

**Negative result: the cost is the same.** Doktimoi used 45% fewer tokens and half the model rounds, but cost $0.474 in both arms: 93% of the control's input was read from the prompt cache at a low price (410,000 of 441,000 tokens per run) against 81% for Doktimoi (197,000 of 242,000), and Doktimoi wrote more to the cache (43,000 tokens per run against 28,000). The saving in tokens therefore does not become a saving in money. Indexing took 3.0 s and is not in agent time.

## Accuracy

`node benchmarks/corpora/check-answers.mjs benchmarks/corpora/node-api <folder>` over the 60 positive answers per arm (20 questions, three runs), plus [hand-grades.json](hand-grades.json): every answer the checker could not decide was graded blind to the arm by a Claude (Sonnet) session against the reference answer and expected sources, not by a person.

| Arm | Supported by the checker | Hand-graded correct | Hand-graded partial | Wrong | Negatives stated absent | Invalid citations |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Read/Grep/Glob control | 42 | 18 | 0 | 0 | 15/15 | 6 |
| Doktimoi 0.17.0 | 42 | 17 | 1 | 0 | 15/15 | 6 |

So 60 of 60 positives are supported or correct for the control and 59 of 60 for Doktimoi: Doktimoi was one item below the control. The item is na-09 in run 1: the answer says the scheduling is round-robin everywhere except Windows but never says what Windows uses. With three runs per arm one item is within the spread between runs, but this is not "at least as accurate".

The six invalid citations are identical in both arms: every answer to na-20 contains the strings `foo.HTML` and `C://foo.HTML`, which the checker reads as cited files; they appear to be an example from the documentation rather than citations, so they say nothing about either arm.

## Audit

No failed audit, no denied call and no failed command in either arm. Six Doktimoi searches came back empty.

## Not checked

Whether each claim is supported by the passage it cites, beyond the checker's expected-source match and the hand grades above. The hand grader is a model of the same family as the agent under test.

```sh
node benchmarks/agent-benchmark.mjs --agent claude --arm both --pairs 3 --corpus benchmarks/corpora/node-api --task benchmarks/corpora/node-api/task.md --output benchmarks/claude/corpus-node-api-2026-12-09-windows
node benchmarks/corpora/check-answers.mjs benchmarks/corpora/node-api benchmarks/claude/corpus-node-api-2026-12-09-windows
```
