# Todo

Open improvements, most useful first. Each one describes a general case. Check it offline
first, then with paired runs on a corpus that did not suggest it, as `AGENTS.md` requires.

## State on 28 December 2026

- **Corrected on 28 December:** the 26 faults of the code review, the test that had failed GitHub's Windows tests since 26 December, and faults A and B of the added passages ([`code-review.md`](code-review.md#corrected-on-28-december-2026),
  [`stop-rule-plan.md`](stop-rule-plan.md#the-patch)).
- `main` contains the released 0.21.0. The development snapshot at `0ca8f67e` includes text recognition, diagrams, code inside documents, the replay tools, optional semantic search and passages added to later calls.
- **The algorithm** passed its comparison on four unused folders, 28 agent runs: [all four rules hold](../benchmarks/claude/four-folders-2026-12-31-linux/README.md). **The repeat of 28 December, on Windows with that day's code, holds three of the four**
  ([record](../benchmarks/claude/four-folders-2026-12-28-windows/README.md)): 0 wrong answers against 8 and fewer tokens, but the places never on screen (1.33 against 2.17 a run) miss their limit, p 0.058 against 0.05.
- **Waiting for the owner:** the release, what to make of the repeat, and whether the reminder to run `unread` stays automatic. The go-16 gap is closed: all 20 plugin and file-tools answers of 30 December state it. Nothing accepted for an earlier release is accepted in this development version (the owner, 28 December 2026): each known gap is open until it is fixed or accepted anew.
- One damaged Word file stops the indexing of a whole folder in the released 0.21.0. It is corrected on the development branch.
- The added passages fill their room even when nothing fits, which costs tokens where the first answer already holds everything (31% more on the Finnish Markdown folder of that comparison). A stop rule and changes of the ranking were tested and dropped; what could still help: [`stop-rule-plan.md`](stop-rule-plan.md).

## Faults found in the code review

All 26 are corrected. On 30 December four of the points left open were corrected too ([list](code-review.md#corrected-on-30-december-2026)). What remains open, from [`code-review.md`](code-review.md#corrected-on-28-december-2026):

- The first word of a query is never split into its parts when word pairs are scored (`analyse` in `select.mjs`). Tried on the free bench on 30 December and not taken: the rule set beforehand asked for more needed places in both first and later calls and no folder losing any. 7 of 234 first batches changed, all on the Rust reference (rr-22 gained 5 places, rr-25 gained 4 and lost 4), and none of 267 later calls. A folder with more `snake_case` names could show more.
- Git still reads the folder's own `.git/config`, which can name a file on another computer. Closing it means listing the files without Git.
- The passages of a locked file leave the index until it can be read. Keeping them while the file's size and time are unchanged would be kinder, and would show text that cannot be checked against the file.
- The hook approves `--ask` batches up to 16 KiB; about forty questions of 200 characters ask the user.
- Folder names in the session note are not in quotes, and `SKILL.md` says nothing about the passages added to later calls. Both change texts that agents were measured with, so they wait for agent runs.

## The draft check

- Four of five agents kept their draft in Claude Code's scratch folder and got an approval prompt ([runs of 25 December](meaning-search-plan.md#agent-runs-of-25-december-not-passed)). Since 28 December the hook approves a
  draft there too. Whether agents now run the check without a prompt has not been measured.

## Leads of the repeat on Windows, 28 December

The development checkout addresses three problems found in the recordings. Verify the effect on answers in the next Office comparison.

- An incomplete source used to trigger an `inspect` hint. Eleven of twelve Office runs tried this unapproved command. The message now reports incomplete indexing without asking for another command.
- The answer checker now recognizes complete manifest names containing spaces and punctuation. This avoids false alarms on `ely-pdf` and `word-fi`. Check any remaining missing citations against the actual source.
- The ordinary-file prompt now supplies only the document location and task. Recheck both arms with identical tasks. Older controls included tool examples, and some Office tasks suggested an XML reader.
- From the debriefs only, both versions alike: `read` stops at its limit and leaves references unread (16 of 24 runs); the note on extraction is repeated on every excerpt (18); an excerpt stops before the deciding line (10).

## Excerpts and read hints

- An excerpt can start in the middle of a section, just below the sentence that states the default. The
  agent then needs one more read (node-api question na-01, seen in debriefs; the answers were right).
- An answer shows the value of a camelCase setting the question asks for. PascalCase settings and
  command-line flags such as `--max-retries` do not get it yet.
- An excerpt can end at a line that introduces a list or a code example it does not show.
- Two paragraphs can describe a boundary differently. [Keeping the preceding paragraph](search-experiments.md#context-at-a-markdown-paragraph-boundary)
  works in some prose batches. The earlier condition can still be lost when there are few
  headings to shorten. Check both wordings and the lines that support them in paired runs.
- A proposed `read` is not a displayed passage. Check unsupported citations separately from
  answer accuracy, especially when the question asks about something absent from the source.
- `read` cuts the passage that no longer fits in the middle of a word. `Continue` recovers the line,
  but a cut at a line or sentence end would read better.
- When an exact identifier also occurs in another section, the answer does not say so. An agent that
  asked for a constant's description missed its value in another table of the same page.
- Measure in paired runs whether one extra search for an exception, before an answer states a general
  rule, finds more exceptions without costing simple lookups tokens.
- The `X defined at` pointer names one of several matching names, so agents take it for a side note.

## Ranking

- When a question asks about a change history, rank the sibling section whose metadata has
  `changes:` higher.
- Pages that exist in two languages take two places in the results.
- When an appendix lists several versions, mark the one in force.
- The original Go comparison missed the final fallback in four of ten answers to go-16. The [later-call experiment](search-experiments.md#finding-exceptions-in-a-different-section-28-december-2026) recovers missing cases on replay. Watch for displacement of other details, especially go-11 and na-13, and check answers as well as what was printed.
- A summary may name fewer options than the sections that follow it. Check [the later definitions](search-experiments.md#lists-that-omit-later-definitions) against the full list and its cited lines. An exact match on the summary alone can hide a missing option.

## Records

- Case-insensitive join keys.
- A `ratio` of two lookups.
- Verify that agents use `files` for named columns and joins, while questions about named subjects start with a prose batch.

## Review of 29 December 2026

An independent review of commit `f3589cfa` checked each suspected fault against the recordings before anything changed. Corrected, with every replayed output unchanged: the `No two-word form` notice for a word split by a line break, wider spacing or a dash, and the neighbouring section an excerpt lost when it was extended to its sentence end. The runner hash now also covers `shadowing-plugins.mjs`. Open:

- **The measured result is narrow.** The final code used fewer tokens than ordinary files in 30 of 30 pairs (2,349,098 against 1,410,126), with one model (Codex, GPT-6.3 Astra) on WSL and six synthetic tasks, five of which were also used while the code changed, in one series of five pairs each without a repeat. Earlier code of 28 and 29 December used more than ordinary files on the Go task (655,155 against 1,119,358, 0 of 5 pairs) and the Node.js task (572,757 against 882,319, 0 of 5 pairs). Neither was run again with the final code, and Claude Code was not run with it at all. The 30 final pairs are in `benchmarks/codex/evidence-coverage-2026-12-29-linux/`. The earlier runs are kept outside the checkout.
- **Fewer tokens in total is not a lower price.** In those 30 pairs uncached input rose from 230,300 to 315,662.
- **Accuracy gaps that repeated in earlier Codex series**, each against 10 of 10 with ordinary files: a currency given in 5 and 4 of 10 answers, an eligibility condition in 8 and 7 of 10, and the stricter of two size limits in 6 of 10 on Windows. They block a release until a series on the final code clears them.
- **The control prompt changed.** It no longer asks for selective searches and reads, and the Office tasks no longer name Python for reading the files. Totals measured before and after are not comparable. A small trial suggests the removed sentence lowers the control's tokens on Claude Code (98,645 against 123,480 on Opus 5.6, four runs each) and hardly on Codex, so a Claude Code comparison should measure both prompts or keep the sentence in both arms.
- **Trimming shown paragraphs from the edges of an added passage can drop a list's lead-in or a closing condition**, because lines count as shown for the whole session and not for their source. In 155 replayed runs 285 lead-ins were dropped, 73 of them on the strength of another source and 10 with a negation. Keeping a lead-in that ends in a colon changes 166 of 876 later outputs and loses no needed place; trimming only what the same source printed also keeps the closing condition and changes 429. Both need paired runs.
- **The paragraph of consecutive conditions leaves spare room unused** in 15 of 1,017 replayed later calls, where the rest of its passage would have fitted. Adding the rest after all other passages moves no needed place and replaces the test that fixes the deferral.
- **The gain of the consecutive-condition rule on the bench comes from go-16 alone**, the question that suggested it: without go-16 the three replayed sets stand at 166, 120 and 127 against 169, 123 and 130 before the rule, which is within the noise of the bench. It still needs paired runs on a corpus that did not suggest it.
- A passage promoted for its two-word spelling prints `Possible spelling` only when its best paragraph fits. Printing it always changes 2 of 414 replayed batches.
- The key of go-10 contains "(added in Go 1.21)", which the question does not ask for. Answers passed the earlier check only by citing `go1.21.md`. Correcting the key moves go-10 to hand review in every recorded run.
- The sentence "a partial line ends with its next step" in the `files` output is stale for a source that is not fully indexed.
- The limits of the late additions (140 and 90 tokens, two leads, 250 characters, eight lines, four opening words and the weights of the line score) were not compared with other values.

## Trials of 30 December 2026

- **Code mode**, where the agent calls its tools from JavaScript, is planned for the version after the next release: [`code-mode-plan.md`](code-mode-plan.md). Ordinary file search gains much from it, and doktimoi only with an instruction of its own.
- **ripgrep beside the index** has shown no gain so far. The plugin's instructions told the agent to use `rg` for exact spellings in later rounds (Claude Code, Opus 5.6, five runs per task). Go: 215,748 tokens a run against 227,874 without it, within the spread. Node.js: 125,963 against 106,224. The answer check found the same values. Both tasks leave almost nothing to find, so a gain in accuracy could not show; it needs a task where doktimoi misses something. With `rg` allowed, the file-search arm did not call it once in ten runs and used Claude Code's own Grep and `grep`.

## Release runs of 30 December 2026

Eight tasks with Claude Code and Opus 5.6 on Linux, five pairs each and five more on three of them
([results](../benchmarks/README.md#claude-code-on-linux-development-branch)). All pass the token check, and the main answers are equal in both arms.

- **go-04, accepted by the owner as a known gap of this release, to be fixed in the next one.** The condition that a change applies only to files requiring a newer version stands in another section than the change. It is in 2 of 10
  plugin answers against 6 of 10 with file tools. Two causes: the passage was on screen in 6 of 10 plugin runs, and of those only 2 answers used it (6 of 7 with file tools). In four plugin runs the main text of the release notes never appeared, only the FAQ.
- **More tokens than the released version on one of two tasks.** The released 0.21.0 and the development plugin without its added passages (`DOKTIMOI_USAGE=0`) were run five times each under the same conditions. Mean tokens a run:

  | Task | File tools | 0.21.0 | Development | Development without added passages |
  | --- | ---: | ---: | ---: | ---: |
  | Kubernetes | 658,512 | 326,728 | 359,693 (ten runs) | 378,997 |
  | Finnish statutes | 575,457 | 289,160 | 371,066 | 269,620 |

  Most of the rise since the record of December 17 to 22 is therefore not the plugin's: 0.21.0 itself rose from about 164,000 and 197,000 with the newer model and Claude Code. On the statutes the added passages cost about 100,000 tokens a run and
  the automatic check finds the same answers without them. **The owner accepted this rise for the release** (30 December 2026). To do after it: lower the cost where the added passages find nothing new, for example with less room (see the free bench below), and confirm it with paired runs. On Kubernetes they save nothing measurable, and the qualifier screen gives 22 of 30 for 0.21.0, 24 without them and 26 and 25 with them. No answer of these twenty runs was read by hand.

### Codex, 30 December: does not pass

The user ran the same tasks with Codex 0.180.0 and GPT-6.3 Astra at `198b85bb`, five pairs each. Doktimoi used more tokens in total on all seven finished tasks, from +7.5% (notes) to +82.3% (tabular), and won 9 of those 35 pairs. The main answers were equal; po-05 lacked a condition
in 3 of 5 answers against 1 of 5. The raw runs hold local paths and stay outside the repository.

Corrected at `1f801017`: Codex gets no added passages, an empty `where` keeps every record, and the audit recognises a skill path held in a shell variable. Claude Code's output is unchanged.

The user then ran five Doktimoi sessions on each of three tasks, compared with the earlier file runs (screening, not pairs; 355 of 355 answers accepted by hand):

| Task | Files, total (median) | Doktimoi at `1f801017` | Change in total |
| --- | ---: | ---: | ---: |
| Node API | 573,639 (115,584) | 501,201 (101,854) | −12.6% |
| Finnish law | 1,143,020 (226,087) | 1,007,673 (187,764) | −11.8% |
| Tabular records | 318,871 (61,281) | 447,080 (84,026) | +40.2% |

Tabular records lost by one or two rounds. All five sessions searched again after a lookup that missed, and two read `retrieve.md` first because `files` pointed there. Both are corrected at `1b844037`.

Five more sessions on tabular records at `ab7468c8`: 417,518 in total and 80,809 in the median, still +30.9% and +31.9%; 100 of 100 answers right by hand. The search after the batch is gone in four of five, but the estimate of 58,000 was wrong. It counted four rounds. The agent used to do its arithmetic in the same round as the second search, and without that search the arithmetic keeps a round of its own. A session reads about 10,700, 12,300 and 13,100 tokens before the batch answers, then 21,400 twice. Five rounds cannot get below 61,281 however short the batch is.

Corrected at `4a45d576`: `calculate` returns ratios and changes with the batch, a comparison shows the five records nearest the result, and a lookup whose matches do not all fit shows those that do. The recorded batches rewritten to use it are 12,800 to 14,000 characters instead of 16,900 to 18,000. All five Claude Code sessions used `calculate` unprompted.

Codex at `7a202ef2`, the same plugin code: 295,985 in total and 59,181 in the median, −7.2% and −3.4% against the earlier file runs. All five sessions took four rounds with one batch, used `calculate` and did not repeat the arithmetic; 100 of 100 answers right by hand. The margin is narrow, so one session with an extra round takes most of it.

Claude Code at `4a45d576`, against the file runs of the same day: tabular −37.4%, receipts −59.6%, accuracy by hand unchanged. The other Claude runs of 30 December predate these changes; they send no record requests, but kube, notes and PDF/Office sessions can see the new sentences in `files`.

Codex at `9d4657ab`, the same plugin code, five Doktimoi sessions each against the earlier file runs:

| Task | Files, total (median) | Doktimoi | Change, total (median) |
| --- | ---: | ---: | ---: |
| PDF and Office | 872,420 (181,798) | 851,974 (162,577) | −2.3% (−10.6%) |
| Kubernetes | 842,692 (174,410) | 991,363 (196,198) | +17.6% (+12.5%) |

PDF/Office passes, narrowly in total. Kubernetes fails, and the user's series stopped there as planned. Its answers hold 29 of 30 qualifiers by hand.

- **Kubernetes: the `unread` step.** All five sessions ran `unread` near the end and then read 11,000 to 16,000 more characters, about two rounds of some 30,000 tokens each. `SKILL.md` said "Run it when asked for a check", and Codex took "review this design" as such a request. The five sessions of the first series did the same. No Claude Code run of 30 December ran it, on any of the eight tasks. In folders without vectors the command failed its own rule (69% against the required 70%), which is why the session note does not ask for it there. By estimate the same five sessions without the step use about 763,000 tokens, 159,000 in the median: −9% on both. The risk is accuracy: two sessions saw one qualifier only in the passages after `unread`. With the owner's consent `SKILL.md` now says to run it only when the user asks for unread passages or the session context says so. Claude Code at `9f5aae41`, five new pairs: −41.9% in total and −48.0% in the median, 25 → 26 of 30 conditions by hand, no call of `unread`. Not yet measured with Codex.
- **po-05, accepted by the owner on 30 December as a known gap of this release with Codex.** The question asks for two deadlines and their conditions. The deadlines are right in every answer, but the condition that a production system is in scope at publication is missing in 4 of 5, after 3 of 5 in the first series (file tools: 1 of 5). All five sessions had the condition on screen in their first batch, so a search change is unlikely to correct it. Claude Code states it in all ten answers.
- **Lead: excerpts that end in a colon.** The excerpt of the directive itself stops at "The policy must include:", just before the list. 78 of 3,871 recorded Codex excerpts end this way. Adding the first items of the list would be a general correction, to be tried on the free bench first.

Codex at `fe683ae4`, with the new sentence in `SKILL.md`, five Doktimoi sessions each, totals and rounds checked against the raw data:

| Task | Files, total (median) | Doktimoi | Change, total (median) | Accuracy by hand (the user's review) |
| --- | ---: | ---: | ---: | --- |
| Kubernetes | 842,692 (174,410) | 659,919 (130,283) | −21.7% (−25.3%) | 29 of 30 conditions, no call of `unread` |
| Go | 766,262 (148,143) | 716,659 (137,981) | −6.5% (−6.9%) | 120 of 120 main answers; the go-04 condition in 0 of 5 (file tools 2 of 5) |
| Notes | 606,308 (120,788) | 520,236 (100,602) | −14.2% (−16.7%) | 120 of 120 |
| Receipts | one run, 77,600 | 256,620 (51,305) | (−33.9%) | 45 of 45 |

All eight tasks now pass this screening. It compares with file runs of an earlier runner, so it is no evidence for a release: that needs the full series of paired runs. Drawing five new runs per arm at random from the ones recorded, PDF/Office passes both limits in 57% of the draws, Finnish law in 85%, Go in 88% and the other four measured tasks in nearly all. Proposed for the full series, before any of its runs: start with PDF/Office and give it and Finnish law ten pairs.

**Corrected after `fe683ae4`: a narrow `read` that lost the lines asked for.** A request for lines 53 to 66 of a PDF table printed the passage from line 1, stopped at line 49 for lack of room, and left four other references unread. Four of the five Codex PDF/Office debriefs name it as the reason for another round. When the whole passage does not fit, `read` now shows the lines asked for alone. The rule was written first: every recorded read that lost asked lines shows them, and every read that was not cut stays the same to the byte. Of 311 different reads recorded on both hosts, on six corpora, 6 change and all show their lines, none of them from a Claude Code session, so its records stand. Whether Codex saves a round has not been measured.

Lead: three of five PDF/Office sessions guessed worksheet rows past the end of the sheet, because an excerpt does not say that the sheet ends there.

Leads from these sessions, not done: a question about a topic in no source prints ten or more unrelated rows; one wrong key refuses the whole batch (`read` for `refs`, one session); a workbook read whole returns its first sheet only.

- **Added passages.** Every later `batch` and `read` brings up to 5,000 tokens of them. In 22 of 30 sessions with a readable log the agent wrote code that cuts them off. By estimate, with the agent acting the same otherwise, Go would use 162,000 instead of 188,000 tokens
  (files 153,000), Node 113,000 instead of 133,000 (115,000) and the notes 107,000 instead of 130,000 (121,000). The statutes, PDF/Office and tabular tasks would still lose. The same estimate was wrong for Kubernetes on Claude Code, so only runs can tell.
- **Cut results.** Commands run together in one `exec` share a limit of 10,000 tokens. Two or three outputs of 25,000 to 29,000 characters pass it, part of the evidence is never seen and the agent searches again.
- **Tabular questions** spend rounds on the skill, `files`, `retrieve.md` and a `where` filter that is refused when empty (3 of 5 runs), where file tools need five short rounds in all.
- **The receipt task stopped** after three sessions, because the runner's audit does not recognise the skill file when its path comes from a shell variable.
- **Room for the added passages, free bench:** 3,000 tokens instead of 5,000 keep 12.1 of 13.4 places on SQLAlchemy and 4.5 of 5.1 on the Rust reference for about a third fewer added tokens; 2,000 keep 10.0 and 4.2.

Leads from the 30 debriefs, each a general case to check offline first:

- Return the table row that holds the asked value together with the header.
- Show the general rule or the opening of a section before its exceptions or a continuation.
- Print the newer date beside a value that a later document supersedes.
- When most words of a question are in no source, ask the agent to put it in the language of the documents. An English question on Finnish documents was labelled `evidence`. In folders with two languages, ask in both.
- Match the forms of a date: 3 October 2017, 3.10.2017 and 2017-10-03.
- `partial output_cap` stands on most questions of a first batch, so it tells the agent nothing.
- The passages added to later calls take 10,000 to 20,000 of about 28,000 characters. Most were not needed, a few decided an answer.
- `read` drops the last ranges at its limit.
- The hint for a setting's value takes a formula such as `GOGC / 100` for a value.
- `files` could show the range of years in a table, and records could be ranked.

## Comparisons still needed on the development checkout

- Claude Code on Windows.
- A publishable comparison of the explicit Codex skill on the larger archived tasks with verified session isolation.
- Any agent session on macOS (CI runs the unit tests there).
- The section metadata line (added, changed and deprecated versions) on a second corpus.
