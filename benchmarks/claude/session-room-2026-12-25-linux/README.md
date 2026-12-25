# Leftovers of the session, 6,000 tokens a call

Written on 25 December 2026 before the first run. The owner approved 15 runs.

**Change.** Every `batch` and `read` after the first `batch` prints up to 6,000 instead of [3,000](../session-coverage-2026-12-25-linux/README.md) tokens of the best
passages the session was not shown. Chosen and confirmed on recorded runs ([second round](../../../docs/search-experiments.md#leftovers-of-the-whole-session)).

**Setup.** The plugin of the branch `claude/session-coverage`, no embedding model, Claude Code 2.1.353, `claude-opus-5-5` at medium effort. Ten runs on the 25
SQLAlchemy questions in two sets of five (`sqlalchemy`, `sqlalchemy-repeat`) and five on the 24 Go questions (`go-docs`). "Today" is the development branch: ten
recorded SQLAlchemy runs at `e3770d6` and ten Go runs at `d55cd03`, whose code is the same (one later commit records results). The Go runs were made on another computer (WSL 2), so times are not compared.

**Expected from the free test,** with the product's code: 51 instead of 41 of 77 needed SQLAlchemy places that were never seen; 15 of 36 on Go, where the second
clause of go-16 would be on screen in 8 of 10 runs instead of 6. For at most 31 to 34% more tokens. Possible regression: agents stop sooner or lose their thread.

**Rules.** The change counts as a gain on these tasks only if all of this holds:

1. At least one call in at least 12 of 15 runs printed leftovers. If not, the idea was not tested.
2. At least 92% of the needed SQLAlchemy places are on screen when the agent answers (today 84.9%, with 3,000 tokens 91.2%).
3. At most 5 of 250 SQLAlchemy answers are wrong (today 11), and at most 3 in either set of five, judged without seeing the version.
4. go-16 names the error when no proxies are left in at least 4 of 5 answers (today 6 of 10, ordinary files 5 of 5), and at most one other of the 120 Go answers is
   wrong (today 0 of 240).
5. Every Go run uses fewer tokens than the cheapest ordinary-file run (751,335). For SQLAlchemy no ordinary-file runs of the whole task exist, so that is not checked.

Nothing is tuned on these runs, and no run is left out unless its audit fails. SQLAlchemy and go-docs both had a part in choosing the change, so a pass still needs a task
that did not, before a release.

## Result: not passed, three of five rules

All 15 runs passed their audit. List price $9.37.

| Rule | Limit | Result | Today | Holds |
|---|---|---|---|---|
| 1. Runs that printed leftovers | 12 of 15 | 15 | – | yes |
| 2. Needed SQLAlchemy places on screen at the answer | 92% | 93.0% (92.3 and 93.7) | 84.9% | yes |
| 3. Wrong SQLAlchemy answers | 5 of 250, 3 in a set | **8** (6 and 2) | 11 of 250 | **no** |
| 4. go-16 names the error; other Go answers wrong | 4 of 5; 1 | **3 of 5**; 0 | 6 of 10; 0 | **no** |
| 5. Dearest Go run | below 751,335 | 176,240 | 240,157 | yes |

| Tokens a run, mean | This version | Today | Difference |
|---|---|---|---|
| SQLAlchemy | 261,907 | 278,565 | −6% |
| Go | 142,517 | 173,977 | −18% |

The leftovers cost no more in total, because agents made fewer calls. The 31 to 34% of the free test were an upper bound with the same calls as before.

**Together with [3,000 tokens a call](../session-coverage-2026-12-25-linux/README.md):** 12 of 375 SQLAlchemy answers wrong (3.2%), today 11 of 250 (4.4%). The direction is
the same in both series, but a difference of this size can be chance. The two sets of this series alone differ more (6 and 2).

**Judging.** [`review/`](review/sheet.md): all answers of the 15 runs and of five of today's runs per task, shuffled and without the version. The verdicts were committed before the key was
opened. The judge is the session that wrote the code. Four of the eight wrong answers are strict: sa-20 gives the right conclusion or leans to it, but calls documented
behaviour an inference. The same measure was applied to today's runs. `today` in the sheet has five runs a task; the figure of 11 of 250 comes from the earlier reviews of all ten.

## Why the ten answers failed

All ten (sa-02 four times, sa-20 four times, go-16 twice) lacked a needed text that was **never on screen**. In the 15 runs that had the text of the same three questions on
screen, all 15 answers were right. So what remains is finding the place, not reading it. How the algorithm ranked the missing places for the agents' own questions:

| Question | Missing text | Best rank and chance |
|---|---|---|
| sa-02 | A footnote, `[1] Supports version 1.3.x only`, of a table row that was shown | not found by any question about it; 15th at 1.7% for an unrelated one |
| sa-20 | "The feature only applies to the flush" in the page on versioning, or the like in the page on events | mostly 18th to 84th, 0.3 to 1.3%; once 1st at 4.6% |
| go-16 | "If no entries are left, an error is reported" | 9th and 12th, 0.4 and 0.7% |

More room does not reach these. Two general causes: a shown text **points** to another (a footnote), and a question uses other words than the document.

**Not checked:** a task that had no part in choosing the change; a comparison with ordinary files on SQLAlchemy; other operating systems with agents.

To repeat the figures: `node measure.mjs`, and `node ../session-coverage-2026-12-25-linux/blind-sheet.mjs count runs.json review/verdicts.json review/key.json`, both in this folder.
