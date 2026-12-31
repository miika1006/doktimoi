# Claude Kubernetes review on Linux (0.21.0 development branch)

Claude Code 2.1.358, `claude-opus-5-6` at medium effort, WSL 2 Ubuntu 26.04 on a Windows 11 host,
Node 22.24.0. The [standard task](../../task.md) on the 409 pinned files. `files` ran the agent's own file tools on an unindexed copy on
30 December 2026, `plugin` ran Doktimoi as a plugin with its hooks on 31 December from a clone of the
development branch at `a90f4174`. Five runs an arm with the same runner, without installed plugins, personal
instructions or MCP servers. The arms ran on different days, so the pair numbers only join runs of equal rank. Other
benchmark sessions ran on the computer, so times are not comparable. Totals count provider input and output, cached input once.
The plugin arm replaces the one of 30 December at `9f5aae41` (−41.9%, 26 of 30 conditions by hand), made before a `read` of several
references could print 28,000 bytes. It is in git history at `c34c8457`.
The user name in paths and file listings is replaced with `user`.

| Pair | Files tokens | Plugin tokens | Change |
| --- | ---: | ---: | ---: |
| 1 | 460,030 | 257,709 | −44.0% |
| 2 | 471,544 | 489,598 | +3.8% |
| 3 | 672,402 | 345,495 | −48.6% |
| 4 | 644,078 | 387,623 | −39.8% |
| 5 | 724,716 | 268,274 | −63.0% |
| Total | 2,972,770 | 1,748,699 | −41.2% |
| Median | 644,078 | 345,495 | −46.4% |
| Mean | 594,554 | 349,740 | −41.2% |

Means per run, files → plugin: model rounds 6.8 → 4.8, tool calls 22.2 → 9.8, list-price
cost $1.39 → $1.16, denied attempts in all 5 → 0. Index setup 13.8 s.

**Lost pair.** Plugin run 2 took six rounds, the most of its arm, and searched for the reclaim policy and base64 in Secrets
again in rounds 3 and 4. None of its reads was cut. The file-tools run beside it is the second cheapest of its arm.

**Accuracy.** Qualifier screen (`qualifier-check.mjs`, six conditions a sound review states), file
tools → plugin: 25 → 25 of 30. By hand 25 → 26: plugin run 2 states the countdown rule and cites it at line 1701 of
`pod-v1.md`, which repeats line 1008 word for word. The condition left out is the feature gate of the StatefulSet
field, in none of the file-tools answers and 1 of 5 plugin answers.

**The longer read.** Reads that stopped at the output limit fell from 6, with 7 references left out, to none. Rounds fell from 5.0 to 4.8
and tokens rose by 1.3%, both within the spread between runs.

No plugin run called `unread`.

Not checked: whether every claim is supported by the passage it cites.

```sh
node benchmarks/check-token-pairs.mjs 5 benchmarks/claude/kube-2026-12-30-linux/files benchmarks/claude/kube-2026-12-30-linux/plugin
node benchmarks/claude/qualifier-check.mjs benchmarks/claude/kube-2026-12-30-linux/files
node benchmarks/claude/qualifier-check.mjs benchmarks/claude/kube-2026-12-30-linux/plugin
node benchmarks/claude/summarize-runs.mjs benchmarks/claude/kube-2026-12-30-linux/files benchmarks/claude/kube-2026-12-30-linux/plugin
node benchmarks/followups.mjs benchmarks/claude/kube-2026-12-30-linux/plugin
```
