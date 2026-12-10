# Plugin arm on the held-out review, Windows

9 December 2026, Doktimoi 0.17.0 (`d638f53`) run as a real plugin (`--arm plugin`: hooks, the Skill tool and `bin/doktimoi` live), Claude Code 2.1.340, `claude-opus-5-5` at medium effort, Windows 11 Pro (10.0.26200), Node 26.13.0. Lexical retrieval, a prebuilt index. The prompt has no batching instruction and does not name Doktimoi or its skill. Three runs of [heldout-task.md](../../heldout-task.md), the ten-question batch-platform review, on the pinned 409-file Kubernetes corpus. The controls are the same-day arms in [heldout-2026-12-09-windows](../heldout-2026-12-09-windows/README.md) (ordinary file tools, no batching instruction).

| Arm | Total tokens | Agent time | Cost (USD equivalent) | Model rounds |
| --- | ---: | ---: | ---: | ---: |
| Read/Grep/Glob control | 651,935 | 86.5 s | $0.71 | 10.7 |
| [Doktimoi arm, prompt names the skill](../heldout-2026-12-09-windows/README.md) | 431,301 | 78.2 s | $0.71 | 6.3 |
| Plugin, prompt without Doktimoi | 385,384 (−40.9%) | 76.2 s (−11.9%) | $0.657 (−7.5%) | 6.0 |

Per run: 376,999, 392,655 and 386,497 tokens at $0.60, $0.70 and $0.67. Index building took 6.7, 6.7 and 7.1 s and is not in agent time. The cost saving is small: it is within the spread of the control runs ($0.66–0.74).

## Did the plugin work

In 3 of 3 runs the agent loaded the skill once and ran Doktimoi (7 commands each), although the prompt does not name it. The bare `doktimoi` launcher from `bin/` was never used (0.17.0; 0.17.1 names the Bash tool in the session text on Windows, checked by `plugin-smoke.mjs` but not rerun here).

## Accuracy

`check-answers.mjs`: all three answers have ten sections and only existing citation ranges (valid ranges 3/3; the control arm had 1/3 and the Doktimoi arm 3/3). All three exceed the requested word range (1,580–1,744 words). **Only run 1 says the Pod Security Admission page is absent from the pinned corpus**; in the control and Doktimoi arms all six answers say so. Runs 2 and 3 do not state that gap anywhere (a keyword search of the answers).

## Not checked

Whether each claim is supported by the passage it cites, claim by claim. Whether points an answer calls absent are documented in the corpus was not checked either. One task, three runs.

```sh
node benchmarks/agent-benchmark.mjs --agent claude --arm plugin --pairs 3 --task benchmarks/heldout-task.md --output benchmarks/claude/heldout-plugin-2026-12-09-windows
node benchmarks/check-answers.mjs benchmarks/claude/heldout-plugin-2026-12-09-windows
```
