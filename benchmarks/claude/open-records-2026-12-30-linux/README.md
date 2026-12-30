# Claude open-records on Linux (0.21.0 development branch)

Claude Code 2.1.358, `claude-opus-5-6` at medium effort, WSL 2 Ubuntu 26.04 on a Windows 11 host,
Node 22.24.0, 30 December 2026. The pinned
[open-records corpus](../../corpora/open-records/), tabular open data in CSV files and a spreadsheet, 16
answerable and 4 unanswerable questions. `files` ran the agent's own file tools on an unindexed copy,
`plugin` ran Doktimoi as a plugin with its hooks. Both arms ran at the same time from a clone of the
development branch at `b27d09c1`, five pairs, without installed plugins, personal instructions or MCP
servers. Other benchmark sessions ran on the computer, so times are not comparable. Totals count provider
input and output, cached input once.
The plugin arm ran with `--debrief`, after each measurement and not counted.
Replaces `open-records-2026-12-21-linux`, in git history at `2221422f`. That run used Opus 5.5 and an earlier Claude Code, so
neither arm can be compared with it directly.
The user name in paths and file listings is replaced with `user`.

| Pair | Files tokens | Plugin tokens | Change |
| --- | ---: | ---: | ---: |
| 1 | 104,588 | 73,721 | −29.5% |
| 2 | 132,646 | 113,395 | −14.5% |
| 3 | 119,726 | 72,314 | −39.6% |
| 4 | 140,811 | 80,492 | −42.8% |
| 5 | 132,854 | 75,449 | −43.2% |
| Total | 630,625 | 415,371 | −34.1% |
| Median | 132,646 | 75,449 | −43.1% |
| Mean | 126,125 | 83,074 | −34.1% |

Means per run, files → plugin: model rounds 6.6 → 3.2, tool calls 12.0 → 3.4, list-price
cost $0.27 → $0.33, denied attempts in all 12 → 0. Index setup 2.9 s.

**Accuracy.** Checker, file tools → plugin: supported 75 → 78 of 80, value missing 5 → 2, no false absence,
absent facts 20 of 20 in both. The items marked missing were read by hand without seeing the arm. All are
per-capita figures computed correctly from the cited rows and rounded otherwise than the key: 80 of 80 in both.
Answers the checker marked supported were not read by hand.

This is the one task where the plugin costs more at list prices although it uses fewer tokens: more of its
input is new text, and cached input is cheap.

The key of or-13 leaves out one person that the spreadsheet lists.

```sh
node benchmarks/check-token-pairs.mjs 5 benchmarks/claude/open-records-2026-12-30-linux/files benchmarks/claude/open-records-2026-12-30-linux/plugin
node benchmarks/corpora/check-answers.mjs benchmarks/corpora/open-records benchmarks/claude/open-records-2026-12-30-linux/files benchmarks/claude/open-records-2026-12-30-linux/plugin
node benchmarks/claude/summarize-runs.mjs benchmarks/claude/open-records-2026-12-30-linux/files benchmarks/claude/open-records-2026-12-30-linux/plugin
node benchmarks/followups.mjs benchmarks/claude/open-records-2026-12-30-linux/plugin
```
