# Claude go-docs on Linux (0.21.0 development branch)

Claude Code 2.1.353, `claude-opus-5-5` at medium effort, WSL 2 Ubuntu 26.04 on a Windows 11 host,
Node 22.24.0, 22 December 2026. The pinned [go-docs corpus](../../corpora/go-docs/), Go documentation in Markdown and HTML,
19 answerable and 5 unanswerable questions. `files` ran the agent's own file tools on an unindexed
copy, at `f343b07`; `plugin` ran Doktimoi as a plugin with its hooks at `fea0c95` later the
same day, while other heavy work ran on the computer, so times are not comparable. The runner, task and corpus are the same in both. Totals count provider input and output,
cached input once.
The plugin arm ran with `--debrief`, after each measurement and not counted. `plugin-repeat` holds
five more plugin runs of the same code. Replaces
`go-docs-2026-12-21-linux` (plugin at `32de312`), in git history at `f97d4b3`.

| Pair | Files tokens | Plugin tokens | Change |
| --- | ---: | ---: | ---: |
| 1 | 1,108,478 | 230,100 | −79.2% |
| 2 | 994,760 | 163,409 | −83.6% |
| 3 | 807,859 | 159,017 | −80.3% |
| 4 | 751,335 | 83,597 | −88.9% |
| 5 | 1,077,257 | 158,906 | −85.2% |
| Mean | 947,938 | 159,006 | −83.2% |

Every plugin run used fewer tokens than its pair. Model rounds: 28.4 with file tools, 5.0 with the
plugin; list-price cost estimate $0.74 against $0.36 per run. The repeat used 148,342 tokens per run
(165,238, 128,018, 166,357, 120,178, 161,918), 4.6 rounds and $0.36; each run is below its files pair.
The plugin arm at `b7d7851`, before the skill told agents to ask in the question's own words and long HTML blocks were indexed in parts,
is in git history at `38eb23a`: 202,003 tokens per run over ten runs, against 153,674 here.

**Accuracy.** Checker, file tools → plugin → repeat: supported 52 → 54 → 54 of 95, review 35 → 35 → 34,
value missing 8 → 2 → 1, uncited 0 → 4 → 6, no false absence, absent facts 25 of 25 in all.
Every item the checker flags was read by hand, and go-16 and go-18 in every run. All are found except
the one named last:

- go-10 (value missing): the key's number is "added in Go 1.21"; the answers give the default
  `auto` and the `toolchain` directive.
- go-11, go-13 and go-19 (uncited): right, cited from another page that states it.
- go-18: `go mod init` from the right tutorial in 10 of 10.
- go-16: every answer says the go command goes on to the next proxy. The key's second clause, an
  error once no entries are left, is in 5 of 5 file-tools answers and 6 of 10 plugin answers (none of
  10 before). Better, still a gap: the four agents asked with "fallback" or "falls back", which
  the deciding passage does not say.

**What changed the same day.** This corpus prompted the first three changes and the last two, and node-api the fourth, each
a general case tested on synthetic data, so these runs are not a held-out test of them.
These plugin arms are not kept here.

| Plugin code | Runs | Tokens per run | go-18 right | False absence |
| --- | ---: | ---: | ---: | ---: |
| `f343b07`: a file whose whole name the question holds ranks first | 5 | 215,920 | 3 | 0 |
| `b9163f7`: the hint keeps the guide a question names in its ask | 10 | 228,951 | 10 | 1 (go-19) |
| `f97d4b3`: a leading dash is searched, not an exclusion | 5 | 202,085 | 5 | 0 |
| `b43bb3b`: a passage too large for its share shows its best piece | 5 | 183,289 | 5 | 0 |
| `21215e6`: one batch takes up to 40 questions | 10 | 198,494 | 9 | 0 |
| `0d5bbd9`: a cut excerpt shows where its subject starts | 10 | 197,613 | 9 | 0 |
| `b7d7851`: a read hint names what the answer lacks | 10 | 202,003 | 10 | 0 |
| `9663efc`: asks use the question's own words | 5 | 178,715 | 2 | 0 |
| `9b69c03`: the guide a question names comes first in the ask | 10 | 168,561 | 10 | 0 |
| `fea0c95`: long HTML in parts, a missing fact asked alone (the runs here) | 10 | 153,674 | 10 | 0 |

At `f343b07` two answers took `go mod init example.com/hello` from another tutorial, because the
agent left "getting started" out of its ask. The go-19 false absence came from asks such as
`go test -fuzz`: the dash excluded every passage about `-fuzz`. Of the 79 recorded flag queries on
go-docs and node-api, 71 now show the flag's passage (13 before) and none returns nothing (53
before).

`followups.mjs`: 15 batch and 7 read calls, all reads of a suggested file, 135 of 152 status lines
`partial output_cap`.

```sh
node benchmarks/check-token-pairs.mjs 5 benchmarks/claude/go-docs-2026-12-22-linux/files benchmarks/claude/go-docs-2026-12-22-linux/plugin
node benchmarks/corpora/check-answers.mjs benchmarks/corpora/go-docs benchmarks/claude/go-docs-2026-12-22-linux/files benchmarks/claude/go-docs-2026-12-22-linux/plugin benchmarks/claude/go-docs-2026-12-22-linux/plugin-repeat
node benchmarks/claude/summarize-runs.mjs benchmarks/claude/go-docs-2026-12-22-linux/files benchmarks/claude/go-docs-2026-12-22-linux/plugin
node benchmarks/followups.mjs benchmarks/claude/go-docs-2026-12-22-linux/plugin
```
