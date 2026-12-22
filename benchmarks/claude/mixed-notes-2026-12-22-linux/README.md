# Claude mixed-notes on Linux (0.21.0 development branch)

Claude Code 2.1.353, `claude-opus-5-5` at medium effort, WSL 2 Ubuntu 26.04 on a Windows 11 host,
Node 22.24.0, 22 December 2026. The pinned [mixed-notes corpus](../../corpora/mixed-notes/), 24 questions, 4 with no documented
answer. `files` ran the agent's own file tools on an unindexed
copy, at `f343b07`; `plugin` ran Doktimoi as a plugin with its hooks at `fea0c95` later the
same day, while other heavy work ran on the computer, so times are not comparable. The runner, task and corpus are the same in both. Totals count provider input and output,
cached input once.
The plugin arm ran with `--debrief`, after each measurement and not counted. `plugin-repeat` holds
five more plugin runs of the same code. Replaces
`mixed-notes-2026-12-19-linux` (plugin at `4bc95d1`), in git history at `f97d4b3`.

| Pair | Files tokens | Plugin tokens | Change |
| --- | ---: | ---: | ---: |
| 1 | 604,199 | 176,840 | −70.7% |
| 2 | 622,264 | 144,228 | −76.8% |
| 3 | 453,385 | 134,641 | −70.3% |
| 4 | 471,932 | 132,076 | −72.0% |
| 5 | 480,099 | 179,643 | −62.6% |
| Mean | 526,376 | 153,486 | −70.8% |

Every plugin run used fewer tokens than its pair. Model rounds: 14.4 with file tools, 4.4 with the
plugin; list-price cost estimate $0.57 against $0.43 per run. The repeat used 144,184 tokens per run
(133,656, 136,598, 139,351, 133,549, 177,766) and 4.2 rounds; each run is below its files pair.

**Accuracy.** Checker, file tools → plugin → repeat: supported 90 → 88 → 82 of 100, review 10 in all, value
missing 0 → 1 → 4, uncited 0 → 1 → 4, no false absence. Flagged items were read by hand, and mn-13,
mn-15, mn-16 and mn-17 in every run: file tools 100/100, plugin 99/100, repeat 100/100.

- mn-13, plugin run 1: gives 500 as the page size of an example only; the page says it is fixed at 500.
  The checker counts it as found.
- mn-17: the answer is right in 10 of 10, but three cite its page with a wrong date in the file name
  (2026-10-27 or 2026-10-28 for 2026-10-21). The search printed the right name; the agents copied it wrong. No
  earlier arm or file-tools run did this.
- mn-06 writes "29 December 2017" where the key has 29.12.2017; mn-13 also cites the page in the other
  language.
- mn-16: the date a later page moved is right in 10 of 10. At `9b69c03`, two of five answers gave the
  old date because the agents skipped the read hint naming that page; the skill now says when to follow it.

Absent facts: plugin 40/40. File tools 19/20 by the checker; mn-21, "answered" once, says there is
no price because use is free, a correct absence.

The plugin arm at `b7d7851`, before the skill told agents to ask in the question's own words and long HTML blocks were indexed in parts,
is in git history at `38eb23a`: 144,567 tokens per run, 100/100. mn-16 prompted the rule on read hints,
so this is not a held-out test of it.

`followups.mjs`: 14 batch and 12 read calls, all reads of a suggested file, 131 of 160 status lines
`partial output_cap`.

```sh
node benchmarks/check-token-pairs.mjs 5 benchmarks/claude/mixed-notes-2026-12-22-linux/files benchmarks/claude/mixed-notes-2026-12-22-linux/plugin
node benchmarks/corpora/check-answers.mjs benchmarks/corpora/mixed-notes benchmarks/claude/mixed-notes-2026-12-22-linux/files benchmarks/claude/mixed-notes-2026-12-22-linux/plugin benchmarks/claude/mixed-notes-2026-12-22-linux/plugin-repeat
node benchmarks/claude/summarize-runs.mjs benchmarks/claude/mixed-notes-2026-12-22-linux/files benchmarks/claude/mixed-notes-2026-12-22-linux/plugin
node benchmarks/followups.mjs benchmarks/claude/mixed-notes-2026-12-22-linux/plugin
```
