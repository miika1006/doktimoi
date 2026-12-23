# Coverage search against today's search, Claude Code on Linux

23 December 2026, for [the coverage-search plan](../../../docs/coverage-search-plan.md), which fixed the runs and the
rule before the first run. Claude Code 2.1.353, `claude-opus-5-5` at medium effort, in a Linux cloud container.

- **Today:** the development branch at `e3770d6`, about 2,000 lines of search code. Its runs are the
  [recorded ones](../simple-core-2026-12-23-linux/README.md) of 22 and 23 December.
- **Coverage:** `claude/coverage-search` at `c658937`, about 350 lines. SKILL.md is today's, so only the search differs.

**Result: the coverage search does not pass, and today's search stays.** It uses the same number of tokens, but its
answers are less accurate.

| Rule | Limit | Coverage | Today | Holds |
| --- | --- | ---: | ---: | --- |
| Wrong answers per five runs, of 370 | at most 3 more than today's | **15** | 5.5 | **no** |
| Kubernetes answers with the feature gate | at least 3 of 5 | 3 of 5 | 8 of 10 | yes, just |
| The other five Kubernetes conditions | at least 17 of 25 | 22 of 25 | 39 of 50 | yes |
| Tokens, mean of the four ratios to today's | at most 1.10 | 0.99 | 1 | yes |
| Runs below the ordinary-file run of their pair | all | 15 of 15 | – | yes |

## Accuracy

`check-answers.mjs` accepts an answer with the key value and a source. All 369 other answers of both versions were
judged against the documents, shuffled and without the version: `review/`. Correct answers:

| Task | Today | Coverage |
| --- | ---: | ---: |
| SQLAlchemy | 239/250 (95.6%) | 113/125 (90.4%) |
| node-api | 125/125 | 123/125 |
| pdf-office | 120/120 | 119/120 |

- **Close calls.** Twelve of the 26 wrong answers have the right conclusion but, for example, say that the documents do not
  state it: 4 of today's 11 and 8 of the 15. If they are accepted, the coverage search still has 3.5 more wrong answers
  per five runs, over the limit.
- **Chance.** With the versions dealt out at random among the runs, a difference this large comes up in 0.2% of the
  cases, or in 12% if the close calls are accepted.
- **Kubernetes lost a second condition**, which no rule covered. How the autoscaler counts pods without metrics is in 3 of
  5 answers, and in all 25 of ordinary files, today's and the simple search.

## Tokens

Mean provider tokens per run, cached input once, number of runs in parentheses (`node tokens.mjs`):

| Task | Files | Today | Coverage | Coverage / today | Against files |
| --- | ---: | ---: | ---: | ---: | ---: |
| SQLAlchemy | not run | 278,565 (10) | 259,247 (5) | 0.93 | – |
| node-api | 315,687 | 94,414 (25) | 133,007 (5) | 1.41 | −58% |
| Kubernetes | 909,180 | 180,907 (10) | 175,970 (5) | 0.97 | −81% |
| pdf-office | 1,299,648 | 211,286 (5) | 137,965 (5) | 0.65 | −89% |

The 95% interval of the mean ratio is 0.88 to 1.12. All audits passed.

## Why it lost details

`node evidence.mjs` compares what the agents saw.

- **Every wrong answer but one lacks a passage that its agent never saw**, with both versions.
- **More in the first answer did not mean more in the end.** The first answer showed more of the needed passages in
  SQLAlchemy (48% against 32%) and pdf-office (62% against 57%), as measured before the runs. Over the whole run the agents saw
  slightly less in SQLAlchemy (82% against 85%) and node-api (85% against 89%).
- **What is missing stands next to what was shown.** In 10 of the 14 cases the output showed text within 50 lines of the
  missed passage. A call with 25 questions leaves room for about one piece of 600 bytes per question, and the condition is
  often in the next piece:

  | Question | Coverage showed | The fact is on | Today's search showed |
  | --- | --- | --- | --- |
  | `sa-18` | `errors.rst:307-314` | 318, 329 | 310–318 and 323–331 |
  | `na-10` | two pieces of `errors.md` | `util.md:1509` | single lines of `util.md`, 1509–1512 among them |
  | `sa-02` | `dialects/index.rst:110-115` | 158 | 111–116, and 158 in 5 of 10 runs |
  | Pods without metrics, runs 1 and 5 | lines 160–165 and 188–202 | 183–186 | the hint `167-202` in 9 of 10 runs |

- **The hint does not make up for it.** In 9 of the 14 cases a `read` hint named the missed lines and the agent did not
  open them.

So the part of today's search that earns its lines seems to be the one that picks the matching lines out of a section and
joins them, not its ranking. That is read from these runs, not tested by taking the part out.

## Not checked

Whether each cited line supports its claim; ordinary files on SQLAlchemy; Windows and macOS. The judge built the coverage
search, so the hidden version is the only safeguard against leniency, see `review/notes.md`.

## Files

`<task>/` holds five runs each, `runs.json` says which folders were judged. Count the verdicts with
`node ../simple-core-2026-12-23-linux/blind-sheet.mjs count runs.json review/verdicts.json review/key.json`.
