# Claude node-api on Linux (0.21.0 development branch)

Claude Code 2.1.353, `claude-opus-5-5` at medium effort, WSL 2 Ubuntu 26.04 on a Windows 11 host,
Node 22.24.0, 22 December 2026. The pinned [node-api corpus](../../corpora/node-api/), Node.js API documentation, 20 answerable
and 5 unanswerable questions. `files` ran the agent's own file tools on an unindexed
copy, at `f343b07`; `plugin` ran Doktimoi as a plugin with its hooks at `b43bb3b`, about 90
minutes later. The runner, task and corpus are the same in both. Totals count provider input and output,
cached input once.
The plugin arm ran with `--debrief`, after each measurement and not counted. `plugin-repeat` holds
five more plugin runs of the same code, which confirm the na-10 fix below. Replaces
`node-api-2026-12-19-linux` (plugin at `3dfe534`), in git history at `f97d4b3`.

| Pair | Files tokens | Plugin tokens | Change |
| --- | ---: | ---: | ---: |
| 1 | 285,451 | 114,501 | −59.9% |
| 2 | 311,237 | 81,510 | −73.8% |
| 3 | 310,701 | 77,886 | −74.9% |
| 4 | 341,552 | 111,580 | −67.3% |
| 5 | 329,492 | 112,810 | −65.8% |
| Mean | 315,687 | 99,657 | −68.4% |

Every plugin run used fewer tokens than its pair. Model rounds: 13.0 with file tools, 3.6 with the
plugin; list-price cost estimate $0.44 against $0.29 per run. The repeat used 113,681 tokens per run
(155,924, 118,659, 86,750, 117,379, 89,691), 3.8 rounds and $0.33; each run is below every
file-tools run.

**Accuracy.** Checker: 70 supported and 30 to review of 100 in both arms, absent facts 25/25, invalid
citations 10 in both (the same key entries). All review items were read by hand and are found:
100/100 in both arms, and 100/100 with 25/25 absent in the repeat.

**na-10, found and fixed the same day.** With the plugin at `f97d4b3`, 2 of 10 answers said
`util.parseArgs` fails "only when `strict` is true" and left out that `strict` is on by default
(file tools 0 of 5). In a full batch the pieces of one passage printed together or not at all, and in
those two runs the passage stating the default no longer fitted; the read hint named only its first
line, and the agents skipped it. Replaying 15 recorded batches, 0.20.4 showed the passage in 15 and
the branch in 13. Since `b43bb3b` the best piece prints within the question's own share: 15 of 15
batches, and 10 of 10 answers here. Those earlier arms are not kept: `f343b07` 91,703 tokens per run,
`f97d4b3` 115,995 and 124,551.

**Debriefs** (`plugin/*.debrief.txt`): all five sent 20 asks first and the last five questions in a
later round, although the session hint says to send every batch at once; several ask for batches of
more than 20. The na-01 excerpt starts just after the sentence with the default of 10.

`followups.mjs`: 11 batch and 3 read calls, all reads of a suggested file, 104 of 142 status lines
`partial output_cap`.

```sh
node benchmarks/check-token-pairs.mjs 5 benchmarks/claude/node-api-2026-12-22-linux/files benchmarks/claude/node-api-2026-12-22-linux/plugin
node benchmarks/corpora/check-answers.mjs benchmarks/corpora/node-api benchmarks/claude/node-api-2026-12-22-linux/files benchmarks/claude/node-api-2026-12-22-linux/plugin benchmarks/claude/node-api-2026-12-22-linux/plugin-repeat
node benchmarks/claude/summarize-runs.mjs benchmarks/claude/node-api-2026-12-22-linux/files benchmarks/claude/node-api-2026-12-22-linux/plugin
node benchmarks/followups.mjs benchmarks/claude/node-api-2026-12-22-linux/plugin
```
