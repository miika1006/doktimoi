# Claude PDF and Office held-out corpus on Linux (0.20.3)

Claude Code 2.1.351 with `claude-opus-5-5` at medium effort, Node 22.23.5, Linux,
17 December 2026. The corpus's own [task](../../corpora/pdf-office/task.md) and
[questions](../../corpora/pdf-office/questions.json). `files` ran the agent's own file tools on an
unindexed copy; `plugin` loaded Doktimoi 0.20.3 as a Claude Code plugin with its hooks and a
fresh lexical index. The file-tools arm does not load Doktimoi, so its code version does not
apply. Totals count provider input and output, cached input once; index setup is separate.

16 PDF, Word and Excel files, 19 answerable and 5 unanswerable questions. Index build with
OCR took 115–117 s per run.

| Pair | Files tokens | Plugin tokens | Change | Cost, files → plugin | Rounds |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1 | 1,925,430 | 210,407 | −89.1% | $1.40 → $0.45 | 30 → 6 |
| 2 | 1,990,528 | 316,786 | −84.1% | $1.37 → $0.50 | 35 → 8 |
| 3 | 754,292 | 227,758 | −69.8% | $0.81 → $0.50 | 17 → 6 |
| Mean | 1,556,750 | 251,650 | −83.8% | $1.19 → $0.48 | 27.3 → 6.7 |

**Accuracy** (`check-answers.mjs`): both arms 39 positives supported and 18 for review
(po-06, 07, 13, 14, 16, 17 in every answer of both arms; these need reading, not a literal
match), no value missing and no false absence. Negatives: 13/15 stated absent with file
tools and 14/15 with the plugin; the others answer po-24 with "no payment is offered",
which is the correct reading of the policy, so by hand 15/15 in both. Invalid citations:
6 with file tools, 0 with the plugin. The review items were not graded by hand.

A first plugin series on 0.20.1 is not kept: its third run hit the five-hour usage limit.
