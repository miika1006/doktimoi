# Meaning search and the unread list

Written on 24 December 2026, before the code and before any new result. **Status: being built in `claude/meaning-search`.**

The owner wants no detail to get lost when something important is planned from hundreds of long documents, and wants ideas
tested without running agents all the time. Two ideas did well in free tests on recorded runs. This branch builds both, and
the test bench that measured them. Today's search (`e3770d6`) is neither tuned nor removed: without a local model a `batch`
prints the same bytes as before.

## What the free tests showed

346 recorded runs were replayed to see which lines were on screen when the agent wrote its answer.

- **Everything needed was on screen: 1 of 6,012 answers is wrong. Something needed never was: 86 of 864.** So the thing to
  improve is what the agent has seen before it answers.
- **Short pieces, words and meaning in turns:** the first answer of 100 questions showed 71% of the needed places, words alone
  63% (95% interval of the difference +3 to +14). For questions reworded without the documents' own words, 35% against 11%.
  Vectors of 900 tokens, the size used until now, did worse than words.
- **Unread sections named after the draft:** three titles per question named the section of 79% of the places the agent never
  saw (words alone 68%), 74% in PDF, Word and Excel files.

A simulation missed the real share by up to 8 points, so only effects of about 10 points count. No agent has used either idea.

## 1. Meaning search on short pieces

- A stored passage is cut to pieces of whole lines, about 600 characters each. The model reads a piece with its heading path.
  This replaces the 900-token pieces, so vectors are made again once.
- The folder's own setup decides. After `embed`, a `batch` without `--mode` mixes both searches. In a folder without vectors,
  or with `--mode lexical`, it is today's search. Agents never picked `--mode auto` when they were offered it.
- Words keep today's plan and today's read hints, within half of the question's room. The pieces nearest in meaning take the
  other half. What is left goes back to the words.
- A change in the documents never makes a search wait for long: a few changed passages are embedded first, more of them are
  left for `sync` or `embed`, and the search says so.
- `search` keeps its ranking; `hybrid` and `auto` use the short pieces too.

## 2. The unread list

`doktimoi unread "<folder>" --ask "the question and the answer so far"` (repeatable), or `--draft plan.md`. After a draft, it
names the sections that fit each statement and that this session has not shown: three per statement, grouped by file, about 26
tokens each. The agent opens the ones that could change its answer and corrects the draft.

- **Read** means printed by Doktimoi in this session, or cited in the draft. The command line keeps salted 8-byte hashes of
  the lines it printed in `.doktimoi/`, per session, for two days. They hold no text and no paths. If the session is unknown, only
  citations count: naming a section twice costs a few tokens, hiding an unread one can cost a detail.
- **Ranking** joins the word search and, if the folder has vectors, the nearest unread pieces.
- **Approval.** It is read-only like `batch`. The hook approves it under the same strict parsing, and `--draft` only for a file
  inside the working folder or the indexed folder.

## 3. The test bench

`benchmarks/replay/` runs the product's own code on recorded runs, without agents and without paid calls: what was on screen,
what a first answer would show, and what the unread list would name. It needs Node only.

## Rules, fixed now

**Free tests.** A feature becomes the default only if its rule holds.

| What | Rule |
| --- | --- |
| No vectors | Same bytes as `e3770d6` for every recorded first `batch` |
| First answer, five text folders | At least 8 points more needed places than today's search, at most 5% more tokens, no folder more than 5 points lower |
| Questions in other words | At least twice today's share |
| Unread list, three titles per question | Names the section of at least 70% of the places the agent never saw, on runs that did not suggest the idea; at most 30 tokens per title |
| Time | At most 1.5 s for 25 questions with a warm server, in a folder of a million tokens |

Three arrangements of the mix are compared, named here so that nobody can add a better one later: words first in half of the
room (above), nearest piece first, and nearest pieces only after the words are done. The best mean is kept, and no
number is adjusted afterwards.

**Agent runs.** Only if the owner agrees: ten runs, five on SQLAlchemy and five on the Kubernetes review, where today's
search loses most details. The other side is today's ten recorded runs of each, with the same agent version, model and effort.
Both features pass if all of this holds:

1. The share of needed SQLAlchemy places on screen when the agent answers is at least 5 points higher than today's (85%).
2. At most 5 of 125 SQLAlchemy answers are wrong (today 5.5), judged without seeing the version.
3. At least 24 of 30 Kubernetes conditions are in the answers (today 23.5).
4. A run costs at most 1.25 times today's mean, and every Kubernetes run uses fewer tokens than the ordinary-file runs.

If a rule does not hold, the result is written here as plainly as a good one, and nothing is tuned on the same runs.

## Not in this branch

A memory of earlier searches, an automatic checker, document templates, and any change to today's ranking.
