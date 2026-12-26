# Plan: test the instruction on how agents word their searches

Written on 26 December 2026. Read [`handoff.md`](handoff.md) first for the goal and the owner's decisions.

**The agent runs of this plan need the owner's consent, and they should wait until the weekly usage limit resets on 31 December 2026, 03:00 UTC.** Everything before them is free.

**State: the free tests are done, and no other text passed them. Keep today's instruction.** `AGENTS.md` allows agent runs only for what passes the free test, so the comparison below is ready to start but not recommended. The user's own sentence, the idea that began this,
triples the needed places that a session never shows.

## The question

Agents are told to build each `--ask` from "2–4 distinctive words" of the question. Of 27 needed passages that are still never shown, 8 rank in the first ten for the question as the user wrote it
and much lower for the agent's words ([trace](stop-rule-plan.md#why-needed-places-rank-low)). Does another instruction make answers more complete?

## Two places hold the instruction, and the first batch follows the hook

- `firstSearch` in [`pretooluse.mjs`](../plugin/hooks/pretooluse.mjs) gives it at the start of the session, with an example: "What happens in the depot guide when the first courier has no van for a parcel?" becomes "depot guide courier no van parcel".
- [`SKILL.md`](../plugin/skills/doktimoi/SKILL.md) gives it once the skill is loaded. Agents are told to send the first batch in the same turn, so **they have not read `SKILL.md` when they word their first questions.**

A change of `SKILL.md` alone therefore reaches only the later calls. To change the first batch, both texts must change together, and `tests/hook.test.mjs` checks the words of the hook.

## What was tried before

| Test | Result | What it means here |
| --- | --- | --- |
| Words of the question instead of remembered codes and synonyms (`9663efc`), then the guide's name first (`9b69c03`), 22 December | go-docs: `go-18` right in 2 of 5 runs, then in 10 of 10 | An instruction does change what agents ask. Keep both parts |
| [At most 13 questions a call](../benchmarks/claude/two-batches-2026-12-25-linux/README.md) | 8 wrong of 125, before 5.5. More was shown first, then agents stopped sooner | A better first answer is no result. Count at the end of the run |
| [Look up what the answer would call inferred](../benchmarks/claude/continued-2026-12-25-linux/README.md) | 7 of 22 failures healed with it, 8 without | Do not add a further step to the work; change only the words |
| The user's prompt as extra questions for the added passages, by the tool itself | 35.5 to 33.9 of 47 places, now 35.7 | Extra questions share a fixed room |

New here: the agent's own questions keep more of the user's words. That changes the first answer, the later ones and the added passages together, and adds no question.

## How agents word their questions now

Counted in 114 recorded runs of ten folders: every `--ask` was matched by script to the user's question it shares its rarest words with (132 of 4,060 matched none). "Content words" are those outside a list of filler words;
two forms of a word count as the same when their first five letters agree, so a Finnish form with another stem counts as changed.

| Folder | First-batch asks | Words: ask, user's question | Content words kept | Asks with a word the question does not have | Names kept |
| --- | ---: | --- | ---: | ---: | ---: |
| `go-docs` | 359 | 5.1, 13.2 | 63% | 48% | 69% |
| `node-api` | 248 | 4.4, 14.3 | 36% | 80% | 53% |
| `sqlalchemy` | 840 | 5.3, 21.5 | 43% | 65% | 62% |
| `rust-reference` | 250 | 5.6, 21.5 | 46% | 86% | 79% |
| `mixed-notes` | 240 | 5.0, 10.8 | 67% | 24% | 57% |
| `fi-law` | 156 | 4.2, 8.5 | 42% | 85% | 13% |
| `course-fi` | 142 | 4.8, 13.7 | 35% | 89% | 34% |
| `ely-pdf` | 148 | 4.5, 10.2 | 59% | 42% | 23% |
| `word-fi` | 156 | 4.2, 11.3 | 51% | 57% | 63% |
| `business-office` | 150 | 6.4, 18.5 | 62% | 56% | 65% |
| **All, first batch** | 2,689 | 5.0, 16.2 | 49% | 62% | 58% |
| All, later calls | 1,239 | 5.2, 15.8 | 35% | 88% | 37% |

- **Agents follow the number and ignore the ban.** They write about five words, and drop half of what the user said. In 62% of the first asks they add a word that the question does not hold, although both texts say "add no codes,
  names or synonyms you remember": `refetchOnWindowFocus` for a question about a query that runs again when the window gets the focus, `GOMEMLIMIT`, `exact false`.
