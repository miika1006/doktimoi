# Plugin arm on the receipt question, Windows

9 December 2026, Doktimoi 0.17.0 (`d638f53`) run as a real plugin (`--arm batch-plugin`: hooks, the Skill tool and `bin/doktimoi` live), Claude Code 2.1.340, `claude-opus-5-5` at medium effort, Windows 11 Pro (10.0.26200), Node 26.13.0. Lexical retrieval, a prebuilt index. The prompt carries the one-sentence instruction to group independent calls but does not name Doktimoi or its skill. Three runs of the English [receipt comparison](../../finnish-dispatch/receipts.en.md) on the 441-file Finnish dispatch archive, which has an exact nine-field answer key. The controls are the same-day arms in [receipts-2026-12-09-windows](../receipts-2026-12-09-windows/README.md).

| Arm | Exact answers | Total tokens | Agent time | Cost (USD equivalent) | Model rounds |
| --- | ---: | ---: | ---: | ---: | ---: |
| Batched file tools | 3/3 | 314,605 | 26.9 s | $0.29 | 6.7 |
| [Batched Doktimoi, prompt names the skill](../receipts-2026-12-09-windows/README.md) | 3/3 | 197,974 | 25.8 s | $0.20 | 4.7 |
| Plugin, prompt without Doktimoi | 3/3 | 179,876 (−42.8%) | 23.3 s (−13.4%) | $0.215 (−25.9%) | 4.3 |

Per run: 164,810, 165,230 and 209,589 tokens at $0.21, $0.21 and $0.23, in 4, 4 and 5 model rounds. Index building took 7.5, 6.2 and 5.7 s and is not in agent time.

## Did the plugin work

In 3 of 3 runs the agent loaded the skill once and ran Doktimoi (3, 3 and 4 commands), although the prompt does not name it. The bare `doktimoi` launcher from `bin/` was never used (0.17.0; 0.17.1 names the Bash tool in the session text on Windows, checked by `plugin-smoke.mjs` but not rerun here).

## Accuracy

Graded with `finnish-dispatch/check.mjs --receipts`: all three answers have every value and source correct.

## Not checked

Whether each cited source alone supports its value; the checker compares values and source paths with the key. One synthetic corpus and one task, three runs.

```sh
node benchmarks/agent-benchmark.mjs --agent claude --arm batch-plugin --pairs 3 --task benchmarks/finnish-dispatch/receipts.en.md --corpus "$DISPATCH" --output benchmarks/claude/receipts-plugin-2026-12-09-windows
node benchmarks/finnish-dispatch/check.mjs --receipts benchmarks/claude/receipts-plugin-2026-12-09-windows
```
