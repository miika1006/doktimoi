# Claude Node.js API reference held-out corpus on Linux (0.20.3)

Claude Code 2.1.351 with `claude-opus-5-5` at medium effort, Node 22.23.5, Linux,
17 December 2026. The corpus's own [task](../../corpora/node-api/task.md) and
[questions](../../corpora/node-api/questions.json). `files` ran the agent's own file tools on an
unindexed copy; `plugin` loaded Doktimoi 0.20.3 as a Claude Code plugin with its hooks and a
fresh lexical index. Totals count provider input and output, cached input once; index
setup is separate. Every plugin run used fewer tokens than its pair.

Node.js API reference pages, 20 answerable and 5 unanswerable questions. Index build 3.0–3.4 s.

| Pair | Files tokens | Plugin tokens | Change | Cost, files → plugin | Rounds |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1 | 343,470 | 154,788 | −54.9% | $0.53 → $0.32 | 13 → 5 |
| 2 | 203,504 | 154,208 | −24.2% | $0.29 → $0.36 | 9 → 5 |
| 3 | 367,734 | 155,747 | −57.6% | $0.48 → $0.37 | 13 → 5 |
| Mean | 304,903 | 154,914 | −49.2% | $0.43 → $0.35 | 11.7 → 5.0 |

**Accuracy** (`check-answers.mjs`): identical in both arms. Every answer has 14
positives supported and 6 for review (na-09, 10, 11, 13, 17, 18), no value missing, no
false absence, 5/5 negatives stated absent. Both arms have two citations per answer the
check calls invalid; they were not reviewed. Review items were not graded by hand.
