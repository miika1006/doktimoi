# Claude mixed-notes on Linux (development branch)

Claude Code 2.1.353, `claude-opus-5-5` at medium effort, Linux, Node 22.23.5, 19 December
2026. Doktimoi from the development branch at `4bc95d1` (0.20.4 plus the unreleased changes in
[the implementation plan](../../../docs/implementation-plan.md)) as a plugin, against the
agent's own file tools, five pairs on the pinned [mixed-notes corpus](../../corpora/mixed-notes/)
(24 questions, 4 with no documented answer). The two arms ran at the same time; the plugin arm
with `--debrief`, which runs after each measurement and does not count in it. Replaces the W11
run of the same day (`w11-mixed-notes-2026-12-19-linux`, at `d7fb962`, in git history before
this commit).

| Pair | Files tokens | Plugin tokens | Change |
| --- | ---: | ---: | ---: |
| 1 | 1,070,358 | 135,667 | −87.3% |
| 2 | 509,425 | 164,805 | −67.6% |
| 3 | 731,634 | 218,356 | −70.2% |
| 4 | 545,018 | 171,539 | −68.5% |
| 5 | 718,752 | 164,150 | −77.2% |
| Mean | 715,037 | 170,903 | −76.1% |
Every plugin run used fewer tokens than its pair. Model rounds: 17.8 with file tools, 5.0 with
the plugin; list-price cost estimate $0.64 against $0.40 per run. Against the W11 run the plugin
arm used 10% more tokens (155,413) in 1.2 more rounds, with 13 reads instead of 8; the
debriefs name follow-up reads of cut tables and late second batches (below).

**Accuracy** (`benchmarks/corpora/check-answers.mjs`): supported positives 88 with file tools
and 87 with the plugin of 100, review 10 in both, no false absence. Read by hand: mn-06 in two
file-tools answers and one plugin answer writes "29 December 2017" for 29.12.2017; plugin run 5
cites mn-01 from the Finnish twin page, which holds the same row; mn-21, "answered" in one
answer per arm, says there is no per-call price because use is free, a correct absence. One
real partial miss: plugin run 2 names the mn-18 sensor without its number 5122 (its debrief: it
skipped the suggested read). Counting checker false negatives as found: file tools 90, plugin
89 of 100, absent facts 20/20 in both. The W11 run had 90 and 91; mn-18 was found in all ten
answers there, so it is a single miss, not a confirmed one. The review items were not
hand-graded.

**Debriefs** (`plugin/*.debrief.txt`). Two runs held questions 21-24 for a later round instead
of sending a second batch at once (the session hint was reworded after these runs). Four name
a `partial output_cap` read hint that pointed at an unrelated range, such as a code sample,
and three a table cut off after its heading. One asked for the file holding a rare term the
first result lacked; the signal now names it ("First result lacks: 3.10.2017 (only in ...)").

`followups.mjs`: 18 batch and 13 read calls, every read of a suggested file, 109 of 161 status
lines `partial output_cap`.

```sh
node benchmarks/check-token-pairs.mjs 5 benchmarks/claude/mixed-notes-2026-12-19-linux/files benchmarks/claude/mixed-notes-2026-12-19-linux/plugin
node benchmarks/corpora/check-answers.mjs benchmarks/corpora/mixed-notes benchmarks/claude/mixed-notes-2026-12-19-linux/files benchmarks/claude/mixed-notes-2026-12-19-linux/plugin
node benchmarks/claude/summarize-runs.mjs benchmarks/claude/mixed-notes-2026-12-19-linux/files benchmarks/claude/mixed-notes-2026-12-19-linux/plugin
```
