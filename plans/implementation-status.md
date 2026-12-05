# Implementation status: token-efficiency plan

Plan: `plans/token-efficiency.fi.md` (Finnish). Development branch: `claude/nifty-knuth-l0fz2b`, no
release. From 2026-12-05 on, all new text is in English.

## Constraints from the user

- Run only what the current subscription covers: no separately paid services or API keys.
- No agent benchmark runs in the cloud session. The user runs them later on their own computer
  from a run guide that lists the exact commands and what each run decides.
- Auto mode stays optional until an agent-level measurement keeps or removes it (plan 6.2).
- Never download or enable an embedding model without the user's consent.

## Work packages

Each package is built by a sub-agent in its own git worktree on a local `wp/*` branch, then merged
into the development branch.

| Wave | Package | Branch | Status |
| --- | --- | --- | --- |
| 1 | Own `node:sqlite` index layer replacing QMD, semantic search as a separately installed package, index text copies off disk (6.1, T1, T9) | `wp/a-store` | in progress |
| 1 | Offline metric for all search paths, baseline, follow-up classification of recorded runs, plugin arm in the agent benchmark runner (phase 0) | `wp/b-metric` | in progress |
| 1 | English held-out corpora with answer keys (API reference, PDF and Office mix) | `wp/c1-corpora-en` | in progress |
| 1 | Finnish, records and mixed-language held-out corpora with answer keys: fi-law, mixed-notes, open-records | `wp/c2-corpora-fi` | merged |
| 2 | T6: `files` lists fields only from tables, plus the sources' language | — | after `wp/a-store` |
| 3 | T3: query-focused selection on every search path; T8: render cleanups | — | after wave 1 |
| 3 | T4: absence signals; `NO_MATCH_HINT` suggests auto instead of hybrid; semantic fallback hits labeled | — | after wave 1 |
| 4 | T2: the first round searches; T4 stop rule; T5: one syntax, lighter instructions | — | after wave 3 |
| 4 | T7: inflection-robust search | — | after T4 |
| 4 | Run guide for agent benchmarks on the user's computer | — | after wave 4 |

Held-out corpora live in `benchmarks/corpora/<name>/` (`docs/`, `sources.json` with SHA-256 hashes,
license, `README.md`, `questions.json`). Questions are written before any tuning; changes are tuned
only on the dev corpora (Kubernetes, finnish-dispatch).

## Resuming after an interruption

1. `git worktree list` and `git log` on each `wp/*` branch; WIP commit bodies hold progress notes.
2. Merge finished packages into the development branch, run `node --test` and
   `node benchmarks/validate-retrieval.mjs`, push.
3. Resume or restart the sub-agent of each unfinished package from its branch.

Work-package branches are local until merged; backup copies are pushed as
`claude/nifty-knuth-l0fz2b-wp-*` (the proxy refuses branch deletion, so they are removed on GitHub). If the container was replaced, unmerged work is
lost and the package restarts from this file and the plan.
