# Receipt question, batched study, macOS

7 December 2026, development branch `claude/nifty-knuth-l0fz2b` at `75b9373` (0.16.0), Claude Code 2.1.332, `claude-opus-5-5` at medium effort, macOS 26.6.2 (Apple silicon), Node 26.13.0. Clean benchmark: project settings only, allow-listed tools, subscription login (`apiKeySource: none`), no MCP servers, no plugins; the Doktimoi arm gets the skill path in its prompt. Lexical retrieval, three runs per arm, order rotated. [The task](../../finnish-dispatch/receipts.en.md) (`--arm batch-study`) on the dispatch corpus (`~/dk-dispatch`, `sources.json` hashes checked). The Doktimoi arm was rerun the same day with the SKILL.md shortened after R3 (`63d3ea7`), in [receipts-doktimoi-2026-12-07-macos](../receipts-doktimoi-2026-12-07-macos/); its runs with the earlier SKILL.md (recorded in `7e853b4`) were removed, see `summary.json` `removedRuns`.

| Arm | Total tokens | vs ordinary | vs batched files | Cost | Agent time | Model rounds | Exact answers |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Ordinary file tools | 334,093 | — | — | $0.29 | 31.8 s | 8.0 | 2/3 |
| Batched file tools | 323,597 | −3.1% | — | $0.25 | 36.9 s | 8.3 | 3/3 |
| Batched Doktimoi 0.16.0 | 299,013 | −10.5% | −7.6% | $0.29 | 24.4 s | 6.5 | 3/3 |

Doktimoi means cover the two runs that passed the audit; with the third (257,938 tokens) the mean is 285,321. Per run: ordinary 238,393, 376,566 and 387,320 tokens; batched 310,271, 271,838 and 388,683; Doktimoi 357,449, 240,577 and 257,938.

**Negative result: no meaningful saving on this task on macOS.** Doktimoi used 7.6% fewer tokens than batched file tools and cost 17% more. Every Doktimoi run listed the folder with `find` before `files`, in spite of SKILL.md naming find, ls and Glob as tools to avoid (with both the earlier and the shortened SKILL.md), and then answered from one v1 request plus a few reads and exact searches. The audit accepts a plain `find … | head` as a filename listing; `3-doktimoi` failed it because it chained two listings (`find … | head -100; find … | wc -l`), not because it read sources outside Doktimoi.

Accuracy (`finnish-dispatch/check.mjs --receipts`): all nine answers carry the right values. `3-baseline` wrapped the JSON in prose, which fails the output contract; three answers are in a Markdown fence, which is reported and still graded. Not checked: whether each cited source alone supports its value.

Earlier attempts on the same day are in git history: `22bc122` (Doktimoi listed with find; controls blocked) and `b22fd50` (the runner allowed only `Bash(python:*)`, which macOS lacks, so no control could open the Office sources; fixed in `d26f7ed`). Both were removed in the next commit, `a8fd745` and `75b9373`.
