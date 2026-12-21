# Claude node-api on Windows (development branch)

Claude Code 2.1.353, `claude-opus-5-5` at medium effort, Windows 11 Pro (10.0.26200), Node
26.13.0, 21 December 2026, five pairs on the Node.js API documentation (20 answerable and 5
unanswerable [questions](../../corpora/node-api/questions.json)). `files` ran the agent's own file
tools at `ddec57d`; `plugin` loaded Doktimoi from the development branch at `deb477f` as a plugin,
with `--debrief` (after each measurement, not counted). The runner was the same for both arms, and
no installed Doktimoi was on PATH (the runner checks). This corpus suggested neither the snake_case
excerpt fix nor the definition lines; it is their confirmation corpus. Earlier plugin arms of this
folder are in git history: `ddec57d` (before the definition lines), `58c389d` and `ae4783a`
(status-line pointers).

| Pair | Files tokens | Plugin tokens | Change |
| --- | ---: | ---: | ---: |
| 1 | 333,081 | 164,672 | −50.6% |
| 2 | 288,372 | 160,974 | −44.2% |
| 3 | 292,700 | 166,001 | −43.3% |
| 4 | 356,187 | 123,272 | −65.4% |
| 5 | 317,684 | 148,469 | −53.3% |
| Mean | 317,605 | 152,678 | −51.9% |

Every plugin run used fewer tokens than its pair. Model rounds: 9.8 with file tools, 3.8 with
the plugin; list-price cost estimate $0.44 against $0.39 per run; agent time 71 s against 48 s.
The plugin arm before the definition lines (`ddec57d`) used 196,252 tokens per run.

**Accuracy** (`benchmarks/corpora/check-answers.mjs`, review items read by hand): 70 supported and
30 review in both arms; every review item (na-09, na-10, na-11, na-13, na-17, na-18) is correct
by hand in all ten answers, so 100/100 in both arms; absent facts 25/25 in both. Invalid
citations 10 in both arms, the same key entries. The `58c389d` plugin arm missed the default pool
size in na-16 once; its debrief traces that to the agent's own ask, and the two later arms
answer it in all ten runs.

**Debriefs** (`plugin/*.debrief.txt`), in all five: version history kept in YAML `changes:`
blocks is left out of excerpts, so "did it change" questions take an extra round. Also: read
hints that point at unrelated ranges, and a wish to combine `--ask` and a read range in one
call. None mentions the definition lines.

`followups.mjs`: 17 batch and 8 read calls, 7 reads of a suggested file, 7 later batches, 81 of
139 status lines `partial output_cap`.

The Linux run of 19 December (`node-api-2026-12-19-linux`) is the same task on another OS.

```sh
node benchmarks/check-token-pairs.mjs 5 benchmarks/claude/node-api-2026-12-21-windows/files benchmarks/claude/node-api-2026-12-21-windows/plugin
node benchmarks/corpora/check-answers.mjs benchmarks/corpora/node-api benchmarks/claude/node-api-2026-12-21-windows/files benchmarks/claude/node-api-2026-12-21-windows/plugin
node benchmarks/claude/summarize-runs.mjs benchmarks/claude/node-api-2026-12-21-windows/files benchmarks/claude/node-api-2026-12-21-windows/plugin
node benchmarks/followups.mjs benchmarks/claude/node-api-2026-12-21-windows/plugin
```
