# W2/W3 variants on the Node API held-out set, Claude Code on Linux

Plugin arm only, five pairs each, 19 December 2026, Claude Code 2.1.353, `claude-opus-5-5` at
medium effort, development branch, [node-api corpus](../../corpora/node-api/) (25 questions,
5 with no answer). All four arms ran at the same time. A first attempt stopped at the 5-hour
usage limit before any run finished and is not kept.

| Variant | Mean tokens | vs default | Model rounds | batch / read | Accuracy |
| --- | ---: | ---: | ---: | ---: | --- |
| default | 157,437 | | 5.2 | 20 / 7 | 70 supported, 0 false absence, 25/25 absent |
| `w2a` | 183,724 | +16.7% | 6.0 | 23 / 11 | same |
| `w2b` | 167,756 | +6.6% | 5.4 | 19 / 10 | same |
| `next-read` | 192,906 | +22.5% | 6.2 | 24 / 7 | same |

Every arm has two invalid citations per answer, as the recorded 0.20.3 run does
(`node-api-2026-12-17-linux`, 6 in 3 answers): a constant of the corpus and checker, not of a
variant. The 30 review items per arm were not hand-graded.

```sh
O=benchmarks/claude/w2-node-api-2026-12-18-linux
node benchmarks/claude/summarize-runs.mjs $O/default $O/w2a $O/w2b $O/next-read
node benchmarks/followups.mjs $O/default $O/w2a $O/w2b $O/next-read
for v in default w2a w2b next-read; do node benchmarks/corpora/check-answers.mjs benchmarks/corpora/node-api $O/$v; done
```

A five-pair repeat of `default` and `w2b`: [repeat.md](repeat.md).
