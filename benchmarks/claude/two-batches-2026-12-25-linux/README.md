# At most 13 questions a call, the rest in parallel calls

Written on 25 December 2026 before the first run. The owner approved ten runs.

**Idea.** Agents put 20 to 28 questions into their first `batch`, and all of them share one answer of at most 28,000 bytes. Sent again in two
halves, the recorded batches show 78.5% of the needed places instead of 67.7% ([plan](../../../docs/meaning-search-plan.md)). Two parallel calls in
one turn need no extra model round.

**Setup.** The plugin at `e3770d6` with only the wording of the skill and the session note changed ([wording.patch](wording.patch)): at most
13 questions in one batch, all batches of a round in the same turn. Five runs on the 25 SQLAlchemy questions, five on the Kubernetes review.
The search is untouched. "Today" is `e3770d6` as it was, ten recorded runs of each task with the same agent version, model and effort.

**Rules.** The wording goes on to a repeat of five more runs a task only if all of this holds:

1. The first round holds at least two batches in at least 8 of 10 runs. If not, the idea was not tested.
2. At least 90% of the needed SQLAlchemy places are on screen when the agent answers (today 85%).
3. At most 3 of 125 SQLAlchemy answers are wrong (today 5.5), judged without seeing the version.
4. At least 24 of 30 Kubernetes conditions are in the answers (today 23.5).
5. Every Kubernetes run uses fewer tokens than the cheapest ordinary-file run (759,392).

More tokens than today are allowed, since accuracy has to rise (rule 3), and are reported with what they were spent on. SQLAlchemy has no
ordinary-file runs, so rule 5 cannot be checked there. Five runs vary by one or two wrong answers, so passing asks for the repeat and is no proof yet.
Nothing is tuned on these runs.
