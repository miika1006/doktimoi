# Held-out batch-platform review, macOS

7 December 2026, development branch `claude/nifty-knuth-l0fz2b` at `5a3dc55` (0.16.0), Claude Code 2.1.332, `claude-opus-5-5` at medium effort, macOS 26.6.2 (Apple silicon), Node 26.13.0. Clean benchmark: project settings only, allow-listed tools, subscription login (`apiKeySource: none`), no MCP servers, no plugins; the Doktimoi arm gets the skill path in its prompt. Lexical retrieval, three runs per arm, order rotated. [The task](../../heldout-task.md) (`--arm both`, unbatched): ordinary file tools against Doktimoi.

| Arm | Total tokens | Cost | Agent time | Model rounds |
| --- | ---: | ---: | ---: | ---: |
| Ordinary file tools | 1,159,883 | $0.80 | 122.6 s | 21.3 |
| Doktimoi 0.16.0 | **512,322 (−55.8%)** | **$0.70 (−12.6%)** | **86.7 s** | **8.3** |

Per run: ordinary 1,088,947, 1,205,329 and 1,185,373 tokens; Doktimoi 380,976, 421,915 and 734,075 (11 rounds).

Accuracy: all six answers have ten sections and only existing citation ranges (`check-answers.mjs`), and all six name the PSA gap. Not checked: claim-by-claim support; this task has no qualifier screen.

The Doktimoi runs used SKILL.md from before `4f27d40` and `fbd821b`, which only name find, ls and Glob as listing tools to avoid (in the description, the search-first line and the record-question bullet); no run of this task listed the folder.
