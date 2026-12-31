# Claude open-records on Linux (0.21.0 development branch)

Claude Code 2.1.358, `claude-opus-5-6` at medium effort, WSL 2 Ubuntu 26.04 on a Windows 11 host,
Node 22.24.0, 30 December 2026. The pinned
[open-records corpus](../../corpora/open-records/), tabular open data in CSV files and a spreadsheet, 16
answerable and 4 unanswerable questions. `files` ran the agent's own file tools on an unindexed copy,
`plugin` ran Doktimoi as a plugin with its hooks. Both arms ran on the same day, one after the other, from clones of the
development branch at `1b844037` (`files`) and `4a45d576` (`plugin`), five pairs, without installed plugins, personal instructions or MCP
servers. Other benchmark sessions ran on the computer, so times are not comparable. Totals count provider
input and output, cached input once.
The plugin arm ran with `--debrief`, after each measurement and not counted.
Earlier runs of the same day are in git history: `b27d09c1`, before missed lookups showed the nearest records, at
`1b844037`, and the plugin arm of `1b844037`, before `calculate`, at `ab7468c8`.
Replaces `open-records-2026-12-21-linux`, in git history at `2221422f`. That run used Opus 5.5 and an earlier Claude Code, so
neither arm can be compared with it directly.
The user name in paths and file listings is replaced with `user`.

| Pair | Files tokens | Plugin tokens | Change |
| --- | ---: | ---: | ---: |
| 1 | 110,277 | 69,259 | −37.2% |
| 2 | 95,423 | 69,387 | −27.3% |
| 3 | 129,329 | 70,565 | −45.4% |
| 4 | 146,144 | 69,858 | −52.2% |
| 5 | 141,979 | 110,946 | −21.9% |
| Total | 623,152 | 390,015 | −37.4% |
| Median | 129,329 | 69,858 | −46.0% |
| Mean | 124,630 | 78,003 | −37.4% |

Means per run, files → plugin: model rounds 6.4 → 3.2, tool calls 13.8 → 3.2, list-price
cost $0.28 → $0.30, denied attempts in all 12 → 0. Index setup 2.0 s.

**Accuracy.** Checker, file tools → plugin: supported 79 → 68 of 80, absent facts 20 of 20 in both, no false
absence. By hand 80 of 80 in both. The 12 plugin values marked missing are per-person figures given to cents or
one decimal (53,155.55) where the key rounds to whole dollars (53,156); the file-tools value is 30.7697 trillion
given as 30.77. Answers the checker marked supported were not read by hand.

Every plugin session used `calculate` for the per-person figures and the growth, without being told to by the
skill. Pair 5 needed one more round: the session read the workbook whole, and its second
sheet came in the next call.

This is the one task where the plugin costs more at list prices although it uses fewer tokens: more of its
input is new text, and cached input is cheap.

The key of or-13 leaves out one person that the spreadsheet lists.

```sh
node benchmarks/check-token-pairs.mjs 5 benchmarks/claude/open-records-2026-12-30-linux/files benchmarks/claude/open-records-2026-12-30-linux/plugin
node benchmarks/corpora/check-answers.mjs benchmarks/corpora/open-records benchmarks/claude/open-records-2026-12-30-linux/files benchmarks/claude/open-records-2026-12-30-linux/plugin
node benchmarks/claude/summarize-runs.mjs benchmarks/claude/open-records-2026-12-30-linux/files benchmarks/claude/open-records-2026-12-30-linux/plugin
node benchmarks/followups.mjs benchmarks/claude/open-records-2026-12-30-linux/plugin
```
