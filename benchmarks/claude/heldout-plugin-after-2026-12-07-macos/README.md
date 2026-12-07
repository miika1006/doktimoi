# Held-out batch-platform review, plugin arm, macOS

7 December 2026, development branch `claude/nifty-knuth-l0fz2b` at `a39e54f` (version string still 0.15.15), Claude Code 2.1.326, `claude-opus-5-5` at medium effort, macOS 26.6.2 (Apple silicon), Node 26.13.0. Plugin arm: the checkout is loaded with `--plugin-dir`, so hooks, the Skill tool and `bin/doktimoi` are live; the prompt does not name doktimoi. Every run used the subscription login (`apiKeySource: none`), no MCP servers and no plugin other than doktimoi. Lexical retrieval, three runs. [The task](../../heldout-task.md) without a batching instruction (`--arm plugin`).

| Arm | Total tokens | Agent time | Cost | Model rounds | Calls |
| --- | ---: | ---: | ---: | ---: | ---: |
| 0.15.15 plugin arm | **399,478** | 79.7 s | $0.61 | 7.0 | 7.3 |
| Branch plugin arm | 510,881 (+27.9%) | 82.3 s | $0.65 | 8.0 | 10.0 |

Per run, 0.15.15 used 287,516, 384,623 and 526,294 tokens and the branch 383,539, 701,490 and 447,615. **This task got more expensive on the branch.**

Accuracy: all six answers have ten sections and only existing citation ranges. By hand, the Pod Security Admission concept page (absent from the pinned corpus) is said to be missing in 3/3 0.15.15 answers and 2/3 branch answers; branch run 2 got `No indexed source under --path concepts/security/pod-security-admission.md`, kept searching for four more calls and answered from the label reference without naming the gap. No answer called a documented point absent.

Bisect (R1b, same day, three runs each, recorded in `ed8c400` and then removed): at `c4a27a6` (T3 merged, before T2/T4 stop rule/T5) 403,813 tokens, 7.0 rounds, 7 calls, PSA gap named 2/3; at `4120f05` (with them) 498,220 tokens, 7.7 rounds, 9 calls, 3/3. The missing PSA statement is therefore run-to-run noise (5/6 on both sides of `4120f05`), while the token rise comes with `4120f05`: about two more follow-up calls per run after the `--next` searches. PSA-hunting calls were similar on both sides, so the stop rule is not the cause. Not checked: claim-by-claim support.

The comparison arm, 0.15.15 (`0750074`, the merge-base with main, plus the runner from `de83928`), ran the same day in `heldout-plugin-before-2026-12-07-macos`, recorded in `c9584d8` and removed after the decision (see `summary.json` `removedRuns`).