- The ten `fi-law` runs are older than this rule (22 December). Their text asked for "2–3 distinctive source words", which explains part of the 85% there.
- In later calls they keep less of the question and add more, because by then they repeat words they have read.

## Free test of wordings

### One question at a time

Every recorded first ask of the ten folders was searched alone with today's code, and beside it five other wordings of the same question. 195 answerable questions that were asked about; each weighs the same, its places and its recorded asks are averaged.
"Small room" is `--budget 400`, about the share of one question in a first batch of 20 to 25. "Own room" is the default of a single question, 1,600 tokens. The last two columns are the rank of the needed passage among the added passages.

| Wording | Small room | Own room | In the first 3 | In the first 10 |
| --- | ---: | ---: | ---: | ---: |
| **The agent's words, as recorded** | **54.3%** | 80.0% | 71.4% | 84.9% |
| The user's sentence as it stands | 36.4% | 67.0% | 64.0% | 82.0% |
| The user's sentence without filler words | 38.1% | 77.1% | 64.5% | 83.1% |
| The user's sentence and the words the agent had added | 38.7% | 67.4% | 71.1% | 87.1% |
| The agent's words without those it had added | 46.1% | 70.7% | 58.5% | 73.9% |
| **The agent's words, then the content words it had dropped** | 48.9% | **84.9%** | 72.0% | **89.1%** |

Differences from the agent's words in points, with the 95% interval over the questions:

| Wording | Small room | Own room | In the first 10 |
| --- | --- | --- | --- |
| User's sentence | -17.9 (-23.3 to -10.7) | -13.0 (-19.4 to -7.8) | -3.0 (-7.8 to 2.1) |
| Without the added words | -8.2 (-12.7 to -4.4) | -9.3 (-14.6 to -5.3) | -11.0 (-15.2 to -7.3) |
| With the dropped words | **-5.4** (-9.2 to -1.0) | **+4.8** (2.2 to 8.1) | **+4.2** (2.0 to 6.8) |

- **The user's sentence is clearly worse than the agent's words,** in English and in Finnish. An instruction to copy the question would do harm.
- **Why the trace suggested the opposite:** it looked only at places that agents had missed, so the agent's words had failed there by selection. Over all 336 places the user's sentence ranks the passage much better in 12 (in the first ten against below the tenth, and
  at least twice as high), and the agent's words in 31.
- **The words that agents add help,** although the instruction forbids them. Without them the needed passage is in the first ten 11 points less often. The ban was written after go-docs runs in which remembered terms led to a neighbour; on the whole the agents add good ones.
  Do not make the ban stricter.
- **The dropped words help when the question has room, and hurt in a crowded first batch.** The gain is also there in the six folders that had no part in the idea (`node-api`, `mixed-notes`, `fi-law`, `ely-pdf`, `word-fi`, `business-office`): +4.7 points with
  own room, +4.1 in the first ten.

**Between agents, for the same question.** This compares only asks for one and the same question, so harder questions cannot mislead. Asks longer than the question's mean put the needed passage in the first ten 6.0 points more often than the shorter ones (95% interval 2.5
to 10.2; 132 questions; better in 24, worse in 7), and those that keep more of the question 5.8 points (2.9 to 9.5). In the small room neither makes a difference (-0.2 and +2.4). So agents that kept a little more of the question did no harm and
ranked the passage better.

### Whole sessions

56 recorded runs of the ten folders were played once per wording with today's code: every batch is searched anew with the changed asks, the added passages follow from them, and what the agent read or did otherwise stays as recorded. Figures are needed places a run, a mean
over the runs of a folder and then summed over the folders (344 places).

