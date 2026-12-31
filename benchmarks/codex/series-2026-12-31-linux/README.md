# Codex GPT-6.3 Astra on the eight release tasks, 30 and 31 December 2026

Fifty-five paired runs of Codex CLI 0.180.0 with GPT-6.3 Astra at medium effort, on WSL 2 Ubuntu with Node 22.24.0. Each
pair answers the same task once with the agent's own file tools (`baseline`) and once with the Doktimoi skill (`doktimoi`), lexical
search, in alternating order and fresh sessions without personal instructions, other skills, plugins, hooks or MCP servers.

Kubernetes, receipts, PDF and Office and the Finnish statutes ran on 31 December at `c5151195`, whose plugin code is that of `a90f4174`. The other
four ran on 30 December at `1f22736b`, before a `read` of several references could print 28,000 bytes. None of their reads
stopped at the earlier limit. The runner and `SKILL.md` are the same in all eight.

## Tokens

Mean provider tokens per run, input and output, cached input counted once. Index setup is separate. Every task passes the token check on its
total and its median.

| Task | Pairs | Files | Doktimoi | Change | Median, files | Median, Doktimoi | Change | Pairs won | Model rounds |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [Kubernetes review](../../task.md) (`kube`) | 10 | 149,724 | 142,401 | −4.9% | 146,751 | 140,500 | −4.3% | 6 | 8.0 → 6.2 |
| [Receipts](../../finnish-dispatch/receipts.en.md) (`receipts`) | 5 | 67,585 | 51,324 | −24.1% | 61,762 | 51,336 | −16.9% | 5 | 5.4 → 4.0 |
| [PDF and Office](../../corpora/pdf-office/) (`pdf-office`) | 10 | 175,804 | 155,494 | −11.6% | 184,074 | 150,206 | −18.4% | 8 | 8.7 → 6.3 |
| [Finnish statutes](../../corpora/fi-law/) (`fi-law`) | 10 | 228,327 | 194,166 | −15.0% | 226,946 | 188,099 | −17.1% | 9 | 8.8 → 7.0 |
| [Go documentation](../../corpora/go-docs/) (`go-docs`) | 5 | 164,046 | 145,717 | −11.2% | 146,360 | 136,893 | −6.5% | 3 | 8.4 → 6.2 |
| [Tabular records](../../corpora/open-records/) (`open-records`) | 5 | 63,606 | 61,552 | −3.2% | 61,743 | 59,208 | −4.1% | 3 | 4.4 → 4.2 |
| [Node API](../../corpora/node-api/) (`node-api`) | 5 | 119,971 | 99,625 | −17.0% | 114,173 | 100,103 | −12.3% | 5 | 7.4 → 5.0 |
| [Notes](../../corpora/mixed-notes/) (`mixed-notes`) | 5 | 134,048 | 104,935 | −21.7% | 131,038 | 100,377 | −23.4% | 4 | 7.0 → 5.2 |

All pairs together: 8,284,831 tokens with file tools, 7,236,375 with Doktimoi (−12.7%), 43 of 55 pairs won.

**Kubernetes passes narrowly.** Five pairs on 30 December, before the longer `read`, used 12.3% more tokens than file tools in total and 12.5% more in the median, so another series
could land on either side. A `read` still stopped at its limit in 5 of 10 runs on Kubernetes, 3 of 10 on PDF and Office and 3 of 10 on the statutes, against 5 of 5, 9 of 10 and 7 of 10 before.

## Lost pairs

In all twelve the Doktimoi run carried more input into its last round, because its early outputs are long and are sent again in each round. In seven of them it
took fewer rounds than file tools, in four the same number and in one (`fi-law` 1) one more.

