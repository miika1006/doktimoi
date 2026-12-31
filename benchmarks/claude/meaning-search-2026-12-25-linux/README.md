# Meaning search and the unread list with agents (0.21.0 development branch)

Ten runs of the plugin at `862c6b6` in folders with vectors (EmbeddingGemma 300M, `--retrieval auto`), 25 December 2026: five on the
25 SQLAlchemy questions, five on the Kubernetes review. Claude Code 2.1.353, `claude-opus-5-5` at medium effort, Linux with four
processor cores and no GPU. The rules and the setup were written first, after [free tests](../../../docs/search-experiments.md#search-by-meaning-and-the-unread-list).
"Today" is the search at `e3770d6`, ten runs of each task with the same agent, recorded in
[`simple-core-2026-12-23-linux`](../simple-core-2026-12-23-linux/README.md) (SQLAlchemy) and in `kube-2026-12-22-linux` (in git history at `2221422f`).

**The features do not pass: one rule of four holds.**

| Rule | Limit | Result | Today | Holds |
| --- | ---: | ---: | ---: | --- |
| Needed SQLAlchemy places on screen | at least 90% | 86.5% | 85% | no |
| Wrong SQLAlchemy answers of 125 | at most 5 | 6 | 5.5 | no |
| Kubernetes conditions of 30 | at least 24 | 25 | 23.5 | yes |
| Cost of a run against today | at most 1.25 | Kubernetes 1.28, SQLAlchemy 0.96 | 1 | no |

Every Kubernetes run used fewer tokens than every ordinary-file run (at most 410,782 against at least 759,392).

## SQLAlchemy: the features were never used

No agent ran `unread` or searched by meaning. The session note asks for the list before "a plan, design or decision", and 25 questions
are none of these. A batch searches by words unless told otherwise. So these five runs show today's search once more, and the
differences are spread between runs. **Whether either feature helps with questions is still not measured.**

## Kubernetes: the list was used in every run and was relevant, but it is dear

| | Files | Today | With the list |
| --- | ---: | ---: | ---: |
| Tokens | 909,180 | 180,907 | 340,796 |
| Cost at list prices | $0.80 | $0.46 | $0.59 |
| Model rounds | 25.6 | 5.2 | 8.4 |
| Time | 123 s | 69 s | 98 s |

- **Relevance.** The agents opened 27 listed passages, almost all of it text they had not been shown, and the memos cite 25 of them
  (`node measure.mjs`).
- **Conditions.** Three of the 25 conditions were first shown by a passage from the list: the StatefulSet feature gate in run 1, and the
  start of the grace-period countdown in runs 1 and 4. None of today's ten runs has the second one. Without the list an agent might have
  found them in another way, and 25 against 23.5 is within the spread between runs.
- **Still missed.** The feature gate is missing in run 4: 4 of 5 memos have it (today 8 of 10, files 2 of 5). What happens to the skew
  when a zone is missing is in 2 of 5 (today 1 of 10, files 2 of 5).
- **The screen** (`qualifier-check.mjs`) counts run 2 as silent on not-ready pods. It says "Not-ready Pods count as 0% when scaling up".

**Most agents could not hand over their draft.** Claude Code tells an agent to keep temporary files in its own scratch folder. Four of
five wrote the draft there, the runner refused the write, and the approval hook refuses a draft outside the working folder and the
indexed folder. They then put 4 to 7 short statements into `--ask` and got 12 to 21 passages. Run 2 wrote its memo beside the documents and
got 56, at the highest cost of the five ($0.79), because it wrote the memo out twice before the answer. In a user's session the write
would succeed and the hook would then leave the command to the user's approval.

## Accuracy

`check-answers.mjs` accepts an answer with the key value and a source. The other 163 answers, of these runs and of five of today's, were
judged shuffled and without the version: [`review/`](review/notes.md). Correct: 119 of 125, today 121 of 125 in the same five runs and 239
of 250 in all ten. Not checked: whether every claim in the memos is supported by the passage it cites.

All ten audits passed.
