# Claude Finnish statutes on Linux (0.21.0 development branch)

Claude Code 2.1.358, `claude-opus-5-6` at medium effort, WSL 2 Ubuntu 26.04 on a Windows 11 host,
Node 22.24.0, 31 December 2026. The pinned
[fi-law corpus](../../corpora/fi-law/), 21 answerable and 5 unanswerable questions. `files` ran the agent's own file tools on an unindexed copy,
`plugin` ran Doktimoi as a plugin with its hooks. Both arms ran at the same time from a clone of the
development branch at `a90f4174`, five pairs, without installed plugins, personal instructions or MCP
servers. Other benchmark sessions ran on the computer, so times are not comparable. Totals count provider
input and output, cached input once.
The plugin arm ran with `--debrief`, after each measurement and not counted.
Replaces `fi-law-2026-12-30-linux` at `b27d09c1`, made before a `read` of several references could print 28,000 bytes. It is in git
history at `c34c8457`.
The user name in paths and file listings is replaced with `user`.

| Pair | Files tokens | Plugin tokens | Change |
| --- | ---: | ---: | ---: |
| 1 | 510,763 | 361,112 | −29.3% |
| 2 | 646,642 | 383,662 | −40.7% |
| 3 | 547,523 | 445,164 | −18.7% |
| 4 | 479,834 | 244,563 | −49.0% |
| 5 | 636,171 | 270,056 | −57.5% |
| Total | 2,820,933 | 1,704,557 | −39.6% |
| Median | 547,523 | 361,112 | −34.0% |
| Mean | 564,187 | 340,911 | −39.6% |

Means per run, files → plugin: model rounds 6.4 → 4.6, tool calls 25.0 → 7.8, list-price
cost $1.63 → $1.21, denied attempts in all 4 → 0. Index setup 6.5 s.

**Accuracy.** Checker, equal in both arms: 70 supported, 35 for review, no false absence, absent facts
25 of 25, no invalid citation. The review items were read by hand, with the arm visible: the main answer is
right in 105 of 105 in both. The two-month period of regulated housing (fl-09), which the key does not ask for, is in every answer
of both arms. Answers the checker marked supported were not read by hand.

**The longer read.** Reads that stopped at the output limit fell from 9, with 17 references left out, to 4 with 10. Rounds fell from 4.8
to 4.6 and tokens by 8.1%, both within the spread between runs. The added passages shrank from 501,644 to 401,813 bytes in all.
Other small changes lie between the two versions too.

**Debriefs.** Three of the five agents asked fl-21 to fl-23 in English although the documents are in Finnish, and had to ask again.
All five name first excerpts that show a later paragraph or an exception instead of the first paragraph of the section.
The keys of fl-08, fl-09 and fl-20 leave out a transition period or how long a rate is in force.

```sh
node benchmarks/check-token-pairs.mjs 5 benchmarks/claude/fi-law-2026-12-31-linux/files benchmarks/claude/fi-law-2026-12-31-linux/plugin
node benchmarks/corpora/check-answers.mjs benchmarks/corpora/fi-law benchmarks/claude/fi-law-2026-12-31-linux/files benchmarks/claude/fi-law-2026-12-31-linux/plugin
node benchmarks/claude/summarize-runs.mjs benchmarks/claude/fi-law-2026-12-31-linux/files benchmarks/claude/fi-law-2026-12-31-linux/plugin
node benchmarks/followups.mjs benchmarks/claude/fi-law-2026-12-31-linux/plugin
```
