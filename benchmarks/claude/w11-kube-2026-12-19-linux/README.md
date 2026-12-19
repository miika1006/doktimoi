# Claude Kubernetes review on Linux (development branch, W11 control)

Claude Code 2.1.353, `claude-opus-5-5` at medium effort, Linux, 19 December 2026. Doktimoi
from the development branch at `d7fb962` (W11 included) as a plugin, five runs of the
Kubernetes review task on the pinned [Kubernetes corpus](../../../examples/kubernetes/), plugin
arm only. W11 should not change this task, whose file names repeat words of their text; the run
checks that. It does not replace the paired run of 17 December
([kube-2026-12-17-linux](../kube-2026-12-17-linux/README.md)), which has file-tools pairs.

| Run | Tokens | Qualifiers | Cited phrases |
| --- | ---: | ---: | ---: |
| 1 | 183,320 | 5/6 | 18/20 |
| 2 | 170,819 | 3/6 | 13/20 |
| 3 | 174,938 | 4/6 | 16/20 |
| 4 | 162,826 | 5/6 | 16/20 |
| 5 | 180,742 | 4/6 | 15/20 |
| All | mean 174,529 | 21/30 | 78/100 |

Recorded plugin arm of 17 December, two series of five: mean 181,263 tokens, qualifiers 21/30
and 25/30, phrases 75/100 and 80/100. Model rounds 4.0 against 4.8 and 5.2. The W11 run is
within that range on every measure. The StatefulSet feature gate appears in 2 of 5 answers
(1 of 5 and 5 of 5 in the recorded series); run 2 misses the not-ready-Pods-count-as-zero HPA
condition, which every recorded plugin answer named. Missing phrases were not reviewed by hand.

```sh
node benchmarks/claude/qualifier-check.mjs benchmarks/claude/w11-kube-2026-12-19-linux/plugin
node benchmarks/check-answers.mjs benchmarks/claude/w11-kube-2026-12-19-linux/plugin
```