| Folder | Runs, places | Agent's words | Dropped words added to later asks (**A**) | Added to the first batch | Added to all asks | At most three added to all asks (**B**) | User's sentence in the first batch |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `go-docs` | 7, 30 | 2.43 | 2.14 | 1.43 | 1.86 | 1.71 | 4.43 |
| `node-api` | 5, 30 | 1.20 | 1.20 | 1.80 | 2.40 | 2.80 | 7.20 |
| `sqlalchemy` | 5, 44 | 1.60 | 2.40 | 2.00 | 2.60 | 2.20 | 4.60 |
| `rust-reference` | 5, 40 | 1.40 | 1.40 | 3.60 | 3.60 | 2.60 | 8.40 |
| `mixed-notes` | 5, 29 | 0.00 | 0.00 | 0.40 | 0.40 | 0.00 | 0.00 |
| `fi-law` | 5, 26 | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 | 3.00 |
| `course-fi` | 6, 40 | 2.00 | 2.17 | 2.00 | 2.33 | 2.67 | 2.67 |
| `ely-pdf` | 6, 35 | 1.00 | 1.00 | 1.17 | 1.17 | 1.17 | 1.50 |
| `word-fi` | 6, 34 | 2.33 | 2.00 | 2.33 | 2.00 | 2.33 | 1.83 |
| `business-office` | 6, 36 | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 | 2.33 |
| **Never shown by the end** | | **12.0** | 12.3 | 14.7 | 16.4 | 15.5 | 36.0 |
| Difference, 95% interval over the questions | | | -1.2 to 2.9 | -2.4 to 7.5 | -1.1 to 9.7 | -2.2 to 8.4 | 13.9 to 33.1 |
| Not shown by the first answer | | 175.4 | 175.4 | 189.4 | 189.4 | 184.1 | 231.5 |

- **No wording ends with fewer unseen places than the agent's own.** Only the user's sentence is clearly worse. The others lie within chance, all on the wrong side. The tokens are the same (38,700 to 39,000 printed a run).
- **The gain of the single question does not last.** With its own room or by rank the longer ask is better, but in a session the added passages have shown those places already.
- **`course-fi`, `ely-pdf`, `word-fi` and `business-office`** are the folders most like the owner's. There the agent's words leave 5.3 places unseen and A 5.2.
- **Not kept:** the scripts of these two tests. They replay the calls with `openCorpus`, `replayed`, `askedIn` and `onScreen` of [`replay.mjs`](../benchmarks/replay/replay.mjs), as [`leftovers.mjs`](../benchmarks/replay/leftovers.mjs) does, but search every batch anew. The recordings of the last four folders are not in the repository.
- **Limits.** The reads were chosen after the answers to the agent's own words, which favours those words. Other output would have led to other calls. "At most three" are the names and then the longest dropped words; an agent would choose better or worse.
  The recorded agents know Go, Rust, Node.js and SQLAlchemy, so the words they add from memory fit there better than they would in a private folder: without them the needed passage is among the first ten 6 to 19 points less often there, but not less often in `business-office`.

## Candidate texts

| | Exact text | Where | Expected benefit | Possible harm | Free test |
| --- | --- | --- | --- | --- | --- |
| **A** | In `SKILL.md`, "Prefer `--ask` for missing facts." becomes: "Prefer `--ask` for missing facts. When you ask again for a missing fact, add the words of its question that your first ask left out." | `SKILL.md` only, because agents have read it by the second call | A second ask that searches with other words than the first, in a call with room | About 5 more words an ask; in later batches of over four questions the longer asks share little room (114 of 239 later batches) | **Not passed:** 12.3 instead of 12.0 places unseen, within chance; +4.8 points for a question alone with its own room |
| **B** | "then a name with its condition in 2–4 distinctive words" becomes "then the name, its condition and what is asked, in 5–8 words" (hook: "then the name, its condition and what is asked, in 5-8 words") | Hook and `SKILL.md` | Better ranks among the added passages | Fewer places in the crowded first answer | **Not passed:** 15.5 instead of 12.0 places unseen, no better in the first answer |
| **C** | "Add no codes, names or synonyms you remember: they lead to a neighbouring passage." becomes "You may add one term the documents probably use, after these words and never in place of them." | Hook and `SKILL.md` | The text agrees with what agents do in 62% of their asks, and those words help | Agents may again replace the words, as on `go-16` and `go-18` | Only the words agents add today were tested, not more of them |

**Recommendation: change nothing. If the owner wants one text tried with agents, take A,** and only as far as step 1 below. It is the only one that did no harm in the free test, it changes one file, and it leaves the first batch alone, which works.
Do not test B. C needs a private folder where remembered terms can mislead, which none of the recordings is.

**Why wording cannot do much.** In the 114 recorded runs a question ended without all its needed places 302 times. In 202 of these the agent had not asked about it again. In the other 100 it had, and those asks were worded like the 451 that did bring the
missing places: they kept 32 and 34% of the question. Compared within the same question (18 questions with both outcomes) there is no difference either.

