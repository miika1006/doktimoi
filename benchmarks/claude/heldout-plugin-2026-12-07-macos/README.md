# Held-out batch-platform review, plugin arm, macOS

7 December 2026, development branch `claude/nifty-knuth-l0fz2b` at `a08fbe2` with the shortened SKILL.md committed alongside this folder (`skillSha256` 902506e0…; R3 of the run guide), Claude Code 2.1.332, `claude-opus-5-5` at medium effort, macOS 26.6.2 (Apple silicon), Node 26.13.0. Clean benchmark: project settings only, allow-listed tools, subscription login (`apiKeySource: none`), no MCP servers, no plugins. Lexical retrieval, three runs. Plugin arm: the checkout is loaded with `--plugin-dir`, so hooks, the Skill tool and `bin/doktimoi` are live; the prompt does not name doktimoi. [The task](../../heldout-task.md) without a batching instruction (`--arm plugin`).

SKILL.md here drops four blocks that the R3 ablation (kube and receipts, three runs per variant, recorded in `a08fbe2`) found removable without an accuracy, round or token cost: the results-format bullet, the `--mode exact` bullet, the feature-planning pointer to `retrieve.md` and the "When the folder does not say" section. The query rule now says "up to 6 per call" and asks for every call that can already be written in one message, instead of "3–4 questions per call", which had agents send serial follow-up rounds on the held-out task. Body: 936 o200k tokens, down from 1,248.

| Arm | Total tokens | Cost | Agent time | Model rounds | Calls |
| --- | ---: | ---: | ---: | ---: | ---: |
| 0.15.15 plugin arm (R1, `c9584d8`) | **399,478** | **$0.61** | 79.7 s | 7.0 | 7.3 |
| 0.16.0 plugin arm | 439,195 (+9.9%) | $0.70 (+14.4%) | **65.8 s** | 7.0 | 7.0 |

Per run: 393,468, 518,986 and 405,131 tokens. The same arm with the longer SKILL.md (R1, `c9584d8`) used 510,881 tokens and $0.65; the shortened skill takes 14% of the tokens off, but **this task still costs more on 0.16.0 than on 0.15.15** (run-to-run spread on this task is about ±150k tokens, so the gap is within noise, but it is not a saving).

Accuracy: all three answers have ten sections and only existing citation ranges (`check-answers.mjs`) and name the PSA gap (0.15.15: 3/3). Not checked: claim-by-claim support.
