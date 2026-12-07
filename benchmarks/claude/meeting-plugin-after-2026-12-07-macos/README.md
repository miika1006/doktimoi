# Meeting question (fi), plugin arm, macOS

7 December 2026, development branch `claude/nifty-knuth-l0fz2b` at `a39e54f` (version string still 0.15.15), Claude Code 2.1.326, `claude-opus-5-5` at medium effort, macOS 26.6.2 (Apple silicon), Node 26.13.0. Plugin arm: the checkout is loaded with `--plugin-dir`, so hooks, the Skill tool and `bin/doktimoi` are live; the prompt does not name doktimoi. Every run used the subscription login (`apiKeySource: none`), no MCP servers and no plugin other than doktimoi. Lexical retrieval, three runs. [The task](../../meeting-question.fi.md) without a batching instruction (`--arm plugin`).

| Arm | Total tokens | Agent time | Cost | Model rounds | Calls |
| --- | ---: | ---: | ---: | ---: | ---: |
| 0.15.15 plugin arm | 197,204 | 51.6 s | $0.30 | 4.7 | 2.3 |
| Branch plugin arm | **164,246 (−16.7%)** | 51.3 s | $0.31 | **3.7** | 3.3 |

Per run, 0.15.15 used 164,644, 216,967 and 210,000 tokens and the branch 175,336, 188,686 and 128,715.
Accuracy, by hand: all six answers cover the rolling update, the drain and the node failure with line citations. One 0.15.15 run had a v1 request refused by the hook and retried. Not checked: no automatic checker exists; citations were not opened one by one.

The comparison arm, 0.15.15 (`0750074`, the merge-base with main, plus the runner from `de83928`), ran the same day in `meeting-plugin-before-2026-12-07-macos`, recorded in `c9584d8` and removed after the decision (see `summary.json` `removedRuns`).
