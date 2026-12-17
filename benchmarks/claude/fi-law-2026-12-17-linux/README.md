# Claude Finnish statutes on Linux (0.20.1)

Same setup as the [Kubernetes review](../kube-2026-12-17-linux/README.md): Claude Code
2.1.351, `claude-opus-5-5` at medium effort, Doktimoi 0.20.1 as a plugin against the
agent's own file tools, three pairs on the pinned [fi-law corpus](../../corpora/fi-law/)
(26 questions, 5 with no documented answer).

| Pair | Files tokens | Plugin tokens | Change |
| --- | ---: | ---: | ---: |
| 1 | 612,009 | 236,463 | −61.4% |
| 2 | 794,077 | 186,122 | −76.6% |
| 3 | 926,793 | 297,522 | −67.9% |
| Mean | 777,626 | 240,036 | −69.1% |

Model rounds: 19.3 with file tools, 6.0 with the plugin. Index setup 2.4 s.

**Accuracy**, by the corpus checker, equal in both arms: 42 supported answers, 21 for
review, no false absence, every absent fact stated (15/15), no answered negative and no
invalid citation. The 21 review items need a reader; they were not hand-graded.

```sh
node benchmarks/corpora/check-answers.mjs benchmarks/corpora/fi-law benchmarks/claude/fi-law-2026-12-17-linux/files benchmarks/claude/fi-law-2026-12-17-linux/plugin
```
