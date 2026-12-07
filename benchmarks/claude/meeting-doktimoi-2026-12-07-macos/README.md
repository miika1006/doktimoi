# Finnish meeting question, Doktimoi arm, macOS

7 December 2026, development branch `claude/nifty-knuth-l0fz2b` at `a08fbe2` with the shortened SKILL.md committed alongside this folder (`skillSha256` 902506e0…; R3 of the run guide), Claude Code 2.1.332, `claude-opus-5-5` at medium effort, macOS 26.6.2 (Apple silicon), Node 26.13.0. Clean benchmark: project settings only, allow-listed tools, subscription login (`apiKeySource: none`), no MCP servers, no plugins. Lexical retrieval, three runs. [The question](../../meeting-question.fi.md) (`--arm doktimoi`, unbatched); the control arm is in [meeting-2026-12-07-macos](../meeting-2026-12-07-macos/), run the same day.

SKILL.md here drops four blocks that the R3 ablation (kube and receipts, three runs per variant, recorded in `a08fbe2`) found removable without an accuracy, round or token cost: the results-format bullet, the `--mode exact` bullet, the feature-planning pointer to `retrieve.md` and the "When the folder does not say" section. The query rule now says "up to 6 per call" and asks for every call that can already be written in one message, instead of "3–4 questions per call", which had agents send serial follow-up rounds on the held-out task. Body: 936 o200k tokens, down from 1,248.

| Arm | Total tokens | Cost | Agent time | Model rounds |
| --- | ---: | ---: | ---: | ---: |
| Doktimoi 0.16.0 | 175,253 | $0.31 | 53.5 s | 4.3 |

Per run: 212,722, 156,326 and 156,712 tokens.

Accuracy: all three answers cover the three cases (rolling update, drain, node failure), with 16–27 line citations each and only existing citation ranges (`check-answers.mjs`). Not checked: whether every citation supports its sentence; this task has no answer key.
