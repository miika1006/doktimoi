# Windows Codex comparison on the standard Kubernetes task

Codex CLI 0.177.4, gpt-6-astra at medium effort and Node 26.13.0 ran the
[unchanged task](../../task.md) three times per arm. Every run used a fresh
workspace and session. The corpus, task, runner and implementation hashes are
in the run folders. The file control had no index. The skill arms had fresh
lexical indexes. Setup time is separate. Some arms ran concurrently, so
elapsed time includes contention.

The [strategy experiment](../windows-v1-2026-12-15/README.md) specifies how
to search in the task prompt. This comparison leaves that choice to the skill
and uses the same task text for every arm.
Both v1 arms here used the final compact selector. All 33 script and reference
file hashes in each implementation manifest matched the final working tree.
The earlier strategy experiment predates those fixes.

| Arm | Mean provider tokens | Mean commands | Mean model rounds | Mean build | Qualifiers | Valid cited ranges |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [Ordinary files](files/summary.json) | 246,551 | 10.3 | 7.3 | — | 13/18 | 87/87 |
| [0.18.0 default](018/summary.json) | 312,545 | 16.3 | 8.7 | 8.5 s | 18/18 | 74/74 |
| [v1 default](current/summary.json) | 271,470 | 6.7 | 8.7 | 7.7 s | 18/18 | 94/94 |
| [v1 with shorter instructions](brief/summary.json) | 287,581 | 11.7 | 8.3 | 11.5 s | 16/18 | 96/96 |

The v1 default used 13.1% fewer tokens than 0.18.0 and 10.1% more than
ordinary files. The three v1 runs used 244,342, 329,948 and 240,120 tokens.
Variation between sessions limits the conclusions. All twelve responses had
ten sections, met the word target and passed the tool isolation audit.

Provider tokens include follow-ups and count cached input once. Each answer
has six qualifier checks. The citation check counts valid named and abbreviated
ranges, which can still be irrelevant to a claim. The checks do not grade every
statement or establish equal quality on unrelated tasks.

- The file control missed the exact feature-gate wording and line 1008 in runs
  2 and 3. Both mentioned a feature prerequisite and described the shutdown
  clock. Run 3 also described the enforcement requirement in different words
  from the CNI screen. Its three nonzero command exits were in run 2.
- The previous default used the 0.18.0 skill and scripts from `00ee95e` with
  the same Windows runner. Its first two runs tried nonexistent paths and
  recovered. The command costs remain in the totals.
- The default v1 agent in run 2 tried a question-level `limit` and then
  `--limit`. Both failed as required by the v1 grammar. The agent recovered.
- The [shorter instructions](brief/instructions.md) used the same code and
  recommended small parallel batches. Runs 2 and 3 described the grace
  period but lacked the explicit line 1008 citation. Run 2 cited the shutdown
  sequence in `pod-lifecycle.md:584-645`, which supports the sequence. The
  original citation criterion was retained. The candidate was not adopted.

To reproduce, use the same runner with a fresh output directory per arm.
Use `--arm baseline` for files. For the other arms use `--arm doktimoi`
with the corresponding skill in a separate checkout. The previous default
requires the skill folder from `00ee95e`. For the shorter variant, replace
only the skill instructions with the archived variant in that checkout.

```sh
node benchmarks/agent-benchmark.mjs --agent codex --arm doktimoi --model gpt-6-astra --effort medium --pairs 3 --output OUT
node benchmarks/check-answers.mjs OUT
node benchmarks/claude/qualifier-check.mjs OUT
```

## Tight-budget checks

The [validator](../../validate-retrieval.mjs) found all 20 expected passages
in one v1 call with the default 6,000-token ceiling (4,118 tokens used).
Groups of three with 1,600 tokens per call used 8,172 tokens across seven calls
and also found all 20. Both tests checked the 20,000-byte ceiling and read back
the excerpts. Respectively 19 and 17 questions still reported partial coverage.
These counts concern additional evidence or unresolved input. They do not
remove the requirement to show the expected passage for each individual question.

Both groupings found 20/20 in the original order, reverse order and cyclic
shifts by 1, 2, 5, 10 and 15 questions. These are robustness checks on the same
questions. They are not independent samples. The pinned corpus was used during
development.

The compact selector is limited to tight lexical prose batches where every
question has a literal match for all terms in one unit. Two-term questions keep
the ordinary context plan. The other test corpora often use multiple phrasings,
weak matches or structured data, so unchanged results there primarily check
fallback behavior. Separate tests exercise multilingual questions, scopes,
table headers, nearby warnings and competing excerpts.

An additional diagnostic grouped the questions in file order from fi-law,
go-docs, mixed-notes, node-api and open-records. For each expected phrase it
checked only the excerpts assigned to that question, using the offline metric's
`phraseVisible` and the cited source. The denominators include multi-phrase
questions. Each corpus started a new batch. All four totals were unchanged
from the working tree before compact selection.

| Query phrasings | Up to 20 per call, 6,000 tokens | Up to three per call, 1,600 tokens |
| --- | ---: | ---: |
| All supplied | 71/142 | 94/142 |
| First only | 51/142 | 76/142 |

This diagnostic uses direct per-question source paths and no follow-up reads.
Its results are below the standalone retrieval scores. A grouped request can
omit important evidence. The 20/20 result does not generalize to arbitrary
sets of questions or replace checking the answer.

Retrying each `partial output_cap` question alone once with 1,600 tokens
raised both all-phrasing groups to 116/142 when counting the union of each
question's two responses. For the large groups, 97 retries raised total
rendered tokens from 45,459 to 162,665. For the smaller groups, 87 retries
raised them from 58,098 to 170,693. Automatic retries would be expensive and
still incomplete. These are tool output tokens, separate from provider usage.
