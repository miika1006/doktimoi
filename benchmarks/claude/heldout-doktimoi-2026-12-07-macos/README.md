# Held-out batch-platform review, Doktimoi arm, macOS

7 December 2026, development branch `claude/nifty-knuth-l0fz2b` at `a08fbe2` with the shortened SKILL.md committed alongside this folder (`skillSha256` 902506e0…; R3 of the run guide), Claude Code 2.1.332, `claude-opus-5-5` at medium effort, macOS 26.6.2 (Apple silicon), Node 26.13.0. Clean benchmark: project settings only, allow-listed tools, subscription login (`apiKeySource: none`), no MCP servers, no plugins. Lexical retrieval, three runs. [The task](../../heldout-task.md) (`--arm doktimoi`, unbatched); the control arm is in [heldout-2026-12-07-macos](../heldout-2026-12-07-macos/), run the same day.

SKILL.md here drops four blocks that the R3 ablation (kube and receipts, three runs per variant, recorded in `a08fbe2`) found removable without an accuracy, round or token cost: the results-format bullet, the `--mode exact` bullet, the feature-planning pointer to `retrieve.md` and the "When the folder does not say" section. The query rule now says "up to 6 per call" and asks for every call that can already be written in one message, instead of "3–4 questions per call", which had agents send serial follow-up rounds on the held-out task. Body: 936 o200k tokens, down from 1,248.

| Arm | Total tokens | Cost | Agent time | Model rounds |
| --- | ---: | ---: | ---: | ---: |
| Doktimoi 0.16.0 | 360,671 | $0.57 | 69.1 s | 6.3 |

Per run: 309,381, 353,541 and 419,092 tokens. With the longer SKILL.md the same arm used 512,322 (one serial run at 734,075).

Accuracy: all three answers have ten sections and only existing citation ranges (`check-answers.mjs`) and name the PSA gap. No run listed the folder. Not checked: claim-by-claim support; this task has no qualifier screen.
