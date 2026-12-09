# Held-out mixed-notes corpus, semantic fallback by default (test, not shipped), Windows

8 December 2026, same setup as
[corpus-mixed-notes-auto](../corpus-mixed-notes-auto-2026-12-08-windows/README.md) (Doktimoi
0.16.1, Claude Code 2.1.337, `claude-opus-5-5` at medium effort, Windows 11 Pro, prepared
semantic index, three runs), with one uncommitted change: the CLI's `--mode` default was `auto`
instead of `lexical`, so every search without `--mode` added semantic matches when no passage
held every term. The change was reverted after this test and is not in any release;
`implementation.json` records the hashes of the tested files. Excluded from the offline replay.

The test asked whether the fallback pays off once agents no longer have to choose it.

| Arm | Fallback fired per run | Total tokens | Cost | Agent time | Model rounds | Positives, screen | Positives, hand check | Negatives |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [Lexical](https://github.com/miika1006/doktimoi/tree/071627d0196610a7ed5dd720f21a63cc0cea6521/benchmarks/claude/corpus-mixed-notes-doktimoi-2026-12-08-windows) | 0 | 312,437 | $0.57 | 53.8 s | 5.0 | 57/60 | 60/60 | 12/12 |
| [Semantic index offered](../corpus-mixed-notes-auto-2026-12-08-windows/README.md) | 0 | 365,894 | $0.58 | 55.3 s | 5.7 | 56/60 | 60/60 | 12/12 |
| Auto as the default | 6, 8, 7 | 335,829 | $0.56 | 54.3 s | 5.3 | 55/60 | 59/60 + 1 partial | 12/12 |

Per run: 232,757, 394,397 and 380,333 tokens. Two results per run were labelled as matching
only by meaning. No failed commands, denied calls or operation errors; the first fallback
search of a session loads the model (a manual search took 7.9 s including the load).

Hand check of the answers `check-answers.mjs` did not mark supported: mn-04, mn-12 and mn-17
(run 3) cite the English version of the expected Finnish page and are correct; mn-08 (run 2)
says "klo 5.00", which the screen did not match as 5; mn-18 (run 2) names the right field,
`KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1`, but not sensor 5122, and is counted as partial. The same
check of the other arms found their flagged answers correct (other-language citations, the
same "klo 5.00").

Result: the fallback ran as designed, but on this corpus agents already found every answer
with keyword search, including the English questions about Finnish-only posts, so it added no
correct answers. The token difference is within the spread between
runs. Not tested: weaker models, other corpora.
