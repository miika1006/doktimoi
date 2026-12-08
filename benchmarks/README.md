# Agent benchmark

The benchmark measures a whole assistant task, including the context each model round
re-sends, rather than the size of one tool response. Only the latest run per agent, OS and
retrieval mode is kept; older runs are in git history. Claude Code results are Doktimoi
0.16.0 on macOS and partly on Windows (marked per row), otherwise 0.15.7; the Codex results
are from older versions.

## Claude Code, Windows

`claude-opus-5-5` at medium effort, Windows 11, Node 26.13.0. Means of three runs; total
tokens are provider input plus output with cached input counted once. The Kubernetes
Doktimoi arms ran on 0.16.0 with Claude Code 2.1.337 on 8 December 2026, with real-time
antivirus scanning on; the other Doktimoi runs are 0.15.7 on Claude Code 2.1.332 of
30 November with scanning off. Control runs are noted per task.

| Task | Without Doktimoi | With Doktimoi | Tokens | Cost | Accuracy |
| --- | ---: | ---: | ---: | ---: | --- |
| [Receipt question, everyday setup](#everyday-configuration) (0.15.7) | 502,855 | 233,334 | −53.6% | −34.2% | 3/3 exact with, 2/3 without |
| [Receipt question, batched file tools](claude/receipts-doktimoi-0157-2026-11-30-windows/README.md) (0.15.7) | 379,516 | 180,513 | −52.4% | −27.4% | 3/3 exact with, 2/3 without |
| [Kubernetes production review, batched file tools](claude/kube-doktimoi-2026-12-08-windows/README.md) (0.16.0) | 953,057 | 361,115 | −62.1% | −21.0% | 13/18 with, 13/18 without |
| [Same review, forced hybrid search](claude/hybrid-0157-2026-11-30-windows/README.md) (0.15.7) | 953,057 | 454,440 | −52.3% | −23.2% | 12/18 with, 13/18 without |
| [Same review, semantic index offered (auto)](claude/kube-auto-2026-12-08-windows/README.md) (0.16.0) | 953,057 | 460,514 | −51.7% | −22.8% | 12/18 with, 13/18 without; no run used it |
| [Held-out batch-platform review](claude/heldout-0157-2026-11-30-windows/README.md) (0.15.7) | 695,069 | 588,337 | −15.4% | −10.9% | ten sections, valid citations in all six |
| [Meeting question (fi)](claude/meeting-0157-2026-11-30-windows/README.md) (0.15.7) | 290,713 | 193,349 | −33.5% | −18.4% | all six cover the three cases |

### Production review

The [file-tool controls](claude/batch-2026-11-23-windows/README.md) ran on 23 November
with Claude Code 2.1.326: ordinary Read/Grep/Glob and the same tools with a one-sentence
batching instruction, rotated. Doktimoi with that same instruction ran later, unpaired:
0.15.7 hybrid a week later, 0.16.0 on 8 December with Claude Code 2.1.337.

| Arm | Total tokens | vs ordinary | vs batched files | Cost | Agent time | Model rounds | Screened qualifications |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Ordinary file tools (Read/Grep/Glob) | 1,408,986 | — | — | $0.98 | 131.5 s | 23.3 | 12/18 |
| Batched file tools | 953,057 | −32.4% | — | $0.89 | 128.7 s | 14.7 | 13/18 |
| [Batched Doktimoi 0.16.0](claude/kube-doktimoi-2026-12-08-windows/README.md) | 361,115 | −74.4% | −62.1% | $0.71 | 81.8 s | 6.0 | 13/18 |
| [Same, semantic index offered (auto), 0.16.0](claude/kube-auto-2026-12-08-windows/README.md) | 460,514 | −67.3% | −51.7% | $0.69 | 83.0 s | 7.0 | 12/18 |
| [Same, forced hybrid search, 0.15.7](claude/hybrid-0157-2026-11-30-windows/README.md) | 454,440 | −67.7% | −52.3% | $0.69 | 100.7 s | 7.3 | 12/18 |

Batching alone saved a third of the tokens but 8.5% of the cost; cost falls less than
tokens because re-sent context is read from the cache at a low price. "Screened
qualifications" counts six decision-relevant conditions in each of three answers
([qualifier-check.mjs](claude/qualifier-check.mjs)); every answer also has ten sections
and only existing citation ranges, and every answer ran over the requested word range.
The memos were not reviewed claim by claim. Rerunning the unchanged 0.14.8 Doktimoi arm
on Claude Code 2.1.332 used about 10% more tokens than on 2.1.326, so the week between
the arms moves this comparison by about that much. On this English keyword task the
forced hybrid search used more tokens and met fewer conditions than lexical search. With
the index only offered, no 0.16.0 run used it: every lexical search had a full match, and
the skill suggests `--mode auto` only when one does not, so that row is lexical search with
run-to-run spread (343k–532k tokens). Embedding the corpus on the integrated Radeon 780M
(Vulkan) took at most 12.9 minutes. The 0.15.7 lexical arm (342,817 tokens, 14/18) is in
git history at `f80c8cc`.

### Semantic fallback

Whether `--mode auto` helps on the Finnish/English [mixed-notes](corpora/mixed-notes/README.md)
corpus: 24 questions, three runs per arm, Doktimoi 0.16.1, 8 December
([lexical](claude/corpus-mixed-notes-doktimoi-2026-12-08-windows/README.md),
[semantic index offered](claude/corpus-mixed-notes-auto-2026-12-08-windows/README.md)).

| Arm | Fallback fired per run | Total tokens | Cost | Model rounds | Positives, screen | Positives, hand check | Negatives |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Doktimoi, lexical | 0 | 312,437 | $0.57 | 5.0 | 57/60 | 60/60 | 12/12 |
| Same, semantic index offered | 0 | 365,894 | $0.58 | 5.7 | 56/60 | 60/60 | 12/12 |
| [Same, auto as the default mode](claude/corpus-mixed-notes-autodefault-2026-12-08-windows/README.md) (test, not shipped) | 6–8 | 335,829 | $0.56 | 5.3 | 55/60 | 59/60 + 1 partial | 12/12 |

The hand check reads every answer the screen did not mark supported; most of them cite the
other-language version of the expected page. No agent used `--mode auto` when it was only
offered, although ten outputs suggested it. Making it the default let the fallback run on its
own, about seven times per run, with about two results per run labelled as matching only by
meaning; it answered nothing the lexical arm missed, and the token difference is within the
spread between runs (233k–394k). **Semantic search is therefore not recommended for now.**
Without an agent, auto search
on the same questions shows when it would help: with keyword queries lexical already finds all
20 sources and the fallback never fires; with each full question as one query it fires every
time and finds 18 against lexical's 15. It does not bridge languages: English questions about
Finnish-only posts miss in every mode, and agents found those posts with Finnish keywords.

### Receipt comparison

The English [receipt comparison](finnish-dispatch/receipts.en.md) of the Finnish archive
has an exact nine-field answer key. The [file-tool arms](claude/receipts-0154-2026-11-30-windows/README.md)
ran on 30 November with Claude Code 2.1.332, rotated in three pairs.

| Arm | Exact answers | Total tokens | vs ordinary | vs batched files | Cost | Agent time | Model rounds |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Ordinary file tools | 2/3 | 329,440 | — | — | $0.33 | 27.1 s | 6.7 |
| Batched file tools | 2/3 | 379,516 | +15.2% | — | $0.31 | 31.9 s | 8.0 |
| [Batched Doktimoi 0.15.7](claude/receipts-doktimoi-0157-2026-11-30-windows/README.md) | 3/3 | 180,513 | −45.2% | −52.4% | $0.23 | 17.7 s | 4.0 |

Every Doktimoi run ran `files`, sent one v1 comparison request built from the listed
field labels and answered from it. Both failed control answers had correct values but
prose outside the required JSON. The benchmark tells the Doktimoi arm to use the skill.

#### Everyday configuration

The same task also ran in the maintainer's own Claude Code setup, with many plugins and
connectors and a global rule to batch independent tool calls, so each round re-sent
about 62,000 tokens of fixed context. The prompt did not mention Doktimoi. With the
plugin disabled on a copy without an index, three runs used 502,855 tokens, 6.7 rounds,
$0.53 and 28.4 s on average (2/3 exact; the third had correct values with prose after
the JSON). With Doktimoi 0.15.7 the session-start hint led every run to load the skill
and run `files` in its first round; three runs used 233,334 tokens (−53.6%), 3.3 rounds,
$0.35 (−34.2%) and 15.8 s, all 3/3 exact, with no tool errors. Two runs answered from
one v1 request in three rounds; one took a fourth. The control runs ran earlier the same
day. These traces show the private configuration and are not published.

### Other tasks

Three alternating pairs each, neither arm with a batching instruction.

| Task | Arm | Total tokens | vs control | Agent time | Cost | Model rounds |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| [Held-out batch platform](claude/heldout-0157-2026-11-30-windows/README.md) | Read/Grep/Glob control | 695,069 | — | 96.6 s | $0.73 | 11.3 |
| | Doktimoi 0.15.7 | 588,337 | −15.4% | 80.4 s | $0.65 | 9.3 |
| [Meeting question (fi)](claude/meeting-0157-2026-11-30-windows/README.md) | Read/Grep/Glob control | 290,713 | — | 50.4 s | $0.36 | 6.0 |
| | Doktimoi 0.15.7 | 193,349 | −33.5% | 47.0 s | $0.30 | 4.3 |

The held-out saving is far smaller than the 48.5% measured with 0.14.2 on 16 November,
mainly because the control now needs half the tokens. Its Doktimoi runs varied from
352,003 to 844,055 tokens, and two of them recovered from one operation error each (a
misplaced v1 key and a linked page the pinned corpus leaves out).

The [competitor comparison](claude/competitors-2026-11-16/README.md) (QMD, Meme, QMD
Search, library-docs, GBrain and doc-search on the production task) is incomplete and
discontinued; no further comparisons against other tools are planned. Checks on this
machine for 0.16.0: [336 tests passed, 7 skipped](claude/tests-0160-windows.log) (OCR
tests off, semantic package installed) and `validate-retrieval.mjs` 20/20; for 0.15.7 the
[passage retrieval checks](claude/retrieval-0157-2026-11-30-windows/README.md).

## Claude Code, macOS

Doktimoi 0.16.0, Claude Code 2.1.332, `claude-opus-5-5` at medium effort, macOS 26.6.2
(Apple silicon), Node 26.13.0, 7 December 2026, means of three runs per arm in the same clean
setup as on Windows. "Without" is batched file tools where the task ran the batched study,
otherwise ordinary file tools. The Doktimoi arms ran with the SKILL.md shortened after the
ablation (R3, `63d3ea7`), in their own folders; the controls are linked.

| Task | Without Doktimoi | With Doktimoi 0.16.0 | Tokens | Cost | Rounds | Accuracy |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| [Kubernetes production review, batched file tools](claude/kube-2026-12-07-macos/README.md) | 751,428 | 429,161 | −42.9% | −12.0% | 13.3 → 7.3 | **14/18 with, 15/18 without** |
| [Receipt question, batched file tools](claude/receipts-2026-12-07-macos/README.md) | 323,597 | 299,013 | **−7.6%** | **+17.2%** | 8.3 → 6.5 | 3/3 exact both (one Doktimoi run failed the audit) |
| [Held-out batch-platform review](claude/heldout-2026-12-07-macos/README.md) | 1,159,883 | 360,671 | −68.9% | −28.3% | 21.3 → 6.3 | valid citations and PSA gap in all six |
| [Meeting question (fi)](claude/meeting-2026-12-07-macos/README.md) | 335,060 | 175,253 | −47.7% | −19.5% | 7.3 → 4.3 | all six cover the three cases |

Against ordinary file tools the Kubernetes review saved 65.5% (1,244,215 tokens, 15/18) and
the receipt question 10.5% (334,093 tokens, 2/3 exact). Two results are negative. The
Kubernetes Doktimoi arm met one condition fewer than either control (one run dropped the
StatefulSet gate; 0.15.7 on Windows also met 14/18). The receipt question saved little
and cost more: the macOS controls answered it in about 8 rounds, and every Doktimoi run spent a
round listing the folder with `find` before `files`.

SKILL.md ablation (R3, evidence in `a08fbe2`): eleven variants, each without one block, ran
three times on the Kubernetes review and the receipt question. Removing the results-format
bullet, the `--mode exact` bullet, the feature-planning pointer or the "When the folder does
not say" section cost no accuracy, rounds or tokens; every other block did, on at least one
task. Without those four blocks, and with "up to 6 questions per call, every call you can
write in one message" instead of "3–4 per call", the body fell from 1,248 to 936 tokens
(target 900). Against the same tasks with the longer skill: held-out −30%, receipts −5%,
meeting −5%, Kubernetes +21% (its runs spread from 355k to 528k tokens), accuracy equal.

## Claude Code plugin arm, macOS

The development branch against 0.15.15 as a real plugin: hooks, the Skill tool and
`bin/doktimoi` live, and a prompt that does not name doktimoi. `claude-opus-5-5` at medium
effort, macOS 26.6.2, Node 26.13.0, 7 December 2026, means of three runs per arm. The branch
ran at `a39e54f` (version string still 0.15.15, Claude Code 2.1.326) except the held-out
review, rerun with the shortened SKILL.md (`63d3ea7`, Claude Code 2.1.332). The 0.15.15 runs
were removed after the decision and are in `c9584d8`.

| Task | 0.15.15 | Branch | Tokens | Cost | Rounds | Accuracy |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| [Kubernetes review, batched](claude/kube-plugin-after-2026-12-07-macos/README.md) | 443,150 | 420,131 | −5.2% | −8.8% | 7.3 → 6.3 | 13/18 branch, 12/18 before |
| [Receipt question, batched](claude/receipts-plugin-after-2026-12-07-macos/README.md) | 231,642 | 218,369 | −5.7% | −1.5% | 6.0 → 5.7 | 3/3 exact both |
| [Meeting question (fi)](claude/meeting-plugin-after-2026-12-07-macos/README.md) | 197,204 | 164,246 | −16.7% | +4.4% | 4.7 → 3.7 | all six cover the three cases |
| [Held-out review](claude/heldout-plugin-2026-12-07-macos/README.md) | 399,478 | 439,195 | **+9.9%** | **+14.4%** | 7.0 → 7.0 | valid citations in all six; PSA gap named 3/3 both |

Every branch run searched in its first round and loaded the skill unprompted. The held-out
review got more expensive: at `a39e54f` it used 510,881 tokens (+27.9%), and a same-day bisect
tied the extra follow-up calls to `4120f05`, whose "3–4 questions per call" made agents send
serial rounds. The shortened SKILL.md brings it to 439,195, still 9.9% above 0.15.15 (runs on
this task spread by about ±150k tokens). The T4 stop rule did not shorten the search for
absent pages on either task; the shortened SKILL.md no longer teaches it.

## Codex, macOS

**Older versions.** Codex runs on the Mac and has not been rerun on 0.15.7; these results
are from Doktimoi 0.14.4–0.14.7, before v1 requests, `files` and the record field labels.

The [22 November M1 study](codex/mac-2026-11-22/README.md) ran three fresh Codex sessions per arm and task on `gpt-6.1-sol`. Means below use provider input plus output. The Doktimoi arm used lexical retrieval and the same batching instruction as the batched file control.

| Task | Ordinary files | Batched files | Batched Doktimoi | Doktimoi version | Doktimoi vs batched files |
| --- | ---: | ---: | ---: | --- | ---: |
| Kubernetes production review | 353,923 | 274,694 | 238,710 | 0.14.4 | −13.1% |
| Kubernetes batch platform | 313,040 | 247,890 | 234,650 | 0.14.4 | −5.3% |
| Finnish archive decision | 126,907 | 111,329 | 139,467 | 0.14.4 | +25.3% |
| English receipt comparison of Finnish sources | 88,252 | 105,266 | 151,115 | 0.14.7 | +43.6% |

The hybrid runs used 0.14.4 for both Kubernetes tasks, 0.14.6 for the Finnish archive decision and 0.14.7 for the receipt comparison. [Version evidence](codex/mac-2026-11-22/README.md#doktimoi-versions)

All nine lexical/control answers to the Finnish shipment question matched the reference values and sources. In the English receipt comparison ordinary file tools got 1/3 exactly right, batched files and Doktimoi each got 3/3. The two Kubernetes reviews are open-ended. The [answer review](codex/mac-2026-11-22/quality.md) records omitted prerequisites and imprecise citations. The study includes hybrid measurements, agent times, actual model rounds, setup costs and competitor traces. The [native QMD comparison](codex/skill-comparison-2026-11-15/README.md) used an earlier workflow.

OCR converter measurements are in [ocr/2026-11-15](ocr/2026-11-15/).

## Tasks and corpus

[task.md](task.md) asks for a 900–1400-word production-design review of ten interacting
Kubernetes topics with cited source ranges, separating guarantees, configuration,
prerequisites and unknowns. [heldout-task.md](heldout-task.md) is a second ten-question
review (a multi-team batch platform) written after all workflow changes.
[meeting-question.fi.md](meeting-question.fi.md) is one Finnish meeting question; the
ten-section checker does not apply to it. Select a task with `--task PATH`; the runner
records its hash.

The [example corpus](../examples/kubernetes/README.md) holds 409 unchanged Kubernetes
v1.32 Markdown files (8,513,875 bytes) with pinned revision, license and SHA-256 hashes.
Linked shorter pages and images are intentionally absent. The [second corpus](finnish-dispatch/README.md) contains 441 Finnish sources including Word, Excel and scan images. It has an exact answer key and a separate bilingual passage lookup test.

## Measurement

- Each run is a fresh process and context on a fresh copy of only the pinned sources.
  Codex runs ignore user config and rules; Claude runs load only project settings and
  allow-list tools. No expected answer or rubric is in the prompt. Pair order alternates.
- The control uses the agent's own file tools; the Doktimoi arm loads the real SKILL.md
  and uses its CLI. Competitor arms read the competitor's own SKILL.md and may run only
  its configured commands plus targeted reads; adapters are in each study's `configs/`.
- The plugin arm (Claude Code only) runs this checkout as a plugin (`--plugin-dir`). Its
  hooks, the Skill tool and the `bin/doktimoi` launcher are live, and the allow-list,
  denies and limits are the Doktimoi arm's. The prompt names the prebuilt index but not
  doktimoi or SKILL.md, so the session context must lead the agent to the skill, as it
  would for a user. The audit counts Skill loads, launcher commands (only the hook can
  approve them) and refused calls. Results: [plugin arm, macOS](#claude-code-plugin-arm-macos).
- **Total tokens = provider input + output.** Cached input is part of input and counted
  once; reasoning is part of output. Index building is timed separately, never in agent time.
- Every run keeps its prompt, answer, raw events, stderr, timings and hashes. The trace
  audit flags tools outside the arm, content searches that bypass it, failed or denied
  calls and empty searches; it is a check, not a security boundary.

## Correctness

[validation-queries.json](validation-queries.json) defines 20 expected passages;
[validate-retrieval.mjs](validate-retrieval.mjs) checks they are in the top ten lexical hits
and that exact-mode lines and reads match the originals. On 0.15.7
([retrieval checks](claude/retrieval-0157-2026-11-30-windows/README.md)) lexical and auto
mode (lexical first, meaning only when no passage has every term) scored 20/20 at the
same cost and hybrid 19/20: semantic fusion can demote precise lexical evidence. On the
bilingual Finnish-archive lookups auto found 5/8 passages against 4/8 lexical and 2/8
hybrid. [check-answers.mjs](check-answers.mjs) checks answer
structure and that every cited range exists, which is not proof that a claim is supported;
answers were also screened for the decision-relevant qualifications
([qualifier-check.mjs](claude/qualifier-check.mjs), [rubric](codex/quality-review.md)).

## Reproduce

```sh
npm ci --prefix skills/doktimoi
node benchmarks/validate-retrieval.mjs
node benchmarks/agent-benchmark.mjs --agent claude --output benchmarks/claude/NEW_DIR --pairs 3
node benchmarks/check-answers.mjs benchmarks/claude/NEW_DIR
node benchmarks/claude/summarize-runs.mjs benchmarks/claude/NEW_DIR
```

Use `--arm batch-study` (either agent) for the three-arm batching comparison and `--arm batch-doktimoi` to rerun its Doktimoi arm, `--arm plugin` (Claude only) for the plugin arm, or `--arm batch-plugin` for the plugin arm with the batching prompt that `batch-doktimoi` uses. Use `--task PATH` for another task, `--competitor CONFIG --arm
competitor` for a competitor and, with consent to a local model, `--retrieval hybrid
--prepared DIR` for a prepared semantic index, or `--retrieval auto --prepared DIR` (the prompt
names no mode; the audit records each auto search's fallback; auto never embeds by itself).
`--arm subagent` or `batch-subagent` (Claude only) delegates retrieval to a sub-agent on
`--subagent-model` (default `haiku`) and reports tokens per model. `--corpus
benchmarks/corpora/NAME --task benchmarks/corpora/NAME/task.md` runs a held-out corpus, graded
with `node benchmarks/corpora/check-answers.mjs benchmarks/corpora/NAME DIR`.
`--offline-replay exclude` keeps a folder out of the offline metric's replay. Output folders
must be new; `--resume` continues only when every recorded hash matches. After a new run in the
same environment, delete the older run and update these documents.

The pending agent runs for the development branch (plugin arm before and after, same-day
reruns, SKILL.md ablation, Codex, auto mode) are listed in order, with their checks, in the
[run guide](../plans/run-guide.md).

## Limits

Three repetitions per arm and two corpora limit generalization. Caches are not flushed, cloud latency varies and neither machine was a dedicated test host. The Finnish task tests a synthetic workflow with a searchable shipment name, small Office files and legible scans. Other layouts, ambiguous requests, real-world OCR noise and tasks without shared identifiers can give different results.
