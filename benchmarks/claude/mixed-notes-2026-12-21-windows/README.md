# Claude mixed-notes on Windows (development branch)

Claude Code 2.1.353, `claude-opus-5-5` at medium effort, Windows 11 Pro (10.0.26200), Node
26.13.0, 21 December 2026, five pairs on the pinned
[mixed-notes corpus](../../corpora/mixed-notes/) (24 questions, 4 with no documented answer).
`files` ran the agent's own file tools at `ddec57d`; `plugin` loaded Doktimoi from the development
branch at `deb477f` (0.20.4 plus the unreleased changes in
[the implementation plan](../../../docs/implementation-plan.md), including the snake_case excerpt
fix and the definition lines) as a plugin, with `--debrief` (after each measurement, not counted).
The runner was the same for both arms, and no installed Doktimoi was on PATH (the runner checks).
Replaces the Windows plugin arm of 9 December (`plugin-mixed-notes-2026-12-09-windows`, 0.17.0)
and the earlier runs in this folder, in git history: `20ef30c` (plugin arm ran an installed 0.20.4
CLI), `ddec57d`, `58c389d` and `ae4783a` (plugin arms before the definition lines).

| Pair | Files tokens | Plugin tokens | Change |
| --- | ---: | ---: | ---: |
| 1 | 401,799 | 219,812 | −45.3% |
| 2 | 529,692 | 163,691 | −69.1% |
| 3 | 452,209 | 181,811 | −59.8% |
| 4 | 430,202 | 162,623 | −62.2% |
| 5 | 565,962 | 180,207 | −68.2% |
| Mean | 475,973 | 181,629 | −61.8% |

Every plugin run used fewer tokens than its pair. Model rounds: 10.6 with file tools, 4.2 with
the plugin; list-price cost estimate $0.64 against $0.45 per run; agent time 70 s against 53 s.

**Accuracy** (`benchmarks/corpora/check-answers.mjs`, then every flagged and review item read by
hand). The checker gives file tools 87 supported, 10 review, 2 value missing and 1 uncited; the
plugin 88 supported, 9 review and 3 uncited. By hand:

- Uncited, checker false negatives: the answer cites the twin page in the other language with
  the same content (plugin mn-01, mn-13, mn-19; file-tools mn-04 once).
- mn-06 "value missing" (file runs 1 and 4) writes "29 December 2017" for 29.12.2017: found.
- The review items (mn-19 and mn-24 in every answer) are correct in both arms.

Counting checker false negatives as found: 100/100 positives in both arms; absent facts 20/20
in both.

**mn-18 across the plugin arms of this folder**, five runs each, against none in ten file-tools
answers: half-answered (sensor name without its number 5122) in 2 runs with the excerpt fix only
(`ddec57d`), in 1 run with a status-line pointer to the defining row (`58c389d`, `ae4783a`), in
none here. In both pointer misses the agent cited `pages/lam.md:50` unread and took the name for
the answer, so the defining line now prints as a one-line excerpt. Here every run asked with
"anturi" and the excerpt fix alone brought the row (`lam.md:48-50`); the definition line was
checked on the two recorded misses offline, where it brings row 5122 into the answer.

**Debriefs** (`plugin/*.debrief.txt`): partial read hints that point at unrelated code samples;
pages with a twin in the other language; more than 20 facts should go in parallel batches from
the start; a `no_evidence` verdict that lists the absent terms could close a question in one round.

`followups.mjs`: 16 batch and 9 read calls, 9 reads of a suggested file, 9 later batches,
95 of 141 status lines `partial output_cap`.

```sh
node benchmarks/check-token-pairs.mjs 5 benchmarks/claude/mixed-notes-2026-12-21-windows/files benchmarks/claude/mixed-notes-2026-12-21-windows/plugin
node benchmarks/corpora/check-answers.mjs benchmarks/corpora/mixed-notes benchmarks/claude/mixed-notes-2026-12-21-windows/files benchmarks/claude/mixed-notes-2026-12-21-windows/plugin
node benchmarks/claude/summarize-runs.mjs benchmarks/claude/mixed-notes-2026-12-21-windows/files benchmarks/claude/mixed-notes-2026-12-21-windows/plugin
node benchmarks/followups.mjs benchmarks/claude/mixed-notes-2026-12-21-windows/plugin
```
