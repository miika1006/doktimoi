# Coverage search: one calculation in place of the hand-set rules

Written on 23 December 2026, before any agent run; only the status and [Result](#result) are newer. **Status: compared,
does not pass. Its answers are less accurate, so today's search stays.**

The owner asked whether a known algorithm could replace the tuning of today's search, and decided that nothing
is removed and that no detail may get lost: accuracy comes before tokens and before less code. So this is one
build and one comparison, without tuning afterwards. Today's search (`e3770d6`, about 2,000 lines) stays in use
whatever comes out. The build replaces the [simple search](simple-core-plan.md) in `passages.mjs` on the branch
`claude/coverage-search`.

## How it works

1. **Rank.** Sections are cut to passages of about 600 bytes. A passage gets two BM25 scores, one over the
   question's words and one over their four-letter pieces, which find inflected, compound and misspelt words
   without knowing the language [1]. Each is divided by the most a passage could get, and they count the same.
2. **Turn scores into chances.** The softmax of 7 × score over the 100 best passages is the chance that a
   passage holds the answer. The 7 is learned: it makes the passages known to hold an answer most likely on
   seven folders of documents (6.85; 6.51 to 7.08 when one folder is left out). It is the only number that
   evidence set.
3. **Pack.** Every question gets its best passage first. The remaining room is a knapsack: the next passage is
   the one with the largest sum of chances over all questions for its tokens [2, 3].
4. **Name the rest by its section.** The hint for `read` names the whole section of the best passage that did
   not fit, because the condition of a rule often stands at the start of its section.

There are no word lists, no rules for a language and none for a document type. The search is about 250 lines
plus 100 in `store.mjs`. It needs a second full-text table, so the index is two to 2.7 times as large as
today's.

1. McNamee and Mayfield, [Character N-Gram Tokenization for European Language Text Retrieval](https://www.doi.org/10.1023/B:INRT.0000009441.78971.BE), 2004
2. Lin and Bilmes, [Multi-document Summarization via Budgeted Maximization of Submodular Functions](https://aclanthology.org/N10-1134/), 2010
3. Agrawal et al., [Diversifying Search Results](https://www.microsoft.com/en-us/research/publication/diversifying-search-results/), 2009

Tried and left out because they were not clearly better: the distance between words, learned weights for six
signals, relevance feedback, rank fusion, and scores of whole sections or documents.

## Before the agent runs

Share of the expected facts that the output shows, with the same limits for all. Eight folders, six in the rows
with agents' questions:

| Questions | Today | Simple | Coverage |
| --- | ---: | ---: | ---: |
| As agents asked them, one call | 54% | 58% | **63%** |
| The same, split over two calls | 64% | 67% | **71%** |
| The same, split over three calls | 73% | 75% | **78%** |
| Whole sentences, all in one call | 36% | 47% | **54%** |
| Whole sentences, one per call | 63% | 69% | **72%** |
| As agents asked them, after reading the hints of the open questions | 66% | 67% | 67% |

SQLAlchemy, which set none of the numbers, shows the same order (32%, 39% and 46% in the first row).

- **This does not predict final answers.** The simple search leads today's in this table too, and yet it had
  fewer right answers in the end (851 against 861 of 865). After the hints the three are level.
- **How sure it is.** The first row's difference to today's search is 8.5 points, with a 95% interval of −4 to
  +20 for a new folder. In node-api the coverage search shows less than today's (67% against 78%).
- **Speed.** A call is faster than with today's search: 128 against 260 ms for one question and 0.8 against 1.1
  s for 25 in the Kubernetes folder (20,000 passages), without the process start. Time grows with the text,
  about 1 ms per question and 1,000 passages.

**Why the simple search lost the Kubernetes feature gate.** The recorded runs show that neither ranking nor word
lists were the reason. Today's search named the section `statefulset.md:387-436` in its hint; agents read it and
saw the condition in its first lines. The simple search named passages from the middle of the same section, so
agents never saw the condition in 9 of 10 runs. Step 4 above comes from that: with the recorded questions, the
condition is visible after the hints in 9 of 10 runs with today's search, in 1 with the simple one and in 8 with
this one.

## The comparison

Fixed before the first run.

**Runs.** Twenty new runs of the coverage search, five per task, with the code frozen: Claude Code 2.1.353,
`claude-opus-5-5`, medium effort, in the container that ran the last comparison. SKILL.md is today's text, so
only the search differs.

- SQLAlchemy: no search was tuned on it.
- Kubernetes: the feature gate.
- pdf-office: PDF, Word and Excel files, closest to the owner's folders.
- node-api: the folder where this search looks weakest.

**Today's side** is the recorded runs of 22 and 23 December: ten each for SQLAlchemy and Kubernetes, five each
for pdf-office and node-api (`node-api-today-rerun`; its tokens over all 25). Ordinary files are the recorded
runs too.

**Judging.** `check-answers.mjs` accepts an answer with the key value and a source. All other answers, of both
searches, go shuffled and without the version to one sheet, which is judged against the documents before any run
output is opened. The judge is the session that built the search, so the sheet has to hide the version.

**Rule.**

1. **Answers.** Wrong answers per five runs in SQLAlchemy, pdf-office and node-api together (370 answers),
   against today's in the same sheet: no more than today's is *as accurate*; up to three more is *undecided*;
   more is *less accurate*.
2. **Conditions.** The feature gate is in at least 3 of 5 Kubernetes answers (ordinary files 2 of 5, today 8 of
   10), and the other five qualifiers in at least 17 of 25 (21 of 25, 39 of 50).
3. **Tokens.** The mean of the four ratios to today's is at most 1.10. From 1.10 to 1.25 the owner decides;
   above that it fails.
4. Every run uses fewer tokens than the ordinary-file run of its pair.

**What follows.** If all four hold, the recommendation is to try the coverage search on the owner's own folders
before switching. If one is undecided, that is reported, and more runs need the owner's word. If one fails,
today's search stays and this branch is a record of what was tried. Nothing is tuned after the runs and nothing
is removed in any case.

**Expected:** about the same answers and tokens as today's search, the gate in 3 or 4 of 5 answers. The
likeliest regression is node-api, with more rounds and tokens.

## Result

Twenty runs on 23 December 2026, [recorded here](../benchmarks/claude/coverage-search-2026-12-23-linux/README.md).

| Rule | Limit | Coverage | Today | Holds |
| --- | --- | ---: | ---: | --- |
| 1. Wrong answers per five runs, of 370 | at most 3 more than today's | **15** | 5.5 | **no** |
| 2. Feature gate | at least 3 of 5 | 3 of 5 | 8 of 10 | yes, just |
| 2. The other five qualifiers | at least 17 of 25 | 22 of 25 | 39 of 50 | yes |
| 3. Mean token ratio | at most 1.10 | 0.99 | 1 | yes |
| 4. Runs below their ordinary-file run | all | 15 of 15 | – | yes |

Rule 1 fails by the strict count and also with the close calls accepted (3.5 more). So today's search stays, this branch
is a record, and nothing is tuned.

What it showed:

- **The offline table does not predict final answers.** It put both the simple and the coverage search ahead of today's,
  and both gave fewer right answers. It can rule a change out, not in.
- **Details were lost at the edges of the pieces.** The output showed text within 50 lines of the missed passage in 10 of 14
  cases. In 9 of the 14 a hint named the missed lines and the agent did not open them.
- **Today's excerpts seem worth their code.** They pick the matching lines out of a section and join them, which kept
  the conditions that fixed pieces cut off. This is read from the runs, not tested by taking that part out.

An attempt that keeps today's excerpts and replaces only the ranking would be a new build with its own comparison. None is
planned.

## Second try: lending to neighbours (25 December, free, no new runs)

The algorithm of `claude/coverage-search` found the right section and cut it in the wrong place: 35 of its 70 unseen places stood within 15
lines of a shown one. So a passage now lends 0.3 of its chance to the passage before and after it, and an answer may have twice the room.
Every batch the recorded runs of today's search had sent was sent again; reads are left out for all. The rule and the setting were fixed
before the last three folders were run, once each.

| Needed places shown, tokens | Today, double room | Algorithm, double room | Algorithm with lending, double room |
|---|---|---|---|
| go-docs (chosen on) | 88.0 %, 22,172 | 86.7 % | 90.0 %, 23,013 |
| node-api (chosen on) | 89.3 %, 18,082 | 86.3 % | 85.3 %, 19,718 |
| sqlalchemy (chosen on) | 70.0 %, 31,670 | 73.0 % | 78.0 %, 32,841 |
| mixed-notes (confirming) | 83.4 %, 21,230 | 84.5 % | 91.7 %, 23,892 |
| fi-law (confirming) | 80.8 %, 22,289 | 95.4 % | 93.1 %, 24,191 |
| pdf-office (confirming) | 92.4 %, 19,157 | 91.2 % | 88.2 %, 23,214 |

- **Not passed.** The three confirming folders together gain 5.6 points (the rule asked for 5), but PDF and Office files lose 4.2 (the rule
  allowed 3 in any folder). It is not tuned further on these folders.
- It prints 4 to 21 % more tokens in the same room, so part of the gain is bought.
- **Room matters more than the algorithm.** Today's search shows 80.0, 84.0 and 53.6 % of the first three folders in its usual room and 88.0,
  89.3 and 70.0 % in twice that, for 1.9 times the tokens of the searches.
- Twice the room does not fit in one answer of a long batch: Claude Code shows about 30,000 characters of a command, and a long batch
  already uses 28,000. It takes a second call, such as the same questions in two halves.
- Shares on screen did not predict accuracy when the algorithm first ran with agents, so none of this shows better answers yet.
The variant is kept as [coverage-lending.patch](coverage-lending.patch) (`git apply`), with the switches `ALG_NEAR=0.3` and `ALG_SCALE=2`; it is
not part of the code of this branch.
