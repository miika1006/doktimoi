# node-api, 2026-12-19 (Linux, Claude Code, development branch)

Node.js API documentation, 20 answerable and 5 unanswerable questions
([questions](../../corpora/node-api/questions.json)). Claude Code 2.1.353 with claude-opus-5-5
at medium effort, five pairs. The file-tools arm ran at f537dad; the plugin arm is a rerun at
`3dfe534` later the same day, with `--debrief` (after the measured run, not counted). This
corpus suggested none of the changes since 0.20.3; it checks the reworded batch hint, which the
fi-law and mixed-notes debriefs suggested. Files run 5 first hit the five-hour usage limit; its
files were set aside and the run was repeated with `--resume`.

| Pair | Files tokens | Doktimoi tokens | Saved |
| ---: | ---: | ---: | ---: |
| 1 | 344,038 | 111,939 | 67.5% |
| 2 | 426,013 | 109,909 | 74.2% |
| 3 | 384,855 | 120,578 | 68.7% |
| 4 | 379,518 | 120,087 | 68.4% |
| 5 | 308,024 | 131,511 | 57.3% |
| Sum | 1,842,448 | 594,024 | 67.8% |

`check-token-pairs.mjs 5 files plugin` passes. Means per run: list-price cost $0.449 → $0.287,
rounds 13.8 → 4.0.

**The batch hint.** The plugin arm at f537dad (in git history before this README's last change)
used 138,273 tokens and 4.8 rounds per run. With the hint that says to send every batch of
more than 20 questions at once, runs 3–5 sent both batches in the first round and runs 1–2 held
the rest for the next (debriefs): 118,805 tokens (−14.1%) and 4.0 rounds.

Accuracy (`corpora/check-answers.mjs`): supported 70 in both arms, review 30 in both (na-09,
na-10, na-11, na-13, na-17, na-18; not graded by hand), negatives 25/25 stated absent in both,
invalid citations 10 in both (the same key entries). The f537dad plugin arm had 69: run 3
missed the default pool size in na-16; every rerun answer gives 8192.

Debrief leads: version history kept in YAML `changes:` comment blocks is cut from excerpts, and
one `partial` read hint pointed at an option of a neighbouring method.

Supersedes `node-api-2026-12-17-linux` (0.20.3, three pairs).
