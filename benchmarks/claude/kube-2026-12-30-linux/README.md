# Claude Kubernetes review on Linux (0.21.0 development branch)

Claude Code 2.1.358, `claude-opus-5-6` at medium effort, WSL 2 Ubuntu 26.04 on a Windows 11 host,
Node 22.24.0, 30 December 2026. The [standard task](../../task.md) on the 409 pinned files. `files` ran the agent's own file tools on an unindexed copy,
`plugin` ran Doktimoi as a plugin with its hooks. Both arms ran at the same time from a clone of the
development branch at `b27d09c1`, five pairs, without installed plugins, personal instructions or MCP
servers. Other benchmark sessions ran on the computer, so times are not comparable. Totals count provider
input and output, cached input once.
`files-repeat` and `plugin-repeat` hold five more pairs of the same code, made because the first five
raised a question about accuracy.
Replaces `kube-2026-12-22-linux`, in git history at `2221422f`. That run used Opus 5.5 and an earlier Claude Code, so
neither arm can be compared with it directly.
The user name in paths and file listings is replaced with `user`.

| Pair | Files tokens | Plugin tokens | Change |
| --- | ---: | ---: | ---: |
| 1 | 715,210 | 317,156 | −55.7% |
| 2 | 766,654 | 369,359 | −51.8% |
| 3 | 609,830 | 365,347 | −40.1% |
| 4 | 647,481 | 375,239 | −42.0% |
| 5 | 553,385 | 366,189 | −33.8% |
| Total | 3,292,560 | 1,793,290 | −45.5% |
| Median | 647,481 | 366,189 | −43.4% |
| Mean | 658,512 | 358,658 | −45.5% |

Means per run, files → plugin: model rounds 7.2 → 5.0, tool calls 28.8 → 10.6, list-price
cost $1.47 → $1.19, denied attempts in all 6 → 0. Index setup 11.5 s.

Repeat:

| Pair | Files tokens | Plugin tokens | Change |
| --- | ---: | ---: | ---: |
| 1 | 589,600 | 343,607 | −41.7% |
| 2 | 506,228 | 333,131 | −34.2% |
| 3 | 666,401 | 301,942 | −54.7% |
| 4 | 567,281 | 474,100 | −16.4% |
| 5 | 889,776 | 350,861 | −60.6% |
| Total | 3,219,286 | 1,803,641 | −44.0% |
| Median | 589,600 | 343,607 | −41.7% |
| Mean | 643,857 | 360,728 | −44.0% |

Means per run, files → plugin: model rounds 7.6 → 5.2, tool calls 30.4 → 10.0, list-price
cost $1.48 → $1.10, denied attempts in all 9 → 0. Index setup 13.8 s.

**Accuracy.** Qualifier screen (`qualifier-check.mjs`, six conditions a sound review states), file
tools → plugin: 25 → 26 of 30, in the repeat 25 in both. In the first five pairs the
items the screen marks missing were read by hand: 27 → 26 of 30. File-tools run 2 names the
"feature-gate" with a hyphen, and run 4 states the countdown rule without citing line 1008.

The only condition the plugin arm leaves out is the feature gate of the StatefulSet field. By hand
it is in 2 of 5 file-tools answers and 1 of 5 plugin answers, and in 1 of 5 of each in the repeat, so the
difference did not repeat. The text was on screen in all ten runs of the first series: the agents saw it and
left it out.

Not checked: whether every claim is supported by the passage it cites.

```sh
node benchmarks/check-token-pairs.mjs 5 benchmarks/claude/kube-2026-12-30-linux/files benchmarks/claude/kube-2026-12-30-linux/plugin
node benchmarks/check-token-pairs.mjs 5 benchmarks/claude/kube-2026-12-30-linux/files-repeat benchmarks/claude/kube-2026-12-30-linux/plugin-repeat
node benchmarks/claude/qualifier-check.mjs benchmarks/claude/kube-2026-12-30-linux/files
node benchmarks/claude/qualifier-check.mjs benchmarks/claude/kube-2026-12-30-linux/plugin
node benchmarks/claude/qualifier-check.mjs benchmarks/claude/kube-2026-12-30-linux/files-repeat
node benchmarks/claude/qualifier-check.mjs benchmarks/claude/kube-2026-12-30-linux/plugin-repeat
node benchmarks/claude/summarize-runs.mjs benchmarks/claude/kube-2026-12-30-linux/files benchmarks/claude/kube-2026-12-30-linux/plugin benchmarks/claude/kube-2026-12-30-linux/files-repeat benchmarks/claude/kube-2026-12-30-linux/plugin-repeat
node benchmarks/followups.mjs benchmarks/claude/kube-2026-12-30-linux/plugin
```
