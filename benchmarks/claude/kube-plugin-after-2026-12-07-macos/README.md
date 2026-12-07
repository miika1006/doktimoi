# Kubernetes production review, plugin arm, macOS

7 December 2026, development branch `claude/nifty-knuth-l0fz2b` at `a39e54f` (version string still 0.15.15), Claude Code 2.1.326, `claude-opus-5-5` at medium effort, macOS 26.6.2 (Apple silicon), Node 26.13.0. Plugin arm: the checkout is loaded with `--plugin-dir`, so hooks, the Skill tool and `bin/doktimoi` are live; the prompt does not name doktimoi. Every run used the subscription login (`apiKeySource: none`), no MCP servers and no plugin other than doktimoi. Lexical retrieval, three runs. [The task](../../agent-task.md) with the batching instruction (`--arm batch-plugin`).

| Arm | Total tokens | Agent time | Cost | Model rounds | Calls |
| --- | ---: | ---: | ---: | ---: | ---: |
| 0.15.15 plugin arm | 443,150 | 93.5 s | $0.76 | 7.3 | 9.3 |
| Branch plugin arm | **420,131 (−5.2%)** | **81.7 s** | **$0.69** | **6.3** | 9.3 |

Per run, 0.15.15 used 418,451, 434,888 and 476,112 tokens and the branch 358,763, 396,886 and 504,743.
Every branch run loaded the skill and ran its first search in round 1; every 0.15.15 run spent round 1 on the Skill load alone.

Accuracy: all six answers have ten sections and only existing citation ranges (`check-answers.mjs`). Qualifiers (`qualifier-check.mjs`): 0.15.15 12/18, branch 13/18; both miss the line-1008 countdown in every run, the branch keeps the StatefulSet gate once. Negative result: the T4 stop rule did not cut the search for the absent `change-pv-reclaim-policy` page (4–5 calls touching reclaim in branch runs, 2–5 in 0.15.15). Not checked: claim-by-claim support, qualifiers beyond the six.

The comparison arm, 0.15.15 (`0750074`, the merge-base with main, plus the runner from `de83928`), ran the same day in `kube-plugin-before-2026-12-07-macos`, recorded in `c9584d8` and removed after the decision (see `summary.json` `removedRuns`).
