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
