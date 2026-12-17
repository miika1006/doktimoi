# Claude mixed Finnish and English notes held-out corpus on Linux (0.20.3)

Claude Code 2.1.351 with `claude-opus-5-5` at medium effort, Node 22.23.5, Linux,
17 December 2026. The corpus's own [task](../../corpora/mixed-notes/task.md) and
[questions](../../corpora/mixed-notes/questions.json). `files` ran the agent's own file tools on an
unindexed copy; `plugin` loaded Doktimoi 0.20.3 as a Claude Code plugin with its hooks and a
fresh lexical index. Totals count provider input and output, cached input once; index
setup is separate. Every plugin run used fewer tokens than its pair.

Digitraffic pages and blog posts in Finnish and English, 20 answerable and 4
unanswerable questions. Index build 0.9–1.1 s.

| Pair | Files tokens | Plugin tokens | Change | Cost, files → plugin | Rounds |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1 | 561,111 | 120,014 | −78.6% | $0.55 → $0.39 | 15 → 4 |
| 2 | 749,088 | 200,867 | −73.2% | $0.65 → $0.43 | 18 → 6 |
| 3 | 662,292 | 118,259 | −82.1% | $0.60 → $0.40 | 18 → 4 |
| Mean | 657,497 | 146,380 | −77.7% | $0.60 → $0.41 | 17.0 → 4.7 |

**Accuracy** (`check-answers.mjs`): supported 52 with file tools and 51 with the plugin;
review 6 and 5. Every item the check flags was reviewed by hand and is correct:
- mn-06 "value missing" (three answers, both arms): they write "29 December 2017"
  where the key has 29.12.2017.
- "uncited" mn-02, mn-24 (plugin) and mn-16 (file tools): the answer cites the same
  passage in the other language's version of the page.
- mn-21 "answered" (one file-tools answer): it says there is no per-call price and the
  data is free under CC BY 4.0, which is the key's answer.

By hand both arms answer every checked item and state every absent fact (12/12). Invalid
citation ranges: 3 with file tools, 0 with the plugin.