| Pair | Files | Doktimoi | What it did besides the first batch |
| --- | ---: | ---: | --- |
| `kube` 3 | 122,995 | 143,771 | a read that stopped at its limit, then storage, encryption and scaling again |
| `kube` 6 | 155,927 | 176,146 | about 53,000 characters in two early outputs, then probes, Secrets and topology |
| `kube` 9 | 138,926 | 146,063 | a passage of about 21,000 characters on virtual IPs |
| `kube` 10 | 145,277 | 147,393 | a read that stopped at its limit, then six smaller lookups |
| `pdf-office` 2 | 163,645 | 187,746 | about 26,000 characters of tables, then costs and deadlines again |
| `pdf-office` 5 | 124,846 | 176,747 | two outputs of about 22,000 characters each |
| `fi-law` 1 | 230,054 | 301,821 | a read that stopped at its limit, then transition periods, working time and a tax table |
| `go-docs` 3 | 132,637 | 138,042 | three reads in the module reference |
| `go-docs` 4 | 206,367 | 213,926 | the garbage collector guide twice, and four calls on one default |
| `open-records` 1 | 48,487 | 59,145 | nothing: the skill, `files` and one batch weigh more than the files here |
| `open-records` 4 | 60,638 | 73,258 | a batch refused for one wrong key (`read` for `refs`) and sent again |
| `mixed-notes` 2 | 139,194 | 153,047 | references typed as search words, then read |

## Accuracy

Right answers, or conditions stated on Kubernetes and fields on receipts, after review.

| Task | Files | Doktimoi | What is missing |
| --- | ---: | ---: | --- |
| Kubernetes, six conditions | 58 of 60 | 60 of 60 | the feature gate of the StatefulSet field |
| Receipts | 45 of 45 | 45 of 45 | – |
| PDF and Office | 238 of 240 | 232 of 240 | po-05, side condition |
| Finnish statutes | 260 of 260 | 260 of 260 | – (fl-09 below) |
| Go | 116 of 120 | 115 of 120 | go-04, side condition |
| Tabular records | 100 of 100 | 100 of 100 | – |
| Node API | 125 of 125 | 125 of 125 | – |
| Notes | 120 of 120 | 120 of 120 | – |

Side conditions that neither the question nor its key asks for. The owner accepted all three as known gaps of the release:

- **po-05.** That at least one production system must be in scope when the policy is published is missing in 8 of 10 Doktimoi answers and 2 of 10 with file tools. The
  two deadlines asked for are always right. The sentence was on screen in every session.
- **fl-09.** The two-month period for a rent increase in regulated housing is missing in 5 of 10 Doktimoi answers and never with file tools. The general rule asked for is always right. In all ten sessions the
  screen showed the sentence of section 27 that names section 32, where the period stands, and five went on to its text.
- **go-04.** That the changed loop variable applies only to files requiring Go 1.22 or newer is in none of the Doktimoi answers and 1 of 5 with file tools.

po-24 is judged by the [rule in the corpus README](../../corpora/pdf-office/README.md): all answers of both arms are right.

**How it was reviewed.** `check.mjs --receipts` accepts all ten receipt answers. On the other tasks a Codex session read the answers that the automatic check did not confirm, with the
arm visible. A Claude session then read every answer to po-05, po-24 and fl-09 and the Kubernetes conditions that the screen rejected, and agreed. Answers that the check confirmed were not
read by hand, and claims were not checked against their cited passages one by one.

## What is and is not here

- The run files are the recorded ones with one change: the user name of the machine is replaced with `user` in every path.
- Six tasks ran with `--debrief`. The interviews come after the measurement and are not counted. Kubernetes and receipts have none.
- The five Kubernetes pairs, ten PDF and Office pairs and ten statute pairs of 30 December are replaced by the runs of 31 December and were never archived.

```sh
node benchmarks/check-token-pairs.mjs 10 benchmarks/codex/series-2026-12-31-linux/kube
node benchmarks/claude/qualifier-check.mjs benchmarks/codex/series-2026-12-31-linux/kube
node benchmarks/finnish-dispatch/check.mjs --receipts benchmarks/codex/series-2026-12-31-linux/receipts
node benchmarks/corpora/check-answers.mjs benchmarks/corpora/pdf-office benchmarks/codex/series-2026-12-31-linux/pdf-office
```
