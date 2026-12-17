# Claude Kubernetes review on Linux (0.20.1)

Claude Code 2.1.351 with `claude-opus-5-5` at medium effort, Node 22.23.5, Linux,
Doktimoi 0.20.1, 17 December 2026. The [standard task](../../task.md) on the 409
pinned files. `files` ran the agent's own file tools on an unindexed copy; `plugin`
loaded Doktimoi as a Claude Code plugin with its hooks and a fresh lexical index.
Two series of five pairs: the first (`files`, `plugin`) and a repeat run the same day
(`files-repeat`, `plugin-repeat`) to test whether its accuracy gap holds. The arms ran
concurrently in separate processes. Totals count provider input and output, cached
input once. Index setup is separate (6.1–6.5 s).

| Series, pair | Files tokens | Plugin tokens | Change | Qualifiers, files → plugin | Phrases, files → plugin |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1, 1 | 1,277,255 | 171,858 | −86.5% | 6/6 → 4/6 | 19/20 → 16/20 |
| 1, 2 | 1,164,679 | 134,265 | −88.5% | 4/6 → 5/6 | 18/20 → 14/20 |
| 1, 3 | 668,941 | 189,227 | −71.7% | 4/6 → 4/6 | 19/20 → 14/20 |
| 1, 4 | 828,855 | 208,948 | −74.8% | 5/6 → 4/6 | 18/20 → 14/20 |
| 1, 5 | 772,861 | 143,357 | −81.5% | 5/6 → 4/6 | 17/20 → 17/20 |
| 2, 1 | 710,252 | 192,749 | −72.9% | 5/6 → 5/6 | 19/20 → 17/20 |
| 2, 2 | 740,212 | 188,632 | −74.5% | 4/6 → 5/6 | 18/20 → 16/20 |
| 2, 3 | 431,368 | 137,065 | −68.2% | 5/6 → 5/6 | 18/20 → 18/20 |
| 2, 4 | 898,372 | 265,656 | −70.4% | 4/6 → 5/6 | 18/20 → 14/20 |
| 2, 5 | 936,741 | 180,866 | −80.7% | 5/6 → 5/6 | 19/20 → 15/20 |
| Series 1 | 942,518 | 169,531 | −82.0% | 24/30 → 21/30 | 91/100 → 75/100 |
| Series 2 | 743,389 | 192,994 | −74.0% | 23/30 → 25/30 | 92/100 → 80/100 |
| All ten pairs | 842,954 | 181,263 | −78.5% | 47/60 → 46/60 | 183/200 → 155/200 |

Model rounds: 25.0 and 21.0 with file tools, 4.8 and 5.2 with the plugin. Every plugin
run used fewer tokens than its pair.

**Accuracy.** The qualifier screen checks six conditions a sound review states. In the
first series the StatefulSet feature gate appeared in 3 of 5 file answers and 1 of 5
plugin answers; in the repeat in 3 of 5 and 5 of 5. Over ten pairs both arms name it in
6 of 10, so the first gap did not hold. The line-1008 countdown is missing from 19 of 20
answers in both arms together.

The phrase check looks for a literal phrase in cited ranges. Part of the plugin's lower
count is the check, not the answer: all ten plugin answers state the 300-second
downscale stabilization default, while the check looks for "defaults to 5 minutes".
The other missing phrases were not reviewed one by one. All cited ranges in both arms
exist. Not checked: whether every claim is supported by the passage it cites.

```sh
node benchmarks/claude/qualifier-check.mjs benchmarks/claude/kube-2026-12-17-linux/plugin-repeat
node benchmarks/check-answers.mjs benchmarks/claude/kube-2026-12-17-linux/plugin-repeat
```
