# Claude node-api on Linux (0.21.0 development branch)

Claude Code 2.1.353, `claude-opus-5-5` at medium effort, WSL 2 Ubuntu 26.04 on a Windows 11 host,
Node 22.24.0, 22 December 2026. The pinned [node-api corpus](../../corpora/node-api/), Node.js API documentation, 20 answerable
and 5 unanswerable questions. `files` ran the agent's own file tools on an unindexed
copy, at `f343b07`; `plugin` ran Doktimoi as a plugin with its hooks at `0d5bbd9` later the
same day, while other heavy work ran on the computer, so times are not comparable. The runner, task and corpus are the same in both. Totals count provider input and output,
cached input once.
The plugin arm ran with `--debrief`, after each measurement and not counted. `plugin-repeat` holds
five more plugin runs of the same code. Replaces
`node-api-2026-12-19-linux` (plugin at `3dfe534`), in git history at `f97d4b3`.

| Pair | Files tokens | Plugin tokens | Change |
| --- | ---: | ---: | ---: |
| 1 | 285,451 | 115,025 | −59.7% |
| 2 | 311,237 | 80,999 | −74.0% |
| 3 | 310,701 | 83,467 | −73.1% |
| 4 | 341,552 | 83,815 | −75.5% |
| 5 | 329,492 | 117,998 | −64.2% |
| Mean | 315,687 | 96,261 | −69.5% |

Every plugin run used fewer tokens than its pair. Model rounds: 13.0 with file tools, 3.4 with the
plugin; list-price cost estimate $0.44 against $0.29 per run. The repeat used 104,932
tokens per run (118,479, 82,734, 84,579, 121,363, 117,506) and 3.6 rounds; each run is below its
files pair. The plugin arm at `21215e6`, before cut excerpts showed where their subject starts, is in git history at `27234b1`: 96,299 tokens per run,
3.4 rounds, 100/100.

**Accuracy.** Checker, file tools → plugin → repeat: supported 70 → 69 → 70 of 100, review 30 in all,
false absence 0 → 1 → 0, absent facts 25/25 in all, invalid citations 10 in all (the same key
entries). Flagged items were read by hand: file tools 100/100, plugin 99/100, repeat 100/100. The
miss is na-12 in plugin run 4, which calls the octal value of `S_IWUSR` not documented. The output
pointed at the table with it as the definition of the neighbouring `S_IRUSR`, and the agent took that
for a side note. The repeat has it right in 5 of 5, so the drop is not confirmed.

**na-10, found and fixed the same day.** With the plugin at `f97d4b3`, 2 of 10 answers said
`util.parseArgs` fails "only when `strict` is true" and left out that `strict` is on by default
(file tools 0 of 5). In a full batch the pieces of one passage printed together or not at all, and in
those two runs the passage stating the default no longer fitted; the read hint named only its first
line, and the agents skipped it. Replaying 15 recorded batches, 0.20.4 showed the passage in 15 and
the branch in 13. Since `b43bb3b` the best piece prints within the question's own share: 15 of 15
batches, 10 of 10 answers at that commit and 10 of 10 here.

**What the change did.** The na-01 excerpt started just after the sentence with the default of 10. The
first batch now shows that sentence in 3 of 5 runs (0 of 5 before); in the other two the space went
to other passages.

**Debriefs** (`plugin*/*.debrief.txt`). What still cost a round in the run read: a definition pointer
that names one of several matching constants, and the change history of a limit.

`followups.mjs`: 10 batch and 3 read calls, all reads of a suggested file, 108 of 144 status lines
`partial output_cap`.

```sh
node benchmarks/check-token-pairs.mjs 5 benchmarks/claude/node-api-2026-12-22-linux/files benchmarks/claude/node-api-2026-12-22-linux/plugin
node benchmarks/corpora/check-answers.mjs benchmarks/corpora/node-api benchmarks/claude/node-api-2026-12-22-linux/files benchmarks/claude/node-api-2026-12-22-linux/plugin benchmarks/claude/node-api-2026-12-22-linux/plugin-repeat
node benchmarks/claude/summarize-runs.mjs benchmarks/claude/node-api-2026-12-22-linux/files benchmarks/claude/node-api-2026-12-22-linux/plugin
node benchmarks/followups.mjs benchmarks/claude/node-api-2026-12-22-linux/plugin
```
