# Pre-registration: Doktimoi against keyword-search alternatives in Claude Code

Registered 2026-12-08, before any run it governs. Plan: `plans/proof-plan.md` (the removed `plans/` folder, in the git history).

Sections 1-7 are locked: a change to them after this commit is a deviation, recorded in section 9
with its date, reason and commit, and it never applies to runs already made. Section 8 is filled
in once, before the main run, and only adds facts.

## 1. Claim

> In Claude Code, on mixed-format Finnish and English document folders, Doktimoi answers at least
> as accurately as the agent's own file tools and the strongest keyword-search alternatives, at
> the lowest cost per correct answer.

Out of scope: embedding models, semantic or hybrid search, rerankers, MCP servers, Codex.

## 2. Arms

Every arm gets the same task file, model, effort, Claude Code version and tool allow-list apart
from its own search tool. Competitors use their own recommended instructions and setup.

| Arm | Search tool | Corpora |
| --- | --- | --- |
| control | Claude Code's Read, Grep, Glob; no skill | all six |
| doktimoi | Doktimoi skill, lexical mode | all six |
| rga | [ripgrep-all](https://github.com/phiresky/ripgrep-all) | all six |
| rgx | [rgx](https://github.com/danalec/rgx), without `--mcp` | all six |
| qmd | [QMD](https://github.com/tobi/qmd) `qmd search` only | text corpora |
| bm25-search | [bm25-search](https://github.com/ozekimasaki/bm25-search) skill | text corpora |
| bm25s | [oaustegard/claude-skills `bm25`](https://github.com/oaustegard/claude-skills) skill | text corpora |

Text corpora are those made only of Markdown and HTML: fi-law, go-docs, mixed-notes, node-api.
The three text-only tools are compared only there, and the claim against them covers only
those corpora. A tool that cannot read a format in a corpus it runs on (for example rga and
`.xlsx`) is still run there: missing a format is part of the result.

## 3. Corpora and questions

The six held-out corpora in `benchmarks/corpora/`, with their committed `task.md` (all questions,
in file order). Hashes at registration (SHA-256, files are stored without line-ending conversion):

| Corpus | Formats | Questions (negative) |
| --- | --- | --- |
| fi-law | 72 md | 26 (5) |
| go-docs | 95 md, 36 html | 24 (5) |
| mixed-notes | 358 md | 24 (4) |
| node-api | 62 md | 25 (5) |
| open-records | 5 csv, 1 xlsx | 20 (4) |
| pdf-office | 12 pdf, 2 docx, 2 xlsx | 24 (5) |

```text
c109068fd304e119cf9db35a2d72203125bdeb6be4278d4f5635babd74fae0a5  fi-law/questions.json
9d2f1ebb4acf1da091565a761b6bae41c3aa233f8a28e7e3781566ac6557b1a6  go-docs/questions.json
6e7cbb4d531c3594f661dac1f218861404bc0da043791c41db45787a13a496e0  mixed-notes/questions.json
a8c8b065d3067b96e7bacf413b042aa18bb64cd7cd44e30256f49a57f99f05b4  node-api/questions.json
126e43c5fdd84519eb77e79e7e26710fb8a17bf4d30ba59d181fd9397e5766fe  open-records/questions.json
3d787b043986cc7700c2e0df9ba091996fc2792fb113d0bfa2eca9a1b02c7c7a  pdf-office/questions.json
da9b61bb92359e8655892adc241d4f9535b912e537a88390cb3c8756ea5836f6  fi-law/task.md
3681793a28f92bbdd28a3d42010e2bfb955baded66bc9a55482540f47e63fb91  go-docs/task.md
4b964bdef682dc804e775cf7ad5991bfb368a7bf20dc45f169c959c6e698ad76  mixed-notes/task.md
7ad391464f178c863f2890f68ff7eddf00b52f52d1ef35bea652c8f07f64bac7  node-api/task.md
9917c3f438923a9240596eb88d80912f2f003346d7ba6a021f025a03ca58bdd7  open-records/task.md
572954b65b7c285c7e4538978886ce37e10316dde63fc7a7ced93293956fa165  pdf-office/task.md
```

These files do not change. Question sets added later (harder questions, the independent set
written by a separate Claude session) are new files, listed with their hashes in section 8
before any run uses them, and are analysed separately as well as pooled.

## 4. Runs

- **Pilot (R8)** fixes adapters and the procedure; its results do not count toward the claim.
- **Main run (R9)**: 5 runs per arm per corpus (control and doktimoi 30 each, rga and rgx 30
  each, the text-only arms 20 each; 180 runs). One Claude Code version, model and effort for all.
- **Order**: runs are made in rounds; each round runs every arm once on one corpus, in an order
  rotated from round to round, so no arm always runs first in a warm cache or late in the day.
- **Doktimoi version**: fixed before R9 (section 8). No retrieval, skill or competitor
  instruction change between the first and last run of R9.

A run is **failed** when its audit fails (a forbidden tool, a crash, a timeout, no answer file).
A failed run stays in the analysis with zero correct answers and its full cost. The one exception
is a failure before the agent's first model call (authentication, rate limit, network): that run
is repeated once and the failure is logged.

## 5. Metrics

Graded with `node benchmarks/corpora/check-answers.mjs CORPUS RUN_DIR` and `--json`.

- **Correct answers per run (primary)**: positives graded `supported`, positives graded `review`
  that a person judges correct, and negatives graded `absence_stated`. A negative graded
  `answered` is correct only if a person finds the answer is a correct statement that the point
  is absent; an invented answer is wrong.
- **Accuracy** = correct answers / questions in the task.
- **Cost per correct answer (secondary)** = the run's `cost_usd` / its correct answers, computed
  per arm as total cost / total correct answers.
- **Also reported, not tested**: false absences, invalid citations, total tokens, rounds, tool
  calls, wall time, failure rate.

Hand judgements are blind: the person sees answer sections with arm, file name and tool traces
removed, in shuffled order, and records verdicts before the labels are restored.

Not checked: whether a cited range holds the fact, qualifiers beyond the key value, line ranges
of converted formats (PDF, Office, HTML).

## 6. Analysis

Doktimoi is compared with each other arm on the corpora both ran. Intervals are percentile
bootstrap 95% intervals, 10 000 resamples with a fixed seed, resampling runs within each corpus
(stratified), on the pooled runs.

- **Accuracy (non-inferiority)**: the difference in mean accuracy, Doktimoi minus the arm. It
  passes when the interval's lower bound is above −4 percentage points (about one question in a
  24-question task).
- **Cost per correct answer (superiority over competitors)**: the ratio, Doktimoi over the arm.
  It passes when the whole interval is below 1. Against the control this is reported but not
  required: the claim needs Doktimoi to be cheapest only among the search tools, while matching
  the control's accuracy.

The claim holds only if every required comparison passes. Because all must pass (an
intersection-union test), no multiplicity correction is applied. Per-corpus results and a
per-question paired sign test are reported as secondary, and any corpus where Doktimoi is less
accurate than an arm is reported as plainly as the overall result.

| Outcome | What is published |
| --- | --- |
| Every comparison passes | The claim, with its scope as worded in section 1 |
| Accuracy passes, cost fails against some competitor | Doktimoi is as accurate; name the cheaper competitor and where |
| Accuracy fails against any arm | No claim of being best; the corpora and questions where it lost |

## 7. Publication

All runs, failed runs included, their traces, the grading output, the blind verdicts and the
analysis script are committed under `benchmarks/claude/`. Each competitor's maintainers are asked
to review their configuration before the results are published; changes they ask for after R9
are recorded as deviations and run as a separate, labelled arm.

## 8. Fixed before the main run

Filled in once, before the first R9 run.

Filled in on 2026-12-10.

- Doktimoi version and commit: 0.17.1, `19a83a9` (skill, CLI and hooks unchanged since).
- Claude Code version, model, effort: 2.1.340, `claude-opus-5-5`, medium.
- Operating system and Node version: Windows 11 Pro 10.0.26200, Node 26.13.0. Real-time antivirus
  scanning is on. Recoll runs in WSL 2 (Ubuntu 26.04) through `benchmarks/competitors/recoll-wsl.mjs`.
- Competitor versions or commits, and their configs' SHA-256 (`benchmarks/competitors/configs/`,
  machine-specific; pins in `benchmarks/competitors/make-configs.mjs`):

  ```text
  fff997fb7d4c72cdb5b81a6c7e5cb09d80c860df1b15ea85eedce32007948281  rga.json          ripgrep-all fce1a28
  c61fa6470f38947defb31162820ab12660232761f2efcd15c418090e72a18ee0  rgx.json          rgx 1dfbc6f (0.1.15)
  b7ddfcaab75fce6a8d0ccb95a96a5dbe781b520f97778d3125f523bd5a9d984e  qmd.json          QMD 335195b
  ba94357306c96180b5b07a5da6bee9d106a744daa2be9d6c441c4acd89443cd9  bm25-search.json  bm25-search f810eab
  bef65200c1a21312189c7d2336f9eea1c2e1f41a53631f568b8132cf9e1def3d  bm25s.json        claude-skills 0247d62, bm25s 0.3.17
  4ea646fc8ad3d05a26b466fb0161e15b2fb3909e2d661b3951fe60bbe3ae2395  recoll.json       Recoll 1.43.14 (Ubuntu packages; source tag 443fa5e)
  ```

  Helper programs: ripgrep 16.0.0, pandoc 3.14 and poppler 26.09.0 beside `rga.exe`; Python 3.13.7.
- Added question sets and their SHA-256: none.
- Analysis script and its SHA-256: `benchmarks/prereg-analyze.mjs`,
  `88f22fc34e03b3bcd011bb0d088be1b088e3b635f34c2c7f4ce70f18aae109c7`.

## 9. Deviations

All recorded on 2026-12-10, before the first main run.

1. **An eighth arm, Recoll.** [Recoll](https://framagit.org/medoc92/recoll) (`recollq`, Xapian index,
   English and Finnish stemming) is added on all six corpora at the maintainer's request, because it
   is the only alternative with a ranked index that also reads PDF and Office files. It is compared
   like the other search tools (section 6), so the claim must hold against it too. The main run
   grows from 180 to 210 runs. Recoll has no free native Windows build: the run uses version
   1.43.14 from Ubuntu's packages inside WSL 2, called through a wrapper that translates paths.
   Its wall time therefore includes the WSL call and is not comparable; tokens, cost and accuracy
   are. Its skill restates the recollq manual, like the rga and rgx skills.
2. **fi-law answer key.** `fi-law/questions.json` no longer has the registered hash: the expected
   value of fl-20 was corrected to 36,71 in commit `6877a4a` (the registered key was wrong). The
   file is now `b8fb9fded9fbfa00ca8d3f5c31d166f3bec1aea8568c17996dba138b40d247ce`. `task.md`, which
   the agents see, is unchanged.
3. **Pilot.** The Windows pilot ran one round, not three, with every arm on mixed-notes and the
   mixed-format arms on pdf-office. It changed two adapters: QMD's `ls` is an allowed read command
   (its own skill documents it), and poppler's `pdftotext`, `rg` and pandoc sit beside `rga.exe`
   because Git Bash puts another `pdftotext` first on PATH. The audit now accepts a read or
   filter (`cat`, `grep`, `head`, `tail`, `sed`, `wc`) of a tool output that Claude Code saved to
   the run's own session folder, in every competitor arm: it holds only text the search tool
   already returned. Searching the corpus with those tools stays a violation.
4. **Scope of section 2.** The table there lists seven arms; with Recoll there are eight.
5. **Stopped in round 1 (2026-12-10).** The main run was stopped by the maintainer after six runs
   (fi-law: control, doktimoi, rga, rgx, recoll, qmd), because every alternative had used clearly
   more tokens than Doktimoi in each run made and the remaining 204 runs were judged a waste of
   tokens. Sections 4 and 6 were therefore not carried out: no intervals, no blind judgement, and
   **the claim of section 1 is untested**. What was measured is in
   `benchmarks/claude/prereg-2026-12-10-windows/README.md`.
