# Plugin arm on the Finnish meeting question, Windows

9 December 2026, Doktimoi 0.17.0 (`d638f53`) run as a real plugin (`--arm plugin`: hooks, the Skill tool and `bin/doktimoi` live), Claude Code 2.1.340, `claude-opus-5-5` at medium effort, Windows 11 Pro (10.0.26200), Node 26.13.0. Lexical retrieval, a prebuilt index. The prompt has no batching instruction and does not name Doktimoi or its skill. Three runs of the Finnish [meeting question](../../meeting-question.fi.md) over the pinned 409-file Kubernetes corpus: six replicas, a PodDisruptionBudget with `minAvailable: 5` and `maxUnavailable: 2`, during a rolling update, a node drain and a node failure. The controls are the same-day arms in [meeting-2026-12-09-windows](../meeting-2026-12-09-windows/README.md) (ordinary file tools, no batching instruction).

| Arm | Total tokens | Agent time | Cost (USD equivalent) | Model rounds |
| --- | ---: | ---: | ---: | ---: |
| Read/Grep/Glob control | 361,313 | 56.3 s | $0.49 | 7.0 |
| [Doktimoi arm, prompt names the skill](../meeting-2026-12-09-windows/README.md) | 202,157 | 53.9 s | $0.41 | 4.3 |
| Plugin, prompt without Doktimoi | 156,821 (−56.6%) | 46.9 s (−16.7%) | $0.319 (−34.6%) | 3.3 |

Per run: 190,168, 137,563 and 142,733 tokens at $0.34, $0.29 and $0.33. Index building took 6.2, 6.4 and 6.3 s and is not in agent time.

## Did the plugin work

In 3 of 3 runs the agent loaded the skill once and ran Doktimoi (3, 2 and 3 commands), although the prompt does not name it. The bare `doktimoi` launcher from `bin/` was never used (0.17.0; 0.17.1 names the Bash tool in the session text on Windows, checked by `plugin-smoke.mjs` but not rerun here).

## Accuracy

All three answers cover the three cases the question asks about (rolling update, node drain, node failure), checked by a keyword screen and a spot check, not line by line. The answers are 532–673 words.

## Not checked

Whether each claim is supported by the passage it cites; whether the numbers in the answers are right beyond the keyword screen. One task, three runs.

```sh
node benchmarks/agent-benchmark.mjs --agent claude --arm plugin --pairs 3 --task benchmarks/meeting-question.fi.md --output benchmarks/claude/meeting-plugin-2026-12-09-windows
```
