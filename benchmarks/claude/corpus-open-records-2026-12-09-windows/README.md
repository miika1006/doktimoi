# Held-out open-records corpus, Windows: partial, not a valid comparison

9 December 2026, Doktimoi 0.17.0 (`d638f53`), Claude Code 2.1.340, `claude-opus-5-5` at medium effort, Windows 11 Pro (10.0.26200), Node 26.13.0, lexical retrieval, `--arm both --pairs 3` of ordinary file tools (Read/Grep/Glob) and Doktimoi. The [open-records corpus](../../corpora/open-records/README.md) is 6 tabular files (1.2 MB: World Bank population and GDP, S&P 500 constituents, an Excel workbook); the task is 20 questions, 16 with an answer (several need arithmetic across two tables) and 4 whose answer is absent.

**The runner's audit stopped the step after one control run and two Doktimoi runs, so this folder has no three-run means and no valid comparison.** In both Doktimoi runs the agent computed a ratio (GDP per person) with `node -e`, which the arm's tool isolation does not allow, so the audit marks both runs failed (`summary.json` keeps them with their violations). Whether the Doktimoi arm should be allowed a calculator command is open (see [the fix list](../../../plans/todo-after-0.17.0-benchmarks.md)); nothing below is a result for the README.

| Run | Total tokens | Agent time | Cost (USD equivalent) | Model rounds | Audit |
| --- | ---: | ---: | ---: | ---: | --- |
| Control, run 1 | 990,520 | 89.7 s | $0.598 | 20 | passed; 8 denied and 6 failed commands |
| Doktimoi, run 1 | 434,755 | 55.2 s | $0.541 | 8 | failed: `node -e` arithmetic |
| Doktimoi, run 2 | 418,871 | 42.8 s | $0.440 | 8 | failed: `node -e` arithmetic |

## Accuracy, as far as it goes

`node benchmarks/corpora/check-answers.mjs benchmarks/corpora/open-records <folder>` over the 16 positive questions per answer, plus [hand-grades.json](hand-grades.json) (blind to the arm, graded by a Claude (Sonnet) session, not a person), for the three answers that exist.

| Answer | Supported by the checker | Key value missing, hand-graded correct | False absence | Negatives stated absent |
| --- | ---: | ---: | ---: | ---: |
| Control, run 1 | 9/16 | 4 | 3 | 4/4 |
| Doktimoi, run 1 | 14/16 | 2 | 0 | 4/4 |
| Doktimoi, run 2 | 13/16 | 3 | 0 | 4/4 |

The control stated three answers absent (or-11, or-12, or-13) although they are in the files: three false absences, which count as wrong. The Doktimoi answers have none. Counting the hand-graded key-value items as correct, Doktimoi answered 16 of 16 in both runs and the control 13 of 16. The three control false absences were not hand-graded because the checker already counts them as wrong. One control run and two Doktimoi runs cannot show a difference in rates; it shows what the three answers contain.

## Not checked

Everything beyond the checker and the hand grades above. No repeat runs, no means.

```sh
node benchmarks/agent-benchmark.mjs --agent claude --arm both --pairs 3 --corpus benchmarks/corpora/open-records --task benchmarks/corpora/open-records/task.md --output benchmarks/claude/corpus-open-records-2026-12-09-windows
node benchmarks/corpora/check-answers.mjs benchmarks/corpora/open-records benchmarks/claude/corpus-open-records-2026-12-09-windows
```
