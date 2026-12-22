# Claude go-docs on Linux (0.21.0 development branch)

Claude Code 2.1.353, `claude-opus-5-5` at medium effort, WSL 2 Ubuntu 26.04 on a Windows 11 host,
Node 22.24.0, 22 December 2026. The pinned [go-docs corpus](../../corpora/go-docs/), Go documentation in Markdown and HTML,
19 answerable and 5 unanswerable questions. `files` ran the agent's own file tools on an unindexed
copy, at `f343b07`; `plugin` ran Doktimoi as a plugin with its hooks at `21215e6` later the
same day, while other heavy work ran on the computer, so times are not comparable. The runner, task and corpus are the same in both. Totals count provider input and output,
cached input once.
The plugin arm ran with `--debrief`, after each measurement and not counted. `plugin-repeat` holds
five more plugin runs of the same code. Replaces
`go-docs-2026-12-21-linux` (plugin at `32de312`), in git history at `f97d4b3`.

| Pair | Files tokens | Plugin tokens | Change |
| --- | ---: | ---: | ---: |
| 1 | 1,108,478 | 154,515 | −86.1% |
| 2 | 994,760 | 198,201 | −80.1% |
| 3 | 807,859 | 207,941 | −74.3% |
| 4 | 751,335 | 240,624 | −68.0% |
| 5 | 1,077,257 | 209,454 | −80.6% |
| Mean | 947,938 | 202,147 | −78.7% |

Every plugin run used fewer tokens than its pair. Model rounds: 28.4 with file tools, 6.0 with the
plugin; list-price cost estimate $0.74 against $0.39 per run. The repeat used 194,842 tokens per run
(212,544, 194,871, 165,661, 195,014, 206,119), 5.8 rounds and $0.40; each run is below its files pair.
The plugin arm at `b43bb3b`, where a batch took at most 20 questions, is in git history at `80ac8c8`:
183,289 tokens per run and 5.4 rounds. Ten runs at 198,494 are 8% more, within the spread between runs.

**Accuracy.** Checker, file tools → plugin → repeat: supported 52 → 56 → 59 of 95, review 35 → 34 → 34,
value missing 8 → 2 → 1, uncited 0 → 3 → 1, no false absence, absent facts 25 → 24 → 25 of 25. Every
item the checker flags was read by hand. All are found except the two named last:

- go-10 (value missing): the key's number is "added in Go 1.21"; the answers give the default
  `auto` and the `toolchain` directive.
- go-11 and go-14 (uncited): right, cited from another page that states it.
- go-23, plugin run 3 ("answered"): says the documents never call any value the default, a correct
  absence.
- go-18: `go mod init` in 10 of 10, from the right tutorial in 9. Repeat run 3 left "getting started"
  out of its ask, says it did not find that document and cites two other tutorials.
- go-16: every answer says the go command goes on to the next proxy. The key's second clause, an
  error once no entries are left, is in 5 of 5 file-tools answers and 1 of 10 plugin answers (0 of 5
  before). A repeated gap in completeness; the owner accepted it for 0.21.0.

**What changed the same day.** This corpus prompted the first three changes and node-api the fourth, each
a general case tested on synthetic data, so these runs are not a held-out test of the first three.
These plugin arms are not kept here.

| Plugin code | Runs | Tokens per run | go-18 right | False absence |
| --- | ---: | ---: | ---: | ---: |
| `f343b07`: a file whose whole name the question holds ranks first | 5 | 215,920 | 3 | 0 |
| `b9163f7`: the hint keeps the guide a question names in its ask | 10 | 228,951 | 10 | 1 (go-19) |
| `f97d4b3`: a leading dash is searched, not an exclusion | 5 | 202,085 | 5 | 0 |
| `b43bb3b`: a passage too large for its share shows its best piece | 5 | 183,289 | 5 | 0 |
| `21215e6`: one batch takes up to 40 questions (the runs here) | 10 | 198,494 | 9 | 0 |

At `f343b07` two answers took `go mod init example.com/hello` from another tutorial, because the
agent left "getting started" out of its ask. The go-19 false absence came from asks such as
`go test -fuzz`: the dash excluded every passage about `-fuzz`. Of the 79 recorded flag queries on
go-docs and node-api, 71 now show the flag's passage (13 before) and none returns nothing (53
before).

**Debriefs** (`plugin*/*.debrief.txt`): every run sent all 24 questions in the first call. What still
cost rounds: repeated searches to prove that the GOGC default is not documented, a "Rare: gogc=100"
signal that led to an unrelated page, an excerpt cut just before the asked number, and `doc/pgo.md`
ranked below the release notes.

`followups.mjs`: 18 batch and 9 read calls, all reads of a suggested file, 149 of 168 status lines
`partial output_cap`.

```sh
node benchmarks/check-token-pairs.mjs 5 benchmarks/claude/go-docs-2026-12-22-linux/files benchmarks/claude/go-docs-2026-12-22-linux/plugin
node benchmarks/corpora/check-answers.mjs benchmarks/corpora/go-docs benchmarks/claude/go-docs-2026-12-22-linux/files benchmarks/claude/go-docs-2026-12-22-linux/plugin benchmarks/claude/go-docs-2026-12-22-linux/plugin-repeat
node benchmarks/claude/summarize-runs.mjs benchmarks/claude/go-docs-2026-12-22-linux/files benchmarks/claude/go-docs-2026-12-22-linux/plugin
node benchmarks/followups.mjs benchmarks/claude/go-docs-2026-12-22-linux/plugin
```
