# Claude receipt question on Linux (0.21.0 development branch)

Claude Code 2.1.358, `claude-opus-5-6` at medium effort, WSL 2 Ubuntu 26.04 on a Windows 11 host,
Node 22.24.0, 30 December 2026. The
[receipt question](../../finnish-dispatch/receipts.en.md) over `benchmarks/finnish-dispatch/corpus.zip`
(photographed slips, logs, circulars and a price list). `files` ran the agent's own file tools on an unindexed copy,
`plugin` ran Doktimoi as a plugin with its hooks. Both arms ran at the same time from a clone of the
development branch at `b27d09c1`, five pairs, without installed plugins, personal instructions or MCP
servers. Other benchmark sessions ran on the computer, so times are not comparable. Totals count provider
input and output, cached input once.
Replaces `receipts-2026-12-17-linux`, in git history at `2221422f`. That run used Opus 5.5 and an earlier Claude Code, so
neither arm can be compared with it directly.
The user name in paths and file listings is replaced with `user`, and page images and PDF files that the
file-tools arm loaded are replaced with their length and SHA-256.

| Pair | Files tokens | Plugin tokens | Change |
| --- | ---: | ---: | ---: |
| 1 | 141,592 | 57,840 | −59.2% |
| 2 | 174,986 | 94,635 | −45.9% |
| 3 | 179,433 | 90,409 | −49.6% |
| 4 | 164,888 | 92,233 | −44.1% |
| 5 | 151,690 | 57,458 | −62.1% |
| Total | 812,589 | 392,575 | −51.7% |
| Median | 164,888 | 90,409 | −45.2% |
| Mean | 162,518 | 78,515 | −51.7% |

Means per run, files → plugin: model rounds 6.4 → 3.6, tool calls 10.4 → 4.0, list-price
cost $0.30 → $0.21, denied attempts in all 17 → 0. Index setup 10.1 s.

**Accuracy** against the answer key: every value is right and cited in all ten answers. The checker
marks file-tools answer 1 as not exact, because it has a sentence before the JSON it was asked for (4 → 5 of 5).

```sh
node benchmarks/check-token-pairs.mjs 5 benchmarks/claude/receipts-2026-12-30-linux/files benchmarks/claude/receipts-2026-12-30-linux/plugin
node benchmarks/finnish-dispatch/check.mjs --receipts benchmarks/claude/receipts-2026-12-30-linux/files benchmarks/claude/receipts-2026-12-30-linux/plugin
node benchmarks/claude/summarize-runs.mjs benchmarks/claude/receipts-2026-12-30-linux/files benchmarks/claude/receipts-2026-12-30-linux/plugin
node benchmarks/followups.mjs benchmarks/claude/receipts-2026-12-30-linux/plugin
```
