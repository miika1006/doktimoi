# Claude mixed-notes on Linux (0.21.0 development branch)

Claude Code 2.1.353, `claude-opus-5-5` at medium effort, WSL 2 Ubuntu 26.04 on a Windows 11 host,
Node 22.24.0, 22 December 2026. The pinned [mixed-notes corpus](../../corpora/mixed-notes/), 24 questions, 4 with no documented
answer. `files` ran the agent's own file tools on an unindexed
copy, at `f343b07`; `plugin` ran Doktimoi as a plugin with its hooks at `b43bb3b`, about 90
minutes later. The runner, task and corpus are the same in both. Totals count provider input and output,
cached input once.
The plugin arm ran with `--debrief`, after each measurement and not counted. Replaces
`mixed-notes-2026-12-19-linux` (plugin at `4bc95d1`), in git history at `f97d4b3`.

| Pair | Files tokens | Plugin tokens | Change |
| --- | ---: | ---: | ---: |
| 1 | 604,199 | 176,231 | −70.8% |
| 2 | 622,264 | 169,712 | −72.7% |
| 3 | 453,385 | 128,130 | −71.7% |
| 4 | 471,932 | 123,022 | −73.9% |
| 5 | 480,099 | 198,811 | −58.6% |
| Mean | 526,376 | 159,181 | −69.8% |

Every plugin run used fewer tokens than its pair. Model rounds: 14.4 with file tools, 4.8 with the
plugin; list-price cost estimate $0.57 against $0.40 per run.

**Accuracy.** Checker: supported 90 → 88 of 100, review 10 in both, value missing 0 → 1, uncited
0 → 1, no false absence. By hand 100/100 in both arms:

- mn-06, plugin run 2: writes "29 December 2017" where the key has 29.12.2017.
- mn-02, plugin run 1: cites the English twin page, which holds the same table row.
- mn-17: right in all ten answers, with a citation that opens. In both earlier plugin arms of the day
  one run typed the file date as 2026-10-27 instead of 2026-10-21.
- mn-18, half answered in some earlier runs, names sensor 5122 in 5 of 5 in both arms.

Absent facts: plugin 20/20. File tools 19/20 by the checker; mn-21, "answered" once, says there is
no price because use is free, a correct absence.

Earlier plugin arms the same day, not kept, were also 100/100 by hand: `f343b07` 156,891 tokens per
run, `f97d4b3` 138,829.

**Debriefs** (`plugin/*.debrief.txt`). All five sent 20 asks first and the remaining questions
in a later round, although the session hint says to send every batch at once. Others: tables cut after
their introduction, a read hint that pointed at a code sample, and English asks for a post that
exists only in Finnish.

`followups.mjs`: 15 batch and 12 read calls, 11 reads of a suggested file, 101 of 139 status lines
`partial output_cap`.

```sh
node benchmarks/check-token-pairs.mjs 5 benchmarks/claude/mixed-notes-2026-12-22-linux/files benchmarks/claude/mixed-notes-2026-12-22-linux/plugin
node benchmarks/corpora/check-answers.mjs benchmarks/corpora/mixed-notes benchmarks/claude/mixed-notes-2026-12-22-linux/files benchmarks/claude/mixed-notes-2026-12-22-linux/plugin
node benchmarks/claude/summarize-runs.mjs benchmarks/claude/mixed-notes-2026-12-22-linux/files benchmarks/claude/mixed-notes-2026-12-22-linux/plugin
node benchmarks/followups.mjs benchmarks/claude/mixed-notes-2026-12-22-linux/plugin
```
