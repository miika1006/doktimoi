# Claude mixed-notes on Windows (development branch)

**Correction:** the plugin arm did not run the branch's CLI. The user-installed Doktimoi 0.20.4
plugin (installed on this machine since 3 November) had its `bin/` on the PATH of the Claude Code
session that started the runner, and the measured sessions inherited it ahead of the
`--plugin-dir` checkout, so every bare `doktimoi` command ran the released 0.20.4 CLI with the
branch's skill and hooks. The numbers below measure that combination, not `a2086b8`. The runner
now refuses plugin arms while such a copy is installed or on PATH; a rerun will replace this arm.

Claude Code 2.1.353, `claude-opus-5-5` at medium effort, Windows 11 Pro (10.0.26200), Node
26.13.0, 21 December 2026. Doktimoi from the development branch at `a2086b8` (0.20.4 plus the
unreleased changes in [the implementation plan](../../../docs/implementation-plan.md)) as a
plugin, against the agent's own file tools, five pairs on the pinned
[mixed-notes corpus](../../corpora/mixed-notes/) (24 questions, 4 with no documented answer).
The arms ran one after the other; the plugin arm with `--debrief`, which runs after each
measurement and does not count in it. Replaces the Windows plugin arm of 9 December
(`plugin-mixed-notes-2026-12-09-windows`, 0.17.0, three runs, in git history before this
commit).

| Pair | Files tokens | Plugin tokens | Change |
| --- | ---: | ---: | ---: |
| 1 | 572,757 | 321,454 | −43.9% |
| 2 | 537,836 | 236,560 | −56.0% |
| 3 | 439,505 | 230,965 | −47.4% |
| 4 | 515,194 | 253,766 | −50.7% |
| 5 | 627,451 | 164,367 | −73.8% |
| Mean | 538,549 | 241,422 | −55.2% |

Every plugin run used fewer tokens than its pair. Model rounds: 11.8 with file tools, 5.2 with
the plugin; list-price cost estimate $0.63 against $0.53 per run; agent time 76 s against 61 s.

**Accuracy** (`benchmarks/corpora/check-answers.mjs`, then every flagged and review item read by
hand). The checker gives file tools 90 supported and 10 review, the plugin 83 supported, 6
review, 9 uncited and 2 value missing. By hand:

- Uncited, all checker false negatives: mn-01, mn-13, mn-19 and mn-24 cite the Finnish twin page
  (`ohjeita.md`, `afir.md`), which holds the same content; mn-18 in run 3 is the partial below.
- mn-06 in plugin run 3 writes "29 December 2017" for 29.12.2017: found.
- mn-21, "answered" in file-tools run 4, says there is no per-call price because use is free, a
  correct absence.
- The review items (mn-19 and mn-24 in every answer) are correct in both arms.
- **One confirmed partial miss: mn-18.** Plugin runs 3 and 5 name the sensor
  `KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1` without its number 5122; every file-tools answer has both.
  The Linux run of 19 December missed it once in five, so the repeat confirms it.

Counting checker false negatives as found: file tools 100, plugin 98 of 100 positives (mn-18
half-answered twice); absent facts 20/20 in both arms.

**Why mn-18 is missed.** The run 5 batch is reproduced offline. Alone, the ask
`LAM keskinopeus 5 min suunta 1 anturi` returns the `lam.md` table with the 5122 row first.
Among the 24 asks of the first batch it ends `partial output_cap`: the excerpt keeps the table
header (`lam.md:48-49`) and row 53 (sensor 5058, which has the words "5 min"), not row 50, whose
"5" and "min" are only inside the identifier `KESKINOPEUS_5MIN_LIUKUVA_SUUNTA1`. The read hint
then points at `tieliikenne.md:246-259`, not at the cut table. Both debriefs say the agent
answered from the name it had and did not read the row.

**Debriefs** (`plugin/*.debrief.txt`) name the same leads as the Linux run: read hints that
point at unrelated ranges (code samples returned twice), tables cut after their heading,
evidence from a translated twin page when the question's language has its own page.

`followups.mjs`: 19 batch and 14 read calls, 12 reads of a suggested file, 11 later batches,
98 of 149 status lines `partial output_cap`.

```sh
node benchmarks/check-token-pairs.mjs 5 benchmarks/claude/mixed-notes-2026-12-21-windows/files benchmarks/claude/mixed-notes-2026-12-21-windows/plugin
node benchmarks/corpora/check-answers.mjs benchmarks/corpora/mixed-notes benchmarks/claude/mixed-notes-2026-12-21-windows/files benchmarks/claude/mixed-notes-2026-12-21-windows/plugin
node benchmarks/claude/summarize-runs.mjs benchmarks/claude/mixed-notes-2026-12-21-windows/files benchmarks/claude/mixed-notes-2026-12-21-windows/plugin
node benchmarks/followups.mjs benchmarks/claude/mixed-notes-2026-12-21-windows/plugin
```
