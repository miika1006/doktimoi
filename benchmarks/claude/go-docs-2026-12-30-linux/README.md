# Claude go-docs on Linux (0.21.0 development branch)

Claude Code 2.1.358, `claude-opus-5-6` at medium effort, WSL 2 Ubuntu 26.04 on a Windows 11 host,
Node 22.24.0, 30 December 2026. The pinned
[go-docs corpus](../../corpora/go-docs/), Go documentation in Markdown and HTML, 19 answerable and 5
unanswerable questions. `files` ran the agent's own file tools on an unindexed copy,
`plugin` ran Doktimoi as a plugin with its hooks. Both arms ran at the same time from a clone of the
development branch at `b27d09c1`, five pairs, without installed plugins, personal instructions or MCP
servers. Other benchmark sessions ran on the computer, so times are not comparable. Totals count provider
input and output, cached input once.
The plugin arm ran with `--debrief`, after each measurement and not counted.
`files-repeat` and `plugin-repeat` hold five more pairs of the same code, made because the first five
raised a question about accuracy.
Replaces `go-docs-2026-12-22-linux`, in git history at `2221422f`. That run used Opus 5.5 and an earlier Claude Code, so
neither arm can be compared with it directly.
The user name in paths and file listings is replaced with `user`.

| Pair | Files tokens | Plugin tokens | Change |
| --- | ---: | ---: | ---: |
| 1 | 258,137 | 217,421 | −15.8% |
| 2 | 332,539 | 189,502 | −43.0% |
| 3 | 298,754 | 218,219 | −27.0% |
| 4 | 311,418 | 304,273 | −2.3% |
| 5 | 381,581 | 209,954 | −45.0% |
| Total | 1,582,429 | 1,139,369 | −28.0% |
| Median | 311,418 | 217,421 | −30.2% |
| Mean | 316,486 | 227,874 | −28.0% |

Means per run, files → plugin: model rounds 6.6 → 4.2, tool calls 23.4 → 6.6, list-price
cost $0.80 → $0.80, denied attempts in all 25 → 0. Index setup 3.9 s.

Repeat:

| Pair | Files tokens | Plugin tokens | Change |
| --- | ---: | ---: | ---: |
| 1 | 346,876 | 198,220 | −42.9% |
| 2 | 354,417 | 176,512 | −50.2% |
| 3 | 423,314 | 199,845 | −52.8% |
| 4 | 355,072 | 198,479 | −44.1% |
| 5 | 266,892 | 199,100 | −25.4% |
| Total | 1,746,571 | 972,156 | −44.3% |
| Median | 354,417 | 198,479 | −44.0% |
| Mean | 349,314 | 194,431 | −44.3% |

Means per run, files → plugin: model rounds 6.6 → 4.0, tool calls 39.0 → 5.8, list-price
cost $0.90 → $0.72, denied attempts in all 10 → 0. Index setup 6.1 s.

**Accuracy.** Checker over both series, file tools → plugin: supported 110 → 106 of 190, review 70 → 68, value
missing 10 in both, uncited 0 → 6, no false absence, absent facts 50 of 50 in both. In the first five pairs the items the
checker did not mark supported were read by hand without seeing the arm: the main answer is right in 95 of 95 in
both. In the repeat only go-04 was read by hand.

- **go-04, a known gap of the plugin.** The question asks how the loop variable changed. The key also holds
  that the change applies only to files that require Go 1.22 or newer. The main answer is right in all 20
  answers. The condition is in 3 of 5 file-tools answers and 1 of 5 plugin answers, and again 3 and 1 of 5 in
  the repeat. The page states it in its note on the `vet` tool, not with the loop change. It was on screen in 7 of
  10 file-tools runs and 6 of 10 plugin runs; of those, 6 of 7 and 2 of 6 answers state it. The owner accepted
  the gap for this release, and it stays open for the next one.
- go-10 (value missing in every answer): the key's number is "added in Go 1.21", which the question does not
  ask for.
- Uncited: go-04 and go-19 cite another page that supports the answer.
- go-16: the error when no proxy is left, missing in 4 of 10 plugin answers of the earlier record, is in all 20
  answers here.

```sh
node benchmarks/check-token-pairs.mjs 5 benchmarks/claude/go-docs-2026-12-30-linux/files benchmarks/claude/go-docs-2026-12-30-linux/plugin
node benchmarks/check-token-pairs.mjs 5 benchmarks/claude/go-docs-2026-12-30-linux/files-repeat benchmarks/claude/go-docs-2026-12-30-linux/plugin-repeat
node benchmarks/corpora/check-answers.mjs benchmarks/corpora/go-docs benchmarks/claude/go-docs-2026-12-30-linux/files benchmarks/claude/go-docs-2026-12-30-linux/plugin benchmarks/claude/go-docs-2026-12-30-linux/files-repeat benchmarks/claude/go-docs-2026-12-30-linux/plugin-repeat
node benchmarks/claude/summarize-runs.mjs benchmarks/claude/go-docs-2026-12-30-linux/files benchmarks/claude/go-docs-2026-12-30-linux/plugin benchmarks/claude/go-docs-2026-12-30-linux/files-repeat benchmarks/claude/go-docs-2026-12-30-linux/plugin-repeat
node benchmarks/followups.mjs benchmarks/claude/go-docs-2026-12-30-linux/plugin
```
