# Claude receipt question on Linux (0.20.1)

Claude Code 2.1.351 with `claude-opus-5-5` at medium effort, Node 22.23.5, Linux, Doktimoi
0.20.1, 17 December 2026; `files` ran the agent's own file tools on an unindexed copy and
`plugin` loaded Doktimoi as a Claude Code plugin with its hooks and a fresh index. Five pairs
on the [receipt question](../../finnish-dispatch/receipts.en.md) over the corpus in
`benchmarks/finnish-dispatch/corpus.zip` (photographed slips, logs, circulars and a
price list). Pairs 4 and 5 continued the same run.

| Pair | Files tokens | Plugin tokens | Change |
| --- | ---: | ---: | ---: |
| 1 | 287,017 | 56,012 | −80.5% |
| 2 | 293,289 | 56,050 | −80.9% |
| 3 | 262,402 | 55,936 | −78.7% |
| 4 | 249,438 | 77,848 | −68.8% |
| 5 | 155,144 | 56,359 | −63.7% |
| Mean | 249,458 | 60,441 | −75.8% |

Model rounds: 9.8 with file tools, 3.2 with the plugin. Cost $0.28 against $0.12 per
run. Index setup with OCR 5.1 s.

**Accuracy** against the answer key: all values are correct in all ten answers. Every
file answer cites the required sources (5/5 exact); plugin answer 3 cites only the price
list for the fee, not the receipt that gives the package count (4/5 exact).

```sh
node benchmarks/finnish-dispatch/check.mjs --receipts benchmarks/claude/receipts-2026-12-17-linux/files benchmarks/claude/receipts-2026-12-17-linux/plugin
```
