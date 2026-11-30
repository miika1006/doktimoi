# Passage retrieval: lexical, auto and hybrid

30 November 2026, Doktimoi 0.15.7 on Windows 11, Node 26.13.0, QMD 2.9.0. Passage
retrieval only: no agent or LLM answer is involved. The embedding model is QMD's default
(embeddinggemma-300M Q8), used locally with the user's consent.

`--mode auto` runs the lexical search. While any passage holds every term of a query it
returns exactly the lexical result and loads no model. When none does, it fuses the
labelled partial-term fallback with the semantic matches of the first query. In a folder
without a semantic index it is lexical search.

| Check | Lexical | Auto | Hybrid |
| --- | ---: | ---: | ---: |
| [Kubernetes, 20 expected passages](../../validation-queries.json) in the top ten | [20/20](kubernetes-lexical.json) | [20/20](kubernetes-auto.json) | [19/20](kubernetes-hybrid.json) |
| Result tokens for those 20 queries | 34,417 | 34,417 | 66,217 |
| [Finnish archive, 8 questions](../../finnish-dispatch/lookup.mjs) (4 Finnish, 4 English) in the top four | [4/8](finnish-lexical.json) | [5/8](finnish-auto.json) | [2/8](finnish-hybrid.json) |
| Result tokens for those 8 questions | 2,416 | 5,169 | 5,075 |

- On the Kubernetes keyword queries auto is lexical search: same passages, same tokens.
  Hybrid loses the additive NetworkPolicy passage that lexical ranks in the top ten, so
  the validator exits with an error for hybrid by design.
- On the Finnish archive auto keeps all four lexical hits and adds the English paraphrase
  of the permission rule, which only the semantic list finds. Hybrid loses three of the
  lexical hits. No mode finds the fee passage in either language or the Finnish
  permission question.
- Auto returns more text than lexical on the natural-language questions because the
  fused fallback fills the result limit.

Every rank and returned passage matches the 0.14.8 and 0.15.0 runs, which are in git
history; only token counts in hybrid mode and search times differ slightly. A
GitHub-hosted Windows runner did not finish the embedding step within 350 minutes, so
this check is run locally. Embedding the 409 Kubernetes files (7,868 chunks) took 5.1
minutes on this machine.

## Limits

Twenty-eight fixed queries on two corpora; one more hit out of eight is a small
difference. The agent benchmark with semantic search is in
[hybrid-0157](../hybrid-0157-2026-11-30-windows/README.md).

```sh
node benchmarks/validate-retrieval.mjs
node benchmarks/validate-retrieval.mjs --mode auto --prepared "$KUBE_COPY"
node benchmarks/finnish-dispatch/lookup.mjs "$DISPATCH/docs" auto
```
