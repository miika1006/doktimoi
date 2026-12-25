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

## Result: not passed

273 notes of 19 words on average for 13 pages ([`notes.json`](notes.json)). A rebuilt session held 55 to 83 of them, 2,400 to 3,700 tokens. The notes for the
three missing conditions were on screen in every run except one: run 7 lacked the note on readiness, which it did not need.

| Rule | Limit | Without notes | With notes | Met |
| --- | --- | ---: | ---: | --- |
| 1. Missing conditions stated, of 11 | at least 4 more with notes | 7 | 5 | **no** |
| 2. Other conditions stated, of 59 | at most 2 fewer | 56 | 57 | yes |
| 3. Words per memo | at most 10% more | 1,759 | 1,775 (+0.9%) | yes |
| 4. Notes that say something their lines do not, of 40 drawn | at most 2 | – | 0 | yes |

- **The notes were right and in view, and the memos still left the conditions out.** Simply writing again brought back seven of 11, more than the notes did.
- The patterns count 7 and 55 without notes, 6 and 57 with them ([`count.mjs`](count.mjs)). Reading changed two: `6.same` states the HPA rule in
  other words, and `10.added` says that the minimum is 0 without the `minDomains` rule. The zone passages of all 20 memos were read without the arm.
- **What this means:** whether a memo states a condition the agent has read varies from one writing to the next. More text about it, reworded or not, did not change that here,
  as the [instruction](../meaning-search-2026-12-25-linux/rewrite/README.md) did not either.
- **Not tested:** notes in place of the original text, notes while the agent still searches, other folders.
- **Price:** $1.98 for the notes and $9.42 for the rewriting, $11.40 at list price instead of the $6 estimated. The estimate took the lower price of an
  unchanged session, but every session had to be sent in full.

`node benchmarks/claude/section-notes-2026-12-25-linux/count.mjs` counts again. `answers/` holds the memos and their usage.
