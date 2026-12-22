# Claude go-docs on Linux (0.21.0 development branch)

Claude Code 2.1.353, `claude-opus-5-5` at medium effort, WSL 2 Ubuntu 26.04 on a Windows 11 host,
Node 22.24.0, 22 December 2026. The pinned [go-docs corpus](../../corpora/go-docs/), Go documentation in Markdown and HTML,
19 answerable and 5 unanswerable questions. `files` ran the agent's own file tools on an unindexed
copy, at `f343b07`; `plugin` ran Doktimoi as a plugin with its hooks at `b43bb3b`, about 90
minutes later. The runner, task and corpus are the same in both. Totals count provider input and output,
cached input once.
The plugin arm ran with `--debrief`, after each measurement and not counted. Replaces
`go-docs-2026-12-21-linux` (plugin at `32de312`), in git history at `f97d4b3`.

| Pair | Files tokens | Plugin tokens | Change |
| --- | ---: | ---: | ---: |
| 1 | 1,108,478 | 231,266 | −79.1% |
| 2 | 994,760 | 180,853 | −81.8% |
| 3 | 807,859 | 153,567 | −81.0% |
| 4 | 751,335 | 193,547 | −74.2% |
| 5 | 1,077,257 | 157,211 | −85.4% |
| Mean | 947,938 | 183,289 | −80.7% |

Every plugin run used fewer tokens than its pair. Model rounds: 28.4 with file tools, 5.4 with the
plugin; list-price cost estimate $0.74 against $0.40 per run.

**Accuracy.** Checker: supported 52 → 53 of 95, review 35 → 34, value missing 8 → 1, uncited 0 → 7,
no false absence, absent facts 25/25 in both. Every item the checker flags was read by hand, and
every one is found in both arms:

- go-10 (value missing): the key's number is "added in Go 1.21"; the answers give the default
  `auto` and the `toolchain` directive.
- go-11 (uncited in 5 plugin runs): default `-pgo=auto` and `default.pgo`, cited from `doc/go1.21.md`,
  which states it. No answer in either arm says that the default before 1.21 was off.
- go-13 (uncited, plugin run 1): `$1` for Postgres instead of `?`, from another page that states it.
- go-19 (uncited, plugin run 2): `go test -fuzz=FuzzReverse` from the fuzzing tutorial.
- go-16: every answer says the go command goes on to the next proxy. The key's second clause, an
  error once no entries are left, is in 5 of 5 file-tools answers and 0 of 5 plugin answers, as on
  21 December (1 of 5, 3 of 10 and 3 of 5 in the earlier arms of the day, below). A repeated gap in
  completeness; the owner accepted it for the release.
- go-18: `go mod init example/hello` from the right tutorial in 5 of 5.

**What changed the same day.** This corpus prompted the first three changes and node-api the fourth, each
a general case tested on synthetic data, so these runs are not a held-out test of the first three.
The plugin arms before the last one are not kept.

| Plugin code | Runs | Tokens per run | go-18 right | False absence |
| --- | ---: | ---: | ---: | ---: |
| `f343b07`: a file whose whole name the question holds ranks first | 5 | 215,920 | 3 | 0 |
| `b9163f7`: the hint keeps the guide a question names in its ask | 10 | 228,951 | 10 | 1 (go-19) |
| `f97d4b3`: a leading dash is searched, not an exclusion | 5 | 202,085 | 5 | 0 |
| `b43bb3b`: a passage too large for its share shows its best piece | 5 | 183,289 | 5 | 0 |

At `f343b07` two answers took `go mod init example.com/hello` from another tutorial, because the
agent left "getting started" out of its ask. The go-19 false absence came from asks such as
`go test -fuzz`: the dash excluded every passage about `-fuzz`. Of the 79 recorded flag queries on
go-docs and node-api, 71 now show the flag's passage (13 before) and none returns nothing (53
before).

**Debriefs** (`plugin/*.debrief.txt`): repeated searches to prove that the GOGC default is not
documented, because `partial output_cap` with "First result lacks: default" looked like more could be
found; a read hint for go1.22 that pointed at the wrong section; `doc/pgo.md` ranked below the
release notes.

`followups.mjs`: 19 batch and 11 read calls, all reads of a suggested file, 134 of 156 status lines
`partial output_cap`.

```sh
node benchmarks/check-token-pairs.mjs 5 benchmarks/claude/go-docs-2026-12-22-linux/files benchmarks/claude/go-docs-2026-12-22-linux/plugin
node benchmarks/corpora/check-answers.mjs benchmarks/corpora/go-docs benchmarks/claude/go-docs-2026-12-22-linux/files benchmarks/claude/go-docs-2026-12-22-linux/plugin
node benchmarks/claude/summarize-runs.mjs benchmarks/claude/go-docs-2026-12-22-linux/files benchmarks/claude/go-docs-2026-12-22-linux/plugin
node benchmarks/followups.mjs benchmarks/claude/go-docs-2026-12-22-linux/plugin
```
