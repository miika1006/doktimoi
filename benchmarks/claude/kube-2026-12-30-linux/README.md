# Claude Kubernetes review on Linux (0.21.0 development branch)

Claude Code 2.1.358, `claude-opus-5-6` at medium effort, WSL 2 Ubuntu 26.04 on a Windows 11 host,
Node 22.24.0, 30 December 2026. The [standard task](../../task.md) on the 409 pinned files. `files` ran the agent's own file tools on an unindexed copy,
`plugin` ran Doktimoi as a plugin with its hooks. Both arms ran at the same time from a clone of the
development branch at `9f5aae41`, five pairs, without installed plugins, personal instructions or MCP
servers. Other benchmark sessions ran on the computer, so times are not comparable. Totals count provider
input and output, cached input once.
The ten pairs of the same day at `b27d09c1`, before `SKILL.md` limited `unread` to when it is asked for, are in git
history at `9f5aae41`: −45.5% and −44.0%.
Replaces `kube-2026-12-22-linux`, in git history at `2221422f`. That run used Opus 5.5 and an earlier Claude Code, so
neither arm can be compared with it directly.
The user name in paths and file listings is replaced with `user`.

| Pair | Files tokens | Plugin tokens | Change |
| --- | ---: | ---: | ---: |
| 1 | 460,030 | 311,973 | −32.2% |
| 2 | 471,544 | 387,945 | −17.7% |
| 3 | 672,402 | 365,032 | −45.7% |
| 4 | 644,078 | 334,775 | −48.0% |
| 5 | 724,716 | 326,607 | −54.9% |
| Total | 2,972,770 | 1,726,332 | −41.9% |
| Median | 644,078 | 334,775 | −48.0% |
| Mean | 594,554 | 345,266 | −41.9% |

Means per run, files → plugin: model rounds 6.8 → 5.0, tool calls 22.2 → 10.2, list-price
cost $1.39 → $1.16, denied attempts in all 5 → 0. Index setup 11.1 s.

**Accuracy.** Qualifier screen (`qualifier-check.mjs`, six conditions a sound review states), file
tools → plugin: 25 → 25 of 30. By hand 25 → 26: plugin run 1 states the countdown rule and cites it at line 1701 of
`pod-v1.md`, which repeats line 1008 word for word. The condition left out is the feature gate of the StatefulSet
field, in none of the file-tools answers and 1 of 5 plugin answers.

No plugin run called `unread`, as in the earlier ten.

Not checked: whether every claim is supported by the passage it cites.

```sh
node benchmarks/check-token-pairs.mjs 5 benchmarks/claude/kube-2026-12-30-linux/files benchmarks/claude/kube-2026-12-30-linux/plugin
node benchmarks/claude/qualifier-check.mjs benchmarks/claude/kube-2026-12-30-linux/files
node benchmarks/claude/qualifier-check.mjs benchmarks/claude/kube-2026-12-30-linux/plugin
node benchmarks/claude/summarize-runs.mjs benchmarks/claude/kube-2026-12-30-linux/files benchmarks/claude/kube-2026-12-30-linux/plugin
node benchmarks/followups.mjs benchmarks/claude/kube-2026-12-30-linux/plugin
```
