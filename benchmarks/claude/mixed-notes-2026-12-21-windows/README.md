# Claude mixed-notes on Windows (development branch)

Claude Code 2.1.353, `claude-opus-5-5` at medium effort, Windows 11 Pro (10.0.26200), Node
26.13.0, 21 December 2026. Doktimoi from the development branch at `96099af` (0.20.4 plus the
unreleased changes in [the implementation plan](../../../docs/implementation-plan.md), including
the snake_case excerpt fix `dfc19b4`) as a plugin, against the agent's own file tools, five pairs
on the pinned [mixed-notes corpus](../../corpora/mixed-notes/) (24 questions, 4 with no
documented answer). The plugin arm ran first, with `--debrief` (after each measurement, not
counted), then the file-tools arm; no installed Doktimoi was on PATH (the runner checks). Replaces
the Windows plugin arm of 9 December (`plugin-mixed-notes-2026-12-09-windows`, 0.17.0) and the
first runs in this folder (commit `20ef30c`), whose plugin arm had run an installed 0.20.4 CLI.

| Pair | Files tokens | Plugin tokens | Change |
| --- | ---: | ---: | ---: |
| 1 | 401,799 | 178,965 | −55.5% |
| 2 | 529,692 | 215,169 | −59.4% |
| 3 | 452,209 | 164,917 | −63.5% |
| 4 | 430,202 | 161,488 | −62.5% |
| 5 | 565,962 | 157,376 | −72.2% |
| Mean | 475,973 | 175,583 | −63.1% |

Every plugin run used fewer tokens than its pair. Model rounds: 10.6 with file tools, 4.2 with
the plugin; list-price cost estimate $0.64 against $0.45 per run; agent time 70 s against 55 s.

**Accuracy** (`benchmarks/corpora/check-answers.mjs`, then every flagged and review item read by
hand). The checker gives file tools 87 supported, 10 review, 2 value missing and 1 uncited; the
plugin 79 supported, 9 review, 10 uncited, 1 value missing and 1 false absence. By hand:

- Uncited, checker false negatives: the answer cites the twin page in the other language with
  the same content (mn-01, mn-04, mn-16, mn-17, mn-19; file-tools mn-04 once).
- mn-06 "value missing" (file runs 1 and 4, plugin run 4) writes "29 December 2017" for
  29.12.2017: found.
- The review items (mn-19 and mn-24 in every answer) are correct in both arms.
- **mn-18, partial in plugin runs 2 and 4:** both name the sensor
  `KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1` without its number 5122, which no tool result in those runs
  contained. Run 2 asked in English (`LAM sensor average speed 5 minutes direction 1`) and the
  Finnish table did not rank; run 4 asked `LAM keskinopeus 5 min suunta 1` without "anturi", and
  a news post naming the sensor took the evidence. Runs 1, 3 and 5 asked with "anturi" and got
  the row through the excerpt fix. Every file-tools answer has both.
- **mn-13, plugin run 5:** the agent asked only about the page size and reported the full
  download as not documented; its debrief calls this its own one-part ask.

Counting checker false negatives as found: file tools 100, plugin 97 of 100 positives (mn-18
half-answered twice, mn-13 half-answered once); absent facts 20/20 in both arms.

**The excerpt fix.** Every recorded first batch that asks about the sensor table was replayed
offline through three CLIs: released 0.20.4, the branch before the fix (`20ef30c`) and the fixed
branch. The answer row reached the agent in 0, 0 and 7 of 10 batches; the three it still misses
ask without "anturi" or in English. The branch before the fix had the same miss as the release.

**Debriefs** (`plugin/*.debrief.txt`): a page that only mentions an identifier outranks the table
that defines it (runs 2 and 4 suggest pointing at the other source); questions asked in the
other language than the page; read hints that point at unrelated ranges; table-of-contents lines
counted as evidence; more than 20 facts should go in parallel batches in the first round.

`followups.mjs`: 14 batch and 10 read calls, 10 reads of a suggested file, 8 later batches,
94 of 136 status lines `partial output_cap`.

```sh
node benchmarks/check-token-pairs.mjs 5 benchmarks/claude/mixed-notes-2026-12-21-windows/files benchmarks/claude/mixed-notes-2026-12-21-windows/plugin
node benchmarks/corpora/check-answers.mjs benchmarks/corpora/mixed-notes benchmarks/claude/mixed-notes-2026-12-21-windows/files benchmarks/claude/mixed-notes-2026-12-21-windows/plugin
node benchmarks/claude/summarize-runs.mjs benchmarks/claude/mixed-notes-2026-12-21-windows/files benchmarks/claude/mixed-notes-2026-12-21-windows/plugin
node benchmarks/followups.mjs benchmarks/claude/mixed-notes-2026-12-21-windows/plugin
```
