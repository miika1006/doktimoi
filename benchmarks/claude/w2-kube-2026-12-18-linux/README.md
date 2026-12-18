# W2/W3 variants on the Kubernetes review, Claude Code on Linux

Plugin arm only, five pairs each, 18 December 2026, Claude Code 2.1.352, `claude-opus-5-5` at
medium effort, development branch, the pinned [Kubernetes corpus](../../../examples/kubernetes/)
and default task. `default` runs without `DOKTIMOI_EXPERIMENT`; the other folders set it
(recorded as `experiment` in `summary.json`). All four ran at the same time.

| Variant | Mean tokens | vs default | Model rounds | batch / read | Qualifier screen | StatefulSet gate | Cited phrases |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| default | 199,205 | | 5.4 | 29 / 9 | 24/30 | 4/5 | 79/100 |
| `w2a` | 201,699 | +1.3% | 5.4 | 33 / 5 | 23/30 | 3/5 | 75/100 |
| `w2b` | 192,307 | −3.5% | 5.2 | 32 / 6 | 25/30 | 5/5 | 76/100 |
| `next-read` | 230,566 | +15.7% | 6.0 | 31 / 7 | 23/30 | 2/5 | 80/100 |

Qualifier screen: six items per answer (`qualifier-check.mjs`). Every arm missed the
countdown line 1008 citation in every answer except one `next-read` answer; `next-read` also
missed the not-ready HPA qualifier once. The StatefulSet feature-gate misses were reviewed by
hand: each of those answers describes `persistentVolumeClaimRetentionPolicy` but not that it
depends on a feature gate, so the checker is right. Cited phrases (`check-answers.mjs`) were not
reviewed by hand; every citation range is valid in all 20 answers.

The StatefulSet gate swung between 1/5 and 5/5 across repeats of the same arm in the 0.20.1
runs, so a one-item difference over five pairs decides nothing by itself (AGENTS.md: a drop
must be confirmed by five more pairs).

```sh
O=benchmarks/claude/w2-kube-2026-12-18-linux
node benchmarks/claude/summarize-runs.mjs $O/default $O/w2a $O/w2b $O/next-read
node benchmarks/followups.mjs $O/default $O/w2a $O/w2b $O/next-read
for v in default w2a w2b next-read; do node benchmarks/claude/qualifier-check.mjs $O/$v; node benchmarks/check-answers.mjs $O/$v; done
```
