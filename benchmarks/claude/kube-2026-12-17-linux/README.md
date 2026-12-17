# Claude Kubernetes review on Linux (0.20.1)

Claude Code 2.1.351 with `claude-opus-5-5` at medium effort, Node 22.23.5, Linux,
Doktimoi 0.20.1, 17 December 2026. The [standard task](../../task.md) on the 409
pinned files. `files` ran the agent's own file tools on an unindexed copy; `plugin`
loaded Doktimoi as a Claude Code plugin with its hooks and a fresh lexical index.
Five pairs; the arms ran concurrently in separate processes. Totals count provider
input and output, cached input once. Index setup is separate (mean 6.5 s).

| Pair | Files tokens | Plugin tokens | Change | Qualifiers, files → plugin | Phrases, files → plugin |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1 | 1,277,255 | 171,858 | −86.5% | 6/6 → 4/6 | 19/20 → 16/20 |
| 2 | 1,164,679 | 134,265 | −88.5% | 4/6 → 5/6 | 18/20 → 14/20 |
| 3 | 668,941 | 189,227 | −71.7% | 4/6 → 4/6 | 19/20 → 14/20 |
| 4 | 828,855 | 208,948 | −74.8% | 5/6 → 4/6 | 18/20 → 14/20 |
| 5 | 772,861 | 143,357 | −81.5% | 5/6 → 4/6 | 17/20 → 17/20 |
| Mean or sum | 942,518 | 169,531 | −82.0% | 24/30 → 21/30 | 91/100 → 75/100 |

Model rounds: 25.0 with file tools, 4.8 with the plugin. Every plugin run used
fewer tokens than its pair.

**Accuracy.** The qualifier screen checks six conditions a sound review states. The
difference is the StatefulSet feature gate: 3 of 5 file answers name it, 1 of 5 plugin
answers. In plugin runs 1 and 4 a 16-question batch left the gate sentence outside the
excerpt and named the read that held it (`statefulset.md:387-436`), which the agent did
not run; in runs 3 and 5 the sentence was shown and the answer omitted it. The line-1008
countdown is missing from nine of ten answers in both arms.

The phrase check looks for a literal phrase in cited ranges. Part of the plugin's lower
count is the check, not the answer: all five plugin answers state the 300-second
downscale stabilization default, while the check looks for "defaults to 5 minutes".
All cited ranges in both arms exist. Not checked: whether every claim is supported by
the passage it cites.

```sh
node benchmarks/claude/qualifier-check.mjs benchmarks/claude/kube-2026-12-17-linux/files
node benchmarks/check-answers.mjs benchmarks/claude/kube-2026-12-17-linux/plugin
```
