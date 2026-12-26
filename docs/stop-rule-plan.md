# Plan: improve the added passages

As of 26 December 2026, for a session on another computer. Read [`handoff.md`](handoff.md) first for the goal and the owner's decisions.

After the first `batch`, every call adds the best passages the session was not shown until 5,000 tokens are full ([`leftovers.mjs`](../plugin/skills/doktimoi/scripts/leftovers.mjs)). A stop rule and the ideas for ranking were tested and
[dropped](#do-not-try-again). Two faults were corrected, but **both corrections have a fault of their own, for which a tested patch waits below.**

## Next steps

1. **Prepare.** On Windows use Git Bash; PowerShell changes the quotes in commands. Node 22.16 or later.

   ```sh
   git fetch origin && git switch claude/nifty-knuth-l0fz2b && git pull --ff-only
   npm ci --prefix plugin/skills/doktimoi
   node --test
   ```

2. **Apply the [patch](#the-patch) for faults A and B,** with its two tests. It needs no agent runs and no approval.

   ```sh
   git show HEAD:docs/stop-rule-plan.md | sed -n '/^```diff/,/^```$/p' | sed '1d;$d' > ../ab.patch
   git apply --ignore-whitespace ../ab.patch
   node --test
   ```

   Then add a line to `CHANGELOG.md` (Unreleased), remove the patch from this file, commit, push, and look at GitHub's tests on Linux, Windows and macOS.
3. **Do not go on with small changes of the ranking.** A change that means nothing moves a set by up to 0.8 places, and recordings with the same questions cannot confirm an idea that came from them.
   - **New questions first.** Write the questions of a new folder before any search, so that an idea can fail on something it did not come from. The four folders have 13 places that were missed, which is too few.
   - **Leave the agent's words as they are:** no other wording beat them in the free tests ([`instruction-test-plan.md`](instruction-test-plan.md): 12.0 of 344 places never shown, against 12.3 to 16.4 with question words added and 36.0 with the user's sentence).
4. **Agent runs only with the owner's consent.** They belong in the repeat of the comparison that `AGENTS.md` asks for before a gain in accuracy is claimed: 28 runs, about $20 at list price; the weekly limit resets on 31 December 2026, 03:00 UTC. Use
   a new results folder and write its rules first. The four folders are no longer unused, so say so or use new ones.

## How to test a change of the algorithm

Write the rule before the run. The rule used so far: together at most 0.5 places fewer, no set over 0.5 fewer; for a change that is meant to find more, at least 1.0 more.

1. **Recorded runs,** half a minute in all, everything is in the repository. `now` shows the places below; a variant of the choice is an option in `--variants`, a change of the search shows by itself.

   ```sh
   lv() { c=$1; shift; r=; for f; do r="$r --runs benchmarks/claude/$f"; done; node benchmarks/replay/leftovers-variants.mjs --corpus $c $r; }
   lv sqlalchemy simple-core-2026-12-23-linux                                                     # 13.41 of 16
   lv kubernetes kube-2026-12-22-linux/plugin kube-2026-12-22-linux/plugin-repeat                 # 2.80 of 4
   lv mixed-notes mixed-notes-2026-12-22-linux/plugin mixed-notes-2026-12-22-linux/plugin-repeat  # 4.00 of 4
   lv go-docs go-docs-2026-12-22-linux/plugin go-docs-2026-12-22-linux/plugin-repeat w2-go-docs-2026-12-18-linux/default w2-go-docs-2026-12-18-linux/default-repeat          # 8.83 of 13
   lv node-api node-api-2026-12-22-linux/plugin node-api-2026-12-22-linux/plugin-repeat w2-node-api-2026-12-18-linux/default w2-node-api-2026-12-18-linux/default-repeat     # 6.19 of 8
   lv rust-reference rust-reference-2026-12-25-linux/today rust-reference-2026-12-25-linux/today-2  # 5.10 of 7
   lv fi-law fi-law-2026-12-18-linux/plugin                                                       # 2.00 of 2
   ```

   With the patch the row reads 13.53, 2.90, 3.67, 9.51, 5.88, 5.40 and 2.00, and the footnote test below 34.6. `--never` in place of a variant lists the places never on screen, with their ranks. The older figures of Go and Node in this file used other sets of runs, so compare only with a run of your own.
2. **Footnotes and links,** two minutes each. Now 35.0 of 46: Rust 8.4 footnotes of 9, 2.0 links of 10, 7.0 plain of 7; PEPs 9.6 of 12 and 8.0 of 8.

   ```sh
   git -c core.autocrlf=false clone https://github.com/python/peps ../peps && git -C ../peps checkout e003f7d714e00bf9432f4caffe9b7f8e3a69282d
   node benchmarks/replay/pointed-to.mjs --folder rust --docs benchmarks/corpora/rust-reference/docs
   node benchmarks/replay/pointed-to.mjs --folder peps --docs ../peps/peps
   ```

3. **The built code** with `leftovers.mjs`, same `--runs`, before and after; a confirmation on recordings that had no part in the idea; tests on small made-up folders in English and Finnish.
4. **After every change:** all tests, push, GitHub's three systems, and the result here, in [`search-experiments.md`](search-experiments.md) and in `CHANGELOG.md`, also if it is negative.

## Open faults

A and B were found in a review of the two corrections, each shown with a made-up folder through `openProject` and its `leftovers`. No recorded run suggested any fault of this list, so the recordings may test the corrections.

**A. An edited file keeps far fewer passages than the correction promises.** *Certain.* `foundAgain` looks for the whole text of a passage, cut and written exactly as before. Eight questions on a copy of the Kubernetes documents, every
file edited in the same way, and the share of the renamed passages that is found again:

| Edit | Now | With the patch |
| --- | ---: | ---: |
| A line added at the top | 93% | 100% |
| A paragraph added after every third heading, which moves the cuts after it | 83% | 100% |
| One word added to every tenth line | 50% | 91% |
| Line ends changed from LF to CRLF, as an editor or Git on Windows does | **2%** | 100% |

In made-up files these lose the passage too: a row added to a CSV file, at the top or at the end; a row added to a Markdown table; a sentence changed beside the answer in the same passage; a renamed file.
*Place:* `foundAgain` in `leftovers.mjs`, `marked` in `leftovers()` of `doktimoi.mjs`.
*Correction:* keep the longest line of the passage, in letters and digits and without the number of a CSV row, instead of its whole text. When a chunk is gone, take the passage of the same source that now holds this line. The record keeps its size, and
footnotes are found as well. In the made-up files above all edits but the renamed file then keep the passage. Of two passages of a file with the same longest line the first is taken; that was so for 12 of the 381.

**B. A short word lost its weight, so a rare short name drowns.** *Certain; a regression of the correction for short words.* Since `"ram"*` also counts "ramp", the search takes "ram" for a common word, and the word itself scores no more than its
longer namesakes. One file holds the answer, 30 others the longer words. The chance of the right passage, and its rank where it is not first:

| Question | Before the correction | Now | Proposed |
| --- | ---: | ---: | ---: |
| "ram limit" (others: "ramp", "limit") | 0.99 | **0.09** | 0.99 |
| "car costs" (others: "card", "care", "costs") | 0.99 | **0.04** | 0.99 |
| "fee each morning" (others: "feed", "each morning") | 0.99 | **0.01, last of 31** | 0.99 |
| "job limit" (answer: "Jobs stop …") | not found | 0.98 | 0.98 |
| "key rotation" (answer: "Keys are …") | not found | 0.98 | 0.98 |
| "työ vuokra" (answer: "työssä") | not found | 0.98 | 0.98 |

*Place:* `passageTerms` and `passages` in `store.mjs`.
*Correction (column "Proposed"):* a word of three or four letters without a digit gives two terms, itself and its beginning (`"ram"`, `"ram"*`), and `passages` drops the word itself when no passage holds it, which its count already tells. Without that last
part "job limit" falls to 0.38. It changes only the search, so no index is rebuilt.
*Tried in a copy on the recordings,* by the rule used for the correction itself (at most 0.5 places fewer together, none over 0.5 fewer), written before the run:

| Places shown | SQLAlchemy | Kubernetes | Notes | Go | Finnish law | Node | Rust | Together |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Before the correction | 13.30 | 2.80 | 4.00 | 8.89 | 2.00 | 6.24 | 5.10 | 42.33 |
| Now | 13.41 | 2.80 | 4.00 | 8.83 | 2.00 | 6.19 | 5.10 | 42.33 |
| Proposed | 13.53 | 2.90 | 3.67 | 9.51 | 2.00 | 5.88 | 5.40 | 42.89 |

It passes, and `pointed-to.mjs` gives 34.6 instead of 35.0 of 46 (PEP footnotes 8.8, was 9.6; Rust links 2.4, was 2.0), which its rule allows. All tests of `leftovers.test.mjs` and `references.test.mjs` pass. A question over 70,000 passages took 115 to 168 ms with
short words, 94 to 151 ms before them, so speed is no concern. Build it: the examples decide, and the recordings only show that nothing is lost.

**C. The same line under another heading counts as read.** *Certain that it happens, unsure whether it is worth a change.* "The rental price is 40 euros a day." stands under "Boats" and under "Bikes". Once the one is shown, the other is never added, and the agent does not
learn that bikes cost the same. *Place:* `lineKeys` and `isUnread` in `unread.mjs`, which know lines and not where they stood. In the Kubernetes documents every long line of 4,957 of the 20,113 passages also stands under another heading. Many
of these are standard sentences (how many was not counted), so printing them all again would fill the room with repeats. *A narrow correction to try:* only within one file, and only when the passage holds a number. *Test to add:* the example. Do it only if a real folder shows a loss.

**D. Copies share one chance.** A text that stands in four folders (versions, a copy per customer) gets a quarter of the worth each, 0.22 instead of 0.70 in the example, though it is printed once. Adding up the worth of equal texts failed: 0.8 of 4 places fewer on
Kubernetes, because it also lifts the standard sentences. Leave it until a folder of versions shows a loss.

**E. A short line that was never shown counts as read.** `isUnread` wants 20 letters or digits not shown. When a list was shown but for its last line, "Limit: 40 MB", that line is never added. No recorded place was lost this way.

**F. A footnote can be printed twice in one addition.** *Certain, small.* The footnote is chosen by itself because a passage points to it, and then the passage around it for its own words: `U2 a.md:5-11` and `U3 a.md:9-9`. On the Rust reference 2% of the added characters were
repeats. *Place:* the end of the choice in `renderLeftovers`. *Correction:* before sorting by place, drop a chosen entry whose lines lie inside another chosen one of the same section. *Test to add:* a section with a cafe, a boat and the note "[^1]: Half price in July.", and
another that says "The boat rent is 40 euros a day.[^1]"; the note must stand in the output once.

**Limits, not faults.** A renamed file loses the passages of earlier questions. With the patch a passage that the agent itself edited can come back to it in its new form, because the tool cannot tell who wrote it. The first additions have the least room, because Claude Code shows 30,000 bytes of a call with its own answer: about 18 to 21 passages, later ones 30 to 38, although agents used the early
ones most (16% cited in the second call, 8% in the fifth). Why an excerpt of `sa-18` in a first answer ended in mid-sentence is still open.

**Checked in the review and in order:** speed in a made-up folder of 10,000 files and 70,000 passages (a call after an edit of a 1.5 MB file took 1.4 s, one without an edit 0.6 to 1.2 s; a deleted file costs nothing noticeable); the size of the record (64 KB for a
batch of the most questions, 20, written in one piece); records of earlier versions; paths, which use forward slashes on every system.

### Second review: the rule, written before the run

The search part of the patch counts a short word twice (itself and its beginning), so in "fee photography" the fee weighs double. Two forms are compared on recordings that had no part in choosing it, with the product's
own code (`leftovers.mjs --cli`), against the code before `d91616d`:

- **P,** the patch below: both terms are added up.
- **M:** the higher of the two sums counts, one with the short words as they are, one with their beginnings, both as a share of the first. A short word that no passage holds counts by its beginning.

*Recordings:* the runs without added passages in `meaning-search-2026-12-25-linux`, `two-batches-2026-12-25-linux`, `fi-law-2026-12-19-linux`, `w2-fi-law-2026-12-18-linux`, `w2-kube-2026-12-18-linux`, the `w2a`, `w2b` and `next-read` arms of Go and Node, and the `2026-12-21-windows` ones.
A place counts with the share of the runs that had missed it in which it is shown now. *Passed* when all places together fall by at most 0.3, and no place is shown in over 20% fewer of the runs that had missed it (for one missed by fewer than five runs: in at most one run fewer).
M replaces P only if it passes, a made-up folder shows P worse than the old code where M is not, and `pointed-to.mjs` gives at least as much as with P.

*Found so far: do not build the patch below as it is.* (1) Its `foundAgain` is worse than today's code when the longest line of a passage stands in several places of the file: with the same general sentence in every section, the same code line, or the same table row, it prints the
wrong section, where today's code prints the right one. In the Node documents, with a line added at the top of every file, it takes a wrong passage for 54 of 361, today's code for 1, the proposed marks for 4; with a word added to every tenth line 75% of the passages are found
right by the patch, 25% by today's code and 96% by the marks. Keep a mark for each line and take the passage that shares the most of them, at least half. (2) Its search is worse than the code before both corrections for questions with "how", "what", "does", "mitä", "wie": the chance of the
right passage falls from 0.66 to 0.17 for "how long does the warranty last". M keeps 0.66 and gives "ram", "job" and "työ" the same as the patch.

### The patch

Tried in a copy on Linux, and applied by the commands above in a clone with Windows line ends: all 661 tests passed or were skipped as before, and both new tests fail without it. It changes only the search and the session's record, so no index is rebuilt and `converterVersion` stays. A session that is running during the update loses at
most what an edit would have cost it.

```diff
diff --git a/plugin/skills/doktimoi/scripts/doktimoi.mjs b/plugin/skills/doktimoi/scripts/doktimoi.mjs
--- a/plugin/skills/doktimoi/scripts/doktimoi.mjs
+++ b/plugin/skills/doktimoi/scripts/doktimoi.mjs
@@ -13,3 +13,3 @@ import { FRONT_MATTER_SOURCE, frontMatterFields, matchesWhere, parseWhere, where
 import { parseBatch, proseRequest, unreadOptions } from './requests.mjs';
-import { askedBefore, followed, foundAgain, likely, noteAsked, passagesOf, renderLeftovers } from './leftovers.mjs';
+import { askedBefore, followed, foundAgain, likely, longestLine, noteAsked, passagesOf, renderLeftovers } from './leftovers.mjs';
 import { referenceFinder } from './references.mjs';
@@ -1152,3 +1152,3 @@ export async function openProject(directory, { modelIdleMs, watch: watchSources
             const [chunk, first, last] = entry, key = `${chunk}:${first}-${last}`;
-            if (!marks.has(key)) marks.set(key, [mark(sourceOf({ id: chunk })), mark(linesOf(chunk).slice(first, last + 1).join('\n'))]);
+            if (!marks.has(key)) marks.set(key, [mark(sourceOf({ id: chunk })), mark(longestLine(linesOf(chunk).slice(first, last + 1)))]);
             return [...entry, ...marks.get(key)];
diff --git a/plugin/skills/doktimoi/scripts/leftovers.mjs b/plugin/skills/doktimoi/scripts/leftovers.mjs
--- a/plugin/skills/doktimoi/scripts/leftovers.mjs
+++ b/plugin/skills/doktimoi/scripts/leftovers.mjs
@@ -111,6 +111,6 @@ export async function askedBefore(root, session) {
 /**
- * Gives passages their place again when an edit of their file renamed its sections: the same text in the same source.
- * An entry is [chunk, first, last, chance, source, text], the last two as hashes; one without them stays as it is.
- * shortcut: a footnote or linked opening is not cut as a passage is, so an edit of its file loses it until it is asked for
- * again; search the lines of the source for its text when that is common.
+ * Gives passages their place again when an edit of their file renamed its sections: the passage of the same source that
+ * now holds their longest line. The text as a whole is no key, because an edit nearby cuts or changes it.
+ * An entry is [chunk, first, last, chance, source, line], the last two as hashes; one without them stays as it is.
+ * shortcut: a renamed file counts as another source; look for the line in all new files when renaming is common.
  * @param {(string | number)[][][]} questions
@@ -121,6 +121,6 @@ export function foundAgain(questions, { has, chunksOf, mark }) {
   if (!gone.length) return questions;
-  const places = new Map();
-  for (const { id, source, lines } of chunksOf(new Set(gone.map(entry => entry[4])))) for (const { first, last } of passagesOf(lines)) {
-    const key = source + mark(lines.slice(first, last + 1).join('\n'));
-    if (!places.has(key)) places.set(key, [id, first, last]);
+  const wanted = new Set(gone.map(([, , , , source, line]) => source + line)), places = new Map();
+  for (const { id, source, lines } of chunksOf(new Set(gone.map(entry => entry[4])))) for (const { first, last } of passagesOf(lines)) for (let i = first; i <= last; i++) {
+    const letters = lettersOf(lines[i]), key = source + mark(letters);
+    if (letters && wanted.has(key) && !places.has(key)) places.set(key, [id, first, last]);
   }
@@ -132,2 +132,6 @@ export function foundAgain(questions, { has, chunksOf, mark }) {

+const lettersOf = line => line.replace(/^row \d+: /, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
+/** The letters of the longest line of a passage, by which it is found again after an edit around that line. */
+export const longestLine = lines => lines.map(lettersOf).reduce((longest, line) => line.length > longest.length ? line : longest, '');
+
 /** Records the passages of a call's questions, in one write so that concurrent calls do not interleave. */
diff --git a/plugin/skills/doktimoi/scripts/store.mjs b/plugin/skills/doktimoi/scripts/store.mjs
--- a/plugin/skills/doktimoi/scripts/store.mjs
+++ b/plugin/skills/doktimoi/scripts/store.mjs
@@ -416,3 +416,6 @@ class Index {
     const most = counts => 2.2 * counts.reduce((sum, n = 0) => sum + Math.max(1e-6, Math.log((all - n + 0.5) / (n + 0.5))), 0);
-    const wordMost = most(words.map(term => this.sql('SELECT COUNT(*) AS n FROM passages_fts WHERE passages_fts MATCH ?').get(term).n));
+    const held = new Map(words.map(term => [term, this.sql('SELECT COUNT(*) AS n FROM passages_fts WHERE passages_fts MATCH ?').get(term).n]));
+    // A short word that only its longer forms are found for ("job": "Jobs stop") is not a word the folder lacks.
+    for (const [term, n] of held) if (!n && held.has(`${term}*`)) held.delete(term);
+    const wordMost = most([...held.values()]);
     const pieceMost = most(pieces.map(piece => this.sql('SELECT doc AS n FROM pieces_list WHERE term = ?').get(piece)?.n));
@@ -426,3 +429,3 @@ class Index {
     const place = this.sql('SELECT c.name AS chunk, p.first, p.last FROM passages p JOIN chunks c ON c.id = p.chunk WHERE p.id = ?');
-    for (const { id, score } of ranked.iterate(words.join(' OR '), pieces.map(piece => `"${piece}"`).join(' OR '), wordMost, pieceMost, limit)) yield { ...place.get(id), score };
+    for (const { id, score } of ranked.iterate([...held.keys()].join(' OR '), pieces.map(piece => `"${piece}"`).join(' OR '), wordMost, pieceMost, limit)) yield { ...place.get(id), score };
   }
@@ -732,3 +735,3 @@ const typedWords = question => question.normalize('NFC').toLowerCase().replace(M
  * @example passageTerms('policies') // ['"polic"*']
- * @example passageTerms('job') // ['"job"*']
+ * @example passageTerms('job') // ['"job"', '"job"*']
  * @example passageTerms('fs.exists') // ['"fs"', '"exis"*', '"fs exists"']
@@ -743,3 +746,5 @@ function passageTerms(word) {
   const term = part => part.length < 3 || /\p{N}/u.test(part) ? `"${part}"` : `"${part.length > 4 ? part.slice(0, Math.max(4, part.length - 3)) : part}"*`;
-  return parts.length > 1 ? [...parts.filter(part => part.length > 1).map(term), `"${parts.join(' ')}"`] : [term(word)];
+  // A short word also by itself, or "ram" would be as common as "ramp".
+  const both = part => part.length === 3 || part.length === 4 ? [...new Set([`"${part}"`, term(part)])] : [term(part)];
+  return parts.length > 1 ? [...parts.filter(part => part.length > 1).flatMap(both), `"${parts.join(' ')}"`] : both(word);
 }
diff --git a/tests/leftovers.test.mjs b/tests/leftovers.test.mjs
--- a/tests/leftovers.test.mjs
+++ b/tests/leftovers.test.mjs
@@ -147,2 +147,26 @@ test('an edited file keeps its passages, except those whose own text was edited'

+test('an edit beside a passage, in it or of the line ends keeps it', async t => {
+  const filler = 'The lamp beside the gate keeps its colour through a long summer. '.repeat(5).trim();
+  const edits = {
+    'a.md': [`# Rules\n\n${filler}\n\nThe boat rent is 40 euros a day.\nPay at the desk.\n\n${filler}\n`, [
+      text => text.replace('# Rules\n', `# Rules\n\n${filler.replaceAll('lamp', 'flag')}\n`), text => text.replace('at the desk', 'in the office'), text => text.replaceAll('\n', '\r\n')]],
+    'a.csv': ['name,price\nboat rent,40 euros\nbike,12 euros\n', [text => text.replace('price\n', 'price\ncanoe,9 euros\n'), text => `${text}canoe,9 euros\n`]],
+  };
+  for (const [name, [before, changes]] of Object.entries(edits)) for (const change of changes) {
+    const { root, call } = await folder(t, { [name]: before, 'other.md': 'Nothing of interest.\n' });
+    await call(['boat rent'], 'The first answer.');
+    await fs.writeFile(path.join(root, name), change(before));
+    assert.match(await call(['zebra'], 'Another answer.'), /40 euros/, `${name}: ${change}`);
+  }
+});
+
+test('a rare short word is not taken for the longer words it begins', async t => {
+  const { root } = await folder(t, { ...Object.fromEntries(Array.from({ length: 30 }, (_, i) => [`${i}.md`, `Ramp ${i} has a limit of ${i} tonnes.`])), 'x.md': 'Each machine has RAM of 16 GB.' });
+  const index = openIndex(path.join(root, '.doktimoi', 'index.sqlite'), { create: false, readOnly: true });
+  t.after(() => index.close());
+  const [[chunk, , , chance]] = likely(index.passages('ram limit', 100), () => true);
+  assert.match(index.body(chunk), /16 GB/);
+  assert.ok(chance > 0.9, String(chance));
+});
+
 test('a record of an earlier version, without hashes, is taken as it is', () => {
```

## Why needed places rank low

Traced on 26 December 2026 with today's code of the product on 104 recorded runs of eleven folders (the algorithm's own recordings with their additions taken out, those of the development branch, and the four folders). A place is listed when today's
code does not show it in at least half of the runs that had missed it: 32 places in 27 passages. Finnish law, the mixed notes and the business files have none. The ranks are among all passages, the middle one of the runs, for the agent's best question.

| Cause | Passages | Where |
| --- | ---: | --- |
| **The agent asked in other words:** in the first ten for the question as the user wrote it, below the tenth and at least twice as low for the agent's | 8 | `sa-14`, `sa-23`, `sa-25`, `go-10`, `rr-16`, `cf-12`, `cf-18`, `plan-zone` |
| **The passage lacks words of the question:** below the tenth for the agent's question, and for the user's no better or hardly better | 11 | `sa-02`, `sa-20`, `go-04`, `go-11` (two), `go-16`, `na-18`, `rr-05`, `rr-13`, `rr-14`, `ep-15` |
| **Crowded out:** 2nd to 8th for the agent's question, but others fit better | 7 | `go-19`, `rr-17`, `rr-23`, `cf-05`, `wf-14`, `wf-15`, `plan-cni` |
| Not cut into a findable passage | 0 | |
| Taken for shown | 0 | |
| Fault of the test: the phrase of `wf-14` ends in the middle of a word ("kyttyräloht"), and places are compared by whole words, so it can never count as shown | 1 | |

- **It is a matter of room more than of one wrong rank.** 26 to 45 questions wait for the 20 to 38 passages of one addition, and some 800 passages compete. A passage that is not among the first three unread ones of a question rarely gets in.
- **The worth of a passage does not change while the better ones are printed.** `cf-05` is the best unread passage of its question in every call of five runs and is never printed: the first passage, long since shown, took most of the chance. The
  obvious remedy failed ([below](#do-not-try-again)).
- The words of the headings and the path are in the index of a passage already, so they are not a cause. Words that stand in the next passage are one for five places at least, but [counting them cost footnotes](#do-not-try-again).

## Do not try again

Each was tested by a rule written beforehand. The commits hold the full tables: `git show 6bfd918:docs/stop-rule-plan.md`.

| Idea | Result |
| --- | --- |
| **Stop rule:** add only passages worth at least 0.025 (the sum of their chances over all questions) | 31.2 of 48 places as before and up to 22% fewer tokens, but the confirmation lost 0.5 of 1.5 in `course-fi`: a passage second best for its question had a worth of 0.020 |
| The same, with each question's two best passages first | Held on recordings at the second try, then failed in the product: 1.2 of 46 fewer in `pointed-to.mjs`, no tokens saved, two tests of `leftovers.test.mjs` failed |
| Other limits: 0.03, 0.033, 0.04 | 31.2, 30.4, 27.0 of 48 |
| Room of 4,000 or 3,000 tokens instead of 5,000; 3,000 when nothing was asked since | 29.3, 25.9; 30.0 of 48 |
| Stop at 50 to 80% of all unread worth | No effect: the room is always full first |
| Chance by rank instead of by score | 28.7 to 30.9 of 48 |
| A room that falls from call to call, a budget for the session, tokens per question, a question that is settled, adding only after calls that ask | Not better |
| Count a passage as unread until 70% of it was shown | SQLAlchemy +0.6, `course-fi` -0.5: failed |
| Share a question's chance anew among its unread passages, in full or by half | 36.0 and 35.4 instead of 35.7 of 47; single sets lost 0.8 to 1.0 |
| The user's prompt as questions of its own, with 0.3, 0.5 or all of the chance | 35.5, 35.1, 33.9 instead of 35.7 of 47 |
| Weights of path, heading, pieces and repeated words in `passages()` | 27.8 to 31.0 instead of 30.6: a plateau |
| Four-letter pieces of a question also by their beginning | 35.3 instead of 35.7 |
| **A question's word may stand in the next passage** (share 0.4, only the one after) | The only idea that lifted places in several folders: 38.3 instead of 35.7 of 47, confirmed with 25.4 instead of 23.5 of 35, all of it SQLAlchemy's. Built, it failed `pointed-to.mjs`: 34.2 instead of 35.0 of 46, twice. The four folders gained nothing |

- **Why stop rules fail:** a chance says how well a passage fits, not whether the first answer already held everything. In small folders, or with many passages alike, single worths are small although the passages fit. Passages that come first by rank push out
  footnotes, which have a quarter of the chance of the text that points to them.
- **Why ranking changes fail:** the room is fixed, so what lifts one place pushes out another.
- **A new attempt needs a new reason,** and for the next-passage idea one why footnotes should keep their place, with new questions in a new folder.
- **`sa-18`,** never printed in nine recorded runs, is no fault: today's code prints it in 7 of the 9.
- **Printing a shared source or section line once** would save 1 to 3% of the added tokens. Not worth doing first.
- **Do not overrate the cost.** On the [four folders](../benchmarks/claude/four-folders-2026-12-31-linux/README.md) a run cost 16% more at list price than without the algorithm but used fewer tokens in all, and much of the 31% rise in `course-fi` comes from one run of three.

The recordings of the four folders are not in the repository, because it is public and they hold long excerpts. Their figures cannot be repeated from a fresh copy.
