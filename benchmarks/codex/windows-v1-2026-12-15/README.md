# Codex retrieval strategies on Windows

On 15 December 2026, Codex CLI 0.177.4 ran the pinned Kubernetes design review
three times per strategy with gpt-6-astra at medium effort and Node 26.13.0.
Each run used a fresh workspace, lexical index and agent session. The three
strategies ran concurrently, so wall time includes contention. Each task
specified the retrieval strategy and the same advice on checking scope,
grouping independent calls and following up on missing evidence.

| Strategy | Mean provider tokens | Mean commands | Mean model rounds | Mean build | Qualifier screen | Valid cited ranges |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [Legacy search and read](legacy/summary.json) | 523,493 | 30 | 13.3 | 9.0 s | 18/18 | 83/83 |
| [v1, up to 20 questions](v1/summary.json) | 342,843 | 8 | 10.3 | 9.1 s | 17/18 | 93/93 |
| [v1, up to three questions, 4,000 tokens for three](three/summary.json) | 337,502 | 11 | 8.7 | 11.6 s | 17/18 | 102/102 |

Provider tokens include follow-ups and cached input counted once. Setup is separate.
All nine answers had ten sections, met the word target and passed the tool isolation
audit. The citation check verifies that full and abbreviated ranges exist. The six qualifier checks per
answer are a text screen. Neither check establishes that every claim is supported.

- Unrestricted v1 omitted the default lack of encryption in etcd in run 1.
- Three-question run 3 described the grace clock without citing the regular
  container rule at line 1008. The original screen also missed “Pod-creation
  permission” in run 1. The table uses the revised screen on all nine unchanged
  answers, consistent with manual review of the flagged passages.
- Legacy runs 1 and 2 each sent a dangling `--next`. Three-question run 3 sent
  an invalid query count. The CLI rejected these commands and the agents retried.
  Their costs remain in the totals. The unrestricted v1 runs had no command errors.

The two v1 means differ by 1.6%, well within the observed variation. Neither reached
the legacy qualifier count. These results do not justify a universal three-question
limit or a claim of equal accuracy. There was no ordinary-file control in this
strategy comparison.

The working tree was based on `e499f8b`. Each directory includes the exact task,
prompts, implementation hashes, event streams, answers and usage. These runs
precede the follow-up fixes to shared excerpt budgeting, mixed coverage warnings
and parallel citations. The final implementation needs a fresh agent comparison
before attributing any change in answer quality to those fixes.

To reproduce from the repository root, choose `legacy`, `v1` or `three` for ARM and a
new directory for OUT.

```sh
node benchmarks/agent-benchmark.mjs --agent codex --arm doktimoi --pairs 3 --model gpt-6-astra --effort medium --task benchmarks/codex/windows-v1-2026-12-15/ARM/task.md --output OUT
node benchmarks/check-answers.mjs OUT
node benchmarks/claude/qualifier-check.mjs OUT
```
