# Plan: what search by meaning can still add

Asked for by the owner on 1 January 2027: plan how to test Doktimoi's own hybrid mode, to see whether it can lower tokens or raise accuracy further. **Nothing here is started.** It waited for the
[comparison with GNO](../benchmarks/claude/gno-2027-01-01-linux/README.md), which uses the same processor and gives evidence of its own (step 1). Agent runs need the owner's word.

## In short

- **Vectors mixed into the ranking have been tried and failed.** Do not repeat that. They need another role.
- **Most promising: one question at a time, in the user's own words.** There the free test passed clearly, and no agent has tried it (track A).
- **Tokens: little to win in large tasks.** Everything a filter could drop is about 7% of a run. A saving of a fifth needs one round less (tracks A and B).
- **Accuracy: almost nothing left to show on today's tasks.** The [four folders](../benchmarks/claude/four-folders-2026-12-31-linux/README.md) had 0 wrong answers of 300, and the
  [comparison with QMD](../benchmarks/claude/qmd-2027-01-01-linux/README.md) 524 of 525 items right. Only new, harder questions can show a gain.
- It stays optional, with a local model that is downloaded only after consent, whatever comes out.

## What is known

Details: [search by meaning](search-experiments.md#search-by-meaning-and-the-unread-list), [added passages](search-experiments.md#leftovers-of-the-whole-session), [what not to try again](search-experiments.md#do-not-try-again).

| Where vectors were used | Against words only | |
| --- | --- | --- |
| First batch of about 25 questions, mixed in | 54–59% of the needed places, words 55%; two folders clearly lower | failed |
| Later batches of 1–4 questions | 8% more new places, 15% more tokens | failed |
| Added passages, half or all of the room by meaning | 31.5 and 24.0 of 49 places, words 32.5 | failed |
| Fallback when words find no full match (`auto` by default) | Same answers, tokens within the spread | no gain |
| **One question a call, 85 questions** | **64% of the needed places, words 49%; 21 gained, none lost, 7% more tokens** | **passed, no agent tried it** |
| **Questions in words the documents do not use** | **18.5%, words 6.2%** | **passed, no agent tried it** |
| Unread list for a draft | Names 83% of the unseen places, words 69% | passed, but an agent seldom runs it unasked |

Offered but not automatic, no agent ever used it on a question set. So every track below works by itself in a folder with vectors.

### Where the tokens go

35 recorded runs of 0.22.1, Claude Code, by [`token-shares.mjs`](../benchmarks/replay/token-shares.mjs). A text counts again in every later round.

| Task | Tokens a run | Rounds | Base, sent again each round | First batch | Later batches | Added passages | Reads | Model's own text | Added, cited |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Finnish statutes | 254,841 | 5.0 | 33% | 11% | 3% | 9% | 8% | 36% | 17 of 74 |
| Go | 164,010 | 4.2 | 42% | 15% | 3% | 14% | 2% | 23% | 27 of 96 |
| Kubernetes | 186,511 | 4.6 | 41% | 15% | 4% | 10% | 7% | 24% | 22 of 70 |
| Mixed notes | 166,257 | 3.8 | 39% | 12% | 3% | 12% | 3% | 32% | 18 of 97 |
| Node.js | 141,080 | 3.8 | 45% | 15% | 2% | 11% | 2% | 25% | 18 of 78 |
| Office working files | 158,354 | 4.0 | 42% | 15% | 0% | 7% | 8% | 29% | 16 of 42 |
| Finnish course | 168,084 | 4.0 | 41% | 13% | 1% | 10% | 5% | 31% | 26 of 82 |
| Finnish PDF | 248,007 | 5.0 | 34% | 11% | 3% | 7% | 7% | 37% | 27 of 55 |
| PDF and Office | 121,883 | 3.5 | 48% | 16% | 3% | 7% | 3% | 24% | 25 of 32 |
| Finnish Word | 391,565 | 6.5 | 29% | 11% | 2% | 7% | 15% | 36% | 17 of 62 |

- About three of ten added passages are cited. A perfect filter of the rest saves some 7% of a run, more of its list price, because the text is new.
- One round of four or five less saves about a fifth. Whether an agent stops earlier can be seen only in agent runs.
- **Runs of one version differ by 16% (standard deviation).** Five pairs on five tasks show a difference of 12% or more, ten pairs on eight tasks 7% (two-sided 5%, power 80%). So a filter alone can never be shown with agents. It has to prove
  itself in replays, where the same calls are compared and chance plays no part.

## Tracks

### A. One question a call searches by meaning as well

*Role:* in a folder with vectors a `batch` with a single question, or the first `search`, behaves like `--mode hybrid` by itself. Batches of two or more stay as they are.

*Why it may work now:* crowding was the reason for the failures, and with one question there is room for both. It is also how people ask: one thing, in their own words.

*Gain to expect:* accuracy on questions in other words, and fewer rounds where the first search by words misses.

### B. A second judge for the added passages

*Role:* words choose and order as today. A passage is left out only when **both** say no: a low chance by words, and a cosine near what the question has with the folder's average passage.

*Why it may work now:* every stop rule failed because a chance says how well a passage fits compared with others, not whether it fits at all. The distance from the folder's average is such a measure, and the two signals err on different passages.

*Gain to expect:* at most 7% of a run's tokens. It can find nothing new.

### C. Meaning only for the questions that words answer badly

*Role:* for a question whose best score by words is below the level of "nothing in the folder fits" (`NOTHING`, 0.4), its share of the added room is chosen by meaning.

*Why it may work now:* half and half showed 6 places more and 7 fewer. If the 6 belong to questions with a weak match and the 7 to those with a strong one, this keeps the first and avoids the second. That can be counted before anything is built.

### D. One combined score

*Role:* chance from `w · meaning + (1 − w) · words`, both scaled per question, instead of two lists that share the room. One weight, 0.2 or 0.3, never more than two values tried.

*Why it may work now:* a [study of fusion methods](https://arxiv.org/abs/2210.11934) found a weighted sum better than merging by rank, and only merging and sharing were tried here. Lowest expectation of the four, because the room is fixed.

### Models

Every track is tried with three models. Today's is from 2025 and small, so a failure may be the model's.

| Model | File | Note |
| --- | --- | --- |
| EmbeddingGemma 300M Q8 | 334 MB | today's default |
| [EmbeddingGemma 2](https://huggingface.co/ggml-org/embeddinggemma-2-GGUF) Q8, text part | 310 MB | same prompts, Apache 2.0. First check that `node-llama-cpp` 3.22.5 loads it |
| Qwen3-Embedding 0.6B Q8 | 639 MB | GNO's; `index.mjs` already knows its prompts; slower |

A reranker (Qwen3-Reranker 0.6B, also GNO's) is measured in step 3 as an upper limit only: about a second a passage on a processor is too slow to ship. If even the reranker cannot tell useful passages from useless ones, B is hopeless with vectors.

**Left out:** training a model of our own. It needs thousands of question and passage pairs from folders like the owner's, and only makes sense if a ready model already helps.

## Steps

Each step ends the track that fails it. Write numbers and commit before going on.

### 1. Evidence from GNO, free

GNO ranks by meaning and words, with a reranker. Four of its runs and three with evidence bundles are recorded (`pdf-office`, `mixed-notes`, `fi-law`, `course-fi`):

- Which needed places did a GNO run have on screen that no Doktimoi run on the same task had, and by which command? `replay.mjs misses --runs` on both.
- Count them. **Fewer than five distinct places on ten tasks:** meaning has little to add to large tasks; do A only, and B if tokens matter. **Five or more:** look at each, and start with the track that would have shown it.

### 2. Vectors, free

- Folders for choosing: `sqlalchemy`, `go-docs`, `node-api`. For confirming: `kubernetes`, `mixed-notes`, `rust-reference`, `fi-law`, `course-fi`, `word-fi`, `ely-pdf`, `business-office`. Nothing is chosen on the second group.
- Recordings: those of [how to test a change](search-experiments.md#how-to-test-a-change-of-the-algorithm), and the Doktimoi runs of the QMD and GNO comparisons for the other folders.
- Embed each folder once per model: `QMD_EMBED_MODEL=... doktimoi embed`, one `--work` folder for each model. On the owner's Windows computer with its Radeon graphics, where Kubernetes took at most 13 minutes, or overnight on a processor. Note time and size.
- Add to `leftovers-variants.mjs`: `--vectors FILE`, and the options `both` (B), `weak` (C) and `mix` (D). A passage (600 bytes) and a piece (600 characters) are cut differently: a passage takes the best cosine of the pieces it overlaps.

### 3. Headroom of each track, free

- **Models:** needed places for one question a call, `replay.mjs reworded`, all three. Go on with the best. A model that is not at least 3 points better than today's does not replace it.
- **B:** of the added passages in the recordings, how well do chance, cosine and reranker each tell the cited ones from the others (area under the curve)? Go on if words and cosine together beat words alone by 0.05.
- **C:** of the places that half and half gains and loses, how many belong to questions with a best score under 0.4? Go on if at least two thirds of the gains and at most one third of the losses do.

### 4. Rules for the replays, free

The bench shows now 41.4 of 54 distinct places on the seven recorded sets, and 35.0 of 46 in `pointed-to.mjs`. Measure both again first, because the code has changed since.

| Track | Must hold on the confirming folders, once |
| --- | --- |
| A | 40 new questions in other words than the documents (step 6): at least 8 points more needed places than words, at most 10% more tokens a call, no folder over 5 points lower |
| B | At least 30% fewer added tokens; at most 0.5 places fewer together and in any set; `pointed-to.mjs` at most 0.5 fewer; **and** at least 1.0 places more than a limit on the chance alone that drops as many tokens |
| C, D | At least 1.0 places more for the same tokens, no set over 0.5 fewer, `pointed-to.mjs` at most 0.5 fewer |

- One choice of values per track, made on the first group. If the confirmation fails, the track ends. No second try with other values.
- Questions that the folder does not answer are in every set. For them added tokens may only fall.
- B and C may pass together. Then the two together are confirmed once more as one version.

### 5. Build what passed

- Only for folders with vectors. Without them every output stays the same, byte for byte (`replay.mjs first` and `leftovers.mjs`, all recorded calls).
- `.doktimoi/` keeps places and chances of earlier questions, never their text. A question's vector can be turned back into much of its meaning, so it is not stored either. Store the cosine beside the chance.
- Time: a later call at most 0.5 s longer with the server warm, and 1.5 s in all in a folder of a million tokens. A model that loads, fails or is missing costs the vectors, never the answer, and never starts a download.
- Changed files: pieces without a vector count as unknown, and B then keeps the passage.
- Tests: small made-up folders in English and Finnish with the stand-in model, on Linux, Windows and macOS. If pieces are cut differently, bump `converterVersion`.

### 6. Agent runs, after the owner's word

**First A, in the setting it is for.** One question a session, 40 questions, two sessions of each with and without vectors: 160 short sessions, about 40,000 tokens each, together as much as some 40 runs of a large task.

- Two folders that had no part in this: one Finnish, one English. 20 questions each, four of them without an answer in the folder. One agent draws random sections and writes the facts. A second agent sees only those facts and asks for them as a user who has not read
  the documents would. Shared words are counted; a question that shares more than a fifth is written again. All before any search.
- Ten sessions on other questions come first, to check the setup. They do not count.
- Ordinary file tools get one session of each question too, because a single question is where Doktimoi's list price is not lower than theirs.

| Rule | Limit |
| --- | --- |
| Wrong or incomplete answers, read blind | Not more with vectors than without |
| Needed places on screen at the answer | More with vectors; the 95% interval over the questions stays above 0 |
| Tokens a session | Mean at most 5% higher. A saving is claimed only if its interval stays below 0 |
| Tokens against ordinary files | Lower, as `AGENTS.md` asks |

**Then B or C, if built, on large tasks:** five pairs on five tasks. Here they only have to show that nothing breaks: no more wrong answers, no more needed places unseen, and tokens within the spread. Their gain was measured in step 4, and the record says so.

### 7. Decide

| Outcome | What follows |
| --- | --- |
| A passes | Automatic for single questions in folders with vectors. The README says what it gives and what it costs: the package, 300 MB, time to embed. Setup still asks first |
| A finds more places but answers are not better | Stays an option. Say so in the README |
| B passes | On in folders with vectors. No claim of a saving beyond the replays |
| A better model only | Change the default for new folders. Old ones embed again only after the user agrees, because it takes long |
| Nothing passes | The mode stays as it is. Results go to `search-experiments.md`, and this file is deleted |

Afterwards part E of the [renewal plan](benchmark-renewal-plan.md#e-search-by-meaning) is made with the version that came out of this, or dropped if nothing did.

## Risks

- **Too many tries.** Four tracks and three models invite chance. Hence one model, one choice of values, one confirmation.
- **Finnish.** No published figure compares these models on Finnish search. The folders decide.
- **Setup cost.** Hours of embedding on a processor and a large package may be too much for a gain on some questions. Report both beside the gain.
- **The questions' author knows the tool.** The second agent in step 6 is there for that. It does not see Doktimoi's name or this plan.
