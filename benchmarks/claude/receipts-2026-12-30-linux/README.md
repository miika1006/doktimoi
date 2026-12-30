# Claude receipt question on Linux (0.21.0 development branch)

Claude Code 2.1.358, `claude-opus-5-6` at medium effort, WSL 2 Ubuntu 26.04 on a Windows 11 host,
Node 22.24.0, 30 December 2026. The
[receipt question](../../finnish-dispatch/receipts.en.md) over `benchmarks/finnish-dispatch/corpus.zip`
(photographed slips, logs, circulars and a price list). `files` ran the agent's own file tools on an unindexed copy,
`plugin` ran Doktimoi as a plugin with its hooks. Both arms ran on the same day, one after the other, from clones of the
development branch at `1b844037` (`files`) and `4a45d576` (`plugin`), five pairs, without installed plugins, personal instructions or MCP
servers. Other benchmark sessions ran on the computer, so times are not comparable. Totals count provider
input and output, cached input once.
Earlier runs of the same day are in git history: `b27d09c1`, before missed lookups showed the nearest records, at
`1b844037`, and the plugin arm of `1b844037`, before `calculate`, at `ab7468c8`.
Replaces `receipts-2026-12-17-linux`, in git history at `2221422f`. That run used Opus 5.5 and an earlier Claude Code, so
neither arm can be compared with it directly.
The user name in paths and file listings is replaced with `user`, and page images and PDF files that the
file-tools arm loaded are replaced with their length and SHA-256.

| Pair | Files tokens | Plugin tokens | Change |
| --- | ---: | ---: | ---: |
| 1 | 203,564 | 91,215 | −55.2% |
| 2 | 247,445 | 82,179 | −66.8% |
| 3 | 145,705 | 57,992 | −60.2% |
| 4 | 151,183 | 57,966 | −61.7% |
| 5 | 167,660 | 80,499 | −52.0% |
| Total | 915,557 | 369,851 | −59.6% |
| Median | 167,660 | 80,499 | −52.0% |
| Mean | 183,111 | 73,970 | −59.6% |

Means per run, files → plugin: model rounds 6.4 → 3.6, tool calls 10.6 → 3.8, list-price
cost $0.35 → $0.17, denied attempts in all 17 → 0. Index setup 9.1 s.

**Accuracy** against the answer key: every value is right and cited in all ten answers. The checker
marks file-tools answer 4 as not exact, because it has a sentence before the JSON it was asked for (4 → 5 of 5).

```sh
node benchmarks/check-token-pairs.mjs 5 benchmarks/claude/receipts-2026-12-30-linux/files benchmarks/claude/receipts-2026-12-30-linux/plugin
node benchmarks/finnish-dispatch/check.mjs --receipts benchmarks/claude/receipts-2026-12-30-linux/files benchmarks/claude/receipts-2026-12-30-linux/plugin
node benchmarks/claude/summarize-runs.mjs benchmarks/claude/receipts-2026-12-30-linux/files benchmarks/claude/receipts-2026-12-30-linux/plugin
node benchmarks/followups.mjs benchmarks/claude/receipts-2026-12-30-linux/plugin
```
