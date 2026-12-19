# node-api, 2026-12-19 (Linux, Claude Code, development branch)

Branch `claude/nifty-knuth-l0fz2b` at f537dad. Node.js API documentation, 20 answerable and 5
unanswerable questions ([questions](../../corpora/node-api/questions.json)). Claude Code with
claude-opus-5-5 at medium effort, five pairs; the plugin arm with `--debrief` (after the measured
run, not counted). This corpus suggested none of the changes since 0.20.3. Files run 5 first hit
the five-hour usage limit; its files were set aside and the run was repeated with `--resume`.

| Pair | Files tokens | Doktimoi tokens | Saved |
| ---: | ---: | ---: | ---: |
| 1 | 344,038 | 151,733 | 55.9% |
| 2 | 426,013 | 142,577 | 66.5% |
| 3 | 384,855 | 109,244 | 71.6% |
| 4 | 379,518 | 172,526 | 54.5% |
| 5 | 308,024 | 115,284 | 62.6% |
| Sum | 1,842,448 | 691,364 | 62.5% |

`check-token-pairs.mjs 5 files plugin` passes. Means per run: list-price cost $0.449 → $0.290,
rounds 13.8 → 4.8, calls 40.6 → 4.0.

Accuracy (`corpora/check-answers.mjs`): supported 70 → 69, review 30 in both (na-09, na-10,
na-11, na-13, na-17, na-18; not graded by hand), negatives 25/25 stated absent in both, invalid
citations 10 in both. By hand, the one Doktimoi miss is real: run 3 na-16 gives the pool rule but
says the default pool size (8192) is not in its passages. Its excerpt named `Buffer.poolSize` only
as a link, and the agent did not follow it (debrief). One of five runs; no repeat required.

Supersedes `node-api-2026-12-17-linux` (0.20.3, three pairs), removed in the commit that adds it.
