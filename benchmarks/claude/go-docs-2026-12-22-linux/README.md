# Claude go-docs on Linux (0.21.0 development branch)

Claude Code 2.1.353, `claude-opus-5-5` at medium effort, WSL 2 Ubuntu 26.04 on a Windows 11 host,
Node 22.24.0, 22 December 2026. The pinned [go-docs corpus](../../corpora/go-docs/), Go documentation in Markdown and HTML,
19 answerable and 5 unanswerable questions. `files` ran the agent's own file tools on an unindexed
copy, at `f343b07`; `plugin` ran Doktimoi as a plugin with its hooks at `b7d7851` later the
same day, while other heavy work ran on the computer, so times are not comparable. The runner, task and corpus are the same in both. Totals count provider input and output,
cached input once.
The plugin arm ran with `--debrief`, after each measurement and not counted. `plugin-repeat` holds
five more plugin runs of the same code. Replaces
`go-docs-2026-12-21-linux` (plugin at `32de312`), in git history at `f97d4b3`.

| Pair | Files tokens | Plugin tokens | Change |
| --- | ---: | ---: | ---: |
| 1 | 1,108,478 | 238,330 | −78.5% |
| 2 | 994,760 | 195,864 | −80.3% |
| 3 | 807,859 | 209,007 | −74.1% |
| 4 | 751,335 | 196,906 | −73.8% |
| 5 | 1,077,257 | 207,389 | −80.7% |
| Mean | 947,938 | 209,499 | −77.9% |

Every plugin run used fewer tokens than its pair. Model rounds: 28.4 with file tools, 6.2 with the
plugin; list-price cost estimate $0.74 against $0.39 per run. The repeat used 194,507 tokens per run
(244,779, 164,194, 197,560, 203,486, 162,518), 5.8 rounds and $0.40; each run is below its files pair.
The plugin arm at `0d5bbd9`, before read hints named what an answer lacks and tables kept a row with their header,
is in git history at `da47730`: 197,613 tokens per run over ten runs, against 202,003 here.

**Accuracy.** Checker, file tools → plugin → repeat: supported 52 → 57 → 59 of 95, review 35 → 35 → 34,
value missing 8 → 1 → 1, uncited 0 → 2 → 1, no false absence, absent facts 25 of 25 in all.
Every item the checker flags was read by hand. All are found except the one named last:

- go-10 (value missing): the key's number is "added in Go 1.21"; the answers give the default
  `auto` and the `toolchain` directive.
- go-11 and go-19 (uncited): right, cited from another page that states it.
- go-15, repeat run 2: one of its citations leaves out the folder of `doc/toolchain.md`.
- go-18: `go mod init` from the right tutorial in 10 of 10 (9 of 10 before).
- go-16: every answer says the go command goes on to the next proxy. The key's second clause, an
  error once no entries are left, is in 5 of 5 file-tools answers and none of the 10 plugin answers
  (3 of 10 and 1 of 10 in the two arms before). A repeated gap in completeness; the owner accepted it
  for 0.21.0.

**What changed the same day.** This corpus prompted the first three changes and node-api the fourth, each
a general case tested on synthetic data, so these runs are not a held-out test of the first three.
These plugin arms are not kept here.

| Plugin code | Runs | Tokens per run | go-18 right | False absence |
| --- | ---: | ---: | ---: | ---: |
| `f343b07`: a file whose whole name the question holds ranks first | 5 | 215,920 | 3 | 0 |
| `b9163f7`: the hint keeps the guide a question names in its ask | 10 | 228,951 | 10 | 1 (go-19) |
| `f97d4b3`: a leading dash is searched, not an exclusion | 5 | 202,085 | 5 | 0 |
| `b43bb3b`: a passage too large for its share shows its best piece | 5 | 183,289 | 5 | 0 |
| `21215e6`: one batch takes up to 40 questions | 10 | 198,494 | 9 | 0 |
| `0d5bbd9`: a cut excerpt shows where its subject starts | 10 | 197,613 | 9 | 0 |
| `b7d7851`: a read hint names what the answer lacks (the runs here) | 10 | 202,003 | 10 | 0 |

At `f343b07` two answers took `go mod init example.com/hello` from another tutorial, because the
agent left "getting started" out of its ask. The go-19 false absence came from asks such as
`go test -fuzz`: the dash excluded every passage about `-fuzz`. Of the 79 recorded flag queries on
go-docs and node-api, 71 now show the flag's passage (13 before) and none returns nothing (53
before).

`followups.mjs`: 19 batch and 10 read calls, all reads of a suggested file, 142 of 168 status lines
`partial output_cap`.

```sh
node benchmarks/check-token-pairs.mjs 5 benchmarks/claude/go-docs-2026-12-22-linux/files benchmarks/claude/go-docs-2026-12-22-linux/plugin
node benchmarks/corpora/check-answers.mjs benchmarks/corpora/go-docs benchmarks/claude/go-docs-2026-12-22-linux/files benchmarks/claude/go-docs-2026-12-22-linux/plugin benchmarks/claude/go-docs-2026-12-22-linux/plugin-repeat
node benchmarks/claude/summarize-runs.mjs benchmarks/claude/go-docs-2026-12-22-linux/files benchmarks/claude/go-docs-2026-12-22-linux/plugin
node benchmarks/followups.mjs benchmarks/claude/go-docs-2026-12-22-linux/plugin
```
