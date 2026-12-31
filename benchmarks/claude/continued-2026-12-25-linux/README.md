# Failed runs that went on live, 25 December 2026

Recorded runs went on from a chosen point with live tools ([`continue.mjs`](../../replay/continue.mjs)), to try two changes of the
[session leftovers](../../../docs/search-experiments.md#leftovers-of-the-whole-session) on the very situations in which runs had failed. Claude Code 2.1.353,
claude-opus-5-5 at medium effort, Linux. Each rule was written before its runs. **Neither change passed.** The owner kept the new choice of
passages all the same: tokens may rise for a good reason, and accuracy decides in a later comparison.

The transcripts (52 MB) are not kept. The answers, rules, blind verdicts with their keys, tokens of every run and the places it never saw are.

## An instruction to look up stated gaps (`instruction/`)

One sentence added to the skill ([text](instruction/instruction.md)). Nine failed recordings with 11 wrong answers went on from just before their answer, twice with it and twice without, and four recordings
without wrong answers once each way. 44 runs, 22 each way, $20.87 at list price.

| | With | Without |
| --- | ---: | ---: |
| Known wrong answers now right, of 22 | 7 | 8 |
| Tokens after the kept part | 150,936 | 141,072 |

The rule asked for five more. 16 of the 18 failed runs with the instruction made another search, but only 3 of those searches touched a question that was wrong; the others asked about questions that the documents
do not answer. **Weakness:** a session can only go on with a message ("Go on with the task ..."), and 13 of the 18 without the instruction searched again too. So this compares two kinds of extra search. In one of the nine
failed recordings the last search before the cut was limited to one file; `continue.mjs` then recorded its questions as unlimited, the same both ways. It has been corrected since.

## The new choice of passages (`live/`)

Eight recordings with nine wrong answers and four without any went on after their first batch, whose answer both versions share. Old is `8b71258`, new is `9442470` (the score as a share of the best, order by chance, 5,000 tokens). 16 runs
a version, $20.30.

| Rule | Limit | Old | New | Met |
| --- | --- | ---: | ---: | --- |
| Needed places never seen, a run | at most the old one's | 2.88 | **2.19** | yes |
| Known wrong answers now right, of 14 | at least the old one's, minus one | 7 | **9** | yes |
| New wrong answers | at most one more than the old one | 2 | 3 | yes |
| Tokens after the kept part | at most 5% more | 218,827 | 234,986 (+7.4%) | **no** |

- **Changed while running:** the subscription's limit stopped the series after 9 of 40 runs. go-docs and rust-reference then got one run a version instead of two. The first nine figures had been seen.
- **The gain is sqlalchemy's:** 1.75 instead of 3.50 places never seen in the eight failed runs. On Rust the two failed runs saw less with the new version (4.5 against 3.0 places never seen).
- **The tokens** differ mostly because agents made more or fewer calls. The mean ratio of the 16 pairs is 1.15 with a standard error of 0.11, so the rise may be chance, and so may the gains.
- **Weakness:** the first rule has no margin, so an equal version fails it half the time, and one that leaves 10% more places unseen passes about a third of the time.
- **Judging:** the 28 answers to known wrong questions, and the 43 other answers whose needed text was never on screen, were read without the version. `check-answers.mjs` screened the rest. An answer that
  gives half of the key only as its own inference counts as incomplete. One answer of the new version (sa-21) is headed "NOT DOCUMENTED" but then gives the right setting; it is counted as right, and counted as wrong it would break the third rule too.

## What the agents said (`debrief/`)

The 25 debriefed agents' replies of both rounds, with the collected proposals they voted on ([`debrief.mjs`](../../replay/debrief.mjs)). About $21. They are leads, not results.
