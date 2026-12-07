# Receipt question, batched Doktimoi arm, macOS

7 December 2026, development branch `claude/nifty-knuth-l0fz2b` at `a08fbe2` with the shortened SKILL.md committed alongside this folder (`skillSha256` 902506e0…; R3 of the run guide), Claude Code 2.1.332, `claude-opus-5-5` at medium effort, macOS 26.6.2 (Apple silicon), Node 26.13.0. Clean benchmark: project settings only, allow-listed tools, subscription login (`apiKeySource: none`), no MCP servers, no plugins. Lexical retrieval, three runs. [The task](../../finnish-dispatch/receipts.en.md) (`--arm batch-doktimoi`) on the dispatch corpus (`~/dk-dispatch`, `sources.json` hashes checked); the control arms are in [receipts-2026-12-07-macos](../receipts-2026-12-07-macos/), run the same day.

SKILL.md here drops four blocks that the R3 ablation (kube and receipts, three runs per variant, recorded in `a08fbe2`) found removable without an accuracy, round or token cost: the results-format bullet, the `--mode exact` bullet, the feature-planning pointer to `retrieve.md` and the "When the folder does not say" section. The query rule now says "up to 6 per call" and asks for every call that can already be written in one message, instead of "3–4 questions per call", which had agents send serial follow-up rounds on the held-out task. Body: 936 o200k tokens, down from 1,248.

| Arm | Total tokens | Cost | Agent time | Model rounds | Exact answers |
| --- | ---: | ---: | ---: | ---: | ---: |
| Batched Doktimoi 0.16.0 | 299,013 | $0.29 | 24.4 s | 6.5 | 3/3 |

Means cover the two runs that passed the audit; with the third (257,938 tokens) the mean is 285,321. Per run: 357,449, 240,577 and 257,938 tokens.

**Negative result, unchanged:** every run listed the folder with `find` before `files`; `3-doktimoi` failed the audit for chaining two listings (`find … | head -100; find … | wc -l`), exactly as in the previous measurement. Accuracy (`finnish-dispatch/check.mjs --receipts`): all three answers exact, `3-doktimoi` in a Markdown fence (reported, still graded). Not checked: whether each cited source alone supports its value.
