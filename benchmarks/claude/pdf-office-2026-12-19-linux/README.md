# pdf-office, 2026-12-19 (Linux, Claude Code, development branch)

Branch `claude/nifty-knuth-l0fz2b` at 631461b. 16 PDF, Word and Excel files, 19 answerable and 5
unanswerable questions ([questions](../../corpora/pdf-office/questions.json)). Claude Code with
claude-opus-5-5 at medium effort, five pairs; the plugin arm with `--debrief`
(`plugin/N-plugin.debrief.txt`, after the measured run, not counted). This corpus did not suggest
any of the changes since 0.20.3; it checks that they carry over.

| Pair | Files tokens | Doktimoi tokens | Saved |
| ---: | ---: | ---: | ---: |
| 1 | 1,470,908 | 163,718 | 88.9% |
| 2 | 1,122,668 | 320,898 | 71.4% |
| 3 | 1,848,980 | 218,257 | 88.2% |
| 4 | 1,078,084 | 262,031 | 75.7% |
| 5 | 977,600 | 264,803 | 72.9% |
| Sum | 6,498,240 | 1,229,707 | 81.1% |

`check-token-pairs.mjs 5 files plugin` passes. Means per run: rounds 27.8 → 6.6, calls 31.2 →
7.8, list-price cost $1.085 → $0.485, denied attempts 24 → 0. Index build 114 s per run, outside
the agent's time.

Accuracy (`corpora/check-answers.mjs`): supported 64 → 65 of 95 (the other 30 in both arms are
`review` items without a key number, po-06, po-07, po-13, po-14, po-16, po-17, not graded by
hand); value missing 1 → 0 (files run 1 po-15); no false absence in either arm; negatives 21/25
stated absent in both (the rest answer po-24 with "no payment is offered"); invalid citations
23 → 0.

Debrief leads (general, none tied to this corpus): `read` should return the passages an inexact
range overlaps instead of an error (5/5 runs); the session hint should state the 20-question cap
per batch (4/5); a partial table row should keep the header and totals; a page with OCR and
extracted text should point to the other version when one lacks the terms.

Supersedes `pdf-office-2026-12-17-linux` (0.20.3, three pairs), removed in the commit that adds
this folder.
