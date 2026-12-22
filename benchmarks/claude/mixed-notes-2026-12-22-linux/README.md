# Claude mixed-notes on Linux (0.21.0 development branch)

Claude Code 2.1.353, `claude-opus-5-5` at medium effort, WSL 2 Ubuntu 26.04 on a Windows 11 host,
Node 22.24.0, 22 December 2026. The pinned [mixed-notes corpus](../../corpora/mixed-notes/), 24 questions, 4 with no documented
answer. `files` ran the agent's own file tools on an unindexed
copy, at `f343b07`; `plugin` ran Doktimoi as a plugin with its hooks at `0d5bbd9` later the
same day, while other heavy work ran on the computer, so times are not comparable. The runner, task and corpus are the same in both. Totals count provider input and output,
cached input once.
The plugin arm ran with `--debrief`, after each measurement and not counted. `plugin-repeat` holds
five more plugin runs of the same code. Replaces
`mixed-notes-2026-12-19-linux` (plugin at `4bc95d1`), in git history at `f97d4b3`.

| Pair | Files tokens | Plugin tokens | Change |
| --- | ---: | ---: | ---: |
| 1 | 604,199 | 129,475 | −78.6% |
| 2 | 622,264 | 124,167 | −80.0% |
| 3 | 453,385 | 208,055 | −54.1% |
| 4 | 471,932 | 136,744 | −71.0% |
| 5 | 480,099 | 180,637 | −62.4% |
| Mean | 526,376 | 155,816 | −70.4% |

Every plugin run used fewer tokens than its pair. Model rounds: 14.4 with file tools, 4.6 with the
plugin; list-price cost estimate $0.57 against $0.41 per run. The repeat used 151,733 tokens
per run (88,370, 174,746, 130,259, 164,600, 200,688) and 4.6 rounds; each run is below its files pair.

**Accuracy.** Checker, file tools → plugin → repeat: supported 90 → 84 → 90 of 100, review 10 → 7 → 9,
value missing 0 → 3 → 0, uncited 0 → 6 → 1, no false absence. Every flagged item was read by hand: file
tools 100/100, plugin 98/100, repeat 100/100. Both misses are in plugin run 5:

- mn-16: gives the removal date first announced, 20.10.2026; a later post moved it to 13.4.2027.
- mn-15: names one of the three groups of interfaces removed in 2027. The checker passes it.

The first batch named that later post as the read for mn-16, as it did before the change, and the
agent skipped it because two excerpts agreed on the old date. The repeat has both right in 5 of 5,
so the drop is not confirmed. The other flagged items are right: mn-06 writes "29 December 2017"
where the key has 29.12.2017, and mn-01, mn-16 (run 1), mn-19 and mn-24 cite another passage or the
page in the other language.

Absent facts: plugin 40/40. File tools 19/20 by the checker; mn-21, "answered" once, says there is
no price because use is free, a correct absence.

The plugin arm at `21215e6`, before cut excerpts showed where their subject starts, is in git
history at `27234b1`: 154,427 tokens per run, 4.6 rounds, 100/100.

**What the change did.** The first batch now shows the body of the post behind mn-05 in 5 of 5 runs
(3 of 5 before), where it could show only the post's YAML front matter.

**Debriefs** (`plugin*/*.debrief.txt`). What still cost rounds in the runs read: a table cut before the
asked row, a page that holds only front matter, and English asks for a post that exists only in Finnish.

`followups.mjs`: 14 batch and 12 read calls, 10 reads of a suggested file, 103 of 150 status lines
`partial output_cap`.

```sh
node benchmarks/check-token-pairs.mjs 5 benchmarks/claude/mixed-notes-2026-12-22-linux/files benchmarks/claude/mixed-notes-2026-12-22-linux/plugin
node benchmarks/corpora/check-answers.mjs benchmarks/corpora/mixed-notes benchmarks/claude/mixed-notes-2026-12-22-linux/files benchmarks/claude/mixed-notes-2026-12-22-linux/plugin benchmarks/claude/mixed-notes-2026-12-22-linux/plugin-repeat
node benchmarks/claude/summarize-runs.mjs benchmarks/claude/mixed-notes-2026-12-22-linux/files benchmarks/claude/mixed-notes-2026-12-22-linux/plugin
node benchmarks/followups.mjs benchmarks/claude/mixed-notes-2026-12-22-linux/plugin
```
