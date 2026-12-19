# open-records, 2026-12-19 (Linux, Claude Code, development branch)

Branch `claude/nifty-knuth-l0fz2b` at 197b971: W11, compare/lookup `where`, lookup narrowed
by a value in the ask, clearer request errors and the `records-v1` tabular marker. The
session started in the parent of `docs/`, where 197b971's hook did not yet give the tabular
start; the next commit adds it there. Claude Code with claude-opus-5-5 at medium effort, five
pairs, the plugin arm with `--debrief` (`plugin/N-plugin.debrief.txt`; the debrief runs after
the measured run and is not counted).

| Pair | Files tokens | Doktimoi tokens | Saved |
| ---: | ---: | ---: | ---: |
| 1 | 245,792 | 199,717 | 18.7% |
| 2 | 227,602 | 175,229 | 23.0% |
| 3 | 422,339 | 169,539 | 59.9% |
| 4 | 233,565 | 198,410 | 15.1% |
| 5 | 466,187 | 167,754 | 64.0% |
| Sum | 1,595,485 | 910,649 | 42.9% |

`check-token-pairs.mjs 5 files plugin` passes: every pair saves. Means per run
(`summarize-runs.mjs`): rounds 12.2 → 6.4, calls 10.8 → 6.0, list-price cost $0.392 → $0.343,
denied attempts 23 → 0, operation errors 11 → 2.

Accuracy (`corpora/check-answers.mjs`, 16 positives and 4 negatives per run): checker 73/80 →
77/80 supported, 20/20 negatives stated absent in both. By hand:

- Files arm 74/80. Run 2 or-06 gives $30.77 trillion for 30.7697 (rounded, counted found).
  Runs 3 and 5 could not open `people/deaths.xlsx` (unzip and scripts were denied) and left
  or-11, or-12 and or-13 unanswered.
- Doktimoi 78/80. Run 2 or-03 states that no per-capita figure is in the documents and then
  gives the right result (53,156); the checker read the first sentence as an absence claim
  (counted found). Run 4 or-03 (53,155 for 53,155.67) and run 5 or-05 (68,043 for 68,044.0)
  truncate instead of rounding (counted missed).
- Invalid citations: files 1, Doktimoi 3 (bare `gdp.csv` and `population.csv` without the
  folder in run 3).

Debrief leads repeated across runs: a ratio or join of two record files on shared keys for
per-capita questions, chaining a compare result into a lookup, a `count` op, printing small
tables whole, and dropping the editions/charge parts of the record template when no source
has them.

Supersedes `w11-open-records-2026-12-19-linux` (W11 before the request fixes) and the partial
`debrief-open-records-2026-12-19-linux`, removed in the commit that adds this folder.
