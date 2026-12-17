# Claude tabular held-out corpus on Linux (0.20.3)

Claude Code 2.1.351 with `claude-opus-5-5` at medium effort, Node 22.23.5, Linux,
17 December 2026. The corpus's own [task](../../corpora/open-records/task.md) and
[questions](../../corpora/open-records/questions.json). `files` ran the agent's own file tools on an
unindexed copy; `plugin` loaded Doktimoi 0.20.3 as a Claude Code plugin with its hooks and a
fresh lexical index. The file-tools arm does not load Doktimoi, so its code version does not
apply. Totals count provider input and output, cached input once; index setup is separate.

Six CSV and Excel files (World Bank series with about 15,000 rows, S&P 500 constituents,
a people table), 16 answerable and 4 unanswerable questions. Index build 1.0–1.1 s.

| Pair | Files tokens | Plugin tokens | Change | Cost, files → plugin | Rounds |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1 | 249,018 | 156,639 | −37.1% | $0.28 → $0.36 | 11 → 6 |
| 2 | 334,305 | 279,221 | −16.5% | $0.38 → $0.42 | 15 → 8 |
| 3 | 166,694 | 137,699 | −17.4% | $0.28 → $0.29 | 8 → 5 |
| Mean | 250,006 | 191,186 | −23.5% | $0.31 → $0.36 | 11.3 → 6.3 |

Fewer tokens in every pair but higher cost (+14%): the plugin writes more to the prompt
cache (skill text and table excerpts), and the file tools here read few, short lines.

**Accuracy** (`check-answers.mjs`): supported 40/48 with file tools and 42/48 with the
plugin; 12/12 negatives stated absent in both. Every value the check marks missing was
reviewed by hand and is a rounding false negative: or-03 and or-05 (per-capita figures
computed and rounded, e.g. "about US$53,156") in all six answers, or-02 ("US$604.8
billion") and or-06 ("US$30.77 trillion") in one file-tools answer. By hand both arms
answer 48/48. One invalid citation in each arm.

A first plugin series on 0.20.1 stopped in its second run: the hook refused
`--ask "S&P 500 energy …"` because of the quoted `&`, and the agent turned to shell
commands the benchmark forbids. 0.20.3 approves quoted punctuation; that series is not kept.
