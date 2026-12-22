# Claude node-api on Linux (0.21.0 development branch)

Claude Code 2.1.353, `claude-opus-5-5` at medium effort, WSL 2 Ubuntu 26.04 on a Windows 11 host,
Node 22.24.0, 22 December 2026. The pinned [node-api corpus](../../corpora/node-api/), Node.js API documentation, 20 answerable
and 5 unanswerable questions. `files` ran the agent's own file tools on an unindexed
copy, at `f343b07`; `plugin` ran Doktimoi as a plugin with its hooks at `b7d7851` later the
same day, while other heavy work ran on the computer, so times are not comparable. The runner, task and corpus are the same in both. Totals count provider input and output,
cached input once.
The plugin arm ran with `--debrief`, after each measurement and not counted. `plugin-repeat` holds
five more plugin runs of the same code. Replaces
`node-api-2026-12-19-linux` (plugin at `3dfe534`), in git history at `f97d4b3`.

| Pair | Files tokens | Plugin tokens | Change |
| --- | ---: | ---: | ---: |
| 1 | 285,451 | 117,592 | −58.8% |
| 2 | 311,237 | 83,458 | −73.2% |
| 3 | 310,701 | 118,428 | −61.9% |
| 4 | 341,552 | 113,833 | −66.7% |
| 5 | 329,492 | 82,328 | −75.0% |
| Mean | 315,687 | 103,128 | −67.3% |

Every plugin run used fewer tokens than its pair. Model rounds: 13.0 with file tools, 3.6 with the
plugin; list-price cost estimate $0.44 against $0.29 per run. The repeat used 96,234
tokens per run (116,752, 82,336, 82,606, 82,132, 117,343) and 3.4 rounds; each run is below its
files pair. The plugin arm at `0d5bbd9`, before read hints named what an answer lacks and tables kept a row with their header,
is in git history at `da47730`: 100,597 tokens per run over ten runs, against 99,681 here, and 199/200.

**Accuracy.** Checker, file tools → plugin → repeat: supported 70 → 69 → 69 of 100, review 30 in all,
false absence 0 → 1 → 0, value missing 0 → 0 → 1, absent facts 25/25 in all, invalid citations 10 in
all (the same key entries). Flagged items were read by hand: file tools 100/100, plugin 99/100,
repeat 99/100. The two misses are different items, each right in the other nine runs:

- na-12, plugin run 4: calls the octal value of `S_IWUSR` not documented. The agent asked for
  "S_IWUSR file mode owner writable", which matches the table of descriptions; neither the excerpt nor
  the hint names the other table that holds the value. The code before this change prints the same.
  The item was missed once in the ten runs before, too.
- na-16, repeat run 2: says when the shared pool is used but not its default size.

**na-10, found and fixed the same day.** With the plugin at `f97d4b3`, 2 of 10 answers said
`util.parseArgs` fails "only when `strict` is true" and left out that `strict` is on by default
(file tools 0 of 5). In a full batch the pieces of one passage printed together or not at all, and in
those two runs the passage stating the default no longer fitted; the read hint named only its first
line, and the agents skipped it. Replaying 15 recorded batches, 0.20.4 showed the passage in 15 and
the branch in 13. Since `b43bb3b` the best piece prints within the question's own share: 15 of 15
batches, 10 of 10 answers at that commit and 10 of 10 here.

**Debrief** (`plugin/4-plugin.debrief.txt`). The agent that missed na-12 asked for a note that an
exact identifier also occurs in another section.

`followups.mjs`: 11 batch and 2 read calls, all reads of a suggested file, 112 of 148 status lines
`partial output_cap`.

```sh
node benchmarks/check-token-pairs.mjs 5 benchmarks/claude/node-api-2026-12-22-linux/files benchmarks/claude/node-api-2026-12-22-linux/plugin
node benchmarks/corpora/check-answers.mjs benchmarks/corpora/node-api benchmarks/claude/node-api-2026-12-22-linux/files benchmarks/claude/node-api-2026-12-22-linux/plugin benchmarks/claude/node-api-2026-12-22-linux/plugin-repeat
node benchmarks/claude/summarize-runs.mjs benchmarks/claude/node-api-2026-12-22-linux/files benchmarks/claude/node-api-2026-12-22-linux/plugin
node benchmarks/followups.mjs benchmarks/claude/node-api-2026-12-22-linux/plugin
```
