# Claude pdf-office on Linux (0.21.0 development branch)

Claude Code 2.1.358, `claude-opus-5-6` at medium effort, WSL 2 Ubuntu 26.04 on a Windows 11 host,
Node 22.24.0, 31 December 2026. The pinned
[pdf-office corpus](../../corpora/pdf-office/), 16 PDF, Word and Excel files, 19 answerable and 5
unanswerable questions. `files` ran the agent's own file tools on an unindexed copy,
`plugin` ran Doktimoi as a plugin with its hooks. Both arms ran at the same time from a clone of the
development branch at `a90f4174`, five pairs, without installed plugins, personal instructions or MCP
servers. Other benchmark sessions ran on the computer, so times are not comparable. Totals count provider
input and output, cached input once.
The plugin arm ran with `--debrief`, after each measurement and not counted.
Replaces `pdf-office-2026-12-30-linux` at `b27d09c1`, made before a `read` of several references could print 28,000 bytes. It is in git
history at `c34c8457`.
The user name in paths and file listings is replaced with `user`, and page images and PDF files that the
file-tools arm loaded are replaced with their length and SHA-256.

| Pair | Files tokens | Plugin tokens | Change |
| --- | ---: | ---: | ---: |
| 1 | 308,137 | 116,977 | −62.0% |
| 2 | 528,080 | 231,794 | −56.1% |
| 3 | 401,799 | 194,223 | −51.7% |
| 4 | 1,106,623 | 207,582 | −81.2% |
| 5 | 218,051 | 194,532 | −10.8% |
| Total | 2,562,690 | 945,108 | −63.1% |
| Median | 401,799 | 194,532 | −51.6% |
| Mean | 512,538 | 189,022 | −63.1% |

Means per run, files → plugin: model rounds 8.2 → 3.8, tool calls 21.2 → 5.4, list-price
cost $1.39 → $0.74, denied attempts in all 33 → 0. Index setup 102.5 s.

**Accuracy.** Checker, file tools → plugin: supported 65 of 95 and review 30 in both, value missing 0, no
false absence, no invalid citation, absent facts 20 → 21 of 25. The review items were read by hand, with the arm visible: the main
answer is right in 95 of 95 in both. The production system that must be in scope at publication (po-05) is in every answer of both arms.
Answers the checker marked supported were not read by hand, apart from po-05.

**po-24** asks for a reward that no document names. The task wants "NOT DOCUMENTED" there. One plugin answer of 5 and no file-tools
answer says so. The others open with "None" and add that the template only suggests an optional statement of no payment. Two of them,
both of the plugin, do not say that no amount is given. In the runs of 30 December these counts were 1, 0 and 2.
By the [rule for this question](../../corpora/pdf-office/README.md) all ten answers are right.

**The longer read.** Reads that stopped at the output limit fell from 8, with 20 references left out, to none. Rounds fell from 4.0 to
3.8 and tokens by 5.7%, both within the spread between runs. The added passages shrank from 344,517 to 279,389 bytes in all.
Other small changes lie between the two versions too.

**Debriefs.** All five agents found excerpts of the first batch that stop short of the value: the first rows of a table instead of the
row asked for, or a heading without its text. All five also say that `partial output_cap` stands on nearly every question
and so does not help them choose what to open.

The key of po-04 rests on a directive that a later document in the corpus revokes.

```sh
node benchmarks/check-token-pairs.mjs 5 benchmarks/claude/pdf-office-2026-12-31-linux/files benchmarks/claude/pdf-office-2026-12-31-linux/plugin
node benchmarks/corpora/check-answers.mjs benchmarks/corpora/pdf-office benchmarks/claude/pdf-office-2026-12-31-linux/files benchmarks/claude/pdf-office-2026-12-31-linux/plugin
node benchmarks/claude/summarize-runs.mjs benchmarks/claude/pdf-office-2026-12-31-linux/files benchmarks/claude/pdf-office-2026-12-31-linux/plugin
node benchmarks/followups.mjs benchmarks/claude/pdf-office-2026-12-31-linux/plugin
```
