# Claude node-api on Linux (0.21.0 development branch)

Claude Code 2.1.353, `claude-opus-5-5` at medium effort, WSL 2 Ubuntu 26.04 on a Windows 11 host,
Node 22.24.0, 22 December 2026. The pinned [node-api corpus](../../corpora/node-api/), Node.js API documentation, 20 answerable
and 5 unanswerable questions. `files` ran the agent's own file tools on an unindexed
copy, at `f343b07`; `plugin` ran Doktimoi as a plugin with its hooks at `21215e6` later the
same day, while other heavy work ran on the computer, so times are not comparable. The runner, task and corpus are the same in both. Totals count provider input and output,
cached input once.
The plugin arm ran with `--debrief`, after each measurement and not counted. Replaces
`node-api-2026-12-19-linux` (plugin at `3dfe534`), in git history at `f97d4b3`.

| Pair | Files tokens | Plugin tokens | Change |
| --- | ---: | ---: | ---: |
| 1 | 285,451 | 82,869 | −71.0% |
| 2 | 311,237 | 83,650 | −73.1% |
| 3 | 310,701 | 116,242 | −62.6% |
| 4 | 341,552 | 83,059 | −75.7% |
| 5 | 329,492 | 115,677 | −64.9% |
| Mean | 315,687 | 96,299 | −69.5% |

Every plugin run used fewer tokens than its pair. Model rounds: 13.0 with file tools, 3.4 with the
plugin; list-price cost estimate $0.44 against $0.29 per run. The plugin arm at `b43bb3b`, where a batch took at most 20 questions, is in git history at `80ac8c8`:
99,657 tokens per run and 113,681 in a repeat, 3.6 and 3.8 rounds.

**Accuracy.** Checker: 70 supported and 30 to review of 100 in both arms, absent facts 25/25, invalid
citations 10 in both (the same key entries). All review items were read by hand and are found:
100/100 in both arms.

**na-10, found and fixed the same day.** With the plugin at `f97d4b3`, 2 of 10 answers said
`util.parseArgs` fails "only when `strict` is true" and left out that `strict` is on by default
(file tools 0 of 5). In a full batch the pieces of one passage printed together or not at all, and in
those two runs the passage stating the default no longer fitted; the read hint named only its first
line, and the agents skipped it. Replaying 15 recorded batches, 0.20.4 showed the passage in 15 and
the branch in 13. Since `b43bb3b` the best piece prints within the question's own share: 15 of 15
batches, 10 of 10 answers at that commit and 5 of 5 here.

**Debriefs** (`plugin/*.debrief.txt`): all five sent all 25 questions in the first call. What still
cost a round: the na-01 excerpt starts just after the sentence with the default of 10 (four of five
runs), and the change history of a limit sits in a sibling section that ranks lower.

`followups.mjs`: 10 batch and 5 read calls, all reads of a suggested file, 102 of 141 status lines
`partial output_cap`.

```sh
node benchmarks/check-token-pairs.mjs 5 benchmarks/claude/node-api-2026-12-22-linux/files benchmarks/claude/node-api-2026-12-22-linux/plugin
node benchmarks/corpora/check-answers.mjs benchmarks/corpora/node-api benchmarks/claude/node-api-2026-12-22-linux/files benchmarks/claude/node-api-2026-12-22-linux/plugin
node benchmarks/claude/summarize-runs.mjs benchmarks/claude/node-api-2026-12-22-linux/files benchmarks/claude/node-api-2026-12-22-linux/plugin
node benchmarks/followups.mjs benchmarks/claude/node-api-2026-12-22-linux/plugin
```
