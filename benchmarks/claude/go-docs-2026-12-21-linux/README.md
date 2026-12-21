# go-docs, 2026-12-21 (Linux, Claude Code, development branch)

Go documentation in Markdown and HTML, 19 answerable and 5 unanswerable questions
([questions](../../corpora/go-docs/questions.json)). Claude Code 2.1.353 with claude-opus-5-5 at
medium effort, Ubuntu 26.04 in WSL 2 (Windows 11 host), Node 22.24.0, five pairs. Both arms ran
from a Linux clone of the development branch at `32de312` (code as `7c0e6e0`: definition lines and
the section metadata line), with no Doktimoi plugin installed and no Windows paths on PATH; the
plugin arm with `--debrief` (after the measured run, not counted). This corpus suggested none of
the changes since 0.20.3. It replaces `go-docs-2026-12-19-linux` (plugin at `0fc1a2a`, 187,286
tokens per run, go-18 missed in 2 of 5), now in git history.

| Pair | Files tokens | Doktimoi tokens | Saved |
| ---: | ---: | ---: | ---: |
| 1 | 786,931 | 258,035 | 67.2% |
| 2 | 646,231 | 193,335 | 70.1% |
| 3 | 890,537 | 187,612 | 78.9% |
| 4 | 655,411 | 238,776 | 63.6% |
| 5 | 732,106 | 166,760 | 77.2% |
| Sum | 3,711,216 | 1,044,518 | 71.9% |

`check-token-pairs.mjs 5 files plugin` passes. Means per run: list-price cost $0.647 → $0.440,
rounds 23.6 → 6.0, calls 50.0 → 6.6, agent time 95 s → 47 s.

**Accuracy.** Checker: supported 50 → 53, review 34 → 35 (not graded), value missing 10 → 2,
uncited 1 → 5, false absence 0 in both, negatives 25/25 stated absent in both, invalid citations
0. By hand:

- go-10 (value missing, files 5, Doktimoi 2): the key's number is "added in Go 1.21"; every answer
  gives the default (`auto`) and the `toolchain` directive. Checker false negative, found.
- go-11 (uncited, Doktimoi 5 and files 1): default `-pgo=auto` and `default.pgo` in the main
  package directory, cited from `doc/go1.21.md` or `doc/pgo.md`, which state it; found.
- Review items go-01, go-02, go-14, go-15, go-16, go-18 and go-19: found in all ten answers.
  go-18 now names `go mod init example/hello` from `getting-started.html` in 5 of 5 plugin answers
  (2 of 5 missed in the replaced run). go-16: every answer says the go command tries the next
  `GOPROXY` entry; the key's second clause, an error once no entries are left, is in 5 of 5
  file-tools answers and 0 of 5 plugin answers (also 0 of 5 in the replaced run). Counted as
  found in both, the same grading as before, but it is a repeated difference in completeness. The owner accepted it as an exception for this
  release on 21 December: the paragraph with the clause has none of the agents' fallback terms
  (404, 410), and a fix would mean tuning for this corpus.

So every graded item is found in both arms; the one gap is the go-16 second clause above.

**Debriefs** (`plugin/*.debrief.txt`): batches near 20 asks cut most answers (`partial
output_cap` on 133 of 172 status lines) and leads ask for a per-ask budget floor or the matched
line of a cut excerpt; asks with a leading-dash flag (`-fuzz`) seemed to match poorly; more than
20 asks per batch.

`followups.mjs`: 23 batch and 10 read calls, 10 reads of a suggested file, 17 later batches.

```sh
node benchmarks/check-token-pairs.mjs 5 benchmarks/claude/go-docs-2026-12-21-linux/files benchmarks/claude/go-docs-2026-12-21-linux/plugin
node benchmarks/corpora/check-answers.mjs benchmarks/corpora/go-docs benchmarks/claude/go-docs-2026-12-21-linux/files benchmarks/claude/go-docs-2026-12-21-linux/plugin
node benchmarks/claude/summarize-runs.mjs benchmarks/claude/go-docs-2026-12-21-linux/files benchmarks/claude/go-docs-2026-12-21-linux/plugin
node benchmarks/followups.mjs benchmarks/claude/go-docs-2026-12-21-linux/plugin
```
