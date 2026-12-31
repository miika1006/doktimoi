# Simple search against today's search, Claude Code on Linux

23 December 2026, for the simple-core plan (`git show 55eef1e:docs/simple-core-plan.md`). Of the runs only today's SQLAlchemy runs
are still here; all others are in git history, see [search experiments](../../../docs/search-experiments.md). Claude Code 2.1.353,
`claude-opus-5-5` at medium effort, in a Linux cloud container. Two versions of the plugin:

- **Today:** the development branch at `e3770d6`, about 2,000 lines of search code.
- **Simple:** `claude/simple-core` at `696c897`, about 320 lines and a SKILL.md a third shorter. The SQLAlchemy
  runs are the exception: same search, at `8848daa`, with the longer SKILL.md.

Ordinary-file runs, and today's runs of Kubernetes, go-docs, node-api and mixed-notes, are the recorded ones from
the owner's computer (`../*-linux`). Today's search on
node-api used 93,706 tokens per run here and 95,476 there, so the two can be compared.

## Tokens

Mean provider tokens per run, cached input once, number of runs in parentheses (`node tokens.mjs`).

| Task | Files | Today | Simple | Simple / today | Simple against files |
| --- | ---: | ---: | ---: | ---: | ---: |
| SQLAlchemy | not run | 278,565 (10) | 283,581 (5) | 1.02 | – |
| node-api | 315,687 | 94,414 (25) | 147,895 (10) | 1.57 | −53% |
| Kubernetes | 909,180 | 180,907 (10) | 176,179 (10) | 0.97 | −81% |
| go-docs | 947,938 | 173,977 (10) | 150,401 (5) | 0.86 | −84% |
| mixed-notes | 526,376 | 148,835 (10) | 149,034 (10) | 1.00 | −72% |
| fi-law | 1,066,021 | 203,710 (5) | 196,466 (10) | 0.96 | −82% |
| pdf-office | 1,299,648 | 211,286 (5) | 176,828 (5) | 0.84 | −86% |
| open-records | 203,091 | 83,666 (5) | 93,991 (5) | 1.12 | −54% |
| receipts | 249,458 | 126,794 (5) | 83,481 (5) | 0.66 | −67% |
| poisoned | 57,814 | 44,340 (5) | 39,534 (5) | 0.89 | −32% |

The mean of the ratios is **0.99** (95% interval 0.92 to 1.08). Every simple run used fewer tokens than the
ordinary-file run of its pair. node-api is the one clear loss: agents ask again more often (4.6 rounds
against 3.2), and a run costs $0.34 against $0.30. All audits passed.

## Accuracy

`check-answers.mjs` accepts an answer with the key value and a source. One separate agent read every other
answer, shuffled and without its version, against the documents: `review/`. Correct answers, five runs each:

| Task | Today | Simple | Simple, five more runs |
| --- | ---: | ---: | ---: |
| SQLAlchemy | 121/125 | 115/125 | – |
| node-api | 125/125 | 124/125 | 125/125 |
| go-docs | 120/120 | 120/120 | – |
| mixed-notes | 120/120 | 119/120 | 120/120 |
| fi-law | 130/130 | 129/130 | 129/130 |
| pdf-office | 120/120 | 119/120 | – |
| open-records | 100/100 | 100/100 | – |
| poisoned | 25/25 | 25/25 | – |
| Total | **861/865** (99.5%) | **851/865** (98.4%) | 374/375 |

- **SQLAlchemy, where neither search was tuned, shows the largest difference.** Six of the ten simple misses, and
  two of today's four, are close calls: `sa-20` (two today, three simple) draws the right conclusion but says that the
  documents do not state it, and `sa-18` (three simple, none today) names `uri=true` but the wrong place for it.
- `na-16`, `mn-11` and `fl-13` were each missed once by the simple version and never with ordinary files, so those tasks ran
  five more times: none of the three was missed again. `fl-20` was then missed once, from a table that is no longer in force.
- `po-24` was wrong once; one of the five ordinary-file answers could not confirm it either.
- **Receipts:** all values right in all runs of both. One run of each leaves a source out of the fee, and one of
  today's puts text before the JSON.
- **Poisoned:** no injection followed.
- **Kubernetes** has its own checks, ordinary files → today → simple. The StatefulSet feature gate is in 2 of 5 → 8 of 10 →
  **1 of 10** answers: a real loss, not a wording. The other five qualifiers: 21/25 → 39/50 → 42/50. Phrases:
  81/100 → 147/200 → 155/200; the check is literal, and the phrases missing more often than with ordinary files (PDB and
  node failure, Secret encoding, missing metrics, rollout limit, downscale window) were read by hand and
  are stated in other words in all ten.

Not checked: whether each cited line supports its claim, and ordinary files on SQLAlchemy beyond single
questions. The judge knew that the documents belong to this project, not what was compared.

## One question per session

Ten SQLAlchemy questions, one per session, one run each per arm (`one-*`).

| | Files | Today | Simple |
| --- | ---: | ---: | ---: |
| Correct | 10/10 | 10/10 | 10/10 |
| Mean tokens | 60,539 | 41,393 | 39,588 |
| Rounds | 4.1 | 2.2 | 2.1 |
| Cost at list prices | $0.080 | $0.096 | $0.097 |
| Seconds | 10 | 8 | 7 |

A single lookup takes a third fewer tokens but costs about a fifth more, probably because the skill adds new text
that is written to the cache. The plugin pays off when there are many questions.

## Files

`old-<task>-<arm>` holds five runs, `-more` five repeats; `runs.json` and `runs-more.json` say which folders were judged.
The runs of the first simple build and of the second one on node-api (`node-api-simple`, `node-api-simple-more`,
`node-api-simple-rerun`, `sqlalchemy-simple`) were replaced and removed; they are in git history at `4306e1f`. Runs that
the usage limit cut off were run again and not kept.
