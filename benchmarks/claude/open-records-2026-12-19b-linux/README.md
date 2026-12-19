# open-records, 2026-12-19 (Linux, Claude Code, development branch)

Files arm at 197b971 (no plugin; unaffected by later plugin commits). Doktimoi arm at ddd7acc:
W11, compare/lookup `where`, lookup narrowed by a value in the ask, clearer request errors, the
tabular session start (`records-v1`, also in the parent folder), spreadsheet lookups trimmed to
header and matched rows, and a lookup example in the `files` template. Claude Code with
claude-opus-5-5 at medium effort, five pairs, the plugin arm with `--debrief`
(`plugin/N-plugin.debrief.txt`; the debrief runs after the measured run and is not counted).

| Pair | Files tokens | Doktimoi tokens | Saved |
| ---: | ---: | ---: | ---: |
| 1 | 245,792 | 166,395 | 32.3% |
| 2 | 227,602 | 97,876 | 57.0% |
| 3 | 422,339 | 133,645 | 68.4% |
| 4 | 233,565 | 133,739 | 42.7% |
| 5 | 466,187 | 229,125 | 50.9% |
| Sum | 1,595,485 | 760,780 | 52.3% |

`check-token-pairs.mjs 5 files plugin` passes: every pair saves. Means per run
(`summarize-runs.mjs`): rounds 12.2 → 5.6, calls 10.8 → 5.4, list-price cost $0.392 → $0.309,
denied attempts 23 → 1, operation errors 11 → 2.

Accuracy (`corpora/check-answers.mjs`, 16 positives and 4 negatives per run): checker 73/80 →
80/80 supported, 20/20 negatives stated absent in both, invalid citations 1 → 1. By hand the
files arm is 74/80: run 2 or-06 gives $30.77 trillion for 30.7697 (rounded, counted found); runs
3 and 5 could not open `people/deaths.xlsx` (unzip and scripts were denied) and left or-11,
or-12 and or-13 unanswered.

How the Doktimoi arm got here, all on 19 December against this files arm (earlier plugin arms
removed in commit "Record the open-records rerun at ddd7acc"; see git history):

| Doktimoi at | Change | Mean tokens | Pairs lost | Supported (checker) |
| --- | --- | ---: | ---: | ---: |
| 197b971 | `where`, narrowing, clearer errors | 182,130 | 0 | 77/80 |
| cbae74c | + tabular start in the parent folder | 206,625 | 1 | not graded |
| ddd7acc | + spreadsheet rows trimmed, lookup example | 152,156 | 0 | 80/80 |

Leads from this arm's debriefs, not yet acted on: case-insensitive lookup values; a clean single
match still reports `partial unknown_layout` because of a sheet's note rows; a worked join example
whose keys are named differently (`country` → `Country Name`) with `where` on the join; a ratio of
two lookups for per-capita questions; and a plain "sheet ends at row 14" instead of `obsolete_ref`.