## The agent comparison

### What a number of runs can show

Simulated from the seven folders recorded with the added passages (140 answerable questions, 34 runs). A needed place stayed unseen for only 20 of the 140 questions, so a set of 25 questions holds about three that can improve at all. The figures are
the chance that a text which closes that share of the gaps comes out better by the sign-flip test over questions of `judge.mjs` (p at most 0.05).

| Answerable questions, runs an arm | Closes 30% | Closes 50% | Closes 70% |
| --- | ---: | ---: | ---: |
| 20 (one folder), 5 or 10 | 1% | 3–4% | 6% |
| 40 (two folders), 5 | 7% | 16% | 33% |
| 80 (four folders), 3 | 20% | 49% | 71% |
| 160 (eight folders), 3 | 48% | 81% | 97% |
| **25 hard ones (one folder), 5** | 11% | 28% | |
| **50 hard ones (two folders), 5** | 31% | 65% | |

- **One new folder with 25 ordinary questions cannot answer the question, however often it is run.** By count alone the new text would show fewer unseen places in about 43% of such comparisons although it changes nothing.
- **Hard questions** are those for which the user's sentence, searched alone, does not show every needed place. They were 53 of the 140 and held 13 of the 20 gaps. The choice is made by the search that both arms share, so it favours neither.
- The free test shows no gain for A, and its interval allows closing about 10% of the gaps at most. **No affordable comparison can show that.** It can only show a large effect that the free test does not see, for example that agents ask again more often.

So the test has two steps, and the second is made only if the first gives a reason.

### Step 1: do agents follow the text? 12 continued runs, at most $8.40 at list price

Six recordings of two folders that had no part in the idea, made with today's rule for the words, go on after their first batch, once with today's text and once with A added to it. Continued runs cost about $0.70 each in the [first use](../benchmarks/claude/continued-2026-12-25-linux/README.md).
The commands were tried without `--go` on 26 December 2026: all 12 sessions can go on.

```sh
git fetch origin && git switch claude/nifty-knuth-l0fz2b && git pull --ff-only
npm ci --prefix plugin/skills/doktimoi
D=benchmarks/claude/wording-$(date +%F)-linux          # -windows on Windows
mkdir -p "$D"
echo 'When you ask again for a missing fact, add the words of its question that your first ask left out.' > "$D/added.txt"
for c in node-api mixed-notes; do
  r=benchmarks/claude/$c-2026-12-22-linux/plugin
  node benchmarks/replay/continue.mjs --corpus benchmarks/corpora/$c --version today=. --version new=. --add new="$D/added.txt" \
    --output "$D/$c" --run $r/1-plugin.events.jsonl --run $r/2-plugin.events.jsonl --run $r/3-plugin.events.jsonl   # add --go after the owner's consent
done
```

Before `--go`: `claude --version` must be the one of the recordings (2.1.353). `continue.mjs` puts the folder of Node first on `PATH`, so a `claude` beside Node is started instead of another one; in December that started real agents by mistake. Write the rules
below into `$D/README.md` and commit them first.

