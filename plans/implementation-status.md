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
| 1 | Own `node:sqlite` index layer replacing QMD, semantic package, index text off disk (6.1, T1, T9) | `wp/a-store` | merged |
| 1 | Offline metric for all search paths, baseline, follow-up classification of recorded runs, plugin arm in the agent benchmark runner (phase 0) | `wp/b-metric` | merged |
| 1 | English held-out corpora with answer keys (API reference, PDF and Office mix) | `wp/c1-corpora-en` | merged (+ go-docs) |
| 1 | Finnish, records and mixed-language held-out corpora with answer keys: fi-law, mixed-notes, open-records | `wp/c2-corpora-fi` | merged |
| 2 | T6: `files` fields from tables only, sources' language | `wp/f-files` | merged |
| 3 | T3 + T8 | `wp/g-select` | merged (search 112→125 covered; meeting replay -4 lines accepted) |
| 3 | T4 absence signals, auto hint, labeled semantic hits | `wp/h-absence` | merged |
| 4 | T2: the first round searches; T4 stop rule; T5: one syntax, lighter instructions | `wp/m-skill` | merged (agent-level check pending: run guide) |
| 4 | T7 inflection-robust search | `wp/j-inflect` | merged (own stemmers, no third-party code) |
| 4 | T7b: fewer inflected-only hits (token cut at equal coverage) | `wp/k-tokens` | merged |
| — | CI fix: LibreOffice Impress, Windows test cleanup | `wp/l-ci` | merged |
| 4 | Run guide for agent benchmarks on the user's computer | — | draft in plans/run-guide.md |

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

Also merged: image-extraction fix (`wp/d-pptx`), many new file types (`wp/e-formats`).
Rule: no merge that lowers any corpus × path coverage; agents batch tool calls to save tokens.

Open question for later: the user will revisit licenses. Current non-MIT/Apache items: mammoth (BSD-2), go-docs corpus (BSD-3 code samples / CC BY 4.0), two CC BY-SA files in open-records.

License rule (user, 2026-12-06): no dependencies or vendored code under copyleft licenses such as MPL 2.0, LGPL 2.1/3.0, GPL 2.0/3.0 or AGPL 3.0. Permissive licenses (MIT, BSD, Apache, ISC) are fine. Current check: none in core or semantic installs; jszip is dual MIT OR GPL-3.0 and is used under MIT.
