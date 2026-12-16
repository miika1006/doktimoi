# Windows Claude Kubernetes citation trial

Claude Code 2.1.346 with Opus 5.5 ran the [standard task](../../task.md)
on 409 pinned files, using Node 26.13.0 and medium effort. Each model ran
three alternating pairs in fresh sessions. File tools used an unindexed
copy. Doktimoi built a fresh lexical index. The runner supplied the skill
without SessionStart.

This trial required copying supporting ranges unchanged and prohibited another
round to narrow them. We withdrew that instruction after Claude lost two
pairs. The measurements below describe the tested instruction. Implementation
hashes and prompts are preserved alongside the answers.

[Run data](summary.json)

| Pair | File tokens | v1 tokens | Change | Qualifiers, files → v1 | Phrases, files → v1 | Index setup |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 648,460 | 334,953 | -48.3% | 5/6 → 5/6 | 19/20 → 19/20 | 11.04 s |
| 2 | 397,956 | 430,034 | +8.1% | 5/6 → 3/6 | 19/20 → 20/20 | 8.00 s |
| 3 | 473,540 | 476,448 | +0.6% | 4/6 → 5/6 | 20/20 → 18/20 | 7.51 s |

All three skill answers missed the StatefulSet gate. In pair 2 the screen also
missed two supported statements expressed as “off by default” and “Pod creation”.
The raw scores above are unchanged. Each skill run attempted at least one path
absent from the index. All file answers and the second skill answer exceeded
1,400 words. The token check fails on pairs 2 and 3.

The qualifier screen checks six wordings or references. The phrase check
looks for literal evidence in cited ranges. Neither verifies every claim.
Mean totals and the other agent are in the [comparison](../../README.md#windows-kubernetes-citation-trial).

Run these checks from the repository root with RESULTS set to a run directory.

```sh
node benchmarks/check-token-pairs.mjs 3 RESULTS
node benchmarks/claude/qualifier-check.mjs RESULTS
node benchmarks/check-answers.mjs RESULTS
```
