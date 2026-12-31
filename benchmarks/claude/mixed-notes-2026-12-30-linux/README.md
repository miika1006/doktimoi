# Claude mixed-notes on Linux (0.21.0 development branch)

Claude Code 2.1.358, `claude-opus-5-6` at medium effort, WSL 2 Ubuntu 26.04 on a Windows 11 host,
Node 22.24.0, 30 December 2026. The pinned
[mixed-notes corpus](../../corpora/mixed-notes/), Finnish and English notes, 20 answerable and 4
unanswerable questions. `files` ran the agent's own file tools on an unindexed copy,
`plugin` ran Doktimoi as a plugin with its hooks. Both arms ran at the same time from a clone of the
development branch at `b27d09c1`, five pairs, without installed plugins, personal instructions or MCP
servers. Other benchmark sessions ran on the computer, so times are not comparable. Totals count provider
input and output, cached input once.
The plugin arm ran with `--debrief`, after each measurement and not counted.
Replaces `mixed-notes-2026-12-22-linux`, in git history at `2221422f`. That run used Opus 5.5 and an earlier Claude Code, so
neither arm can be compared with it directly.
The user name in paths and file listings is replaced with `user`.

| Pair | Files tokens | Plugin tokens | Change |
| --- | ---: | ---: | ---: |
| 1 | 327,557 | 199,743 | −39.0% |
| 2 | 249,309 | 205,345 | −17.6% |
| 3 | 171,878 | 196,024 | +14.0% |
| 4 | 296,658 | 127,207 | −57.1% |
| 5 | 228,459 | 120,151 | −47.4% |
| Total | 1,273,861 | 848,470 | −33.4% |
| Median | 249,309 | 196,024 | −21.4% |
| Mean | 254,772 | 169,694 | −33.4% |

Means per run, files → plugin: model rounds 5.0 → 3.6, tool calls 15.4 → 4.8, list-price
cost $0.79 → $0.68, denied attempts in all 8 → 0. Index setup 2.9 s.

**Pair 3 used more tokens with the plugin**, the only lost pair of the 40 in this series. Its file-tools run
is the cheapest of the five: it read 20 short pages in parallel in one round and answered in the fourth round, where the
others took five or six. The plugin run is at the median of its arm.

**Accuracy.** Checker, equal for the answerable questions: 85 supported, 10 for review and 5 with a value
missing of 100, no false absence. The items not marked supported were read by hand without seeing the arm:
the main answer is right in 100 of 100 in both. The missing value is mn-06, where the answers write "29 December
2017" and the key 29.12.2017. Absent facts by the checker 15 → 18 of 20; the rest are mn-21, where the answers say
that there is no price because use is free, a correct absence. Answers the checker marked supported were
not read by hand.

```sh
node benchmarks/check-token-pairs.mjs 5 benchmarks/claude/mixed-notes-2026-12-30-linux/files benchmarks/claude/mixed-notes-2026-12-30-linux/plugin
node benchmarks/corpora/check-answers.mjs benchmarks/corpora/mixed-notes benchmarks/claude/mixed-notes-2026-12-30-linux/files benchmarks/claude/mixed-notes-2026-12-30-linux/plugin
node benchmarks/claude/summarize-runs.mjs benchmarks/claude/mixed-notes-2026-12-30-linux/files benchmarks/claude/mixed-notes-2026-12-30-linux/plugin
node benchmarks/followups.mjs benchmarks/claude/mixed-notes-2026-12-30-linux/plugin
```
