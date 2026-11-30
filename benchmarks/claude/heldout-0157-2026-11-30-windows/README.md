# Held-out review, Doktimoi 0.15.7, Claude Code on Windows

30 November 2026, Doktimoi 0.15.7, Claude Code 2.1.332, `claude-opus-5-5` at medium
effort, Windows 11, Node 26.13.0, real-time antivirus scanning off.
[heldout-task.md](../../heldout-task.md) is a batch-platform review on the pinned 409-file
Kubernetes corpus, written after the workflow changes so none was tuned on it. Three
alternating pairs (`--arm both`) of ordinary file tools and Doktimoi, neither with a
batching instruction, lexical retrieval.

| Arm | Total tokens | Agent time | Cost | Model rounds | Index build |
| --- | ---: | ---: | ---: | ---: | ---: |
| Read/Grep/Glob control | 695,069 | 96.6 s | $0.73 | 11.3 | — |
| Doktimoi 0.15.7 | **588,337 (−15.4%)** | **80.4 s** | **$0.65** | 9.3 | 9.3 s |

Per run, the control used 609,985, 748,287 and 726,935 tokens and Doktimoi 568,952,
844,055 and 352,003. The saving is far smaller than the 48.5% measured with 0.14.2 on
16 November, mainly because the control now needs half the tokens (1,247,728 then, on
Claude Code 2.1.325). One Doktimoi run took 13 rounds; without it the arm averages
460,478 tokens.

All six answers have ten sections and only existing citation ranges. The memos were
not reviewed claim by claim. Two Doktimoi runs had one recovered operation error each:
one sent a v1 selector key at question level and got `Unknown question key "in"`, one
asked to read a linked page that the pinned corpus leaves out and got
`Not an indexed source`. No run had a failed audit or denied call.

```sh
node benchmarks/agent-benchmark.mjs --agent claude --arm both --pairs 3 --task benchmarks/heldout-task.md --output benchmarks/claude/NEW_DIR
node benchmarks/check-answers.mjs benchmarks/claude/NEW_DIR
```