Then count how much of a question the later asks keep, with the script [below](#scripts):

```sh
node kept.mjs node-api "$D/node-api/today"; node kept.mjs node-api "$D/node-api/new"      # and mixed-notes
```

| Rule, for the 6 runs a text | Limit |
| --- | --- |
| 1. Followed: share of the question that later asks keep, mean of the runs | at least 0.15 above today's text (the script gives 0.26 for the five recordings of `node-api` and 0.33 for those of `mixed-notes`) |
| 2. Needed places never on screen, all six runs together (`replay.mjs misses --runs "$D/CORPUS/new"`) | at most 1 more than with today's text |
| 3. Tokens after the kept part | at most 15% more, or the record says what they bought |

| Outcome | What to do |
| --- | --- |
| 1 fails | The text is not followed. Stop, keep today's text, write the result into [`search-experiments.md`](search-experiments.md) |
| 1 holds, 2 or 3 fails | Stop as well: more words, nothing gained |
| All hold, and at least 3 fewer places never on screen | A reason for step 2. Ask the owner |
| All hold, but no such gain | Keep today's text. The six runs cannot show a small gain, and step 2 could not either |

### Step 2: 22 runs on two new folders, about $16 at list price

Recorded prices at list price: $0.69 a run for the search with added passages (`claude-opus-5-5`, medium effort, 12 runs of the four folders, $0.51 to $0.90) and $1.12 with ordinary files. 20 runs of the two texts and 2 with ordinary files: $16.
One folder: 11 runs, $8.

**1. The folders.** One of each language, neither used before, long pages, a licence that allows a test:

| | Folder | Address and licence, **from memory, to be checked first** |
| --- | --- | --- |
| English | GitLab's handbook, 300 Markdown files drawn at random: policies and plans with conditions, limits and exceptions | `gitlab.com/gitlab-com/content-sites/handbook`, folder `content/handbook`, CC BY-SA 4.0 |
| Finnish | The course Ohjelmistotuotanto, Markdown | `github.com/ohjelmistotuotanto-hy/ohjelmistotuotanto-hy.github.io`, Creative Commons |

If one of them is missing or has fewer than 50 pages, take another folder by the same three conditions **before** any question is written, and record why. The course is short; it may hold fewer hard questions than needed.

**2. Freeze it.** `freeze.mjs` ([below](#scripts)) copies the files from git, so that line ends are the same on Windows, and writes their addresses and hashes:

```sh
git clone --depth 1 https://gitlab.com/gitlab-com/content-sites/handbook.git ../handbook
C=benchmarks/corpora/handbook; mkdir -p $C
node freeze.mjs ../handbook content/handbook $C https://gitlab.com/gitlab-com/content-sites/handbook/-/raw GitLab-handbook-CC-BY-SA-4.0 300
```

Add `README.md` (origin, commit, licence, role "held out") and a line for `$C/docs/` in `.gitignore`, as for `course-fi`; `fetch-docs.mjs $C` must then restore every file on another computer.

**3. Write the questions before any search.** Each folder needs about 70, of which about 25 will be hard, in the form of `benchmarks/corpora/course-fi/questions.json`:

- `node draw.mjs $C wording 120` names random sections. Take them in this order; skip one only if nobody would ask about it, and note which.
- Read the section, what stands around it and what it links to **in the files**, never with Doktimoi or `grep` for a question's words.
- Write what a colleague with a task would ask: one or two sentences with the situation, not the heading, no word chosen because the passage has it. The answer needs the value or rule **and** its condition, default or exception, if there is one.
- `expected`: one or two quotes from the text, 6 to 20 words, each a place without which the answer is incomplete. `answer`: one or two sentences. 65 answerable and 3 with `kind: "negative"`, whose `absentTerms` occur nowhere.
- Commit, then `node benchmarks/corpora/verify-questions.mjs $C`. By hand, for every question: does the quote alone support the answer, and does another page say the same or the opposite? Then add the other place or drop the question.

**4. Choose the hard ones,** the first 25 in file order for which the user's sentence alone does not show every needed place, and 3 negative ones. This is the only search before the runs:

```sh
node benchmarks/replay/replay.mjs reworded --corpus handbook --work /tmp/wording-work --save hard.json
node -e "for (const r of JSON.parse(require('fs').readFileSync('hard.json'))) if (!r.places[0].shown.every(Boolean)) console.log(r.places[0].question)"
```

Keep the full list in git (`all-questions.json`), the 28 in `questions.json`, add `"sealed"` as in `course-fi`, and write the task with `node benchmarks/corpora/make-task.mjs handbook`. If a folder has fewer than 25 hard questions, take all; do not write new ones after seeing results.

**5. Two versions that differ in the text only.** Put A into `SKILL.md` on a branch made for it, run `node --test`, commit. `NEW` is that commit, `OLD` the one before it.

```sh
F=benchmarks/claude/four-folders-2026-12-31-linux; R=benchmarks/claude/wording-comparison-$(date +%F)-linux; mkdir -p $R
cp $F/run.mjs $F/judge.mjs $R/
sed -i -e "s/algorithm: '8b57d17', development: '57d4d89'/algorithm: '$NEW', development: '$OLD'/" -e "s/FOLDERS = \[.*\]/FOLDERS = ['handbook', 'course-software']/" -e "s/ROUNDS = 3/ROUNDS = 5/" $R/run.mjs
```

`algorithm` then means the new text and `development` today's; say so in the record. Tried with these values, `run.mjs` lists 22 runs, both texts side by side in every round, taking turns to be first. Add `$R/*/*.events.jsonl` to `.gitignore`: the
repository is public.

**6. Rules, to be committed in the record before the first run:**

1. **Tested:** the later asks with the new text keep at least 0.10 more of the question (`kept.mjs`), and at least 8 of its 10 runs made a later batch.
2. **Not worse:** at most 3 more wrong answers of 280 in all. If the texts are equal and give about four wrong answers each, chance alone breaks this limit in 11% of comparisons; a stricter one would mostly measure chance.
3. **Sees more:** fewer needed places never on screen, p at most 0.05 by the sign-flip test over the questions (`judge.mjs` prints it).
4. **Tokens:** every run stays below the ordinary-file run of its folder.

`judge.mjs` prints the figures with the limits of the earlier comparison: take rule 3 as printed, and read rules 2 and 4 from its counts. No run is left out unless its audit fails. Nothing is tuned on these runs. `replay.mjs` and `kept.mjs` skip a
folder that is `sealed`, so take that line out of `questions.json` when all runs are made.

**7. Run and judge.** `prepare` starts no agent, `run` does:

```sh
WORK=$HOME/wording-work                                              # a folder outside the repository; $R as above
node $R/run.mjs prepare $WORK && node $R/run.mjs run $WORK --dry      # lists the runs; it also calls `claude --version`
node $R/run.mjs run $WORK                                            # only with consent; the same command goes on after a stop
node $R/judge.mjs evidence && node $R/judge.mjs sheet                 # commit the runs without *.events.jsonl
```

Read every answer in `review/sheet-*.md`, write `correct` or `wrong` in `review/verdicts.json`, commit it, and only then `node $R/judge.mjs result`, which opens the key. The judge should be a session that has read neither this plan's candidate texts nor the
runs. An answer is wrong when it lacks a condition of the reference or says something the documents contradict; a right conclusion called an inference counts as right and is listed.

**Windows (Git Bash).** The same commands with these differences: `WORK=C:/dk` (a short path; run `git config --global core.longpaths true` first), `-windows` in the folder names, and `C:/dk/hard.json` instead of paths under `/tmp`, because Node does not know
Git Bash's `/tmp`. Uninstall an installed Doktimoi plugin first (`claude plugin uninstall doktimoi@doktimoi`), and start from a fresh Git Bash, not from a Claude Code session. **`run.mjs` and `continue.mjs` have not been run with agents on Windows.**
`continue.mjs` starts `claude` without a shell, which finds `claude.exe` but not the `claude.cmd` of an npm installation. Run the `--dry` form and one run first.

| Outcome | What to do |
| --- | --- |
| All four hold | Take the text into the development branch, record it, and ask for the repeat that `AGENTS.md` wants before a gain is claimed |
| Only 3 fails, with fewer or as many wrong answers | Not shown. Keep today's text: a rule in every session must earn its tokens |
| 1 fails | Not tested. Do not try a stronger wording of the same rule |
| 2 or 4 fails | Drop it, and read the misses with `replay.mjs misses` and `why.mjs` without `--go` |

## Scripts

They are kept here because nothing in `benchmarks/` was to change. Save each under its name in the root of the checkout; do not commit them there. All three were tried on 26 December 2026, `kept.mjs` on the recordings named above and the others on `node-api`.

`kept.mjs`: how much of a question the later asks keep.

```js
// How much of a user's question do the later asks of recorded runs keep? node kept.mjs CORPUS RUN_FOLDER...
import { pathToFileURL } from 'node:url'; import path from 'node:path';
const { questionSets, recordedRuns } = await import(pathToFileURL(path.resolve('benchmarks/replay/replay.mjs')).href);
const [name, ...folders] = process.argv.slice(2), [corpus] = await questionSets([name]);
const FILLER = new Set('a an the and or but if then that this these those it its is are was were be been do does did have has had can could should would will may must not no i me my we our you your they them their he she what which who when where why how many much of in on at to for from by with without about as into after before still ja tai mutta jos niin kuin että joka jotka mikä mitä mitkä missä mistä mihin milloin miksi miten kuinka onko on ovat oli ole olla ei en eivät voiko voinko voi saako saanko saa pitääkö pitää se sen sitä ne tämä minun minulla kun myös vain vielä'.split(' '));
const stems = text => new Set((text.normalize('NFC').toLowerCase().match(/[\p{L}\p{N}]+(?:[._-][\p{L}\p{N}]+)*/gu) ?? []).filter(word => !FILLER.has(word)).map(word => word.slice(0, 5)));
const questions = corpus.set.questions.map(({ ask }) => stems(ask)), mean = list => list.reduce((a, b) => a + b, 0) / list.length;
const weight = stem => 1 / questions.filter(question => question.has(stem)).length, runs = [];
for (const run of await recordedRuns(folders, [corpus])) {
  const batches = run.calls.filter(call => call.doktimoi?.command === 'batch' && !call.error).map(({ doktimoi: { args } }) => args.filter((_, i) => args[i - 1] === '--ask'));
  const kept = batches.slice(1).flat().flatMap(ask => {
    const own = stems(ask), [best] = questions.map(question => { const shared = [...question].filter(stem => own.has(stem)); return { score: shared.reduce((sum, stem) => sum + weight(stem), 0), share: shared.length / question.size }; }).sort((a, b) => b.score - a.score);
    return best.score > 0 ? [best.share] : [];
  });
  if (kept.length) runs.push(mean(kept));
  console.log(run.name, 'later asks', kept.length, 'share of the question kept', kept.length ? mean(kept).toFixed(2) : '-');
}
console.log('mean of the runs', mean(runs).toFixed(2));
```

`freeze.mjs`: copies and hashes the documents.

```js
// node freeze.mjs CHECKOUT SUBFOLDER CORPUS RAW_URL LICENCE [COUNT]: copies COUNT Markdown files, drawn by the hash of their path, and writes sources.json
import { execFileSync } from 'node:child_process'; import { createHash } from 'node:crypto'; import fs from 'node:fs'; import path from 'node:path';
const [checkout, folder, corpus, raw, license, count = '300'] = process.argv.slice(2), sha = data => createHash('sha256').update(data).digest('hex');
const git = (...args) => execFileSync('git', ['-C', checkout, ...args], { maxBuffer: 1 << 28 });
const commit = git('rev-parse', 'HEAD').toString().trim();
const files = git('ls-files', '-z', '--', folder).toString().split('\0').filter(file => /\.md$/i.test(file)).sort((a, b) => sha(a) < sha(b) ? -1 : 1);
const sources = [];
for (const file of files) {
  if (sources.length === Number(count)) break;
  // From git, not from the folder: a Windows checkout can have other line ends.
  const bytes = git('show', `HEAD:${file}`);
  if (bytes.length < 2000) continue;
  const local = `docs/${path.posix.relative(folder, file)}`, target = path.join(corpus, local);
  fs.mkdirSync(path.dirname(target), { recursive: true }); fs.writeFileSync(target, bytes);
  sources.push({ local, url: `${raw.replace(/\/$/, '')}/${commit}/${encodeURI(file)}`, sha256: sha(bytes), license });
}
fs.writeFileSync(path.join(corpus, 'sources.json'), `${JSON.stringify(sources.sort((a, b) => a.local < b.local ? -1 : 1), null, 1)}\n`);
console.log(`${sources.length} of ${files.length} files at ${commit}`);
```

`draw.mjs`: names random sections.

```js
// node draw.mjs CORPUS SEED [COUNT]: names COUNT random sections of 300 characters or more, each file at most twice
import { createHash } from 'node:crypto'; import fs from 'node:fs'; import path from 'node:path';
const [corpus, seed, count = '120'] = process.argv.slice(2), found = [], used = new Map();
for (const { local } of JSON.parse(fs.readFileSync(path.join(corpus, 'sources.json'), 'utf8'))) {
  let at = 0, title = '', text = '', fenced = false;
  const end = () => { if (text.length >= 300) found.push({ local, line: at + 1, title }); };
  fs.readFileSync(path.join(corpus, local), 'utf8').split(/\r?\n/).forEach((line, i) => {
    if (/^\s*(```|~~~)/.test(line)) fenced = !fenced;
    if (!fenced && /^#{1,6}\s/.test(line)) { end(); at = i; title = line; text = ''; } else text += line;
  });
  end();
}
const order = ({ local, line }) => createHash('sha256').update(`${seed} ${local}:${line}`).digest('hex');
for (const item of found.sort((a, b) => order(a) < order(b) ? -1 : 1).filter(({ local }) => { const n = used.get(local) ?? 0; used.set(local, n + 1); return n < 2; }).slice(0, Number(count))) console.log(`${item.local}:${item.line} ${item.title}`);
```
