# Claude node-api on Linux (0.21.0 development branch)

Claude Code 2.1.358, `claude-opus-5-6` at medium effort, WSL 2 Ubuntu 26.04 on a Windows 11 host,
Node 22.24.0, 30 December 2026. The pinned
[node-api corpus](../../corpora/node-api/), Node.js API documentation, 20 answerable and 5 unanswerable
questions. `files` ran the agent's own file tools on an unindexed copy,
`plugin` ran Doktimoi as a plugin with its hooks. Both arms ran at the same time from a clone of the
development branch at `b27d09c1`, five pairs, without installed plugins, personal instructions or MCP
servers. Other benchmark sessions ran on the computer, so times are not comparable. Totals count provider
input and output, cached input once.
The plugin arm ran with `--debrief`, after each measurement and not counted.
`files-repeat` and `plugin-repeat` hold five more pairs of the same code, made because the first five
raised a question about accuracy.
Replaces `node-api-2026-12-22-linux`, in git history at `2221422f`. That run used Opus 5.5 and an earlier Claude Code, so
neither arm can be compared with it directly.
The user name in paths and file listings is replaced with `user`.

| Pair | Files tokens | Plugin tokens | Change |
| --- | ---: | ---: | ---: |
| 1 | 283,003 | 104,932 | −62.9% |
| 2 | 215,560 | 102,571 | −52.4% |
| 3 | 252,305 | 104,484 | −58.6% |
| 4 | 224,288 | 104,111 | −53.6% |
| 5 | 233,002 | 115,024 | −50.6% |
| Total | 1,208,158 | 531,122 | −56.0% |
| Median | 233,002 | 104,484 | −55.2% |
| Mean | 241,632 | 106,224 | −56.0% |

Means per run, files → plugin: model rounds 5.8 → 3.0, tool calls 29.6 → 3.2, list-price
cost $0.67 → $0.47, denied attempts in all 13 → 0. Index setup 5.0 s.

Repeat:

| Pair | Files tokens | Plugin tokens | Change |
| --- | ---: | ---: | ---: |
| 1 | 258,617 | 105,166 | −59.3% |
| 2 | 174,157 | 113,782 | −34.7% |
| 3 | 180,839 | 116,344 | −35.7% |
| 4 | 247,527 | 105,295 | −57.5% |
| 5 | 220,360 | 114,376 | −48.1% |
| Total | 1,081,500 | 554,963 | −48.7% |
| Median | 220,360 | 113,782 | −48.4% |
| Mean | 216,300 | 110,993 | −48.7% |

Means per run, files → plugin: model rounds 5.8 → 3.0, tool calls 28.8 → 3.6, list-price
cost $0.64 → $0.51, denied attempts in all 14 → 0. Index setup 7.3 s.

**Accuracy.** Checker over both series, equal in both arms: 140 supported and 60 for review of 200, value
missing 0, no false absence, absent facts 50 of 50, no invalid citation. In the first five pairs the review items were
read by hand without seeing the arm: the main answer is right in 100 of 100 in both. In the repeat only
na-18 was read by hand.

na-18: the advice not to check with `fs.access()` before opening a file, which the question does not ask for,
is in 3 of 5 file-tools answers and no plugin answer. In the repeat it is in 0 and 1 of 5, so the difference did
not repeat.

```sh
node benchmarks/check-token-pairs.mjs 5 benchmarks/claude/node-api-2026-12-30-linux/files benchmarks/claude/node-api-2026-12-30-linux/plugin
node benchmarks/check-token-pairs.mjs 5 benchmarks/claude/node-api-2026-12-30-linux/files-repeat benchmarks/claude/node-api-2026-12-30-linux/plugin-repeat
node benchmarks/corpora/check-answers.mjs benchmarks/corpora/node-api benchmarks/claude/node-api-2026-12-30-linux/files benchmarks/claude/node-api-2026-12-30-linux/plugin benchmarks/claude/node-api-2026-12-30-linux/files-repeat benchmarks/claude/node-api-2026-12-30-linux/plugin-repeat
node benchmarks/claude/summarize-runs.mjs benchmarks/claude/node-api-2026-12-30-linux/files benchmarks/claude/node-api-2026-12-30-linux/plugin benchmarks/claude/node-api-2026-12-30-linux/files-repeat benchmarks/claude/node-api-2026-12-30-linux/plugin-repeat
node benchmarks/followups.mjs benchmarks/claude/node-api-2026-12-30-linux/plugin
```
