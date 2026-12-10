# Sub-agent pilot on the Kubernetes review (R7), Windows

9 December 2026, Doktimoi 0.17.0 (`d638f53`), Claude Code 2.1.340, `claude-opus-5-5` at medium effort, Windows 11 Pro (10.0.26200), Node 26.13.0. Clean benchmark: project settings only, allow-listed tools plus `Agent`, no MCP servers, no plugins. Lexical retrieval. One run (`--arm batch-subagent --pairs 1`) of [the task](../../task.md) on the pinned 409-file Kubernetes corpus, with the batching instruction. The main agent may not read the documents itself and must delegate every search and read to a `doktimoi-retriever` sub-agent on Haiku (`--subagent-model haiku`), which has the Doktimoi skill and must return verbatim `EXCERPT <reference>` ... `END EXCERPT` blocks. The comparison is the Doktimoi arm of [kube-2026-12-09-windows](../kube-2026-12-09-windows/README.md), which has no sub-agent.

| Arm | Total tokens | Cost (USD equivalent) | Model rounds | Screened qualifications |
| --- | ---: | ---: | ---: | ---: |
| [Batched Doktimoi 0.17.0](../kube-2026-12-09-windows/README.md), mean of 3 runs | 326,401 | $0.641 | 5.7 | 13/18 |
| Sub-agent pilot, 1 run | 928,720 (+184.5%) | $0.816 (+27.3%) | 25 | 4/6 |

Model-weighted cost per model: Opus $0.763 (181,605 input and 7,715 output tokens) and Haiku $0.053 (692,462 input and 46,938 output tokens). The index build took 6.7 s and is not in the numbers above.

**Negative result.** Haiku was cheap, but the Opus main agent alone cost $0.763, more than a whole plain Doktimoi run ($0.641), and Haiku's 739,400 tokens came on top: 2.8 times the tokens and 27% more model-weighted cost with no accuracy gain (4 of 6 screened conditions; the plain arm met 13 of 18 over three answers). The full 12-run step was not run, and orchestration stays undocumented.

## Did the stream format work

Yes. The audit passed: 5 sub-agent calls, 28 Doktimoi commands, 0 commands by the main agent, and `modelUsage` lists Opus and Haiku separately, so the assumptions of the runner about `Agent` calls, `parent_tool_use_id` and per-model usage hold on this Claude Code version.

The excerpt format did not work: all 5 returns of the sub-agent came without any `EXCERPT` block (`unformatted` 5, `returned` 0), so **no excerpt could be verified** against the source (`1-subagent.excerpts.json`). The sub-agent also made three denied `cat` calls on corpus files (the arm's allow-list refuses them), one empty search and four repeated commands.

## Accuracy

`check-answers.mjs`: ten sections, all 26 checked citation ranges exist, 1,364 words (within the requested range). Qualifier screen ([qualifier-check.mjs](../qualifier-check.mjs)): 4 of 6. The answer misses the StatefulSet feature gate and the line-1008 countdown. One answer, so this is a single data point against the Doktimoi arm's 13 of 18 over three answers.

## Not checked

More than one run; the other three tasks; whether the sub-agent left out relevant passages (only what it returned could be verified, and nothing was verified); whether each claim is supported by the passage it cites.

```sh
node benchmarks/agent-benchmark.mjs --agent claude --arm batch-subagent --pairs 1 --offline-replay exclude --output benchmarks/claude/pilot-subagent-2026-12-09-windows
node benchmarks/check-answers.mjs benchmarks/claude/pilot-subagent-2026-12-09-windows
node benchmarks/claude/qualifier-check.mjs benchmarks/claude/pilot-subagent-2026-12-09-windows
```
