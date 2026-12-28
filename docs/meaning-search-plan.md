# Meaning search and the unread list

Written on 24 December 2026, before the code and before any new result. **Status: built in `claude/meaning-search` and tested
on recorded runs ([Results](#results)). No agent has used it yet, and it is not released.**

In short: the unread list passed its rule in folders with vectors, so the session note asks for it there. Searching by meaning
passed for one question at a time and failed for a whole batch, so a batch stays today's word search.

The owner wants no detail to get lost when something important is planned from hundreds of long documents, and wants ideas
tested without running agents all the time. Two ideas did well in free tests on recorded runs. This branch builds both, and
the test bench that measured them. Today's search (`e3770d6`) is neither tuned nor removed: without a local model a `batch`
prints the same bytes as before.

## What the free tests showed

346 recorded runs were replayed to see which lines were on screen when the agent wrote its answer.

- **Everything needed was on screen: 1 of 6,012 answers is wrong. Something needed never was: 86 of 864.** So the thing to
  improve is what the agent has seen before it answers.
- **Corrected after the build:** about a third of those 86 answers are right. They lack only a release number that the question
  does not ask for, and the script that grades answers calls that wrong. With every answer read that it calls wrong, the bench
  counts 1 of 6,297 and 67 of 995 in 372 runs, so one in fifteen, not one in ten. Of the 67, SQLAlchemy has 33 (of 108), and 25 are
  about Excel files that the run's own tools could not open. In all other cases a place the agent never saw cost 9 of 862 answers.
- **Short pieces, words and meaning in turns:** the first answer of 100 questions showed 71% of the needed places, words alone
  63% (95% interval of the difference +3 to +14). For questions reworded without the documents' own words, 35% against 11%.
  Vectors of 900 tokens, the size used until now, did worse than words.
- **Unread sections named after the draft:** three titles per question named the section of 79% of the places the agent never
  saw (words alone 68%), 74% in PDF, Word and Excel files.

A simulation missed the real share by up to 8 points, so only effects of about 10 points count. No agent has used either idea.

## 1. Meaning search on short pieces

- A stored passage is cut to pieces of whole lines, about 600 characters each. The model reads a piece with its heading path.
  This replaces the 900-token pieces, so vectors are made again once.
- **Changed after the test.** The plan was that a `batch` without `--mode` mixes both searches in a folder with vectors. No
  arrangement passed its rule (see [Results](#results)), so without `--mode` a batch is today's search in every folder.
- With `--mode hybrid` a question in a batch makes room for the piece nearest in meaning first, then for what today's plan chooses,
  then for other near pieces. `--mode auto` does the same only for a question whose words no passage holds together.
- A change in the documents never makes the unread list or `--mode auto` wait for long: up to 50 changed passages are embedded first,
  more of them are left for `embed`, and the answer says so. `hybrid` embeds all of them first, as before. If the model fails,
  `auto` answers by words and says so; `hybrid` stops.
- `search` keeps its ranking; its `hybrid` and `auto` use the short pieces too.

## 2. The unread list

`doktimoi unread "<folder>" --ask "the question and the answer so far"` (repeatable), or `--draft plan.md`. After a draft, it
names the passages that fit each statement and that this session has not been shown: three per statement, grouped by file, about 27
tokens each and at most 2,000 in all. The agent opens the ones that could change its answer and corrects the draft.

- **A statement** is one `--ask`, or a part of the draft file: the text under each heading, cut into parts of about 600 characters
  between paragraphs, list items or table rows.
- **Read** means printed by Doktimoi in this session. The command line keeps salted 8-byte hashes of the lines it printed in
  `.doktimoi/`, per session, until a session that starts over two days later removes them. They hold no text and no paths. If the
  session is unknown, only what the draft cites counts as read: naming a passage twice costs a few tokens, hiding an unread one can
  cost a detail.
- **Ranking** joins the word search and, if the folder has vectors, the pieces nearest in meaning.
- **When it runs.** In a folder with vectors the session note asks for it once before a plan, design or decision is final.
  Elsewhere the skill describes it for a user who asks for a check, because words alone missed its rule narrowly.
- **Approval.** It is read-only like `batch`. The hook approves it under the same strict parsing, and `--draft` only for a file
  inside the working folder or the indexed folder.

## 3. The test bench

`benchmarks/replay/` runs the product's own code on recorded runs, without agents and without paid calls: what was on screen,
what a first answer would show, and what the unread list would name. It needs Node only.

## Rules, fixed now

**Free tests.** A feature becomes the default only if its rule holds.

| What | Rule |
| --- | --- |
| No vectors | Same bytes as `e3770d6` for every recorded first `batch` |
| First answer, five text folders | At least 8 points more needed places than today's search, at most 5% more tokens, no folder more than 5 points lower |
| Questions in other words | At least twice today's share |
| Unread list, three titles per question | Names the section of at least 70% of the places the agent never saw, on runs that did not suggest the idea; at most 30 tokens per title |
| Time | At most 1.5 s for 25 questions with a warm server, in a folder of a million tokens |

Three arrangements of the mix are compared, named here so that nobody can add a better one later: words first in half of the
room (above), nearest piece first, and nearest pieces only after the words are done. The best mean is kept, and no
number is adjusted afterwards.

**Added on 24 December, after the first results and before the test it names.** With one question a call, searching by meaning
as well (`hybrid`) added 21 needed places and lost none, on the 50 questions of `reworded.json` in both wordings. With 25
questions it had no room. Agents send 25 questions first, but 489 of their 829 later batches hold one to four, each with 1,500
tokens of room. So a batch of at most four questions without `--mode` searches both ways in a folder with vectors if both
of these hold on data that did not suggest it:

| What | Rule |
| --- | --- |
| The 89 questions not in `reworded.json`, as written, one a call | At least 8 points more needed places than words alone, at most 10% more tokens, no folder more than 5 points lower |
| Recorded later batches of one to four questions | Of the needed places not yet on screen, shows at least 10% more than words alone and adds at least twice as many as it loses, with at most 5% more tokens |

**Agent runs.** Only if the owner agrees: ten runs, five on SQLAlchemy and five on the Kubernetes review, where today's
search loses most details. The other side is today's ten recorded runs of each, with the same agent version, model and effort.
Both features pass if all of this holds:

1. The share of needed SQLAlchemy places on screen when the agent answers is at least 5 points higher than today's (85%).
2. At most 5 of 125 SQLAlchemy answers are wrong (today 5.5), judged without seeing the version.
3. At least 24 of 30 Kubernetes conditions are in the answers (today 23.5).
4. A run costs at most 1.25 times today's mean, and every Kubernetes run uses fewer tokens than the ordinary-file runs.

If a rule does not hold, the result is written here as plainly as a good one, and nothing is tuned on the same runs.

**How they run**, written before the first one (the owner agreed on 25 December): `--arm plugin --retrieval auto` in folders with
vectors from EmbeddingGemma 300M, with nothing said of `unread` beyond the session note and the skill. The agent may write Markdown
files beside the documents, because the note asks for a draft file; today's runs had no such file tool. The note speaks of a plan,
design or decision. The Kubernetes memo is one, the 25 SQLAlchemy questions are not, so an agent may well skip the list there. How
often it ran the list and what it read from it is reported with the result.

## Results

Free tests of 24 December with EmbeddingGemma 300M (Q8) on four processor cores. The recordings are those in `benchmarks/claude` at
`55eef1e`: this branch's own and two series of 23 December. To repeat a test with them, run
`git worktree add --detach ../recordings 55eef1e` and add `--runs ../recordings/benchmarks/claude`.

| What | Result | Rule |
| --- | --- | --- |
| No vectors | 346 of 346 outputs are byte for byte those of `e3770d6` (173 runs, each with `--mode lexical` and without a mode) | held |
| First answer, 80 newest runs on five text folders | Words show 54.7% of the needed places. Nearest piece first 59.2% (+4.5), but Go 13.7 and Node 5.3 points lower. Words first in half of the room 53.8%, nearest pieces last 54.8% | **failed**, all three |
| Questions in other words, one a call | Words 6.2%, nearest piece first 18.5% | held |
| Unread list, 262 runs that did not suggest it, 1,032 places never on screen | With vectors it names the section of 82.8%, with words alone of 69.1%; 26 tokens per title, 1,400 in all | held with vectors, **failed narrowly** without |
| Time of 25 questions, warm server, Kubernetes documents (2.2 million tokens) | Words 1.1 s; nearest piece first 2.4 s, or 3.5 s for questions it has not embedded before | **failed** |
| One question a call, 85 questions not looked at before | Words 48.9%, nearest piece first 64.0%: 21 places added, none lost, no folder lower, 6.6% more tokens | held |
| Later batches of one to four questions, 337 recorded calls | Places not yet on screen: 388 with words, 420 (+8%) nearest piece first, 45 added and 13 lost, 15.3% more tokens | **failed** |

The 85 questions are 89 without the four of the `poisoned` folder, which tests security and is not in the bench.

What follows from them:

- **A batch without `--mode` searches by words, in every folder.** With 25 questions there is room for about one excerpt each,
  and the piece nearest in meaning often takes the place of one that the words had right. The later batches have more room;
  that they gain so little is probably because agents ask them in the documents' own words by then.
- **`--mode hybrid` pays for one question at a time**, most of all when the question may use other words than the documents.
- `--mode auto`, which was not named beforehand, showed 59.4% in the first answers with no folder more than 4 points lower. That is
  still short of the rule.
- **The unread list differs from folder to folder.** With vectors and by words: Go 65 and 54%, PDF and Office 77 and 65%, tables of
  public records 85 and 52%, Node 100 and 93%, mixed notes 99 and 100%. The laws had only five such places.
- The statement about the same question named 75.6% of the places (62.7% by words), a statement about something else the
  other 7.2%. So a draft that leaves a topic out altogether may not lead to it.
- The list takes 0.7 s on the SQLAlchemy documents and 3 s on Kubernetes, by words 0.4 and 1.3 s.

### Agent runs of 25 December: not passed

Ten runs ([record](../benchmarks/claude/meaning-search-2026-12-25-linux/README.md)). One rule of four holds:

1. Needed SQLAlchemy places on screen: 86.5%, at least 90% wanted. **No.**
2. Wrong SQLAlchemy answers: 6 of 125, at most 5 allowed. **No.**
3. Kubernetes conditions: 25 of 30, at least 24 wanted. **Yes.**
4. Cost against today: 1.28 on Kubernetes and 0.96 on SQLAlchemy, at most 1.25 allowed. **No.** Every Kubernetes run stayed below the
   ordinary-file runs in tokens.

- **The SQLAlchemy runs say nothing about the features:** no agent used them there.
- **The list works as meant in a design review:** every agent ran it, opened 27 listed passages in all and cited 25. Three conditions
  were first shown that way. The gain over today is within the spread between runs, and tokens rise from 180,907 to 340,796.
- **The hook refuses the place where agents keep drafts.** Four of five wrote theirs to Claude Code's scratch folder. (Since 28 December the hook approves a draft there.)

Nothing was changed after the runs. **Still unknown:** whether search by meaning helps an agent with questions in its own words.

### Why details are missed (25 December, recorded runs, no new runs)

Everything here comes from recordings, by the [steps for a miss](../benchmarks/replay/README.md#when-agents-miss-something). It says what is worth trying, not
that answers get better.

**Two different faults.** The development branch's two known gaps are one of each:

| Gap | What happened | What can fix it |
| --- | --- | --- |
| Kubernetes, a missing zone | On screen in 10 of 15 Doktimoi runs and all 5 with ordinary files, stated in 3 and 2 | Not the search. [Agents answered from another section and did not connect the rule](../benchmarks/claude/meaning-search-2026-12-25-linux/debrief/README.md) |
| Go, no proxy left | Never on screen in 4 of 10 runs. All four had added the word "fallback"; without it two of the three tried again find the passage. The question as written finds it by meaning (`--mode hybrid`), not by words | The search, and the wording of the questions |

**Most misses are near what was shown.** Of the places never on screen in 40 recorded runs (30 of today's search, ten of this branch), 39 of 111 stood within 15 lines of a shown excerpt,
51 elsewhere in a shown file and 21 in a file never shown. With the coverage search it was 35 of 70 within 15 lines (24 of 42 on SQLAlchemy),
and a hint named 32 of its 81: the algorithm found the right section, cut it in the wrong place, and agents did not open the hint.

**More passages in the same answer** (`extra`): each batch also prints, for every question, the two best passages the run has not seen, chosen by words.

| Folder | Never seen | Shown then | Tokens a run now | Then, at most | Cheapest run with ordinary files |
| --- | ---: | ---: | ---: | ---: | ---: |
| sqlalchemy | 72 | 55 | 278,565 | 538,575 | not measured |
| go-docs | 36 | 23 | 173,977 | 265,594 | 751,335 |
| node-api | 32 | 22 | 95,476 | 143,947 | 285,451 |
| mixed-notes | 19 | 3 | 148,835 | 211,536 | 453,385 |
| kubernetes | 15 | 10 | 180,907 | 279,777 | 759,392 |

- With one passage instead of two it shows 23 of the 102 places outside SQLAlchemy, with two 58.
- Twelve more lines on both sides of every excerpt cost about as much and show less (36 of 72 on SQLAlchemy).
- **Here meaning may matter.** All 11 wrong SQLAlchemy answers of today's ten runs lacked a place on screen. Two more passages by words show all
  that was missing for 3 of them, by meaning for 7.
- It closes neither known gap: the Go passage is still not shown in the four runs, and the zone rule was on screen already.
- The upper limit counts added text again in every later call. Whether agents then need fewer calls, and answer better, needs agent runs.

**How to show what meaning search is worth.** The ten runs could not, because it was never used. So it has to work without the agent
choosing it, as such added passages, and be compared with the same number of passages chosen by words, on the tasks where today's search leaves most unseen.

### Two remedies tried on 25 December

**The instruction the agents proposed: not passed.** Ten recorded runs wrote their memo again, with and without it: the zone rule is stated in 3
of 10 with it and in 6 of 10 without. Three of the seven runs that had left it out stated it without any change, so that gap is largely chance
([rewrites](../benchmarks/claude/meaning-search-2026-12-25-linux/rewrite/README.md)).

### The coverage algorithm, second try (25 December, free, no new runs)

The [coverage search](search-experiments.md#coverage-search) found the right section and cut it in the wrong place: 35 of its 70 unseen places stood within 15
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
- Twice the room does not fit in one answer of a long batch: Claude Code shows about 30,000 bytes of a command, and a long batch
  already uses 28,000. It takes a second call, such as the same questions in two halves.
- Shares on screen did not predict accuracy when the algorithm first ran with agents, so none of this shows better answers yet.

**The same questions in two calls (25 December, free).** Every recorded batch of today's search, sent whole and in two halves; reads left out:

| Needed places shown, tokens of the searches | Whole | Two halves |
|---|---|---|
| go-docs | 80.0 %, 11,588 | 84.0 %, 17,833 |
| node-api | 84.0 %, 9,733 | 88.0 %, 13,696 |
| sqlalchemy | 53.6 %, 16,314 | 64.5 %, 27,351 |
| mixed-notes | 65.2 %, 11,517 | 74.1 %, 17,174 |
| fi-law | 51.5 %, 11,142 | 76.2 %, 17,211 |
| pdf-office | 71.8 %, 10,879 | 84.1 %, 15,352 |

All six gain, 67.7 to 78.5 % on average, for 1.4 to 1.7 times the tokens of the searches, without any change to the ranking. No rule was
written before this test, and agents fetch part of the rest themselves by following read hints. Whether answers improve needs agent runs.

**With agents: not passed** ([ten runs](../benchmarks/claude/two-batches-2026-12-25-linux/README.md)). The skill asked for at most 13 questions a call, all calls at once.
The first round showed more needed SQLAlchemy places (41.5% against 32.3%), but agents then searched less and had fewer on screen at the answer (81.8%
against 84.9%). Wrong answers: 8 of 125, today 5.5, within the spread. The skill keeps its wording.

## Not in this branch

A memory of earlier searches, an automatic checker, document templates, and any change to today's ranking.
