# Claude mixed-notes on Linux (0.21.0 development branch)

Claude Code 2.1.353, `claude-opus-5-5` at medium effort, WSL 2 Ubuntu 26.04 on a Windows 11 host,
Node 22.24.0, 22 December 2026. The pinned [mixed-notes corpus](../../corpora/mixed-notes/), 24 questions, 4 with no documented
answer. `files` ran the agent's own file tools on an unindexed
copy, at `f343b07`; `plugin` ran Doktimoi as a plugin with its hooks at `b7d7851` later the
same day, while other heavy work ran on the computer, so times are not comparable. The runner, task and corpus are the same in both. Totals count provider input and output,
cached input once.
The plugin arm ran with `--debrief`, after each measurement and not counted. Replaces
`mixed-notes-2026-12-19-linux` (plugin at `4bc95d1`), in git history at `f97d4b3`.

| Pair | Files tokens | Plugin tokens | Change |
| --- | ---: | ---: | ---: |
| 1 | 604,199 | 126,610 | −79.0% |
| 2 | 622,264 | 129,281 | −79.2% |
| 3 | 453,385 | 131,157 | −71.1% |
| 4 | 471,932 | 138,361 | −70.7% |
| 5 | 480,099 | 197,428 | −58.9% |
| Mean | 526,376 | 144,567 | −72.5% |

Every plugin run used fewer tokens than its pair. Model rounds: 14.4 with file tools, 4.4 with the
plugin; list-price cost estimate $0.57 against $0.41 per run.

**Accuracy.** Checker, file tools → plugin: supported 90 → 85 of 100, review 10 → 10, value missing
0 → 3, uncited 0 → 2, no false absence. Every flagged item was read by hand: 100/100 in both. mn-06
writes "29 December 2017" where the key has 29.12.2017; mn-11, mn-12, mn-19 and mn-24 cite another passage or
the page in the other language. mn-15 and mn-16, each missed once in the ten runs before, are right in 5 of 5.

Absent facts: plugin 20/20. File tools 19/20 by the checker; mn-21, "answered" once, says there is
no price because use is free, a correct absence.

The plugin arm at `0d5bbd9`, before read hints named what an answer lacks and tables kept a row with their header,
is in git history at `da47730`: 153,775 tokens per run over ten runs, 198/200. Tables in this corpus
were among the cases looked at for that change, so it is not a held-out test of it.

`followups.mjs`: 14 batch and 9 read calls, all reads of a suggested file, 101 of 147 status lines
`partial output_cap`.

```sh
node benchmarks/check-token-pairs.mjs 5 benchmarks/claude/mixed-notes-2026-12-22-linux/files benchmarks/claude/mixed-notes-2026-12-22-linux/plugin
node benchmarks/corpora/check-answers.mjs benchmarks/corpora/mixed-notes benchmarks/claude/mixed-notes-2026-12-22-linux/files benchmarks/claude/mixed-notes-2026-12-22-linux/plugin
node benchmarks/claude/summarize-runs.mjs benchmarks/claude/mixed-notes-2026-12-22-linux/files benchmarks/claude/mixed-notes-2026-12-22-linux/plugin
node benchmarks/followups.mjs benchmarks/claude/mixed-notes-2026-12-22-linux/plugin
```
