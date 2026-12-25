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

## Result: not passed

Claude Code 2.1.353, `claude-opus-5-5` at medium effort, Linux with four processor cores. All ten audits passed. $4.95 at list prices.

| Rule | Limit | Result | Today | Holds |
| --- | ---: | ---: | ---: | --- |
| 1. Runs with two batches in the first round | 8 of 10 | 7 | 0 | no |
| 2. Needed SQLAlchemy places on screen at the answer | 90% | 81.8% | 84.9% | no |
| 3. Wrong SQLAlchemy answers of 125 | at most 3 | 8 | 5.5 | no |
| 4. Kubernetes conditions of 30 | 24 | 25 | 23.5 | yes |
| 5. Dearest Kubernetes run, tokens | below 759,392 | 198,542 | 223,266 | yes |

- **Rule 1.** All five SQLAlchemy runs sent 25 or 26 questions as two parallel batches, so the idea was tested there. Three Kubernetes runs sent
  their second batch one round later.
- **More was shown first, less in the end.** The first round shows 41.5% of the needed SQLAlchemy places (today 32.3%) in 40,000 characters
  instead of 28,000. The agents then stopped sooner: 5.4 rounds instead of 6.2, 241,398 tokens instead of 278,565. They had judged a question answered
  while a needed place was missing.
- **Eight wrong answers are within the spread.** Today's two sets of five runs have 7 and 4. So the wording is not shown to be worse, but
  nothing points to a gain, and no repeat is run.
- **All eight wrong answers lacked a needed place on screen:** sa-20 five times (never shown in any run), sa-15 twice, sa-02 once.
- **Kubernetes** is as today: 178,729 tokens (180,907), 5.2 rounds, 70 s. The feature gate is in 5 of 5 memos (today 8 of 10). The
  start of the grace-period countdown is stated in runs 2 and 3, from another line than the one the screen looks for, so by meaning 27 of 30. What
  happens to the skew when a zone is missing is in none of the five as a consequence; run 2 states only that the minimum counts as 0 below `minDomains`.

**The lesson for the free tests.** `first` and the two-halves test leave out what agents do next. A better first answer replaced their own
follow-up instead of adding to it. A free test of the first answer cannot show a gain by itself.

**Free check afterwards.** Two unseen passages a question added to every batch of these five SQLAlchemy runs would have shown all that was
missing for 5 of the 8 wrong answers when chosen by words and for 4 when chosen by meaning. On today's ten runs it was 3 and 7 of 11. The same
lesson applies: agents may then stop sooner here too.

### Accuracy

`blind-sheet.mjs` (from `simple-core-2026-12-23-linux`) mixed these runs with today's `sqlalchemy-today-rerun`, both of the branch
`claude/coverage-search`: 164 answers, shuffled, without the version. All verdicts were written before the key was opened; the 82 answers judged in
an earlier review got the same verdict again. The judge is the session that wrote the wording. Correct: 117 of 125, today 121 of 125 in the
same five runs and 239 of 250 in all ten. Six of the eight are strict: sa-20 counts as wrong when an answer gives a conclusion only as an inference
"not stated in the docs", although they state it (runs 1, 3 and 4), or draws none on one half (2 and 5); sa-02 names the dialect but not that it covers only 1.3.x.
Not checked: whether every claim in the memos is supported by the passage it cites.

```sh
node benchmarks/claude/two-batches-2026-12-25-linux/measure.mjs
node benchmarks/claude/qualifier-check.mjs benchmarks/claude/two-batches-2026-12-25-linux/kubernetes
```
