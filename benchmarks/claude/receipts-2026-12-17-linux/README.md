# Claude receipt question on Linux (0.20.1)

Same setup as the [Kubernetes review](../kube-2026-12-17-linux/README.md), three pairs
on the [receipt question](../../finnish-dispatch/receipts.en.md) over the corpus in
`benchmarks/finnish-dispatch/corpus.zip` (photographed slips, logs, circulars and a
price list).

| Pair | Files tokens | Plugin tokens | Change |
| --- | ---: | ---: | ---: |
| 1 | 287,017 | 56,012 | −80.5% |
| 2 | 293,289 | 56,050 | −80.9% |
| 3 | 262,402 | 55,936 | −78.7% |
| Mean | 280,903 | 55,999 | −80.1% |

Model rounds: 10.7 with file tools, 3.0 with the plugin. Index setup with OCR 5.1 s.

**Accuracy** against the answer key: all values are correct in all six answers. Every
file answer cites the required sources; plugin answer 3 cites only the price list for
the fee, not the receipt that gives the package count, so it is not exact (2 of 3).

```sh
node benchmarks/finnish-dispatch/check.mjs --receipts benchmarks/claude/receipts-2026-12-17-linux/files benchmarks/claude/receipts-2026-12-17-linux/plugin
```
