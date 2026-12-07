# Held-out batch-platform review, macOS

7 December 2026, development branch `claude/nifty-knuth-l0fz2b` at `5a3dc55` (0.16.0), Claude Code 2.1.332, `claude-opus-5-5` at medium effort, macOS 26.6.2 (Apple silicon), Node 26.13.0. Clean benchmark: project settings only, allow-listed tools, subscription login (`apiKeySource: none`), no MCP servers, no plugins; the Doktimoi arm gets the skill path in its prompt. Lexical retrieval, three runs per arm, order rotated. [The task](../../heldout-task.md) (`--arm both`, unbatched): ordinary file tools against Doktimoi. The Doktimoi arm was rerun the same day with the SKILL.md shortened after R3 (`63d3ea7`), in [heldout-doktimoi-2026-12-07-macos](../heldout-doktimoi-2026-12-07-macos/); its runs with the earlier SKILL.md (recorded in `7e853b4`) were removed, see `summary.json` `removedRuns`.

| Arm | Total tokens | Cost | Agent time | Model rounds |
| --- | ---: | ---: | ---: | ---: |
| Ordinary file tools | 1,159,883 | $0.80 | 122.6 s | 21.3 |
| Doktimoi 0.16.0 | **360,671 (−68.9%)** | **$0.57 (−28.3%)** | **69.1 s** | **6.3** |

Per run: ordinary 1,088,947, 1,205,329 and 1,185,373 tokens; Doktimoi 309,381, 353,541 and 419,092.

Accuracy: all six answers have ten sections and only existing citation ranges (`check-answers.mjs`), and all six name the PSA gap. Not checked: claim-by-claim support; this task has no qualifier screen.

No Doktimoi run listed the folder.
