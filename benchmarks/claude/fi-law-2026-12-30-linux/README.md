# Claude Finnish statutes on Linux (0.21.0 development branch)

Claude Code 2.1.358, `claude-opus-5-6` at medium effort, WSL 2 Ubuntu 26.04 on a Windows 11 host,
Node 22.24.0, 30 December 2026. The pinned
[fi-law corpus](../../corpora/fi-law/), 21 answerable and 5 unanswerable questions. `files` ran the agent's own file tools on an unindexed copy,
`plugin` ran Doktimoi as a plugin with its hooks. Both arms ran at the same time from a clone of the
development branch at `b27d09c1`, five pairs, without installed plugins, personal instructions or MCP
servers. Other benchmark sessions ran on the computer, so times are not comparable. Totals count provider
input and output, cached input once.
The plugin arm ran with `--debrief`, after each measurement and not counted.
Replaces `fi-law-2026-12-19-linux`, in git history at `2221422f`. That run used Opus 5.5 and an earlier Claude Code, so
neither arm can be compared with it directly.
The user name in paths and file listings is replaced with `user`.

| Pair | Files tokens | Plugin tokens | Change |
| --- | ---: | ---: | ---: |
| 1 | 776,576 | 279,836 | −64.0% |
| 2 | 458,812 | 418,729 | −8.7% |
| 3 | 619,438 | 387,021 | −37.5% |
| 4 | 395,234 | 391,201 | −1.0% |
| 5 | 627,226 | 378,545 | −39.6% |
| Total | 2,877,286 | 1,855,332 | −35.5% |
| Median | 619,438 | 387,021 | −37.5% |
| Mean | 575,457 | 371,066 | −35.5% |

Means per run, files → plugin: model rounds 6.2 → 4.8, tool calls 32.0 → 8.2, list-price
cost $1.90 → $1.23, denied attempts in all 8 → 0. Index setup 6.3 s.

**Accuracy.** Checker, equal in both arms: 70 supported, 35 for review, no false absence, absent facts
25 of 25, no invalid citation. The review items were read by hand without seeing the arm: the main answer is
right in 105 of 105 in both. Answers the checker marked supported were not read by hand.

**Debriefs.** One agent asked fl-23 in English although the documents are in Finnish, and the search labelled
the result `evidence`. The keys of fl-08, fl-09 and fl-20 leave out a transition period or how long a
rate is in force.

```sh
node benchmarks/check-token-pairs.mjs 5 benchmarks/claude/fi-law-2026-12-30-linux/files benchmarks/claude/fi-law-2026-12-30-linux/plugin
node benchmarks/corpora/check-answers.mjs benchmarks/corpora/fi-law benchmarks/claude/fi-law-2026-12-30-linux/files benchmarks/claude/fi-law-2026-12-30-linux/plugin
node benchmarks/claude/summarize-runs.mjs benchmarks/claude/fi-law-2026-12-30-linux/files benchmarks/claude/fi-law-2026-12-30-linux/plugin
node benchmarks/followups.mjs benchmarks/claude/fi-law-2026-12-30-linux/plugin
```
