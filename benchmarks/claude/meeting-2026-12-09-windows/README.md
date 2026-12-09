# Meeting question (Finnish), Windows

9 December 2026, Doktimoi 0.17.0 (`d638f53`), Claude Code 2.1.340, `claude-opus-5-5` at medium effort, Windows 11 Pro (10.0.26200), Node 26.13.0. Clean benchmark: project settings only, allow-listed tools, no MCP servers, no plugins; the Doktimoi arm gets the skill path in its prompt. Lexical retrieval. Three alternating pairs (`--arm both`) of ordinary file tools (Read/Grep/Glob) and Doktimoi, neither with a batching instruction, on the Finnish [meeting question](../../meeting-question.fi.md) over the pinned 409-file Kubernetes corpus: six replicas, a PodDisruptionBudget with `minAvailable: 5` and `maxUnavailable: 2`, during a rolling update, a node drain and a node failure.

| Arm | Total tokens | Agent time | Cost (USD equivalent) | Model rounds | Tool calls | Index build |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Read/Grep/Glob control | 361,313 | 56.3 s | $0.49 | 7.0 | 12.3 | — |
| Doktimoi 0.17.0 | 202,157 (−44.0%) | 53.9 s (−4.3%) | $0.41 (−15.6%) | 4.3 | 3.3 | 7.5 s |

Per run: the control used 361,693, 362,395 and 359,850 tokens and Doktimoi 178,626, 183,730 and 244,115; control cost $0.64, $0.42 and $0.41, Doktimoi $0.52, $0.33 and $0.39. Cost varies with cache writes, which were highest in run 1 of both arms. Indexing took 7.0, 8.2 and 7.4 s and is not in agent time.

The time saving is small: Doktimoi finished in about the same time as the control (53.9 s against 56.3 s) although it used 44% fewer tokens.

## Accuracy

A keyword screen plus a spot check of the answers found all six covering the three cases the question asks about (rolling update, node drain, node failure), with citations. The answers were not read line by line, and the ten-section checker does not apply to this question.

Audit: no failed or denied calls in the Doktimoi arm; control run 3 had two failed commands (exit code 1).

## Not checked

Whether each claim and citation is supported by its passage; the quality of the Finnish wording; whether the answers state every qualification, beyond the keyword screen.

```sh
node benchmarks/agent-benchmark.mjs --agent claude --arm both --pairs 3 --task benchmarks/meeting-question.fi.md --output benchmarks/claude/meeting-2026-12-09-windows
```
