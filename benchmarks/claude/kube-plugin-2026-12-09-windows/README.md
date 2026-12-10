# Plugin arm on the Kubernetes production review, Windows

9 December 2026, Doktimoi 0.17.0 (`d638f53`) run as a real plugin (`--arm batch-plugin`: hooks, the Skill tool and `bin/doktimoi` live), Claude Code 2.1.340, `claude-opus-5-5` at medium effort, Windows 11 Pro (10.0.26200), Node 26.13.0. Lexical retrieval, a prebuilt index. The prompt carries the one-sentence instruction to group independent calls but does not name Doktimoi or its skill, so the session context has to lead the agent to the skill, as it would for a user. Three runs of [the task](../../task.md) on the pinned 409-file Kubernetes corpus. The controls are the same-day arms in [kube-2026-12-09-windows](../kube-2026-12-09-windows/README.md), run earlier the same day on the same machine and setup.

| Arm | Total tokens | Agent time | Cost (USD equivalent) | Model rounds | Screened qualifications |
| --- | ---: | ---: | ---: | ---: | ---: |
| Batched file tools | 861,577 | 129.8 s | $0.93 | 12.7 | 14/18 |
| [Batched Doktimoi, prompt names the skill](../kube-2026-12-09-windows/README.md) | 326,401 | 73.5 s | $0.64 | 5.7 | 13/18 |
| Plugin, prompt without Doktimoi | 437,654 (−49.2%) | 79.2 s (−39.0%) | $0.715 (−23.2%) | 6.7 | 12/18 |

Per run: 381,396, 527,837 and 403,730 tokens at $0.65, $0.75 and $0.75. Index building took 7.4, 6.9 and 7.0 s and is not in agent time.

## Did the plugin work

In 3 of 3 runs the agent loaded the skill once and ran Doktimoi (7, 9 and 7 commands), although the prompt does not name it. The bare `doktimoi` launcher from `bin/` was never used: the agents ran Doktimoi through `node` and the script path, so the launcher and its hook approval were not what delivered the result (0.17.0; 0.17.1 names the Bash tool in the session text on Windows, checked by `plugin-smoke.mjs` but not rerun here).

## Accuracy

All three answers have ten sections and only existing citation ranges (`check-answers.mjs`), and all three exceed the requested 900–1400 words (1,483–1,702 words). Qualifiers ([qualifier-check.mjs](../qualifier-check.mjs), six conditions per answer, 18 per arm): 12. All three answers miss the StatefulSet feature gate and the line-1008 countdown; the other four conditions are met in every run. The same screen gave 13 for the Doktimoi arm, 14 for batched file tools and 13 for ordinary file tools, so the plugin arm is one to two conditions lower; with three runs per arm that is within the spread between runs, but it is not a measured equal.

## Not checked

Whether each claim is supported by the passage it cites, and whether the memos are right claim by claim; the screen checks six named conditions only. One task, three runs.

```sh
node benchmarks/agent-benchmark.mjs --agent claude --arm batch-plugin --pairs 3 --output benchmarks/claude/kube-plugin-2026-12-09-windows
node benchmarks/check-answers.mjs benchmarks/claude/kube-plugin-2026-12-09-windows
node benchmarks/claude/qualifier-check.mjs benchmarks/claude/kube-plugin-2026-12-09-windows
```
