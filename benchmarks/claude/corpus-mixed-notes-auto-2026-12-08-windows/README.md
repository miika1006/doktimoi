# Held-out mixed-notes corpus with a semantic index, Windows

8 December 2026, same setup as
[corpus-mixed-notes-doktimoi](https://github.com/miika1006/doktimoi/tree/071627d0196610a7ed5dd720f21a63cc0cea6521/benchmarks/claude/corpus-mixed-notes-doktimoi-2026-12-08-windows) (the lexical arm, deleted from the working tree when the 0.17.0 run replaced it; it lives at the linked commit)
(Doktimoi 0.16.1, Claude Code 2.1.337, `claude-opus-5-5` at medium effort, Windows 11 Pro), run
right after it. Three runs with a prepared semantic index (`--retrieval auto --prepared DIR`):
the prompt says a semantic index with user-approved embeddings exists but names no mode.
Excluded from the offline replay. The question was whether the semantic fallback of
`--mode auto` works on a Finnish/English corpus with English questions about Finnish-only posts.

## Agents never used it

| Arm | Total tokens | Cost | Agent time | Model rounds | Positives supported + correct on review | Negatives |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [Doktimoi 0.16.1, lexical](https://github.com/miika1006/doktimoi/tree/071627d0196610a7ed5dd720f21a63cc0cea6521/benchmarks/claude/corpus-mixed-notes-doktimoi-2026-12-08-windows) | 312,437 | $0.57 | 53.8 s | 5.0 | 57/60 | 12/12 stated absent |
| Same, semantic index offered | 365,894 | $0.58 | 55.3 s | 5.7 | 56/60 | 11/12 stated absent, 1 correct |

Per run: 232,470, 482,698 and 382,513 tokens. `autoCommands` is 0 in every run. Ten search
outputs across the three runs said "No passage has every term of a query … or --mode auto";
each time the agent rephrased or read a source instead. So this arm measures lexical search
with run-to-run spread, as on the [Kubernetes review](../kube-auto-2026-12-08-windows/README.md).

Accuracy (`check-answers.mjs`): 50 positives supported and 6 marked for review, all matching
the reference on a hand check. Not supported: run 1 left out the date of cross-language mn-06,
run 2 left mn-04 and mn-13 without an expected source, run 3 mn-13. Negative mn-21 in run 2 is
"answered", but correctly: it says there is no per-call price and the data is free under
CC BY 4.0, without the words "not documented". No failed commands, denied calls or operation
errors.

## The fallback itself, without an agent

[`fallback-check.mjs`](../../corpora/fallback-check.mjs) ran each question through lexical and
auto search on the same embedded copy, once with the question's prepared keyword `queries` and
once with the full question as one query. Result: [fallback-check.json](fallback-check.json).

| Query form | Fallback fired (of 20 positives) | Expected source in top 10, lexical | Same, auto |
| --- | ---: | ---: | ---: |
| Keyword queries, as agents write them | 0 | 20 | 20 |
| The full question as one query | 20 | 15 | 18 |

- With keyword queries lexical search already finds every source, so the fallback has nothing
  to add; that is how agents search, which explains why they never needed it.
- With whole-sentence queries the fallback fires on every question and finds three more sources
  (mn-09, mn-14, mn-16, all Finnish qualifier questions), and ranks several higher; it ranks two
  lower (mn-11, mn-12).
- It does not bridge languages. The two English questions about Finnish-only 2017 posts
  (mn-06, mn-07) miss in both modes as full sentences, and short English probes ("travel time
  data discontinued", "production update October 2017 changes") do not bring the Finnish post
  into the top 20 even with `--mode hybrid`. Agents found those posts with Finnish keywords.
- On the four negative questions auto returns 1–9 results, in seven of the eight searches with
  the fallback note that they match only some terms or the meaning; the agents still stated the
  absence.

**Embedding.** 923 chunks of 358 files in 42.5 s on the integrated AMD Radeon 780M through
Vulkan (`QMD_LLAMA_GPU=vulkan`), nothing else running; not in agent time.

```sh
node benchmarks/agent-benchmark.mjs --agent claude --arm doktimoi --pairs 3 --retrieval auto --prepared "$SEM_COPY" --offline-replay exclude --corpus benchmarks/corpora/mixed-notes --task benchmarks/corpora/mixed-notes/task.md --output benchmarks/claude/corpus-mixed-notes-auto-2026-12-08-windows
node benchmarks/corpora/fallback-check.mjs "$SEM_COPY" benchmarks/corpora/mixed-notes/questions.json fallback-check.json
```
