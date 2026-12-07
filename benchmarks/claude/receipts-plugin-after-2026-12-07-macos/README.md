# Receipt question, plugin arm, macOS

7 December 2026, development branch `claude/nifty-knuth-l0fz2b` at `a39e54f` (version string still 0.15.15), Claude Code 2.1.326, `claude-opus-5-5` at medium effort, macOS 26.6.2 (Apple silicon), Node 26.13.0. Plugin arm: the checkout is loaded with `--plugin-dir`, so hooks, the Skill tool and `bin/doktimoi` are live; the prompt does not name doktimoi. Every run used the subscription login (`apiKeySource: none`), no MCP servers and no plugin other than doktimoi. Lexical retrieval, three runs. [The task](../../finnish-dispatch/receipts.en.md) on the finnish-dispatch corpus with the batching instruction (`--arm batch-plugin`), OCR `eng+fin`.

| Arm | Total tokens | Agent time | Cost | Model rounds | Calls |
| --- | ---: | ---: | ---: | ---: | ---: |
| 0.15.15 plugin arm | 231,642 | 23.1 s | $0.19 | 6.0 | 3.3 |
| Branch plugin arm | **218,369 (−5.7%)** | 22.7 s | $0.19 | 5.7 | 4.0 |

Per run, 0.15.15 used 148,786, 357,612 and 188,527 tokens and the branch 189,598, 276,682 and 188,828.
Accuracy: 3/3 exact in both arms (`finnish-dispatch/check.mjs --receipts`). Two branch runs searched in round 1 instead of running `files` first, as the run guide expected; one listed the folder with `cd … && find`, which the permission rules refused. In each arm one run tried `Read` on a denied path. Not checked: prose outside the JSON.

The comparison arm, 0.15.15 (`0750074`, the merge-base with main, plus the runner from `de83928`), ran the same day in `receipts-plugin-before-2026-12-07-macos`, recorded in `c9584d8` and removed after the decision (see `summary.json` `removedRuns`).
