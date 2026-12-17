# Claude Go documentation held-out corpus on Linux (0.20.3)

Claude Code 2.1.351 with `claude-opus-5-5` at medium effort, Node 22.23.5, Linux,
17 December 2026. The corpus's own [task](../../corpora/go-docs/task.md) and
[questions](../../corpora/go-docs/questions.json). `files` ran the agent's own file tools on an
unindexed copy; `plugin` loaded Doktimoi 0.20.3 as a Claude Code plugin with its hooks and a
fresh lexical index. Totals count provider input and output, cached input once; index
setup is separate. Every plugin run used fewer tokens than its pair.

Go documentation (Markdown and HTML), 19 answerable and 5 unanswerable questions.
Index build 2.2–2.3 s.

| Pair | Files tokens | Plugin tokens | Change | Cost, files → plugin | Rounds |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1 | 626,793 | 222,770 | −64.5% | $0.57 → $0.41 | 21 → 7 |
| 2 | 679,591 | 236,128 | −65.3% | $0.51 → $0.43 | 24 → 7 |
| 3 | 840,916 | 358,238 | −57.4% | $0.69 → $0.48 | 25 → 10 |
| Mean | 715,767 | 272,379 | −61.9% | $0.59 → $0.44 | 23.3 → 8.0 |

**Accuracy** (`check-answers.mjs`): supported 31 with file tools and 32 with the plugin;
review 21 and 20; 15/15 negatives stated absent in both. Every flagged item was reviewed
by hand:
- go-10 and go-11 "value missing" (five file-tools and one plugin answer): the key adds
  "Go 1.21" to a correct default (`GOTOOLCHAIN=auto`, `-pgo=auto` with `default.pgo`),
  which the question does not ask for. Counted as found.
- go-11 "uncited" (three plugin answers): cites the Go 1.21 release notes, which state
  the same default, instead of `doc/pgo.md`. go-18 "uncited" (one plugin answer): cites
  another tutorial showing the same `go mod init` command.

By hand both arms answer every checked item. Review items were not graded by hand.
