# Going on in another session

What a new session needs besides `AGENTS.md`, as of 25 December 2026. Remove this file when the comparison below is recorded and the branches are merged.

## Goal

Doktimoi stands between an AI agent and a folder of documents: the agent finds the relevant details at least as well as with its own file tools, with fewer tokens. The owner's folders hold
hundreds of long Markdown files, PDFs, Excel and Word files, and the answers are used to plan important things. A lost detail is worse than a used token.

## The owner's decisions

- **The algorithm** (added passages that the session was not shown, `leftovers.mjs`) stays in development until it is the best choice. A failed comparison is no reason to stop it.
- **Accuracy decides.** Tokens may rise for a good reason, must stay below ordinary file tools, and the rise is explained (`AGENTS.md`).
- **Few general mechanisms.** No hand-set rules one after another, and nothing tuned on the documents or runs that judge it. An idea is tested with numbers before it is dropped.
- **No feature is removed,** and `main` is not changed. No pull request, merge or release without asking.
- Agent runs use up the owner's subscription: ask first, with the number of runs and the list price. The 28 runs below are approved, nothing else.
- Everything must work on Linux, Windows and macOS. Work, code and commits are in English; messages to the owner are in Finnish, short and in plain words.

## Where things are

| Subject | File |
|---|---|
| Branches, open decisions, open improvements | [`todo.md`](todo.md) |
| Every search experiment with its numbers | [`search-experiments.md`](search-experiments.md) |
| Free tests on recorded runs, debriefs, continued runs | [`benchmarks/replay/README.md`](../benchmarks/replay/README.md) |
| Text recognition: design and measurements | [`better-ocr-plan.md`](better-ocr-plan.md) |
| Semantic search: design and measurements | [`meaning-search-plan.md`](meaning-search-plan.md) |

## Next: the comparison on four unused folders

[`benchmarks/claude/four-folders-2026-12-31-linux`](../benchmarks/claude/four-folders-2026-12-31-linux/README.md) holds the rules, the scripts and every finished run.

1. **Count the runs:** folders with an `evidence.json`; 28 are needed. The weekly usage limit resets on 31 December 2026, 03:00 UTC.
2. **Make the rest:** `run.mjs prepare WORK`, then `run.mjs run WORK`. A new `WORK` needs about 25 minutes for the pictures in the PDFs, and both versions read them. To read them once, copy
   the `.doktimoi` folder of the first version's `ely-pdf` index into the other's before its build. The session that started the runs has a reminder to go on on 31 December,
   05:15 Finnish time: make sure that only one place makes runs.
3. **Save:** `judge.mjs evidence`, then commit the run folders. Never the recordings (`*.events.jsonl`, ignored by git): this repository is public.
4. **Read blind:** `judge.mjs sheet`, then every answer in `review/sheet-*.md`. Do not open `review/key.json` or look at a run folder before the verdicts are written and committed. An
   answer is `wrong` when it states something false, leaves out a condition or a part that the question asks for, calls something missing that the documents hold, or invents an answer to a question
   they do not answer. Another wording, or more than the reference says, is not wrong. Note borderline cases with a reason in `review/reasons.json`.
5. **Decide:** `judge.mjs result` applies the rules written beforehand. Add the result to that README, `search-experiments.md` and `benchmarks/README.md`, also if it is negative.
6. **Then** study what the wrong answers never saw, and test changes on other material first. After this comparison the four folders no longer count as unused.
