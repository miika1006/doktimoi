# Finnish meeting question, macOS

7 December 2026, development branch `claude/nifty-knuth-l0fz2b` at `5a3dc55` (0.16.0), Claude Code 2.1.332, `claude-opus-5-5` at medium effort, macOS 26.6.2 (Apple silicon), Node 26.13.0. Clean benchmark: project settings only, allow-listed tools, subscription login (`apiKeySource: none`), no MCP servers, no plugins; the Doktimoi arm gets the skill path in its prompt. Lexical retrieval, three runs per arm, order rotated. [The question](../../meeting-question.fi.md) (`--arm both`, unbatched): ordinary file tools against Doktimoi. The Doktimoi arm was rerun the same day with the SKILL.md shortened after R3 (`63d3ea7`), in [meeting-doktimoi-2026-12-07-macos](../meeting-doktimoi-2026-12-07-macos/); its runs with the earlier SKILL.md (recorded in `7e853b4`) were removed, see `summary.json` `removedRuns`.

| Arm | Total tokens | Cost | Agent time | Model rounds |
| --- | ---: | ---: | ---: | ---: |
| Ordinary file tools | 335,060 | $0.39 | 62.9 s | 7.3 |
| Doktimoi 0.16.0 | **175,253 (−47.7%)** | **$0.31 (−19.5%)** | **53.5 s** | **4.3** |

Per run: ordinary 306,425, 318,698 and 380,058 tokens; Doktimoi 212,722, 156,326 and 156,712.

Accuracy: all six answers cover the three cases (rolling update, drain, node failure) with 16–31 line citations each. Not checked: whether every citation supports its sentence; this task has no answer key.

No Doktimoi run listed the folder.
