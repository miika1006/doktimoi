# Windows Codex Kubernetes citation trial

Codex CLI 0.177.4 with GPT-6 Astra and Sol ran the [standard task](../../task.md)
on 409 pinned files, using Node 26.13.0 and medium effort. Each model ran
three alternating pairs in fresh sessions. File tools used an unindexed
copy. Doktimoi built a fresh lexical index. The runner included SessionStart
guidance. Each of six skill traces has one command start without a matching
completion. These commands are omitted from completed tool counts. Their
exit status is unknown. Provider totals come from completed model turns.

This trial required copying supporting ranges unchanged and prohibited another
round to narrow them. We withdrew that instruction after Claude lost two
pairs. The measurements below describe the tested instruction. Implementation
hashes and prompts are preserved alongside the answers.

## [Astra](astra/summary.json)

| Pair | File tokens | v1 tokens | Change | Qualifiers, files → v1 | Phrases, files → v1 | Index setup |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 324,267 | 260,914 | -19.5% | 4/6 → 6/6 | 20/20 → 18/20 | 7.74 s |
| 2 | 300,876 | 189,694 | -37.0% | 5/6 → 5/6 | 20/20 → 19/20 | 7.52 s |
| 3 | 210,240 | 166,418 | -20.8% | 4/6 → 6/6 | 19/20 → 20/20 | 9.56 s |

Astra pair 2 describes access through Pod and Deployment creation. The screen
missed that phrasing. The raw score above is unchanged.

## [Sol](sol/summary.json)

| Pair | File tokens | v1 tokens | Change | Qualifiers, files → v1 | Phrases, files → v1 | Index setup |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 416,736 | 263,580 | -36.8% | 5/6 → 6/6 | 19/20 → 16/20 | 7.26 s |
| 2 | 587,281 | 189,559 | -67.7% | 5/6 → 5/6 | 18/20 → 17/20 | 8.34 s |
| 3 | 451,335 | 264,772 | -41.3% | 5/6 → 5/6 | 18/20 → 17/20 | 7.87 s |

Sol pair 3 cites the correct prerequisite as “feature-gate” without naming it.
The screen missed that spelling. The same run attempted an unindexed path.

The qualifier screen checks six wordings or references. The phrase check
looks for literal evidence in cited ranges. Neither verifies every claim.
Mean totals and the other agent are in the [comparison](../../README.md#windows-kubernetes-citation-trial).

Run these checks from the repository root with RESULTS set to a run directory.

```sh
node benchmarks/check-token-pairs.mjs 3 RESULTS
node benchmarks/claude/qualifier-check.mjs RESULTS
node benchmarks/check-answers.mjs RESULTS
```
