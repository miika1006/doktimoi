# Claude node-api on Linux (0.21.0 development branch)

Claude Code 2.1.353, `claude-opus-5-5` at medium effort, WSL 2 Ubuntu 26.04 on a Windows 11 host,
Node 22.24.0, 22 December 2026. The pinned [node-api corpus](../../corpora/node-api/), Node.js API documentation, 20 answerable
and 5 unanswerable questions. `files` ran the agent's own file tools on an unindexed
copy, at `f343b07`; `plugin` ran Doktimoi as a plugin with its hooks at `fea0c95` later the
same day, while other heavy work ran on the computer, so times are not comparable. The runner, task and corpus are the same in both. Totals count provider input and output,
cached input once.
The plugin arm ran with `--debrief`, after each measurement and not counted. `plugin-repeat` holds
five more plugin runs of the same code. Replaces
`node-api-2026-12-19-linux` (plugin at `3dfe534`), in git history at `f97d4b3`.

| Pair | Files tokens | Plugin tokens | Change |
| --- | ---: | ---: | ---: |
| 1 | 285,451 | 86,748 | −69.6% |
| 2 | 311,237 | 123,829 | −60.2% |
| 3 | 310,701 | 85,147 | −72.6% |
| 4 | 341,552 | 125,284 | −63.3% |
| 5 | 329,492 | 82,945 | −74.8% |
| Mean | 315,687 | 100,791 | −68.1% |

Every plugin run used fewer tokens than its pair. Model rounds: 13.0 with file tools, 3.4 with the
plugin; list-price cost estimate $0.44 against $0.31 per run. The repeat used 92,589 tokens per run
(84,988, 85,101, 83,771, 83,982, 125,105) and 3.2 rounds; each run is below its files pair. The plugin
arm at `b7d7851`, before the skill told agents to ask in the question's own words and long HTML blocks were indexed in parts,
is in git history at `38eb23a`: 99,681 tokens per run over ten runs, against 96,690 here, and 198/200.

**Accuracy.** Checker, file tools → plugin → repeat: supported 70 → 69 → 69 of 100, review 30 in all,
value missing 0 → 1 → 1, no false absence, absent facts 25/25 in all, invalid citations 10 in all
(the same key entries). Flagged items were read by hand: file tools 100/100, plugin 99/100, repeat
99/100. na-12, missed once in the ten runs before, is right in 10 of 10.

- na-16, plugin run 3 and repeat run 3: say when the shared pool is used but not its default size. The
  excerpt names `Buffer.poolSize` without its value, and the agents say so instead of asking for it.
  It was missed once in the ten runs before and never with file tools: a repeated gap.

**na-10, found and fixed the same day.** With the plugin at `f97d4b3`, 2 of 10 answers said
`util.parseArgs` fails "only when `strict` is true" and left out that `strict` is on by default
(file tools 0 of 5). In a full batch the pieces of one passage printed together or not at all, and in
those two runs the passage stating the default no longer fitted; the read hint named only its first
line, and the agents skipped it. Replaying 15 recorded batches, 0.20.4 showed the passage in 15 and
the branch in 13. Since `b43bb3b` the best piece prints within the question's own share: 15 of 15
batches, 10 of 10 answers at that commit and 10 of 10 here.

**Debrief** (`plugin/3-plugin.debrief.txt`) is the account of a run that missed na-16.

`followups.mjs`: 11 batch and 5 read calls, all reads of a suggested file, 108 of 146 status lines
`partial output_cap`.

```sh
node benchmarks/check-token-pairs.mjs 5 benchmarks/claude/node-api-2026-12-22-linux/files benchmarks/claude/node-api-2026-12-22-linux/plugin
node benchmarks/corpora/check-answers.mjs benchmarks/corpora/node-api benchmarks/claude/node-api-2026-12-22-linux/files benchmarks/claude/node-api-2026-12-22-linux/plugin benchmarks/claude/node-api-2026-12-22-linux/plugin-repeat
node benchmarks/claude/summarize-runs.mjs benchmarks/claude/node-api-2026-12-22-linux/files benchmarks/claude/node-api-2026-12-22-linux/plugin
node benchmarks/followups.mjs benchmarks/claude/node-api-2026-12-22-linux/plugin
```
