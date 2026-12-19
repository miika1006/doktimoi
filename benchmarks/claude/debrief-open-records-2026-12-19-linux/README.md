# open-records with debriefs, 2026-12-19 (Linux, Claude Code, partial)

Branch `claude/nifty-knuth-l0fz2b` at 0f8c8f5 (W11 plus compare/lookup `where`, the
question-level `in` alias and the clearer request errors). Model claude-opus-5-5, effort medium.
The plugin arm ran with `--debrief`: each run was resumed after it was measured and asked why it
missed and what would have helped (`N-plugin.debrief.txt`).

| Pair | Files tokens | Doktimoi tokens | Change |
| ---: | ---: | ---: | ---: |
| 1 | 153,778 | 175,533 | +14.1% |
| 2 | 222,861 | 305,434 | +37.1% |
| 3 | 352,082 | 226,875 | −35.6% |
| 4 | 418,631 | 169,174 | −59.6% |
| 5 | 326,975 | — | usage limit hit at the start of the plugin run; not kept |

Sum of pairs 1–4: 1,147,352 → 877,016 (−23.6%). Two of four pairs lose, so the release check
(every pair saves) fails. Accuracy, `corpora/check-answers.mjs` after the derived-value fix
(answers giving "about 53,156" or 604.83 for 604.8 count as found): files 78/80 supported over five
runs, Doktimoi 62/64 over four; every negative stated absent in both arms. Misses not yet reviewed
by hand.

Debrief leads (all four runs): the agents did not know `lookup` takes `where`, ran a prose batch
before `files` on an all-tabular folder, followed `output_cap` hints that pointed to the start of a
series, and reported checker false negatives on per-capita answers. The first and last are fixed
after this run; it is superseded by the next full rerun.
