# Held-out mixed-notes corpus, Doktimoi arm, Windows

8 December 2026, Doktimoi 0.16.1, Claude Code 2.1.337, `claude-opus-5-5` at medium effort,
Windows 11 Pro, Node 26.13.0, clean benchmark (project settings only, allow-listed tools).
Lexical retrieval, three runs of the [24-question task](../../corpora/mixed-notes/task.md) on
the Finnish/English [mixed-notes corpus](../../corpora/mixed-notes/README.md)
(`--arm doktimoi`, no batching instruction). The comparison arm with a semantic index is
[corpus-mixed-notes-auto](../corpus-mixed-notes-auto-2026-12-08-windows/README.md), run right
after this one. No file-tool control was run.

| Arm | Total tokens | Cost | Agent time | Model rounds | Positives supported + correct on review | Negatives |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Doktimoi 0.16.1, lexical | 312,437 | $0.57 | 53.8 s | 5.0 | 57/60 | 12/12 stated absent |

Per run: 319,750, 311,215 and 306,346 tokens.

Accuracy (`benchmarks/corpora/check-answers.mjs`): 52 positives supported and 5 marked for
review, all of which match the reference answers on a hand check (mn-19, mn-24). Not
supported: run 2 left mn-04 and mn-19 without an expected source, run 3 left out the key value
of mn-08. No false absence, no invalid citation or range. Not checked: claim-by-claim support.

No failed commands, denied calls or operation errors; run 2 had three empty searches.
