# Plugin arm on mixed-notes, Windows

9 December 2026, Doktimoi 0.17.0 (`d638f53`) run as a real plugin (`--arm plugin`: hooks, the Skill tool and `bin/doktimoi` live), Claude Code 2.1.340, `claude-opus-5-5` at medium effort, Windows 11 Pro (10.0.26200), Node 26.13.0. Lexical retrieval, a prebuilt index. The prompt says that a lexical index is built but does not name Doktimoi or its skill, so the session context has to lead the agent to the skill, as it would for a user. Three runs on the [mixed-notes corpus](../../corpora/mixed-notes/README.md) (24 questions, 20 with an answer, 4 absent). The control is the same-day Read/Grep/Glob arm in [corpus-mixed-notes-2026-12-09-windows](../corpus-mixed-notes-2026-12-09-windows/README.md), run earlier the same day on the same machine and setup.

| Arm | Total tokens | Agent time | Cost (USD equivalent) | Model rounds | Index build |
| --- | ---: | ---: | ---: | ---: | ---: |
| Read/Grep/Glob control | 664,546 | 66.3 s | $0.675 | 10.3 | n/a |
| Plugin, prompt without Doktimoi | 332,560 (−50.0%) | 54.2 s (−18.3%) | $0.644 (−4.6%) | 5.3 | 1.5 s |
| [Doktimoi arm, prompt names the skill](../corpus-mixed-notes-2026-12-09-windows/README.md) | 308,914 | 49.4 s | $0.550 | 5.0 | 1.4 s |

Per run: 309,677, 390,227 and 297,776 tokens at $0.79, $0.61 and $0.53. The cost saving is small and uncertain: run 1 cost more than any control run ($0.789 against $0.625–0.734).

## Did the plugin work

Audit: no failed audit, no denied or failed command, no empty search. **In 3 of 3 runs the agent loaded the skill and ran Doktimoi** (7, 9 and 7 Doktimoi commands, one Skill load each), although the prompt does not name it. **The bare `doktimoi` launcher from `bin/` was never used** (0 launcher commands in every run): the agents ran Doktimoi through `node` and the script path instead. That was a Windows issue of 0.17.0 (0.17.1 names the Bash tool in the session text, checked by `plugin-smoke.mjs` but not rerun here), and it means the launcher and its hook approval were not what delivered the result here.

## Accuracy

`node benchmarks/corpora/check-answers.mjs benchmarks/corpora/mixed-notes <folder>` over the 60 positive answers (20 questions, three runs): 53 supported, 6 marked for review (mn-19 and mn-24 in every run; the same two items were hand-graded correct in the control and Doktimoi arms) and 1 key value missing (run 2); the four absent facts are stated absent in all three runs, 12 of 12. No invalid citation. The review items and the missing value in this folder were **not hand-graded**, so the screen total is 53/60 against 52/60 for the control and 53/60 for the Doktimoi arm, which the hand check brought to 60/60 in both.

## Not checked

Whether each claim is supported by the passage it cites; the six review items and one value-missing item of this folder; other tasks and corpora, and the other three 0.17.0 tasks with the plugin arm, which are running separately. The `claude plugin eval` suite was not measured: Claude Code 2.1.340 refuses a Bash tool without a sandbox backend, which Windows does not have, so it has to run on macOS or Linux.

```sh
node benchmarks/agent-benchmark.mjs --agent claude --arm plugin --pairs 3 --corpus benchmarks/corpora/mixed-notes --task benchmarks/corpora/mixed-notes/task.md --output benchmarks/claude/plugin-mixed-notes-2026-12-09-windows
node benchmarks/corpora/check-answers.mjs benchmarks/corpora/mixed-notes benchmarks/claude/plugin-mixed-notes-2026-12-09-windows
```
