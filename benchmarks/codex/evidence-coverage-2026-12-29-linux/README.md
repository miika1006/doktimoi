# Codex GPT-6.3 Astra on six synthetic folders, 29 December 2026

Thirty paired runs of Codex CLI 0.179.0 with GPT-6.3 Astra (medium reasoning) on Linux
under WSL, lexical retrieval, five pairs per task, with a debrief after every Doktimoi
run. Each pair answers the same task once with ordinary file tools (`baseline`) and once
with the Doktimoi skill (`doktimoi`). The series ran once and was not repeated.

| Task folder | Ordinary files | Doktimoi | Change | Pairs with fewer tokens |
|---|---:|---:|---:|---:|
| `field-manuals` | 381,904 | 293,629 | -23.1% | 5/5 |
| `hall-instructions` | 413,759 | 211,061 | -49.0% | 5/5 |
| `print-samples` | 435,236 | 240,243 | -44.8% | 5/5 |
| `programme-procedures` | 390,903 | 211,440 | -45.9% | 5/5 |
| `rotating-1` | 291,779 | 217,453 | -25.5% | 5/5 |
| `workshop-folio` | 435,517 | 236,300 | -45.7% | 5/5 |
| Total | 2,349,098 | 1,410,126 | -40.0% | 30/30 |

Tokens are total provider tokens summed over the five pairs, from each folder's
`summary.json`.

## Limits

- One model on one operating system, and all six folders are synthetic. Five of them were
  also used while the code changed.
- The public Go and Node.js tasks and Claude Code were not run with this code.
- This folder records tokens only. Accuracy was checked against the task keys when the
  runs were made, and that review is not part of this folder.

## What is and is not here

- The run files are the recorded ones with one change: the user name of the machine that
  ran them is replaced with `user` in every path. Nothing else was edited.
- The six document folders, their tasks and their answer keys are not in the repository.
  The answers and command outputs quote generated text from them.
- `summary.json` names the hashes of the runner, task, skill and implementation each
  series used. The runner hash predates the change that added `shadowing-plugins.mjs` to
  it, so these series cannot be resumed with the current runner.
