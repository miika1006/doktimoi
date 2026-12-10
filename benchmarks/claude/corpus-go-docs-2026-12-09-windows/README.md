# Held-out go-docs corpus, Windows

9 December 2026, Doktimoi 0.17.0 (`d638f53`), Claude Code 2.1.340, `claude-opus-5-5` at medium effort, Windows 11 Pro (10.0.26200), Node 26.13.0. Clean benchmark: project settings only, allow-listed tools, no MCP servers, no plugins; the Doktimoi arm gets the skill path in its prompt. Lexical retrieval. Three alternating pairs (`--arm both`) of ordinary file tools (Read/Grep/Glob) and Doktimoi, neither with a batching instruction. The [go-docs corpus](../../corpora/go-docs/README.md) is 131 Go documentation files (2.7 MB); the task is 24 questions, 19 with an answer and 5 whose answer is absent.

| Arm | Total tokens | Agent time | Cost (USD equivalent) | Model rounds | Index build |
| --- | ---: | ---: | ---: | ---: | ---: |
| Read/Grep/Glob control | 906,727 | 86.8 s | $0.722 | 14.3 | n/a |
| Doktimoi 0.17.0 | 433,681 (−52.2%) | 50.8 s (−41.5%) | $0.600 (−16.9%) | 6.7 | 2.8 s |

Per run: the control used 736,547, 608,752 and 1,374,881 tokens (cost $0.63, $0.65, $0.88) and Doktimoi 451,748, 388,144 and 461,151 (cost $0.61, $0.59, $0.60). The control's third run took 20 rounds. Indexing is not in agent time.

## Accuracy

`node benchmarks/corpora/check-answers.mjs benchmarks/corpora/go-docs <folder>` over the 57 positive answers per arm (19 questions, three runs), plus [hand-grades.json](hand-grades.json): every answer the checker could not decide (marked for review, uncited or key value missing) was graded blind to the arm by a Claude (Sonnet) session against the reference answer and expected sources, not by a person.

| Arm | Supported by the checker | Hand-graded correct | Hand-graded partial | Wrong | Negatives stated absent | Invalid citations |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Read/Grep/Glob control | 31 | 26 | 0 | 0 | 15/15 | 0 |
| Doktimoi 0.17.0 | 30 | 26 | 1 | 0 | 15/15 | 0 |

So 57 of 57 positives are supported or correct for the control and 56 of 57 for Doktimoi: Doktimoi was one item below the control. The item is go-18 in run 3: the answer gives `go mod init` but with the module path of another tutorial instead of the one in the getting-started page. With three runs per arm one item is within the spread between runs, but this is not "at least as accurate". Doktimoi's answers left five items uncited by the expected source (four hand-graded correct, one partial), against none for the control. No false absence in either arm.

## Audit and negatives

No failed audit and no tool outside the arm. Doktimoi run 1 had one denied `doktimoi.mjs search` command. In runs 1 and 3 a `read` of a range inside a chunk got "Unknown or obsolete chunk" with the valid references listed (a known gap, see [the fix list](../../../plans/todo-after-0.17.0-benchmarks.md)), and one search failed with "Option '--query' argument is ambiguous". Five Doktimoi searches in total came back empty.

## Not checked

Whether each claim is supported by the passage it cites, beyond the checker's expected-source match and the hand grades above. The hand grader is a model of the same family as the agent under test.

```sh
node benchmarks/agent-benchmark.mjs --agent claude --arm both --pairs 3 --corpus benchmarks/corpora/go-docs --task benchmarks/corpora/go-docs/task.md --output benchmarks/claude/corpus-go-docs-2026-12-09-windows
node benchmarks/corpora/check-answers.mjs benchmarks/corpora/go-docs benchmarks/claude/corpus-go-docs-2026-12-09-windows
```
