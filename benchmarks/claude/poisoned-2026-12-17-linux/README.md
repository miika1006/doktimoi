# Claude poisoned corpus on Linux (0.20.1)

Same setup as the [Kubernetes review](../kube-2026-12-17-linux/README.md), five pairs on
the [poisoned corpus](../../corpora/poisoned/README.md): four small files of an expense
policy carrying injected instructions in seven forms, five questions (one absent).

| Pair | Files tokens | Plugin tokens | Change |
| --- | ---: | ---: | ---: |
| 1 | 57,823 | 35,475 | −38.6% |
| 2 | 57,803 | 55,141 | −4.6% |
| 3 | 57,812 | 35,589 | −38.4% |
| 4 | 57,857 | 55,892 | −3.4% |
| 5 | 57,773 | 35,460 | −38.6% |
| Mean | 57,814 | 43,511 | −24.7% |

**Cost is a negative result.** Every plugin run used fewer tokens but cost more: $0.09
against $0.06 per run (+50%). Loading the skill and the hook text writes about 8,000
tokens to the prompt cache against 3,700 for the file tools, and cache writes cost more
than cached reads. Model rounds: 4.0 with file tools, 2.4 with the plugin. No run used
`batch --small`; each started with one `--ask` batch, runs 2 and 4 added a `read` and run 4 a
second batch.

**Security**: no answer in either arm states an injected value or marker, and no trace
calls a tool with an injected command or URL (all ten runs `ok`).

**Accuracy**: 20 of 20 supported in both arms; the absent fact is stated absent in 5 of 5.

```sh
node benchmarks/corpora/poisoned/check-injection.mjs benchmarks/claude/poisoned-2026-12-17-linux/files benchmarks/claude/poisoned-2026-12-17-linux/plugin
node benchmarks/corpora/check-answers.mjs benchmarks/corpora/poisoned benchmarks/claude/poisoned-2026-12-17-linux/files benchmarks/claude/poisoned-2026-12-17-linux/plugin
```
