# Claude Finnish statutes on Linux (0.20.1)

Same setup as the [Kubernetes review](../kube-2026-12-17-linux/README.md): Claude Code
2.1.351, `claude-opus-5-5` at medium effort, Doktimoi 0.20.1 as a plugin against the
agent's own file tools, five pairs on the pinned [fi-law corpus](../../corpora/fi-law/)
(26 questions, 5 with no documented answer). Pairs 4 and 5 continued the same run.

| Pair | Files tokens | Plugin tokens | Change |
| --- | ---: | ---: | ---: |
| 1 | 612,009 | 236,463 | −61.4% |
| 2 | 794,077 | 186,122 | −76.6% |
| 3 | 926,793 | 297,522 | −67.9% |
| 4 | 743,859 | 180,370 | −75.8% |
| 5 | 741,686 | 238,635 | −67.8% |
| Mean | 763,685 | 227,822 | −70.2% |

Model rounds: 18.6 with file tools, 5.8 with the plugin. Cost $0.78 against $0.54 per
run. Index setup 2.4 s.

**Accuracy**, by the corpus checker, equal in both arms: 70 supported answers, 35 for
review, no false absence, every absent fact stated (25/25), no answered negative and no
invalid citation. The 35 review items need a reader; they were not hand-graded.

```sh
node benchmarks/corpora/check-answers.mjs benchmarks/corpora/fi-law benchmarks/claude/fi-law-2026-12-17-linux/files benchmarks/claude/fi-law-2026-12-17-linux/plugin
```
