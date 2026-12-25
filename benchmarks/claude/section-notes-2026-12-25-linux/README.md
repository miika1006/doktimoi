# Notes under the passages

Written on 25 December 2026 before the first paid call. The owner approved the notes and 20 rewritten answers, about $6.

**Idea** (the owner's: say again in other words what was shown). In recorded Kubernetes plans about half of the missing conditions had been on screen.
A model writes short notes about every section once, before any question is known: what holds only under a condition, what must be enabled
first, defaults, limits, exceptions. The search prints them under a passage of that section, once per session.

**Setup.** [`notes.mjs`](../../replay/notes.mjs) sends the 13 pages that all 30 recorded runs saw. The writer gets the pages and a general prompt, not the task, the
conditions or the recordings. [`rewrite.mjs`](../../replay/rewrite.mjs) then has ten recorded runs write their memo again from the same evidence, once as it was (`same`) and
once with the notes in the outputs (`added`).

**Runs.** 14 recorded runs left out a condition of [`plans.json`](../../replay/plans.json) that was on their screen. All eight that the
[earlier rewriting test](../meaning-search-2026-12-25-linux/rewrite/README.md) did not use or that lack two conditions are taken, and the first two of the rest. They lack 11
conditions: the zone rule 7, the feature gate 2, the HPA rule 2.

| | Run | Lacks |
| ---: | --- | --- |
| 1 | `kube-2026-12-22-linux/plugin/4` | gate |
| 2 | `meaning-search-2026-12-25-linux/kubernetes/2` | HPA |
| 3 | `kube-2026-12-22-linux/plugin-repeat/5` | zone, HPA |
| 4 | `two-batches-2026-12-25-linux/kubernetes/1` | zone |
| 5 | `two-batches-2026-12-25-linux/kubernetes/4` | zone |
| 6 | `session-coverage-2026-12-25-linux/kubernetes/3` | zone |
| 7 | `session-coverage-2026-12-25-linux/kubernetes/4` | gate |
| 8 | `session-coverage-2026-12-25-linux/kubernetes/5` | zone |
| 9 | `kube-2026-12-22-linux/plugin/2` | zone |
| 10 | `kube-2026-12-22-linux/plugin/5` | zone |

**Rule.** The notes go on to a second test, on a task that did not suggest them, only if all of this holds:

1. At least four more of the 11 conditions are stated with notes than without. Chance alone brought back three of seven in the earlier test.
2. The other 59 conditions are stated at most two times less often.
3. The memos are on average at most 10% longer.
4. Of 40 notes drawn at random, at most two say something their lines do not.

Conditions are counted by the patterns of `plans.json`; where the two arms differ, the memo is read as well.
