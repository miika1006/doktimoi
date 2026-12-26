# Plan: test the instruction on how agents word their searches

Written on 26 December 2026. Read [`handoff.md`](handoff.md) first for the goal and the owner's decisions.

**The agent runs of this plan need the owner's consent, and they should wait until the weekly usage limit resets on 31 December 2026, 03:00 UTC.** Everything before them is free.

**State: skeleton. The sections marked "open" are being filled in.**

## The question

Agents are told to build each `--ask` from "2–4 distinctive words" of the question. Of 27 needed passages that are still never shown, 8 rank in the first ten for the question as the user wrote it
and much lower for the agent's words ([trace](stop-rule-plan.md#why-needed-places-rank-low)). Does another instruction make answers more complete?

## Two places hold the instruction, and the first batch follows the hook

- `firstSearch` in [`pretooluse.mjs`](../plugin/hooks/pretooluse.mjs) gives it at the start of the session, with an example: "What happens in the depot guide when the first courier has no van for a parcel?" becomes "depot guide courier no van parcel".
- [`SKILL.md`](../plugin/skills/doktimoi/SKILL.md) gives it once the skill is loaded. Agents are told to send the first batch in the same turn, so **they have not read `SKILL.md` when they word their first questions.**

A change of `SKILL.md` alone would therefore reach only the later calls. Both texts must change together, and `tests/hook.test.mjs` checks the words of the first.

## What was tried before

| Test | Result | What it means here |
| --- | --- | --- |
| Words of the question instead of remembered codes and synonyms (`9663efc`), then the guide's name first (`9b69c03`), 22 December | go-docs: `go-18` right in 2 of 5 runs, then in 10 of 10 | An instruction does change what agents ask. Keep both parts |
| [At most 13 questions a call](../benchmarks/claude/two-batches-2026-12-25-linux/README.md) | 8 wrong of 125, before 5.5. More was shown first, then agents stopped sooner | A better first answer is no result. Count at the end of the run |
| [Look up what the answer would call inferred](../benchmarks/claude/continued-2026-12-25-linux/README.md) | 7 of 22 failures healed with it, 8 without | Do not add a further step to the work; change only the words |
| The user's prompt as extra questions for the added passages, by the tool itself | 35.5 to 33.9 of 47 places, now 35.7 | Extra questions share a fixed room |

New here: the agent's own questions keep more of the user's words. That changes the first answer, the later ones and the added passages together, and adds no question.

## How agents word their questions now

Counted in 114 recorded runs of ten folders: every `--ask` was matched by script to the user's question it shares its rarest words with (132 of 4,060 matched none). "Content words" are those outside a list of filler words;
two forms of a word count as the same when their first five letters agree, so a Finnish form with another stem counts as changed.

| Folder | First-batch asks | Words: ask, user's question | Content words kept | Asks with a word the question does not have | Names kept |
| --- | ---: | --- | ---: | ---: | ---: |
| `go-docs` | 359 | 5.1, 13.2 | 63% | 48% | 69% |
| `node-api` | 248 | 4.4, 14.3 | 36% | 80% | 53% |
| `sqlalchemy` | 840 | 5.3, 21.5 | 43% | 65% | 62% |
| `rust-reference` | 250 | 5.6, 21.5 | 46% | 86% | 79% |
| `mixed-notes` | 240 | 5.0, 10.8 | 67% | 24% | 57% |
| `fi-law` | 156 | 4.2, 8.5 | 42% | 85% | 13% |
| `course-fi` | 142 | 4.8, 13.7 | 35% | 89% | 34% |
| `ely-pdf` | 148 | 4.5, 10.2 | 59% | 42% | 23% |
| `word-fi` | 156 | 4.2, 11.3 | 51% | 57% | 63% |
| `business-office` | 150 | 6.4, 18.5 | 62% | 56% | 65% |
| **All, first batch** | 2,689 | 5.0, 16.2 | 49% | 62% | 58% |
| All, later calls | 1,239 | 5.2, 15.8 | 35% | 88% | 37% |

- **Agents follow the number and ignore the ban.** They write about five words, and drop half of what the user said. In 62% of the first asks they add a word that the question does not hold, although both texts say "add no codes,
  names or synonyms you remember": `refetchOnWindowFocus` for a question about a query that runs again when the window gets the focus, `GOMEMLIMIT`, `exact false`.
