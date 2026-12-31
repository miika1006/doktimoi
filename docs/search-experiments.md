# Search experiments

What was tried in place of today's search or beside it in December 2026, what it showed, and where its code is.
Only the leftovers and, as an option, search by meaning with the unread list are in use.
"Today" is the hand-tuned search at `e3770d6`. The branches `claude/simple-core` and `claude/coverage-search` are closed; their commits
are in this repository's history, so every commit named here can be checked out.

| Experiment | Result with agents | Code |
| --- | --- | --- |
| [Simple search](#simple-search) | Close, less accurate: 851 of 865 right, today 861 | `c23ca3d` |
| [Coverage search](#coverage-search) | Not passed: 15 wrong answers per five runs, today 5.5 | `c658937` |
| [Coverage search with lending](#lending-to-neighbours) | Not run: missed its free rule | `git show 55eef1e:docs/coverage-lending.patch` |
| [Search by meaning and the unread list](#search-by-meaning-and-the-unread-list) | Not passed, 1 of 4 rules; stays optional | in the plugin |
| [Questions in two calls](#the-same-questions-in-two-calls) | Not passed, 2 of 5 rules | `wording.patch` in [its record](../benchmarks/claude/two-batches-2026-12-25-linux/README.md) |
| [Leaving out what was shown](#leaving-out-what-the-session-was-shown) | Not run: no effect in the free test | not kept |
| [**Leftovers of the whole session**](#leftovers-of-the-whole-session) | **Passed on four unused folders** ([record](../benchmarks/claude/four-folders-2026-12-31-linux/README.md)): 0 wrong answers against 10. Repeated on Windows with the code of 28 December: 3 of 4 rules, 0 wrong answers against 8 ([record](../benchmarks/claude/four-folders-2026-12-28-windows/README.md)). Before that: 3,000 tokens: not passed by one answer ([record](../benchmarks/claude/session-coverage-2026-12-25-linux/README.md)). 6,000: 3 of 5 rules ([record](../benchmarks/claude/session-room-2026-12-25-linux/README.md)). With footnotes and links, on a folder that had no part in it: 2 of 4 rules, 45% more tokens ([record](../benchmarks/claude/rust-reference-2026-12-25-linux/README.md)). Chosen anew, on failed runs that went on: 3 of 4 rules ([record](../benchmarks/claude/continued-2026-12-25-linux/README.md)). | [`leftovers.mjs`](../plugin/skills/doktimoi/scripts/leftovers.mjs) |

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

In twice the room, every batch that recorded runs of today's search had sent was sent again, reads left out. The rule and the setting
were fixed before the last three folders were run, once each:

| Needed places shown, tokens | Today, double room | Algorithm, double room | Algorithm with lending, double room |
|---|---|---|---|
| go-docs (chosen on) | 88.0 %, 22,172 | 86.7 % | 90.0 %, 23,013 |
| node-api (chosen on) | 89.3 %, 18,082 | 86.3 % | 85.3 %, 19,718 |
| sqlalchemy (chosen on) | 70.0 %, 31,670 | 73.0 % | 78.0 %, 32,841 |
| mixed-notes (confirming) | 83.4 %, 21,230 | 84.5 % | 91.7 %, 23,892 |
| fi-law (confirming) | 80.8 %, 22,289 | 95.4 % | 93.1 %, 24,191 |
| pdf-office (confirming) | 92.4 %, 19,157 | 91.2 % | 88.2 %, 23,214 |

- It prints 4 to 21% more tokens in the same room, so part of the gain is bought.
- **Room matters more than the algorithm.** Today's search shows 80.0, 84.0 and 53.6% of the first three folders in its usual room and 88.0,
  89.3 and 70.0% in twice that, for 1.9 times the tokens of the searches. Twice the room does not fit in one answer of a long batch.

## Search by meaning and the unread list

Built in December 2026 and optional: both need the local model for their best result. A stored passage is cut to pieces of whole lines, about 600
characters each, and the model reads a piece with its heading path. `--mode hybrid` and `auto` use the pieces.
[`unread`](../plugin/skills/doktimoi/references/retrieve.md#unread-passages-that-fit-a-draft) names the passages that fit a draft and that the session
was not shown. The full plan: `git show a90f4174:docs/meaning-search-plan.md`.

**Why it was tried.** In 372 recorded runs 1 of 6,297 answers is wrong when everything needed was on screen, and 67 of 995 when something never was.
33 of the 67 are SQLAlchemy's, and 25 are about Excel files that the run's own tools could not open.

### Free tests, with rules written first

24 December, EmbeddingGemma 300M (Q8) on four processor cores, on recordings kept at `55eef1e`:

| What | Rule | Result | Held |
| --- | --- | --- | --- |
| No vectors | The same bytes as `e3770d6` for every recorded first `batch` | 346 of 346 | yes |
| First answer, 80 runs on five text folders | At least 8 points more needed places than words (54.7%), at most 5% more tokens, no folder over 5 points lower | Nearest piece first 59.2%, but Go 13.7 and Node 5.3 points lower. Words first in half of the room 53.8%, nearest pieces last 54.8% | **no**, all three |
| Questions in other words, one a call | At least twice the share of words (6.2%) | 18.5% | yes |
| Unread list, three titles a question, 262 runs that did not suggest it | Names the section of at least 70% of the 1,032 places never on screen, at most 30 tokens a title | With vectors 82.8%, by words 69.1%; 26 tokens a title | with vectors yes, by words **no** |
| 25 questions, warm server, 2.2 million tokens | At most 1.5 s in a folder of a million | Words 1.1 s, nearest piece first 2.4 to 3.5 s | **no** |
| One question a call, 85 new questions | At least 8 points more than words (48.9%), at most 10% more tokens, no folder over 5 points lower | 64.0%: 21 places added, none lost, 6.6% more tokens | yes |
| Later batches of one to four questions, 337 calls | At least 10% more places not yet on screen, twice as many added as lost, at most 5% more tokens | 420 instead of 388 (+8%), 45 added and 13 lost, 15.3% more tokens | **no** |

- **So a batch without `--mode` searches by words in every folder.** With 25 questions there is room for about one excerpt each, and the piece nearest in
  meaning often takes the place of one that the words had right. `--mode hybrid` pays for one question at a time, most of all in other words than the documents'.
- `--mode auto`, not named beforehand, showed 59.4% in the first answers with no folder more than 4 points lower. Still short of the rule.
- **The list differs from folder to folder.** With vectors and by words: Go 65 and 54%, PDF and Office 77 and 65%, tables of public records 85 and 52%, Node 100
  and 93%, mixed notes 99 and 100%. A draft that leaves a topic out altogether may not lead to it.
- Because of the rule for the list, the session note asks for it only in folders with vectors.

**With agents, 25 December: [not passed](../benchmarks/claude/meaning-search-2026-12-25-linux/README.md), one of four rules.** The list was used in every design
review, but no agent used either feature on the 25 SQLAlchemy questions. Whether search by meaning helps an agent with questions in its own words is still unknown.
To find out, it has to work without the agent choosing it, for example as added passages against as many chosen by words.

### Why details are missed

From recorded runs, by the [steps for a miss](../benchmarks/replay/README.md#when-agents-miss-something). Two gaps known on 25 December had different faults:

| Gap | What happened | What can fix it |
| --- | --- | --- |
| Kubernetes, a missing zone | On screen in 10 of 15 Doktimoi runs and all 5 with ordinary files, stated in 3 and 2 | Not the search. [Agents answered from another section and did not connect the rule](../benchmarks/claude/meaning-search-2026-12-25-linux/debrief/README.md) |
| Go, no proxy left | Never on screen in 4 of 10 runs. All four had added the word "fallback"; without it two of the three tried again find the passage. The question as written finds it by meaning (`--mode hybrid`), not by words | The search, and the wording of the questions |

**Most misses are near what was shown.** Of 111 places never on screen in 40 recorded runs, 39 stood within 15 lines of a shown excerpt, 51 elsewhere in a shown
file and 21 in a file never shown.

**More passages in the same answer** (`extra`): each batch also prints, for every question, the two best passages the run has not seen, chosen by words.

| Folder | Never seen | Shown then | Tokens a run now | Then, at most | Cheapest run with ordinary files |
| --- | ---: | ---: | ---: | ---: | ---: |
| sqlalchemy | 72 | 55 | 278,565 | 538,575 | not measured |
| go-docs | 36 | 23 | 173,977 | 265,594 | 751,335 |
| node-api | 32 | 22 | 95,476 | 143,947 | 285,451 |
| mixed-notes | 19 | 3 | 148,835 | 211,536 | 453,385 |
| kubernetes | 15 | 10 | 180,907 | 279,777 | 759,392 |

- With one passage instead of two it shows 23 of the 102 places outside SQLAlchemy, with two 58. Twelve more lines on both sides of every excerpt cost about
  as much and show less (36 of 72 on SQLAlchemy).
- **Here meaning may matter.** All 11 wrong SQLAlchemy answers of today's ten runs lacked a place on screen. Two more passages by words show all that was
  missing for 3 of them, by meaning for 7.
- The upper limit counts added text again in every later call.

**An instruction that the agents proposed: not passed.** Ten recorded runs wrote their memo again: the zone rule is stated in 3 of 10 with it and in 6 of 10
without. Three of the seven runs that had left it out stated it without any change, so that gap is largely chance
([rewrites](../benchmarks/claude/meaning-search-2026-12-25-linux/rewrite/README.md)).

### The same questions in two calls

Every recorded batch of today's search, sent whole and in two halves (25 December, free, reads left out):

| Needed places shown, tokens of the searches | Whole | Two halves |
|---|---|---|
| go-docs | 80.0 %, 11,588 | 84.0 %, 17,833 |
| node-api | 84.0 %, 9,733 | 88.0 %, 13,696 |
| sqlalchemy | 53.6 %, 16,314 | 64.5 %, 27,351 |
| mixed-notes | 65.2 %, 11,517 | 74.1 %, 17,174 |
| fi-law | 51.5 %, 11,142 | 76.2 %, 17,211 |
| pdf-office | 71.8 %, 10,879 | 84.1 %, 15,352 |

All six gain, 67.7 to 78.5% on average, for 1.4 to 1.7 times the tokens of the searches. No rule was written before this test.

**With agents: [not passed](../benchmarks/claude/two-batches-2026-12-25-linux/README.md), two of five rules.** The first round showed more needed SQLAlchemy places
(41.5% against 32.3%), but the agents then searched less and had fewer on screen at the answer (81.8% against 84.9%). The skill keeps its wording.

## Leaving out what the session was shown

Between 20 and 32% of the tokens of later searches repeat lines that the agent already had. Leaving those out makes room for new text at
no cost. In recorded runs the repeats fell from 23 to 6%, and the needed places never seen from 140 to 139 on three folders. The reason: 109 of
the 140 belong to questions the agent did not ask about again, so room in its later searches does not reach them.

## Leftovers of the whole session

That reason led to this version. The coverage search knows for every question which passages it did not print and how likely each holds the
answer. Every `batch` or `read` after the first batch also prints up to 5,000 tokens (3,000 in the first version, then 6,000) of the best unread passages, over **all**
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

**Third round, free of charge: two ideas from those failures.** Compared on 51 distinct places in six folders, against 6,000 tokens (34.3 shown).

| Variant | Places shown, of 51 | Better | Worse |
| --- | ---: | ---: | ---: |
| **Follow footnotes and links, a quarter of the chance** | **35.7** | 2 | 0 |
| Follow footnotes only | 35.2 | 1 | 0 |
| Also reStructuredText labels (`:ref:`), at 0.35 | 30.8 of 47 (before 30.3) | 2 | 1 |
| The best passages' words added to the question | 32.3–33.7 | 0 | 2–6 |
| Word map learned from the folder (LSA), mixed into the scores | 33.0–34.4 | 0 | 1–3 |
| Word map as 15 to 50% of each question's chances, with references | 34.8–36.1 | 0–1 | 0–3 |

- **Following what a likely passage points to is built** ([`references.mjs`](../plugin/skills/doktimoi/scripts/references.mjs)). A footnote is shown by itself. A passage with over ten links is
  taken for a list of contents. The result hardly depends on the share: 0.15 to 0.5 gave 35.1 to 35.7. Nothing is added to the index.
- **The words of the documents are not built.** On four public question sets (250 questions each) the word map put 0.1 to 2.3 points more of the right texts in the best ten, clearly only on one of them. On
  the document folders it showed at most 0.4 more places of 51, for a map that every folder would have to learn.
- **Confirmed once on two folders never used before**, the Rust reference and 160 random Python PEPs, by a rule written before the code was in the product. The places and the pointing texts were drawn at random, and
  the questions written before any search ([`pointed-to.mjs`](../benchmarks/replay/pointed-to.mjs)). Notes that only name a work, a person or an address were left out.

| After three calls of a session | Places | Before | Now |
| --- | ---: | ---: | ---: |
| In a footnote that the asked text points to | 21 | 10.6 | **18.6** |
| In a section that the asked text links to | 10 | 0.8 | **2.8** |
| Other places | 15 | 15 | 15 |

- **On 40 other recorded runs** (sqlalchemy and kubernetes of 25 December, fi-law) 15.2 instead of 14.4 of 22 places. One Kubernetes place was shown in 3 instead of 4 of the 5 runs that had missed it, which is exactly the limit of the rule.
- **Cost:** the tokens are the same, because the room is. A call takes about 0.05 s longer at most on the recorded runs, and 0.2 s for 20 to 26 questions at once.
- These questions were written so that a reference leads to the answer. In ordinary work fewer do, so the gain there is smaller: 2 of 51 places in the six folders.
- It is not made for go-16 and sa-20, which nothing points to.

**With agents on the Rust reference: [not passed](../benchmarks/claude/rust-reference-2026-12-25-linux/README.md), two of four rules.** 25 new questions on randomly drawn sections, five runs a version. More of the
needed places were on screen (95.0%, today 92.0%), and 2 instead of 4 of 125 answers were wrong, which can be chance. But a run used 45% more tokens: today's search finds most here by itself, and every
later call still fills its 6,000 tokens, however unlikely the best unread passage is. All six wrong answers lacked a place that was never on screen.

**Fourth round, 25 December: what the failed runs, five experts and today's rules suggest.**

*What today's search does that the leftovers do not.* It guarantees every question a share, completes the text around a match (the lead line of a list, a neighbour, the opening of
a topic, the nearest condition), keeps a small table whole, and says how complete a question's evidence is. Most of it rests on word lists and limits set by hand. Only the first two have a general form.

*What the agents said.* 25 recorded agents of 25 December, 17 that failed and 8 that found the text late, saw the places they never had and named causes and ideas; then all voted on the
collected proposals ([`debrief.mjs`](../benchmarks/replay/debrief.mjs)). Most points: finish a cut unit (34), print footnotes (28, built before the vote but after their runs), follow
the read hints (25), look up what the answer would call inferred (19). None of the 25 thought that adding less would have helped.

*What the counts said.* 40 distinct needed places never seen in six development folders, 28.5 shown by the version of the third round in the test script:

| Idea | Places shown |
| --- | ---: |
| Text around open read hints first | 24.8–26.2 |
| Small gaps between two shown pieces first | 19.4 |
| Rest of every cut unit first | 11.2 |
| Lead line of a list added | 27.7 |

These fill before the ranked passages, in the same room, so a gentler form could do better. But the text next to what was shown holds the missing answer no more often than other
text: an agent that sees where the answer stood finds nearness convincing, and forgets the many near texts that held nothing. Count such an idea before building it.

*What was built.* Faults that the experts found, corrected in [`leftovers.mjs`](../plugin/skills/doktimoi/scripts/leftovers.mjs) and `store.mjs`:

- A chance falls with the score **as a share of the question's best score**. A long question matches no passage in full, so its low scores looked alike and none of its passages got room.
- Passages are ordered **by chance**, not by chance for their size, which favoured scraps.
- A repeated extraction warning is charged as printed, in short, and the room is 5,000 tokens.
- Words of a question that no passage holds **count in its possible score**, and an imaginary passage with score 0.4 takes part in its chances. Before this a Finnish question in an English
  folder scored a full 1.0 on one stray word, and the share of the best then made it look certain. This came second, from an objection to the first three.

The product's code, by rules written first. The recordings of the first row are those of `simple-core-2026-12-23-linux`, `go-docs-2026-12-22-linux`, `node-api-2026-12-22-linux`,
`kube-2026-12-22-linux`, `mixed-notes-2026-12-22-linux` and `fi-law-2026-12-19-linux` (all but the first in git history at `2221422f`); `leftovers.mjs --save` writes each place of each run, and a place counts by the share of the runs that had missed it.
The code now gives 28.9: the labels lost a backslash after the table was made, which left one Kubernetes run without one place at the edge of the room.

| Recordings | Places | Before | Three faults corrected | All four |
| --- | ---: | ---: | ---: | ---: |
| Six development folders | 40 | 27.0 | 29.1 | **29.3** |
| The same, with eight questions of other folders in the first batch | 40 | 25.9 | 25.7 | **28.5** |
| 30 other recordings (sqlalchemy, kubernetes, fi-law) | 22 | 15.2 | 16.3 | **16.3** |
| Rust reference | 7 | 5.1 | 5.1 | 5.1 |
| `pointed-to.mjs`, two folders | 46 | 36.4 | 35.4 | 35.2 |
| Tokens added a run, development folders | | 15,611 | 14,797 | 14,801 |

- **The gain is mostly sqlalchemy's** (10.4 to 13.2 of 16). go-docs and node-api lost 0.2 and 0.3 places.
- **Footnotes and links lost 1.2 places.** The rule for the first three allowed 1.0, and they lost exactly that. The fourth had a rule of its own without this test, so this limit is now passed by 0.2.
- **Not built after a test:** dividing the chance by at least 150 tokens, against a paragraph on one line that fills the room. On documents rewritten in that form the order by chance alone lost 1.2 of 46 places, and the division won
  none of them back.

**With agents, 16 pairs of recorded runs that went on live: [not passed](../benchmarks/claude/continued-2026-12-25-linux/README.md), three of four rules.** With the three corrections 2.19 instead of 2.88 needed places a run were never seen, and
9 instead of 7 of 14 known wrong answers came out right. But the runs used 7.4% more tokens, and the rule allowed 5%. The owner decided that tokens may rise for a good reason, so the new choice stays on this branch as the candidate for a comparison
on new folders, where accuracy decides. Each call prints less than before; the extra tokens come from the number of calls, which varies by more than that from run to run, and so may the gain. The fourth correction has not been run with agents.

**An instruction to look up what the answer would call inferred: not passed.** 7 of 22 known wrong answers came out right with it and 8 without (same record).

**Cost of the index** on the Kubernetes documents: 28 MB instead of 11, built in 8 s instead of 5.6. A call takes 0.2 to 0.4 s longer.

**With agents on four unused folders like the owner's: [passed](../benchmarks/claude/four-folders-2026-12-31-linux/README.md), all four rules.** 100 new questions on long Finnish Markdown files, Finnish PDFs, Finnish Word documents and English Office files, three
runs a version and folder. 0 wrong answers of 300 against 10 for the development branch, 1.25 against 2.33 needed places a run never on screen, and 0.89 times its tokens (mean of the folders). The list price a run was 16% higher. Four of the ten wrong answers
lacked a place that the added passages showed the algorithm; the others cannot be credited to it. The branches differ in more than the added passages.

**Repeated on 28 December 2026, on Windows and with that day's code: three of the four rules hold** ([record](../benchmarks/claude/four-folders-2026-12-28-windows/README.md)). 0 wrong answers of 300 against 8, and 0.86 times the tokens. The places never on screen,
1.33 against 2.17 a run, miss their limit (p 0.058 against 0.05), so by the outcomes written before the runs the gain is not repeated in full. Five of the eight wrong answers lacked a place that the added passages showed the algorithm.
The folders were no longer unused: their missed places had been studied on 26 December.

## What the experiments taught

- Fewer or more places in the first answer say little about the last one: agents ask again until they think they are done.
- Almost every wrong answer lacks a place its agent never saw, and mostly for a question it did not ask about again.
- Shares on screen can rule a change out, not in.
- An agent that sees where the missing text stood finds a cause for it that does not hold for the many places where nothing was missing. Its ideas are worth counting, not building at once.
- Test with questions that the folder does not answer as well. The recordings hold almost none, and an error in the scores stayed hidden until some were added.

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

## A stop rule and other rankings for the added passages (26 to 30 December 2026)

After the first `batch`, every call adds the best passages the session was not shown until 5,000 tokens are full
([`leftovers.mjs`](../plugin/skills/doktimoi/scripts/leftovers.mjs)). Many ways to add fewer or better ones were tried, and none was built. The full
account, with the two faults corrected on 28 December: `git show 1f22736b:docs/stop-rule-plan.md`.

### Why needed places rank low

Traced on 26 December 2026 with today's code of the product on 104 recorded runs of eleven folders (the algorithm's own recordings with their additions taken out, those of the development branch, and the four folders). A place is listed when today's
code does not show it in at least half of the runs that had missed it: 32 places in 27 passages. Finnish law, the mixed notes and the business files have none. The ranks are among all passages, the middle one of the runs, for the agent's best question.

| Cause | Passages | Where |
| --- | ---: | --- |
| **The agent asked in other words:** in the first ten for the question as the user wrote it, below the tenth and at least twice as low for the agent's | 8 | `sa-14`, `sa-23`, `sa-25`, `go-10`, `rr-16`, `cf-12`, `cf-18`, `plan-zone` |
| **The passage lacks words of the question:** below the tenth for the agent's question, and for the user's no better or hardly better | 11 | `sa-02`, `sa-20`, `go-04`, `go-11` (two), `go-16`, `na-18`, `rr-05`, `rr-13`, `rr-14`, `ep-15` |
| **Crowded out:** 2nd to 8th for the agent's question, but others fit better | 7 | `go-19`, `rr-17`, `rr-23`, `cf-05`, `wf-14`, `wf-15`, `plan-cni` |
| Not cut into a findable passage | 0 | |
| Taken for shown | 0 | |
| Fault of the test: the phrase of `wf-14` ends in the middle of a word ("kyttyräloht"), and places are compared by whole words, so it can never count as shown | 1 | |

- **It is a matter of room more than of one wrong rank.** 26 to 45 questions wait for the 20 to 38 passages of one addition, and some 800 passages compete. A passage that is not among the first three unread ones of a question rarely gets in.
- **The worth of a passage does not change while the better ones are printed.** `cf-05` is the best unread passage of its question in every call of five runs and is never printed: the first passage, long since shown, took most of the chance. The
  obvious remedy failed ([below](#do-not-try-again)).
- The words of the headings and the path are in the index of a passage already, so they are not a cause. Words that stand in the next passage are one for five places at least, but [counting them cost footnotes](#do-not-try-again).

### Do not try again

Each was tested by a rule written beforehand. The commits hold the full tables: `git show 6bfd918:docs/stop-rule-plan.md`.

| Idea | Result |
| --- | --- |
| **Stop rule:** add only passages worth at least 0.025 (the sum of their chances over all questions) | 31.2 of 48 places as before and up to 22% fewer tokens, but the confirmation lost 0.5 of 1.5 in `course-fi`: a passage second best for its question had a worth of 0.020 |
| The same, with each question's two best passages first | Held on recordings at the second try, then failed in the product: 1.2 of 46 fewer in `pointed-to.mjs`, no tokens saved, two tests of `leftovers.test.mjs` failed |
| Other limits: 0.03, 0.033, 0.04 | 31.2, 30.4, 27.0 of 48 |
| Room of 4,000 or 3,000 tokens instead of 5,000; 3,000 when nothing was asked since | 29.3, 25.9; 30.0 of 48 |
| Stop at 50 to 80% of all unread worth | No effect: the room is always full first |
| Chance by rank instead of by score | 28.7 to 30.9 of 48 |
| A room that falls from call to call, a budget for the session, tokens per question, a question that is settled, adding only after calls that ask | Not better |
| Count a passage as unread until 70% of it was shown | SQLAlchemy +0.6, `course-fi` -0.5: failed |
| Share a question's chance anew among its unread passages, in full or by half | 36.0 and 35.4 instead of 35.7 of 47; single sets lost 0.8 to 1.0 |
| The user's prompt as questions of its own, with 0.3, 0.5 or all of the chance | 35.5, 35.1, 33.9 instead of 35.7 of 47 |
| Weights of path, heading, pieces and repeated words in `passages()` | 27.8 to 31.0 instead of 30.6: a plateau |
| Four-letter pieces of a question also by their beginning | 35.3 instead of 35.7 |
| **A question's word may stand in the next passage** (share 0.4, only the one after) | The only idea that lifted places in several folders: 38.3 instead of 35.7 of 47, confirmed with 25.4 instead of 23.5 of 35, all of it SQLAlchemy's. Built, it failed `pointed-to.mjs`: 34.2 instead of 35.0 of 46, twice. The four folders gained nothing |
| One room of added passages shared by all calls of a round, instead of a room for each | 128 instead of 156 of 222 needed places on 30 December, for 4 to 5% fewer tokens in a run. The rule allowed 5% fewer places |

- **Why stop rules fail:** a chance says how well a passage fits, not whether the first answer already held everything. In small folders, or with many passages alike, single worths are small although the passages fit. Passages that come first by rank push out
  footnotes, which have a quarter of the chance of the text that points to them.
- **Why ranking changes fail:** the room is fixed, so what lifts one place pushes out another.
- **A new attempt needs a new reason,** and for the next-passage idea one why footnotes should keep their place, with new questions in a new folder.
- **`sa-18`,** never printed in nine recorded runs, is no fault: today's code prints it in 7 of the 9.
- **Printing a shared source or section line once** would save 1 to 3% of the added tokens. Not worth doing first.
- **Do not overrate the cost.** On the [four folders](../benchmarks/claude/four-folders-2026-12-31-linux/README.md) a run cost 16% more at list price than without the algorithm but used fewer tokens in all, and much of the 31% rise in `course-fi` comes from one run of three.

### How to test a change of the algorithm

Write the rule before the run. The rule used so far: together at most 0.5 places fewer, no set over 0.5 fewer; for a change that is meant to find more, at least 1.0 more.

1. **Recorded runs,** half a minute in all, everything is in the repository or its history. Restore the folders of 18, 19 and 22 December first with `git checkout 2221422f -- benchmarks/claude/NAME`, and remove them afterwards. `now` shows the places below; a variant of the choice is an option in `--variants`, a change of the search shows by itself.

   ```sh
   lv() { c=$1; shift; r=; for f; do r="$r --runs benchmarks/claude/$f"; done; node benchmarks/replay/leftovers-variants.mjs --corpus $c $r; }
   lv sqlalchemy simple-core-2026-12-23-linux                                                     # 13.41 of 16
   lv kubernetes kube-2026-12-22-linux/plugin kube-2026-12-22-linux/plugin-repeat                 # 1.80 of 4
   lv mixed-notes mixed-notes-2026-12-22-linux/plugin mixed-notes-2026-12-22-linux/plugin-repeat  # 4.00 of 4
   lv go-docs go-docs-2026-12-22-linux/plugin go-docs-2026-12-22-linux/plugin-repeat w2-go-docs-2026-12-18-linux/default w2-go-docs-2026-12-18-linux/default-repeat          # 8.89 of 13
   lv node-api node-api-2026-12-22-linux/plugin node-api-2026-12-22-linux/plugin-repeat w2-node-api-2026-12-18-linux/default w2-node-api-2026-12-18-linux/default-repeat     # 6.19 of 8
   lv rust-reference rust-reference-2026-12-25-linux/today rust-reference-2026-12-25-linux/today-2  # 5.10 of 7
   lv fi-law fi-law-2026-12-18-linux/plugin                                                       # 2.00 of 2
   ```

   Before the patch of 28 December the row read 13.41, 2.80, 4.00, 8.83, 6.19, 5.10 and 2.00 (why Kubernetes lost a place: `git show 1f22736b:docs/stop-rule-plan.md`); with the first patch (`d4afa41`) 13.53, 2.90, 3.67, 9.51, 5.88, 5.40 and 2.00, and the footnote test below 34.6.
   Windows and Linux give the same figures to the digit. `--never` in place of a variant lists the places never on screen, with their ranks. The older figures of Go and Node in this file used other sets of runs, so compare only with a run of your own.
2. **Footnotes and links,** two minutes each. Now 35.0 of 46: Rust 8.4 footnotes of 9, 2.0 links of 10, 7.0 plain of 7; PEPs 9.6 of 12 and 8.0 of 8.

   ```sh
   git -c core.autocrlf=false clone https://github.com/python/peps ../peps && git -C ../peps checkout e003f7d714e00bf9432f4caffe9b7f8e3a69282d
   node benchmarks/replay/pointed-to.mjs --folder rust --docs benchmarks/corpora/rust-reference/docs
   node benchmarks/replay/pointed-to.mjs --folder peps --docs ../peps/peps
   ```
3. **The built code** with `leftovers.mjs`, same `--runs`, before and after; a confirmation on recordings that had no part in the idea;
   tests on small made-up folders in English and Finnish. Write the questions of a new folder before any search.

## Other words for the searches (26 December 2026)

**Not built: no other wording beat the agents' own.** Agents are told to build each `--ask` from 2 to 4 distinctive words. They write about five, drop half of
what the user said, and in 62% of the first asks add a word the question does not hold. Played over 56 recorded runs, needed places never shown by the end, of 344:

| Wording | Never shown |
| --- | ---: |
| The agent's own words | 12.0 |
| Dropped words of the question added to later asks | 12.3 |
| At most three dropped words added to every ask | 15.5 |
| All dropped words added to every ask | 16.4 |
| The user's sentence in the first batch | 36.0 |

- A question asked alone gains from the dropped words (+4.8 points, 95% interval 2.2 to 8.1). In a crowded first batch they cost 5.4 points.
- The words that agents add help, although the instruction forbids them. Do not make the ban stricter.
- The cases that suggested the idea had been picked because the agent's words failed there.
- The first batch follows the hook, because agents send it before they have read `SKILL.md`. A change of `SKILL.md` alone reaches only the later calls.
- One new folder of 25 ordinary questions cannot show such an effect, however often it is run: closing half of the gaps is seen in 3 to 4% of comparisons.

The wordings, the plan of an agent comparison and its scripts: `git show 1f22736b:docs/instruction-test-plan.md`.

## A search opening of its own for each host (29 December 2026)

**Not kept: both hosts share one skill.** The startup hook gave Codex another opening message, with the skill's path, a first batch in the same round and plain
tool output. It helped the agent start searching sooner. Over two tasks it used more tokens than the shared message, and shorter later searches lost evidence that
had been visible. One failure passed the numeric check: a price was shown without the currency in its column heading. Compare each model with its own file control under
the same settings.

## Finding exceptions in a different section (28 December 2026)

**Baseline.** In the two five-run Go series, four runs never saw the outcome when every alternative fails. Replaying the added passages at `0ca8f67e` recovers two of the four. The other two rank the paragraph thirteenth even for their best query. It describes several cases in parallel, while the top passage discusses the mechanism common to all of them.

**Test before changing the search.** Try the structure of prose as a second signal. A paragraph that sets out several cases in parallel can give a condition and its consequence even when the question uses a different term. Give the best such passage some of the weight of the top match, as for a footnote. Keep the question, output limits, scope and first answer unchanged. The risk is that repetitive prose or examples displace better matches.

- Use fresh examples about bicycle lockers and venue bookings, in English and Finnish. Ask what happens when the usual choice is unavailable. Check the last resort, ordinary prose with repeated words, an excluded source and the same session with little room.
- Require both missing Go outcomes to return, including the error. On the seven recorded sets in [the replay protocol](#how-to-test-a-change-of-the-algorithm), require at least one more place in total, weighting each by the fraction of previously missing runs that see it. No set may lose more than half a place. Keep added tokens within 1% in aggregate.
- Check the product on separate recordings and the link and footnote tests. Allow no more than 0.3 places lost on the separate recordings in total, and no more than 0.5 on the link and footnote tests. Test short and long calls. Keep failed attempts in the report.
- Only a passing change goes on to paired runs with an independent task, five pairs per task and a repeat for a claimed gain. Check missed items by hand and every pair against ordinary file tools. An offline gain alone says nothing about answer accuracy.

The first trial matched consecutive sentences starting with the same word and containing a comma. It recovered both Go misses in the ten runs but displaced one other Go phrase and lost 0.8 of 46 in the footnote tests (Rust 8.0 of 9 and PEPs 9.2 of 12). Rejected. An ordinary repeated subject can get this boost on every call. Try only conditional clauses, sharing one boost per passage across related queries. Use the same limits.

The narrower trial kept the footnote total but recovered neither of the two remaining misses. A case can still be buried under examples even when several questions point to it. Try a paragraph as the unit for parallel conditions, leaving other paragraphs at their ordinary rank. Also test reclaiming room by trimming paragraphs already on screen at the edges of a passage. Keep complete source lines and exact references. Test recovery and displacement against the same rule.

The paragraph trial passed the offline rule. The two outcomes appeared in 10 of 10 runs in the target series, up from 8. Across all 80 runs, 188 of 274 previously missing occurrences returned instead of 177. Weighting each place as above gives 42.057 instead of 40.766 of 54. The added text averaged 19,088 tokens instead of 19,090. Only Go and mixed notes changed in total. Go gained 0.958 despite two fewer appearances of another detail. Mixed notes gained 0.333. The independent 75 runs gained 1.467 of 46 places (133 of 197 occurrences instead of 125), with one other Go detail and one mixed-notes detail shown once less often each. The reference checks rose from 35.0 to 35.6 of 46. These are replayed screens, not answers.

Before spending agent calls, isolate the two effects with the same rule. Test trimming alone and the conditional paragraph alone. Prefer a single change if it passes. A short label or a paragraph containing a short line may change the meaning of what follows. Keep it even if those words were shown somewhere else. Test a previously shown label, an empty passage, repeated cases and a delayed exception with its exact line range.

**Testing each effect separately.** The same 80 recordings had 274 missing occurrences of 54 distinct passages. Neither change alone met the one-place threshold. Keeping short labels costs one Node occurrence in the combined version. These trials predate the scope correction below.

| Choice for later calls | Occurrences recovered | Weighted places | Mean added tokens |
| --- | ---: | ---: | ---: |
| `0ca8f67e` | 177 | 40.766 | 19,090 |
| Trim fully shown edge paragraphs | 180 | 41.218 | 19,104 |
| Prioritize a paragraph of consecutive conditions | 185 | 41.612 | 19,077 |
| Both, keeping short labels | 187 | 41.998 | 19,090 |
| Split the bonus across two alternatives | 184 | 41.763 | 19,089 |
| Prefer the longest sequence of alternatives | 189 | 42.180 | 19,088 |

The first qualifying paragraph can be a short example ahead of a more complete rule. Sharing the same bonus between two matches displaced three occurrences. Instead, choose one paragraph per question. For ordinary lines, complete a paragraph that fits in twice the passage size. Prefer the longest sequence of conditions with consequences, breaking ties in the original order.

In the last row, both parts of go-16 appeared in 20 of 20 replays, up from 13. One more run recovered a mixed-notes passage. Two runs lost a detail of go-11 and one lost a detail of na-13. The other sets were unchanged.

On the separate 75 recordings the last row recovered 134 of 197 occurrences, up from 125. The weighted score rose from 33.425 to 34.991 of 46. One part of go-11 appeared once less often. Added text averaged 23,545 tokens, down from 23,571. The link and footnote check rose from 35.0 to 35.2 of 46. These counts hold the calls fixed and match phrases. A different passage can support the answer, and a visible phrase can still be misunderstood.

## Lists that omit later definitions

A short summary can omit entries documented under adjacent headings. The Go keyword list
names six directives. The same source documents ten in its directive sections. Check the
complete list separately from the phrase in the answer key.

On a later call, look for a list of at least three distinct code names in prose. If one
group of headings in the same section defines those names in the same form, offer the
opening lines of any other definitions in the group. Keep their source ranges separate.
Skip ambiguous groups and respect the limits on references and output. A heading alone
cannot establish the meaning of its term.

Adding sibling definitions did not change either set's total in the original comparison.
The link and footnote tests still scored 35.2 of 46. Check list completeness and citation
support separately in paired runs.

## Replaying with the requested scope

The earlier replay credited five occurrences shown outside a later call's requested paths.
One Go search restricted to the garbage collection guide returned both parts of the module
proxy answer. Two searches restricted to fuzzing returned a build setting. A Kubernetes
search restricted to application tasks returned a scheduling rule from the concepts folder.
These passages came from the session's earlier questions.

To compare selection fairly, use the same path, exclusion and metadata checks in both runs.
Keep the recorded calls and their primary output fixed. Use `leftovers.mjs`, `references.mjs`
and `unread.mjs` from `0ca8f67e` for the previous selection and the development versions
for the new selection. The table counts only occurrences missing from the primary output.
Each distinct place contributes the fraction of those misses recovered.

| Recordings | Recovered, previous | Recovered, new | Weighted, previous | Weighted, new | Mean added tokens, previous | Mean added tokens, new |
|---|---:|---:|---:|---:|---:|---:|
| First 80 | 176/274 | 186/274 | 40.699/54 | 41.931/54 | 19,034 | 19,031 |
| Separate 75 | 124/197 | 132/197 | 33.325/46 | 34.725/46 | 23,434 | 23,412 |

Both proxy conditions appeared in 19 of 20 Go runs, up from 13, and in all 10 separate Go
runs, up from five. The first set lost two occurrences of go-11 and one of na-13. The
separate set lost one occurrence each of go-11 and plan-zone. Both comparisons pass the
offline thresholds above. They measure text on replayed screens. A claim about correctness
requires reading the answers and checking the cited evidence in fresh paired runs.

## Context at a Markdown paragraph boundary

A selection may begin with “This setting” and give an exception while the preceding
paragraph names the condition. If a chunk ends between them, widening the selection
inside that chunk cannot recover the condition.

Test a late addition in multi-question prose batches. Keep the chosen answers, paths,
line numbers, titles and output limits. Accept the preceding short paragraph only
under the same heading, with the same code name in both paragraphs and a reference
back at the start of the second. Preserve the wording of both. If a full heading
path runs from level one through consecutive levels, omitting the Markdown markers
can pay for the added text. Skip the addition if it increases the token count.

On ten separate synthetic examples with 25 other questions per batch, the earlier
condition appeared in five of five English examples, up from one, and five of five
Finnish examples, up from zero. The same results held at 2,600 and 4,800 tokens.
In eight examples with little room to shorten headings, both versions found just one
condition at each of six limits. Check other subjects, lists, paths, exact reads
and known excerpts separately. These checks measure what the tool printed.

For comparison, replay the project recordings with and without the late context.
Keep the question order, text and scope. Check which source lines actually appeared,
including the ranges cited by earlier answers. An earlier title with the same name
in a different chapter does not count. In 117 opening batches from eight corpora,
the same phrases were visible across 4,050 checks. One partially displayed citation
gained one line. None of the 4,285 cited ranges lost a visible line. The 200 runs
without a replayable opening batch are outside this comparison.
