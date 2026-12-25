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
