# Search experiments

What was tried in place of today's search or beside it in December 2026, what it showed, and where its code is. None of it is in use.
"Today" is the hand-tuned search at `e3770d6`. The branches `claude/simple-core` and `claude/coverage-search` are closed; their commits
are in this repository's history, so every commit named here can be checked out.

| Experiment | Result with agents | Code |
| --- | --- | --- |
| [Simple search](#simple-search) | Close, less accurate: 851 of 865 right, today 861 | `c23ca3d` |
| [Coverage search](#coverage-search) | Not passed: 15 wrong answers per five runs, today 5.5 | `c658937` |
| [Coverage search with lending](#lending-to-neighbours) | Not run: missed its free rule | `git show 55eef1e:docs/coverage-lending.patch` |
| [Search by meaning and the unread list](../benchmarks/claude/meaning-search-2026-12-25-linux/README.md) | Not passed, 1 of 4 rules; stays optional | in the plugin |
| [Questions in two calls](../benchmarks/claude/two-batches-2026-12-25-linux/README.md) | Not passed, 2 of 5 rules | `wording.patch` there |
| [Leaving out what was shown](#leaving-out-what-the-session-was-shown) | Not run: no effect in the free test | not kept |
| [**Leftovers of the whole session**](#leftovers-of-the-whole-session) | In development. 3,000 tokens: not passed by one answer ([record](../benchmarks/claude/session-coverage-2026-12-25-linux/README.md)). 6,000: 3 of 5 rules ([record](../benchmarks/claude/session-room-2026-12-25-linux/README.md)) | [`leftovers.mjs`](../plugin/skills/doktimoi/scripts/leftovers.mjs) on the branch `claude/session-coverage` |

The coverage search as one patch on `e3770d6`: `git show 83a9c5f:benchmarks/replay/coverage-search.patch`.

## Simple search

About 320 lines in place of about 2,000. Sections are cut to passages of 600 bytes, any word may match, one BM25 formula ranks them, and there
are no word lists or rules for a language or document type. Plan: `git show 55eef1e:docs/simple-core-plan.md`.

- 170 agent runs on ten tasks: the same tokens on average (0.99), 98.4% right answers against 99.5%.
- The largest difference was on SQLAlchemy, where neither was tuned: 115 of 125 against 121. A Kubernetes condition was in 1 of 10 plans
  against 8.
- Kept as evidence: [the record](../benchmarks/claude/simple-core-2026-12-23-linux/README.md) with today's ten SQLAlchemy runs, which later
  comparisons use. The other runs: `git show 55eef1e:benchmarks/claude/simple-core-2026-12-23-linux/`.

## Coverage search

Known methods in place of rules: BM25 over words and four-letter pieces, scores turned into the chance that a passage holds the answer, and
the output packed like a knapsack by chance per token over all questions. Plan with sources: `git show 55eef1e:docs/coverage-search-plan.md`.
Runs: `git show 55eef1e:benchmarks/claude/coverage-search-2026-12-23-linux/README.md`.

- It showed more in the first answer (48% of the needed places against 32% on SQLAlchemy) and ended with less (82% against 85%).
- In 10 of 14 cases the missing line stood within 50 lines of a shown passage. Today's search picks single lines out of a section and
  joins them, which keeps conditions that a fixed cut loses.
- It needs a second full-text table: the index is 2 to 2.7 times as large.

### Lending to neighbours

A passage lends 0.3 of its chance to the ones before and after it, and an answer may have twice the room (`ALG_NEAR=0.3`). Three confirming folders
together gained 5.6 points, but PDF and Office files lost 4.2, and the rule allowed 3.

## Leaving out what the session was shown

Between 20 and 32% of the tokens of later searches repeat lines that the agent already had. Leaving those out makes room for new text at
no cost. In recorded runs the repeats fell from 23 to 6%, and the needed places never seen from 140 to 139 on three folders. The reason: 109 of
the 140 belong to questions the agent did not ask about again, so room in its later searches does not reach them.

## Leftovers of the whole session

That reason led to this version. The coverage search knows for every question which passages it did not print and how likely each holds the
answer. Every `batch` or `read` after the first batch also prints up to 6,000 tokens (3,000 in the first version) of the best unread passages, over **all**
questions asked so far. The first answer stays today's.

Tested free of charge on recorded runs ([`leftovers.mjs`](../benchmarks/replay/leftovers.mjs)). "At most" counts an added passage again in every later call.

The figures are those of the first test script (`83a9c5f`) and of 3,000 tokens a call. The product's code was run on four of the rows and differs by at most four places.

| Recorded runs | Needed places never seen | Now shown | Tokens of a run, at most |
| --- | ---: | ---: | ---: |
| SQLAlchemy, 25 December | 77 | 37 (48%) | +29% |
| Kubernetes, 25 December | 9 | 2 (22%) | +20% |
| go-docs, 18 December | 53 | 13 (25%) | +20% |
| node-api, 18 December | 28 | 18 (64%) | +18% |
| fi-law, 18 December | 1 | 1 | +23% |
| Kubernetes, 18 December | 7 | 3 (43%) | +39% |
| **Together** | **175** | **74 (42%)** | **+25%** |

- **First rule, 1,600 tokens a call: not passed.** It was chosen on go-docs, node-api and sqlalchemy. The four confirming folders showed 24 of
  49, but Kubernetes 0 of 15, and the rule asked for 15% in every folder.
- **Second rule, 3,000 tokens a call: passed.** The size was chosen after seeing all seven folders, so the rule was written anew and checked
  once on the other recordings in the table: at least 30% together, 15% in every folder, and 30% more tokens on average. The questions and
  documents are the same as before, only the runs are others.
- **Wrong answers:** 13 SQLAlchemy answers that `check-answers.mjs` or the blind review calls wrong lacked a needed place. All of it would have
  been shown for 8 of them. Eleven of the 13 are from runs used to choose the setting.
- **It needs its own index.** The same idea with the search behind `unread` showed 6% on go-docs and 13% on node-api, below the rule.
- **`extra` compared:** two unread passages per question of each batch showed more, 113 of 174 places, for 40 to 90% more tokens.

**With agents, 25 December: not passed by one answer.** Four of 125 SQLAlchemy answers were wrong, the rule allowed three, today's search has 5.5. It is the first
change after which agents had seen more when they answered (91.2% of the needed places, today 84.9%), without more tokens. No gain in accuracy is
shown. The rule written before the runs ended the development here; the owner decided the same day to go on with it until it is the best option.

**Second round, free of charge, 25 December: more room.** Sums mislead less when a place counts once however many runs missed it, so the variants are
compared on 49 distinct places in six folders ([`leftovers-variants.mjs`](../benchmarks/replay/leftovers-variants.mjs)). "Better" and "worse" are places shown in over 20% more or fewer of their runs.

| Variant | Places shown, of 49 | Better | Worse | Tokens of a run, at most |
| --- | ---: | ---: | ---: | ---: |
| 3,000 tokens a call | 32.5 | – | – | +25% |
| **6,000 tokens a call** | **37.4** | 9 | 0 | +39% |
| 4,500 tokens a call | 34.5 | 5 | 0 | +31% |
| 3,000, half by words and half by meaning (EmbeddingGemma) | 31.5 | 6 | 7 | +25% |
| 3,000, by meaning only | 24.0 | 6 | 16 | +24% |
| 6,000, half by words and half by meaning | 36.4 | 8 | 1 | +39% |
| 3,000, a passage gains from the scores of its section | 28.2 | 2 | 9 | +25% |
| 3,000, half the room also for the neighbours of shown passages | 31.8 | 3 | 7 | +24% |

- **A better weighting was not found.** Section support and lending to neighbours together were chosen on three folders, where they showed 98 of 153 instead of 75 (each run counted),
  and failed on the other recordings: more on go-docs, node-api and sqlalchemy, but 3 instead of 14 of 24 on Kubernetes and 6 instead of 19 of 19 on mixed-notes.
- **More room passed** a rule written first, on 30 other recordings (sqlalchemy and kubernetes of 25 December, fi-law): 16.0 instead of 12.9 of 22 distinct places, six better,
  none worse, at most +43% tokens in a folder. The questions of sqlalchemy and kubernetes are the same as before, only the runs are others.
- **The product's code** shows 51 instead of 41 of 77 on those sqlalchemy runs and 5 of 9 on Kubernetes, with 34 and 29% more tokens at most.
- The test cannot tell whether answers improve. That took 15 agent runs.

**With agents, 6,000 tokens: [not passed](../benchmarks/claude/session-room-2026-12-25-linux/README.md).** 93.0% of the needed SQLAlchemy places were on screen at the answer (today 84.9%),
for 6% fewer tokens on SQLAlchemy and 18% fewer on Go. But 8 of 250 answers were wrong (limit 5, today 11), and go-16 was complete in 3 of 5 runs (limit 4). Every failed answer
lacked a text that was never on screen, and every run that had it on screen answered right. The algorithm ranked those texts 9th or lower, or no question about them found them at all.
Open ideas, not tested: follow what a shown text points to (footnotes, "see section X"), and link a question to the words the documents use.

**Cost of the index** on the Kubernetes documents: 28 MB instead of 11, built in 8 s instead of 5.6. A call takes 0.2 to 0.4 s longer.

## What the experiments taught

- Fewer or more places in the first answer say little about the last one: agents ask again until they think they are done.
- Almost every wrong answer lacks a place its agent never saw, and mostly for a question it did not ask about again.
- Shares on screen can rule a change out, not in.

## Repeating or rewording what was shown

An idea of the owner: text that was on screen and not used could be shown again in other words, from the point of view of the question. In 25
recorded Kubernetes plans 24 of 175 conditions were missing, and 12 of those had been on screen. So this could help plans; wrong SQLAlchemy answers nearly
always lacked a place that was never shown.

Doktimoi has no model to reword with, so only the choice of what to repeat was tested, free of charge. A list of up to 3,000 tokens held the missing
condition in at most 3 of the 12 cases, whether it was made of the shown passages that fit the questions best, of their sentences with a condition word, or of such
sentences whose words the finished plan does not hold.

**Notes written in advance: not passed** ([record](../benchmarks/claude/section-notes-2026-12-25-linux/README.md)). A model wrote short notes about every section
before any question was known, and ten recorded runs wrote their plan again with the notes under the passages they had read. The notes were correct
and in view, but the plans stated 5 of the 11 missing conditions with them and 7 without. Whether a plan states what its agent has read
varies from one writing to the next, and neither more text nor an instruction has changed that so far.
