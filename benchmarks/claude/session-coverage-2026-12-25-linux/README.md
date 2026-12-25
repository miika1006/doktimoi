# Leftovers of the whole session

Written on 25 December 2026 before the first run. The owner approved ten runs.

**Idea.** Wrong answers nearly always lack a place that the agent never saw, mostly for a question it did not ask about again. So every
`batch` and `read` after the first `batch` also prints up to 3,000 tokens of the best passages that the session was not shown, for all
questions asked so far ([search experiments](../../../docs/search-experiments.md#leftovers-of-the-whole-session)). The first answer does not change.

**Setup.** The plugin of the branch `claude/session-coverage`, no embedding model. Five runs on the 25 SQLAlchemy questions, five on the Kubernetes
review. "Today" is `e3770d6`, ten recorded runs of each task with the same agent version, model and effort. The branch has other changes since `e3770d6`,
so its answers were compared first: today's recorded batches show 235 of 440 needed SQLAlchemy places instead of 236, and all 31 Kubernetes batches
print the same. SKILL.md is ten lines longer (`unread`).

**Expected from the free test,** with the product's own code on recorded runs (`node benchmarks/replay/leftovers.mjs`): 41 of 77 and 41 of 72 needed SQLAlchemy places
that were never seen would be shown, 2 of 9 on Kubernetes, for at most 20 to 25% more tokens. Possible regression: agents stop searching sooner, as they did
with two batches, or lose their thread in text they did not ask for.

**Rules,** the same as for [two batches](../two-batches-2026-12-25-linux/README.md) but for the first. It goes on to a repeat of five more runs a task
only if all of this holds:

1. At least one call in at least 8 of 10 runs printed leftovers. If not, the idea was not tested.
2. At least 90% of the needed SQLAlchemy places are on screen when the agent answers (today 85%).
3. At most 3 of 125 SQLAlchemy answers are wrong (today 5.5), judged without seeing the version.
4. At least 24 of 30 Kubernetes conditions are in the answers (today 23.5).
5. Every Kubernetes run uses fewer tokens than the cheapest ordinary-file run (759,392).

If it does not pass, the search algorithm is not developed further. Nothing is tuned on these runs.

## Result: not passed, by one answer

The owner decided afterwards that development goes on all the same. These runs had 3,000 tokens of leftovers a call; the branch now prints up to 6,000.

Claude Code 2.1.353, `claude-opus-5-5` at medium effort, Linux with four processor cores. All ten audits passed. $5.98 at list prices.

| Rule | Limit | Result | Today | Holds |
| --- | ---: | ---: | ---: | --- |
| 1. Runs in which calls printed leftovers | 8 of 10 | 10 | 0 | yes |
| 2. Needed SQLAlchemy places on screen at the answer | 90% | 91.2% | 84.9% | yes |
| 3. Wrong SQLAlchemy answers of 125 | at most 3 | **4** | 5.5 | **no** |
| 4. Kubernetes conditions of 30 | 24 | 25 | 23.5 | yes |
| 5. Dearest Kubernetes run, tokens | below 759,392 | 203,198 | 223,266 | yes |

- **The first change that shows more at the end, not only at the start.** Places never seen fall from 15 to 9%. Of the 220 needed places, 32 were
  shown by the added passages alone; without them the agents might have found some of these themselves.
- **Not more tokens.** SQLAlchemy 265,148 a run (today 278,565), Kubernetes 154,617 (180,907), in 5.2 and 4.0 rounds: fewer further calls pay for the
  added text. Five runs vary too much to call it a saving.
- **Four wrong answers are within the spread.** Today's two sets of five runs have 7 and 4. No gain in accuracy is shown.
- **All four still lacked a needed place on screen:** sa-20 in runs 1 and 4, sa-15 in run 5, sa-02 in run 2. Here too the agent answered with a
  gap it did not know of, or said so (sa-20 as its own inference).
- **Kubernetes** is as today: the feature gate is in 4 of 5 memos (today 8 of 10). What a missing zone does to the global minimum is in
  runs 1 and 4 as the general rule for `minDomains`, and in none as a consequence for a zone outage. Runs 2 and 5 say the documents do not describe it.

**Free check afterwards** on today's ten Go runs (`go-docs-2026-12-22-linux`), with the same code: 12 of 36 places never seen would be shown. For
the proxy error of go-16, the known gap of the development branch, 1 of the 4 runs that missed it. It would not close that gap.

### Accuracy

`blind-sheet.mjs` (from `simple-core-2026-12-23-linux`) mixed these runs with today's `sqlalchemy-today-rerun`: 163 answers, shuffled, without
the version. All verdicts were written and committed before the key was opened. The judge is the session that wrote the code. Correct: 121 of
125, today 121 of 125 in the same sheet and 239 of 250 in all ten runs. Two of the four are strict: sa-20 gives the right conclusion but calls part
of it an inference that the documents do not state, although they do. Not checked: whether every claim in the memos is supported by the passage it cites.

```sh
node benchmarks/claude/session-coverage-2026-12-25-linux/measure.mjs
node benchmarks/claude/qualifier-check.mjs benchmarks/claude/session-coverage-2026-12-25-linux/kubernetes
```
