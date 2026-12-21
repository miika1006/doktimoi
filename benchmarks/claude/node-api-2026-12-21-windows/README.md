# Claude node-api on Windows (development branch)

Claude Code 2.1.353, `claude-opus-5-5` at medium effort, Windows 11 Pro (10.0.26200), Node
26.13.0, 21 December 2026. Doktimoi from the development branch at `96099af` as a plugin, against
the agent's own file tools, five pairs on the Node.js API documentation (20 answerable and 5
unanswerable [questions](../../corpora/node-api/questions.json)). The plugin arm ran first, with
`--debrief` (after each measurement, not counted), then the file-tools arm; no installed
Doktimoi was on PATH (the runner checks). This corpus did not suggest the snake_case excerpt fix
(`dfc19b4`); it checks that the fix costs nothing elsewhere.

| Pair | Files tokens | Plugin tokens | Change |
| --- | ---: | ---: | ---: |
| 1 | 333,081 | 205,640 | −38.3% |
| 2 | 288,372 | 165,931 | −42.5% |
| 3 | 292,700 | 222,163 | −24.1% |
| 4 | 356,187 | 218,578 | −38.6% |
| 5 | 317,684 | 168,948 | −46.8% |
| Mean | 317,605 | 196,252 | −38.2% |

Every plugin run used fewer tokens than its pair. Model rounds: 9.8 with file tools, 4.6 with
the plugin; list-price cost estimate $0.44 against $0.42 per run; agent time 71 s against 49 s.

**Accuracy** (`benchmarks/corpora/check-answers.mjs`, review items read by hand): 70 supported and
30 review in both arms; every review item (na-09, na-10, na-11, na-13, na-17, na-18) is correct
by hand in all ten answers, so 100/100 in both arms; absent facts 25/25 in both. Invalid
citations 10 in both arms, the same key entries.

Three plugin calls were left to the permission prompt, correctly: two wrote the folder into a
shell variable (`D="..."; doktimoi batch "$D"`), one appended `--timeout 120000`, which is not a
Doktimoi option. Each was rerun in the approved form.

**Debriefs** (`plugin/*.debrief.txt`), in all five: version history kept in YAML `changes:`
blocks is left out of excerpts, so "did it change" questions take an extra round. Also: read
hints that point at another heading, excerpts that start below the sentence holding a default,
and a wish to combine `--ask` and a read range in one call.

`followups.mjs`: 19 batch and 9 read calls, 9 reads of a suggested file, 9 later batches, 84 of
145 status lines `partial output_cap`.

The Linux run of 19 December (`node-api-2026-12-19-linux`) is the same task on another OS.

```sh
node benchmarks/check-token-pairs.mjs 5 benchmarks/claude/node-api-2026-12-21-windows/files benchmarks/claude/node-api-2026-12-21-windows/plugin
node benchmarks/corpora/check-answers.mjs benchmarks/corpora/node-api benchmarks/claude/node-api-2026-12-21-windows/files benchmarks/claude/node-api-2026-12-21-windows/plugin
node benchmarks/claude/summarize-runs.mjs benchmarks/claude/node-api-2026-12-21-windows/files benchmarks/claude/node-api-2026-12-21-windows/plugin
node benchmarks/followups.mjs benchmarks/claude/node-api-2026-12-21-windows/plugin
```
