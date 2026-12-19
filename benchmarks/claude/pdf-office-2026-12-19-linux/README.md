# pdf-office, 2026-12-19 (Linux, Claude Code, development branch)

16 PDF, Word and Excel files, 19 answerable and 5 unanswerable questions
([questions](../../corpora/pdf-office/questions.json)). Claude Code 2.1.353 with claude-opus-5-5
at medium effort, five pairs. The file-tools arm ran at 631461b; the plugin arm is a rerun at
`3dfe534` later the same day (session hint: send every batch of more than 20 questions at once),
with `--debrief` (`plugin/N-plugin.debrief.txt`, after the measured run, not counted). This corpus
did not suggest any of the changes since 0.20.3; it checks that they carry over.

| Pair | Files tokens | Doktimoi tokens | Saved |
| ---: | ---: | ---: | ---: |
| 1 | 1,470,908 | 216,413 | 85.3% |
| 2 | 1,122,668 | 240,235 | 78.6% |
| 3 | 1,848,980 | 193,386 | 89.5% |
| 4 | 1,078,084 | 211,188 | 80.4% |
| 5 | 977,600 | 150,603 | 84.6% |
| Sum | 6,498,240 | 1,011,825 | 84.4% |

`check-token-pairs.mjs 5 files plugin` passes. Means per run: rounds 27.8 → 5.4, calls 31.2 →
5.8, list-price cost $1.085 → $0.460, denied attempts 24 → 0. Index build 116 s per run, outside
the agent's time. The plugin arm at 631461b (in git history before this README's last change)
used 245,941 tokens and 6.6 rounds per run; the rerun 202,365 (−17.7%), with the same checker
result.

Accuracy (`corpora/check-answers.mjs`): supported 64 → 65 of 95 (the other 30 in both arms are
`review` items without a key number, po-06, po-07, po-13, po-14, po-16, po-17, not graded by
hand); value missing 1 → 0 (files run 1 po-15); no false absence in either arm; negatives 21/25
stated absent in both (the rest answer po-24 with "no payment is offered"); invalid citations
23 → 0.

Debrief leads of the 631461b runs (general, none tied to this corpus; the first two are done): `read` should return the passages an inexact
range overlaps instead of an error (5/5 runs); the session hint should state the 20-question cap
per batch (4/5); a partial table row should keep the header and totals; a page with OCR and
extracted text should point to the other version when one lacks the terms.

Supersedes `pdf-office-2026-12-17-linux` (0.20.3, three pairs), removed in the commit that adds
this folder.
