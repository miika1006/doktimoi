# Claude mixed-notes on Linux (0.21.0 development branch)

Claude Code 2.1.353, `claude-opus-5-5` at medium effort, WSL 2 Ubuntu 26.04 on a Windows 11 host,
Node 22.24.0, 22 December 2026. The pinned [mixed-notes corpus](../../corpora/mixed-notes/), 24 questions, 4 with no documented
answer. `files` ran the agent's own file tools on an unindexed
copy, at `f343b07`; `plugin` ran Doktimoi as a plugin with its hooks at `21215e6` later the
same day, while other heavy work ran on the computer, so times are not comparable. The runner, task and corpus are the same in both. Totals count provider input and output,
cached input once.
The plugin arm ran with `--debrief`, after each measurement and not counted. Replaces
`mixed-notes-2026-12-19-linux` (plugin at `4bc95d1`), in git history at `f97d4b3`.

| Pair | Files tokens | Plugin tokens | Change |
| --- | ---: | ---: | ---: |
| 1 | 604,199 | 133,567 | −77.9% |
| 2 | 622,264 | 124,826 | −79.9% |
| 3 | 453,385 | 179,180 | −60.5% |
| 4 | 471,932 | 174,059 | −63.1% |
| 5 | 480,099 | 160,503 | −66.6% |
| Mean | 526,376 | 154,427 | −70.7% |

Every plugin run used fewer tokens than its pair. Model rounds: 14.4 with file tools, 4.6 with the
plugin; list-price cost estimate $0.57 against $0.41 per run.

**Accuracy.** Checker: supported 90 → 87 of 100, review 10 in both, value missing 0 → 2, uncited
0 → 1, no false absence. Every item the checker flags was read by hand and is found, so 100/100 in
both arms:

- mn-06, plugin runs 1 and 2: write "29 December 2017" where the key has 29.12.2017.
- mn-11, plugin run 1: cites the English twin page, which holds the same table row.
- mn-18, half answered in some earlier runs, names sensor 5122 in 5 of 5 in both arms.

Absent facts: plugin 20/20. File tools 19/20 by the checker; mn-21, "answered" once, says there is
no price because use is free, a correct absence.

The plugin arm at `b43bb3b`, where a batch took at most 20 questions, is in git history at `80ac8c8`:
159,181 tokens per run, 4.8 rounds, 100/100.

**Debriefs** (`plugin/*.debrief.txt`). All five sent every question in the first call. What still
cost rounds: excerpts that held only a post's YAML front matter, a table cut before the asked row, a
read hint that pointed at a code sample, and English asks for a post that exists only in Finnish.

`followups.mjs`: 14 batch and 10 read calls, all reads of a suggested file, 104 of 149 status lines
`partial output_cap`.

```sh
node benchmarks/check-token-pairs.mjs 5 benchmarks/claude/mixed-notes-2026-12-22-linux/files benchmarks/claude/mixed-notes-2026-12-22-linux/plugin
node benchmarks/corpora/check-answers.mjs benchmarks/corpora/mixed-notes benchmarks/claude/mixed-notes-2026-12-22-linux/files benchmarks/claude/mixed-notes-2026-12-22-linux/plugin
node benchmarks/claude/summarize-runs.mjs benchmarks/claude/mixed-notes-2026-12-22-linux/files benchmarks/claude/mixed-notes-2026-12-22-linux/plugin
node benchmarks/followups.mjs benchmarks/claude/mixed-notes-2026-12-22-linux/plugin
```
