# Claude node-api on Linux (0.21.0 development branch)

Claude Code 2.1.353, `claude-opus-5-5` at medium effort, WSL 2 Ubuntu 26.04 on a Windows 11 host,
Node 22.24.0, 22 December 2026. The pinned [node-api corpus](../../corpora/node-api/), Node.js API documentation, 20 answerable
and 5 unanswerable questions. `files` ran the agent's own file tools on an unindexed
copy, at `f343b07`; `plugin` ran Doktimoi as a plugin with its hooks at `d55cd03` later the
same day, while other heavy work ran on the computer, so times are not comparable. The runner, task and corpus are the same in both. Totals count provider input and output,
cached input once.
The plugin arm ran with `--debrief`, after each measurement and not counted. `plugin-repeat` holds
five more plugin runs of the same code. Replaces
`node-api-2026-12-19-linux` (plugin at `3dfe534`), in git history at `f97d4b3`.

| Pair | Files tokens | Plugin tokens | Change |
| --- | ---: | ---: | ---: |
| 1 | 285,451 | 87,334 | −69.4% |
| 2 | 311,237 | 85,127 | −72.6% |
| 3 | 310,701 | 116,550 | −62.5% |
| 4 | 341,552 | 83,826 | −75.5% |
| 5 | 329,492 | 121,516 | −63.1% |
| Mean | 315,687 | 98,871 | −68.7% |

Every plugin run used fewer tokens than its pair. Model rounds: 13.0 with file tools, 3.4 with the
plugin; list-price cost estimate $0.44 against $0.31 per run. The repeat used 92,081 tokens per run
(86,641, 117,859, 86,221, 83,826, 85,857) and 3.2 rounds; each run is below its files pair. The plugin
arm at `fea0c95`, before an answer showed the value of a setting the question asks for,
is in git history at `21b9118`: 96,690 tokens per run over ten runs, against 95,476 here, and 198/200.

**Accuracy.** Checker, file tools → plugin → repeat: supported 70 of 100 and review 30 in all, value missing 0,
no false absence, absent facts 25/25 in all, invalid citations 10 in all (the same key entries). The
items left for review were read by hand: 100/100 in all three.

**na-16, found and fixed the same day.** At `fea0c95`, 2 of 10 answers said when the shared pool is used
but not its default size: the excerpts name `Buffer.poolSize`, and its value stands in another section.
Replaying those ten first batches, none showed the value before and all ten do now; 10 of 10 answers
here state it. This corpus prompted the change, so these runs are not a held-out test of it.

**na-10, found and fixed the same day.** With the plugin at `f97d4b3`, 2 of 10 answers said
`util.parseArgs` fails "only when `strict` is true" and left out that `strict` is on by default
(file tools 0 of 5). In a full batch the pieces of one passage printed together or not at all, and in
those two runs the passage stating the default no longer fitted; the read hint named only its first
line, and the agents skipped it. Replaying 15 recorded batches, 0.20.4 showed the passage in 15 and
the branch in 13. Since `b43bb3b` the best piece prints within the question's own share: 15 of 15
batches, 10 of 10 answers at that commit and 10 of 10 here.

**Debriefs.** In the three read, an excerpt of na-01 started below the sentence that states the default,
so the agent needed one more read. No answer was wrong because of it.

`followups.mjs`: 10 batch and 5 read calls, all reads of a suggested file, 102 of 144 status lines
`partial output_cap`.

```sh
node benchmarks/check-token-pairs.mjs 5 benchmarks/claude/node-api-2026-12-22-linux/files benchmarks/claude/node-api-2026-12-22-linux/plugin
node benchmarks/corpora/check-answers.mjs benchmarks/corpora/node-api benchmarks/claude/node-api-2026-12-22-linux/files benchmarks/claude/node-api-2026-12-22-linux/plugin benchmarks/claude/node-api-2026-12-22-linux/plugin-repeat
node benchmarks/claude/summarize-runs.mjs benchmarks/claude/node-api-2026-12-22-linux/files benchmarks/claude/node-api-2026-12-22-linux/plugin
node benchmarks/followups.mjs benchmarks/claude/node-api-2026-12-22-linux/plugin
```
