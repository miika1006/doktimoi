# Claude open-records on Linux (0.21.0 development branch)

Claude Code 2.1.358, `claude-opus-5-6` at medium effort, WSL 2 Ubuntu 26.04 on a Windows 11 host,
Node 22.24.0, 30 December 2026. The pinned
[open-records corpus](../../corpora/open-records/), tabular open data in CSV files and a spreadsheet, 16
answerable and 4 unanswerable questions. `files` ran the agent's own file tools on an unindexed copy,
`plugin` ran Doktimoi as a plugin with its hooks. Both arms ran on the same day, one after the other, from a clone of the
development branch at `1b844037`, five pairs, without installed plugins, personal instructions or MCP
servers. Other benchmark sessions ran on the computer, so times are not comparable. Totals count provider
input and output, cached input once.
The plugin arm ran with `--debrief`, after each measurement and not counted.
The runs of the same day at `b27d09c1`, before missed lookups showed the nearest records, are in git history at `1b844037`.
Replaces `open-records-2026-12-21-linux`, in git history at `2221422f`. That run used Opus 5.5 and an earlier Claude Code, so
neither arm can be compared with it directly.
The user name in paths and file listings is replaced with `user`.

| Pair | Files tokens | Plugin tokens | Change |
| --- | ---: | ---: | ---: |
| 1 | 110,277 | 113,966 | +3.3% |
| 2 | 95,423 | 74,511 | −21.9% |
| 3 | 129,329 | 72,366 | −44.0% |
| 4 | 146,144 | 73,611 | −49.6% |
| 5 | 141,979 | 74,645 | −47.4% |
| Total | 623,152 | 409,099 | −34.4% |
| Median | 129,329 | 74,511 | −42.4% |
| Mean | 124,630 | 81,820 | −34.4% |

Means per run, files → plugin: model rounds 6.4 → 3.2, tool calls 13.8 → 3.4, list-price
cost $0.28 → $0.32, denied attempts in all 12 → 0. Index setup 2.8 s.

**Accuracy.** Checker, file tools → plugin: supported 79 → 80 of 80, absent facts 20 of 20 in both, no false
absence. The one value marked missing is the largest economy's GDP rounded
from 30.7697 to 30.77 trillion: 80 of 80 in both. The five plugin answers were read by hand in full.

Pair 1 is lost: the plugin session read the workbook without naming a sheet and needed another round for its second
sheet, while the file tools had one of their shorter runs. Ten lookups of a year that the table lacks were answered with
the years it has, and no session searched for them again.

This is the one task where the plugin costs more at list prices although it uses fewer tokens: more of its
input is new text, and cached input is cheap.

The key of or-13 leaves out one person that the spreadsheet lists.

```sh
node benchmarks/check-token-pairs.mjs 5 benchmarks/claude/open-records-2026-12-30-linux/files benchmarks/claude/open-records-2026-12-30-linux/plugin
node benchmarks/corpora/check-answers.mjs benchmarks/corpora/open-records benchmarks/claude/open-records-2026-12-30-linux/files benchmarks/claude/open-records-2026-12-30-linux/plugin
node benchmarks/claude/summarize-runs.mjs benchmarks/claude/open-records-2026-12-30-linux/files benchmarks/claude/open-records-2026-12-30-linux/plugin
node benchmarks/followups.mjs benchmarks/claude/open-records-2026-12-30-linux/plugin
```
