# Claude node-api on Windows (development branch)

Claude Code 2.1.353, `claude-opus-5-5` at medium effort, Windows 11 Pro (10.0.26200), Node
26.13.0, 21 December 2026, five pairs on the Node.js API documentation (20 answerable and 5
unanswerable [questions](../../corpora/node-api/questions.json)). `files` ran the agent's own file
tools at `ddec57d`; `plugin` loaded Doktimoi from the development branch at `7c0e6e0` as a plugin,
with `--debrief` (after each measurement, not counted). The runner was the same for both arms, and
no installed Doktimoi was on PATH (the runner checks). This corpus suggested neither the snake_case
excerpt fix nor the definition lines; it is their confirmation corpus. Its debriefs suggested the
section metadata line (`7c0e6e0`), so this run checks that change for regressions but does not
confirm it. Earlier plugin arms of this folder are in git history: `ddec57d` (before the
definition lines), `58c389d` and `ae4783a` (status-line pointers), `3261c57` (definition lines at
`deb477f`, 152,678 tokens per run, before the metadata line).

| Pair | Files tokens | Plugin tokens | Change |
| --- | ---: | ---: | ---: |
| 1 | 333,081 | 165,270 | −50.4% |
| 2 | 288,372 | 276,434 | −4.1% |
| 3 | 292,700 | 156,102 | −46.7% |
| 4 | 356,187 | 121,348 | −65.9% |
| 5 | 317,684 | 117,352 | −63.1% |
| Mean | 317,605 | 167,301 | −47.3% |

Every plugin run used fewer tokens than its pair. Model rounds: 9.8 with file tools, 4.0 with
the plugin; list-price cost estimate $0.44 against $0.40 per run; agent time 71 s against 46 s.
Pair 2 took three follow-up rounds after read hints pointed at unrelated ranges (na-17, na-01);
without it the plugin mean is 140,018. The median run is 156,102 against 160,974 for the arm
before the metadata line, so the difference is within run-to-run variation. The plugin arm before
the definition lines (`ddec57d`) used 196,252 tokens per run.

**Accuracy** (`benchmarks/corpora/check-answers.mjs`, review items read by hand): 70 supported and
30 review in both arms; every review item (na-09, na-10, na-11, na-13, na-17, na-18) is correct
by hand in all ten answers, so 100/100 in both arms; absent facts 25/25 in both. Invalid
citations 10 in both arms, the same key entries. na-05 ("did it ever change") names the
v13.13.0 change from 8 KiB to 16 KiB in all five plugin answers, as in the arm before the
metadata line and in all five file-tools answers: the line saved no accuracy here.

**Debriefs** (`plugin/*.debrief.txt`): all five saw the `[Section metadata: ...]` lines. For
na-05 the first hit is `http.md`, whose section has no `changes:` entry; the history is under the
`cli.md` flag, so four runs still spent part of a later batch on it. Their suggestions: rank or
point at a sibling section whose metadata has `changes:` when the ask is about history. Also,
as before: read hints that point at unrelated ranges (pair 2), and combining `--ask` and a read
range in one call.

`followups.mjs`: 18 batch and 6 read calls, 6 reads of a suggested file, 9 later batches, 92 of
148 status lines `partial output_cap`.

The Linux run of 19 December (`node-api-2026-12-19-linux`) is the same task on another OS.

```sh
node benchmarks/check-token-pairs.mjs 5 benchmarks/claude/node-api-2026-12-21-windows/files benchmarks/claude/node-api-2026-12-21-windows/plugin
node benchmarks/corpora/check-answers.mjs benchmarks/corpora/node-api benchmarks/claude/node-api-2026-12-21-windows/files benchmarks/claude/node-api-2026-12-21-windows/plugin
node benchmarks/claude/summarize-runs.mjs benchmarks/claude/node-api-2026-12-21-windows/files benchmarks/claude/node-api-2026-12-21-windows/plugin
node benchmarks/followups.mjs benchmarks/claude/node-api-2026-12-21-windows/plugin
```
