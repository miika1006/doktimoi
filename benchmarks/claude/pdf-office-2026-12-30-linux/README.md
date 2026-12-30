# Claude pdf-office on Linux (0.21.0 development branch)

Claude Code 2.1.358, `claude-opus-5-6` at medium effort, WSL 2 Ubuntu 26.04 on a Windows 11 host,
Node 22.24.0, 30 December 2026. The pinned
[pdf-office corpus](../../corpora/pdf-office/), 16 PDF, Word and Excel files, 19 answerable and 5
unanswerable questions. `files` ran the agent's own file tools on an unindexed copy,
`plugin` ran Doktimoi as a plugin with its hooks. Both arms ran at the same time from a clone of the
development branch at `b27d09c1`, five pairs, without installed plugins, personal instructions or MCP
servers. Other benchmark sessions ran on the computer, so times are not comparable. Totals count provider
input and output, cached input once.
The plugin arm ran with `--debrief`, after each measurement and not counted.
Replaces `pdf-office-2026-12-19-linux`, in git history at `2221422f`. That run used Opus 5.5 and an earlier Claude Code, so
neither arm can be compared with it directly.
The user name in paths and file listings is replaced with `user`, and page images and PDF files that the
file-tools arm loaded are replaced with their length and SHA-256.

| Pair | Files tokens | Plugin tokens | Change |
| --- | ---: | ---: | ---: |
| 1 | 345,412 | 208,751 | −39.6% |
| 2 | 366,990 | 196,686 | −46.4% |
| 3 | 719,693 | 194,718 | −72.9% |
| 4 | 392,371 | 204,557 | −47.9% |
| 5 | 223,477 | 197,043 | −11.8% |
| Total | 2,047,943 | 1,001,755 | −51.1% |
| Median | 366,990 | 197,043 | −46.3% |
| Mean | 409,589 | 200,351 | −51.1% |

Means per run, files → plugin: model rounds 7.6 → 4.0, tool calls 23.0 → 5.6, list-price
cost $1.44 → $0.74, denied attempts in all 26 → 0. Index setup 112.5 s.

**Accuracy.** Checker, file tools → plugin: supported 65 of 95 and review 30 in both, value missing 0, no
false absence, no invalid citation, absent facts 20 → 21 of 25. The review items were read by hand without seeing
the arm: the main answer is right in 95 of 95 in both. The "answered" absent facts are all po-24, where the
answers say that the document rules out a payment, which is correct. Answers the checker marked supported
were not read by hand.

The key of po-04 rests on a directive that a later document in the corpus revokes.

```sh
node benchmarks/check-token-pairs.mjs 5 benchmarks/claude/pdf-office-2026-12-30-linux/files benchmarks/claude/pdf-office-2026-12-30-linux/plugin
node benchmarks/corpora/check-answers.mjs benchmarks/corpora/pdf-office benchmarks/claude/pdf-office-2026-12-30-linux/files benchmarks/claude/pdf-office-2026-12-30-linux/plugin
node benchmarks/claude/summarize-runs.mjs benchmarks/claude/pdf-office-2026-12-30-linux/files benchmarks/claude/pdf-office-2026-12-30-linux/plugin
node benchmarks/followups.mjs benchmarks/claude/pdf-office-2026-12-30-linux/plugin
```