- In later calls they keep less of the question and add more, because by then they repeat words they have read.

## Free test of wordings

### One question at a time

Every recorded first ask of the ten folders was searched alone with today's code, and beside it five other wordings of the same question. 195 answerable questions that were asked about; each weighs the same, its places and its recorded asks are averaged.
"Small room" is `--budget 400`, about the share of one question in a first batch of 20 to 25. "Own room" is the default of a single question, 1,600 tokens. The last two columns are the rank of the needed passage among the added passages.

| Wording | Small room | Own room | In the first 3 | In the first 10 |
| --- | ---: | ---: | ---: | ---: |
| **The agent's words, as recorded** | **54.3%** | 80.0% | 71.4% | 84.9% |
| The user's sentence as it stands | 36.4% | 67.0% | 64.0% | 82.0% |
| The user's sentence without filler words | 38.1% | 77.1% | 64.5% | 83.1% |
| The user's sentence and the words the agent had added | 38.7% | 67.4% | 71.1% | 87.1% |
| The agent's words without those it had added | 46.1% | 70.7% | 58.5% | 73.9% |
| **The agent's words, then the content words it had dropped** | 48.9% | **84.9%** | 72.0% | **89.1%** |

Differences from the agent's words in points, with the 95% interval over the questions:

| Wording | Small room | Own room | In the first 10 |
| --- | --- | --- | --- |
| User's sentence | -17.9 (-23.3 to -10.7) | -13.0 (-19.4 to -7.8) | -3.0 (-7.8 to 2.1) |
| Without the added words | -8.2 (-12.7 to -4.4) | -9.3 (-14.6 to -5.3) | -11.0 (-15.2 to -7.3) |
| With the dropped words | **-5.4** (-9.2 to -1.0) | **+4.8** (2.2 to 8.1) | **+4.2** (2.0 to 6.8) |

- **The user's sentence is clearly worse than the agent's words,** in English and in Finnish. An instruction to copy the question would do harm.
- **Why the trace suggested the opposite:** it looked only at places that agents had missed, so the agent's words had failed there by selection. Over all 336 places the user's sentence ranks the passage much better in 12 (in the first ten against below the tenth, and
  at least twice as high), and the agent's words in 31.
- **The words that agents add help,** although the instruction forbids them. Without them the needed passage is in the first ten 11 points less often. The ban was written after go-docs runs in which remembered terms led to a neighbour; on the whole the agents add good ones.
  Do not make the ban stricter.
- **The dropped words help when the question has room, and hurt in a crowded first batch.** The gain is also there in the six folders that had no part in the idea (`node-api`, `mixed-notes`, `fi-law`, `ely-pdf`, `word-fi`, `business-office`): +4.8 points with
  own room, +4.2 in the first ten.

**Between agents, for the same question.** This compares only asks for one and the same question, so harder questions cannot mislead. Asks longer than the question's mean put the needed passage in the first ten 6.0 points more often than the shorter ones (95% interval 2.5
to 10.2; 132 questions; better in 24, worse in 7), and those that keep more of the question 5.8 points (2.9 to 9.5). In the small room neither makes a difference (-0.2 and +2.4). So agents that kept a little more of the question did no harm and
ranked the passage better.

### Whole sessions

Being measured.

## Candidate texts

Open.

## The agent comparison

### What a number of runs can show

Simulated from the seven folders recorded with the added passages (140 answerable questions, 34 runs). A needed place stayed unseen for only 20 of the 140 questions, so a set of 25 questions holds about three that can improve at all. The figures are
the chance that the new text comes out better, by the sign-flip test over questions of `judge.mjs` (p at most 0.05) and by the plain count.

| Answerable questions, runs an arm | It heals half of the gaps: fewer unseen places, p ≤ 0.05 | It heals 70% | It changes nothing: fewer unseen places by chance |
| --- | --- | --- | ---: |
| 20 (one folder), 5 | 78%, **3%** | 88%, **6%** | 43% |
| 20 (one folder), 10 | 81%, **4%** | 90%, **6%** | 43% |
| 40 (two folders), 5 | 90%, 16% | 98%, 33% | 47% |
| 80 (four folders), 3 | 98%, 49% | 99%, 71% | 49% |
| 160 (eight folders), 3 | 100%, 81% | 100%, 97% | 51% |

**One new folder with 25 questions cannot answer the question, however often it is run.** More questions help, more runs of the same questions hardly do.
