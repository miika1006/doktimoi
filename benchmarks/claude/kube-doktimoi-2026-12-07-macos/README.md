# Kubernetes production review, batched Doktimoi arm, macOS

7 December 2026, development branch `claude/nifty-knuth-l0fz2b` at `a08fbe2` with the shortened SKILL.md committed alongside this folder (`skillSha256` 902506e0…; R3 of the run guide), Claude Code 2.1.332, `claude-opus-5-5` at medium effort, macOS 26.6.2 (Apple silicon), Node 26.13.0. Clean benchmark: project settings only, allow-listed tools, subscription login (`apiKeySource: none`), no MCP servers, no plugins. Lexical retrieval, three runs. [The task](../../task.md) (`--arm batch-doktimoi`); the control arms are in [kube-2026-12-07-macos](../kube-2026-12-07-macos/), run the same day.

SKILL.md here drops four blocks that the R3 ablation (kube and receipts, three runs per variant, recorded in `a08fbe2`) found removable without an accuracy, round or token cost: the results-format bullet, the `--mode exact` bullet, the feature-planning pointer to `retrieve.md` and the "When the folder does not say" section. The query rule now says "up to 6 per call" and asks for every call that can already be written in one message, instead of "3–4 questions per call", which had agents send serial follow-up rounds on the held-out task. Body: 936 o200k tokens, down from 1,248.

| Arm | Total tokens | Cost | Agent time | Model rounds | Screened qualifications |
| --- | ---: | ---: | ---: | ---: | ---: |
| Batched Doktimoi 0.16.0 | 429,161 | $0.64 | 78.5 s | 7.3 | 14/18 |

Per run: 527,761, 354,845 and 404,878 tokens.

Accuracy: all three answers have ten sections and only existing citation ranges (`check-answers.mjs`); qualifiers 14/18 (`qualifier-check.mjs`), as with the longer SKILL.md: `2-doktimoi` drops the StatefulSet gate and every run misses the line-1008 countdown. No run listed the folder. Not checked: claim-by-claim support.
