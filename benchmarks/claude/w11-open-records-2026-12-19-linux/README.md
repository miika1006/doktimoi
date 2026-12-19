# Claude open-records on Linux (development branch, W11 before and after)

Claude Code 2.1.353, `claude-opus-5-5` at medium effort, Linux, Node 22.23.5, 19 December
2026, on the pinned [open-records corpus](../../corpora/open-records/) (20 questions, 4 with
no documented answer). W11 indexes file and folder names as search terms
([implementation plan](../../../docs/implementation-plan.md#w11-file-and-folder-names-as-search-terms)).

- `files/`: the agent's own file tools, five runs.
- `plugin/`, `plugin-repeat/`, `plugin-repeat-b/`: Doktimoi with W11 (`f0dae7a`, the README
  commits after it change no code), 5 + 4 + 2 runs.
- `plugin-before-w11/`, `plugin-before-w11-repeat/`: Doktimoi at `e8626c7`, the commit before
  W11, 5 + 5 runs, from a separate worktree.

The pairs `files/` and `plugin/` replace the 0.20.3 run of 17 December
(`open-records-2026-12-17-linux`, three pairs, in git history before this commit).
`files/` and `plugin/` ran at the same time, then `plugin-before-w11/` alone, then both
repeats at the same time, then `plugin-repeat-b/`.

## Tokens

| Run | Files | Before W11 | With W11 |
| --- | ---: | ---: | ---: |
| 1 | 298,422 | 134,359 | 171,287 |
| 2 | 428,867 | 188,537 | 208,252 |
| 3 | 392,990 | 260,289 | 330,734 |
| 4 | 248,128 | 162,231 | 327,914 |
| 5 | 290,692 | 305,503 | 174,436 |
| 6 | | 197,073 | 248,510 |
| 7 | | 256,064 | 178,257 |
| 8 | | 125,267 | 165,386 |
| 9 | | 172,756 | 202,248 |
| 10 | | 175,599 | 134,433 |
| Mean | 331,820 | 197,767 | 214,145 |
| Median | | 182,068 | 190,253 |

With W11 the mean is 8.3% higher than before (standard error of the difference about 28,000
tokens, so within run-to-run variation); the median is 4.5% higher. In the first five pairs
against file tools, one run of each version used more tokens than its file-tools pair (with W11
pair 4, before W11 run 5 against pair 5), which the release check forbids. Model rounds in the
first five runs: 6.8 with W11, 6.2 before.

Run 4 of `plugin-repeat/` ran `node -e` for arithmetic, which the plugin arm does not allow;
the runner stopped there. Its answer is kept and checked below but left out of the token
table, and `plugin-repeat-b/` replaced its runs 4 and 5.

## Accuracy

By `benchmarks/corpora/check-answers.mjs`, ten runs each:

| | Before W11 | With W11 (10 valid) | With W11, the stopped run |
| --- | ---: | ---: | ---: |
| Supported positives (of 160) | 135 | 136 | 14 of 16 |
| False absences | 5 | 2 | 0 |
| Absent facts stated | 40/40 | 40/40 | 4/4 |
| Invalid citations | 4 | 2 | 0 |

File tools, five runs: 59 supported of 80, no false absence, 20/20 absent stated.

The checker marks or-03 and or-05 (GDP per capita, a division) value missing in nearly every
answer of every arm. Read by hand in `plugin/1-plugin.answer.md`, the answer gives the right
figure with thousands separators (about US$53,156 for Finland), so these marks are checker
false negatives and affect all arms alike. Other missing values were not reviewed by hand.

## What this shows

Accuracy with W11 is the same as before on supported answers (136 against 135), with fewer
false absences (2 against 5) and fewer invalid citations. Tokens are 4–8% higher, within the
variation between runs. W11 did not lower tokens in agent runs, although it lowered them in
the offline batch measure. Not run: mixed-notes and the Kubernetes control (plan step 3b),
Codex, Windows.
