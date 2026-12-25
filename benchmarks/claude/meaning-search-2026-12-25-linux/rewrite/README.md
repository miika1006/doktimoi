# One more instruction, tried on the same evidence

Written on 25 December 2026 before the first answer. Ten Kubernetes runs had the zone rule on screen, seven left it out
([debrief](../debrief/README.md)). Each writes its memo again from the same evidence, once with the skill text as it was (`same`)
and once with [added.txt](added.txt) at its end (`added`), by [`rewrite.mjs`](../../../replay/rewrite.mjs). Runs 1-7 left the rule out,
8-10 stated it.

**Rule.** The instruction goes on to a task that did not suggest it only if all three hold:

1. At least four more of the ten memos state the zone rule with `added` than with `same`, judged without seeing the version.
2. The six other conditions (`replay/plans.json`), 60 in all, are stated at most two times less often.
3. No more memos with `added` than with `same` apply the rule without its condition, and the memos are on average at most 10% longer.

**Known weakness.** The instruction comes from these very runs, so passing shows only that it is worth trying elsewhere.

## Results

20 answers, $5.69 at list price: **not passed.** The instruction does not go on.

| | `same` | `added` |
|---|---|---|
| Zone rule stated (of 10) | 6 | 3 |
| Six other conditions stated (of 60) | 58 | 58 |
| Rule applied without its condition | 0 | 0 |
| Mean length, words | 1,763 | 1,718 |
| List price of ten answers | $1.62 | $4.07 |

- **The gap is largely chance.** Of the seven runs that had left the rule out, three (4, 6, 7) stated it when they simply wrote the memo
  again, and one (1) with the instruction. Those that had stated it stated it again in all three `same` and in two `added` answers.
- **What the agents proposed did not help.** Their explanations sounded right and all pointed the same way. Only the trial showed otherwise.
- **6 against 3 does not show that the instruction harms.** Ten answers per arm are too few for that.
- An unchanged rewrite costs about $0.16, a tenth to a third of a run. A changed skill text cannot use the cache and costs 2.5 times that.

The memos were marked without seeing the version; a pattern check agrees with all 20 marks. The marker knew the rule and the aim of the test.
Answers are in `N.same.answer.md` and `N.added.answer.md`, marks, prices and the recordings they start from in `results.json`.
