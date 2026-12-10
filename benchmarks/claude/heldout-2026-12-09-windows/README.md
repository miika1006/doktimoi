# Held-out review, Windows

9 December 2026, Doktimoi 0.17.0 (`d638f53`), Claude Code 2.1.340, `claude-opus-5-5` at medium effort, Windows 11 Pro (10.0.26200), Node 26.13.0. Clean benchmark: project settings only, allow-listed tools, no MCP servers, no plugins; the Doktimoi arm gets the skill path in its prompt. Lexical retrieval. Three alternating pairs (`--arm both`) of ordinary file tools (Read/Grep/Glob) and Doktimoi, neither with a batching instruction. [heldout-task.md](../../heldout-task.md) is a ten-question batch-platform review on the pinned 409-file Kubernetes corpus, written after the workflow changes so none was tuned on it.

| Arm | Total tokens | Agent time | Cost (USD equivalent) | Model rounds | Index build |
| --- | ---: | ---: | ---: | ---: | ---: |
| Read/Grep/Glob control | 651,935 | 86.5 s | $0.71 | 10.7 | — |
| Doktimoi 0.17.0 | 431,301 (−33.8%) | 78.2 s (−9.6%) | $0.71 (−0.4%) | 6.3 | 7.2 s |

Per run: the control used 679,398, 530,546 and 745,861 tokens and Doktimoi 475,758, 319,886 and 498,259; control cost $0.73, $0.66 and $0.74, Doktimoi $0.72, $0.64 and $0.77. Indexing took 6.7, 8.0 and 6.8 s and is not in agent time.

**Negative result: the cost is the same.** Doktimoi used a third fewer tokens but no less money: it needed fewer model rounds, but wrote more to the prompt cache (55,000–63,000 tokens per run against 46,000–51,000), and re-sent context is cheap either way. Doktimoi run 3 cost $0.77, more than any control run.

## Accuracy

`check-answers.mjs` reports all three Doktimoi answers with ten sections and only existing citation ranges. For the control it stops at two answers (runs 1 and 2) that cite a range without a file (`:376-381`, `:340-342`), which the checker cannot resolve, so only control run 3 passed it. All six answers are over the requested word range (1,452–1,859 words). All six say the Pod Security Admission page is absent from the pinned corpus.

Audit: no failed commands in either arm. Doktimoi run 1 had one denied call (`cat` of a corpus file; it then read the file with the Read tool and `doktimoi read`) and three empty searches.

## Not checked

Whether each claim is supported by the passage it cites, claim by claim. Documented points that an answer calls absent were not checked against the corpus either, so a missed point would not show here.

```sh
node benchmarks/agent-benchmark.mjs --agent claude --arm both --pairs 3 --task benchmarks/heldout-task.md --output benchmarks/claude/heldout-2026-12-09-windows
node benchmarks/check-answers.mjs benchmarks/claude/heldout-2026-12-09-windows
```
