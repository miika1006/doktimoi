# Plan: readers of our own, no npm packages

Asked for by the owner on 1 January 2027: take the libraries out and replace them with code that is made for this skill and serves it better. It has to work on Linux, macOS and Windows, take fewer megabytes, and make the results more accurate. On 2 January the owner added:
each replaced library, or several that fit together, gets a branch of its own; accuracy must not get worse; the readers may be made for this skill alone; and the work follows the rules of [Ponytail](https://github.com/DietrichGebert/ponytail).

**The groundwork and group A are being built, see [Status](#status). Everything after them needs the owner's word.**

The plan has no open questions. What nobody could know was tried first: working trial code for every library, with its figures, is in [`benchmarks/own-readers/`](../benchmarks/own-readers/README.md). Where a decision rests on something that is not built yet, the text names the
check and what happens if it fails. An agent that did not write the plan reviewed it by the rules of Ponytail; its 31 findings are worked in.

## In short

- **A groundwork and 18 branches, in four groups.** Each branch is a working version, is merged only when nothing got worse, and can be the last one.
- **A: the largest gains, with today's libraries and about 370 lines.** Minus signs that today's version loses in some PDFs, whole rows of PDF tables, filled forms, the right headings in Excel sheets, boxes and merged cells in Word, uneven CSV files, and attachments of e-mails. Pages with
  pictures are recognized in 44 seconds instead of 209 for 40 pages.
- **B: what no library of today gives.** Numbering, headers and comments in Word, charts and drawings, and old Office files without LibreOffice.
- **C: the megabytes.** 168 MB on Linux, 192 MB on Windows and 205 MB on a Mac become 6.2 MB. From then on there is no npm and no setup step: the skill works as soon as the plugin is installed.
- **D: speed, and no foreign libraries.** 6.2 MB become 3.3. It is more than half of all lines and brings no accuracy. Markdown, CSV and HTML are worth it. YAML, Excel and PDF are only if the owner wants no foreign library at all.
- **One thing gets slower (C):** reading a whole scanned page, 2.6 to 2.7 times as long on Windows x64, 1.8 to 2 times on a Mac with an Apple processor and 4.2 to 5 times on Linux x64 servers. It happens once, in the background.
- **The price is code that we maintain:** in the trials 5,200 lines for A to C and 6,400 for D, with the C code.
- **Not proven yet:** that answers get better. Better text helps only a search that touches such a place. With the gains of branches 1 and 2 the search finds as much as before, within chance, and the old questions cannot show a gain, because their keys were written from today's text. That is what the
  [40 new questions](#the-40-questions) are for.

## Status

As of 2 January 2027. The owner has allowed the groundwork and group A, with merges into the development branch. Nothing else.

| Branch | Done | Still to do before its merge |
| --- | --- | --- |
| groundwork | merged on 2 January (`d4e2b4f`): `compare-versions.mjs`, `ask-questions.mjs`, the folders `reader-formats` and `public-pdf` with their 40 + 10 questions, the opened folders, the two keys | – |
| `claude/reader-gains-pdf` | merged on 2 January (`fb645cd`): signed numbers, hyphens, tagged tables and form fields; questions: 5 answered as before, 16 readable instead of 13, none lost; search: no folder lost more than 0.1 points; time with recognition within the limit, without it 8.6% more (0.02 s a file) | – |
| `claude/reader-gains-office` | merged on 2 January (`8c3fd96`): names of Excel columns, ticked boxes, merged Word cells, CSV files that failed, HTML tables, attachments; questions: 7 answered instead of 5, 25 readable instead of 16, none lost; search: mean −0.25 points, most in `word-fi` (−0.8) and `business-office` (−0.7), nothing lost alone; time within the limit. Of the two rules on trial, Word headings in a template's own style stay. Repeating a sheet's title or several rows of headings with every passage went: each cost 1.4 to 1.7 points in `pdf-office`, and one question is not readable without them | – |
| `claude/reader-places` | merged on 2 January (`0d03a3d`): only pictures, drawn words and unreadable fonts are recognized; 440 known words are read only now and 13 only before; questions: none lost, one more answered and readable; search with recognition: +0.2, +0.1 and 0.0 points, more found alone in `ely-pdf`; the 42 mixed pages take 54 s instead of 153; one blurred picture is read worse | – |

Group A is complete. Groups B to D wait for the owner's word. Agents have not been run with the new readings, so the answers themselves are not measured yet.

**The 40 questions, 0.22.1:** 5 answered, 13 readable. *Answered* is the measure of the gate. *Readable* was added after the first measurement: some stored passage of the document shows the answer with what it belongs to, so the reader did its work, whether or not the search
brought that passage. Most questions are missed by the search, which takes the title of a large table before its rows, and these branches do not change the search.

**What the first measurement changed:** it showed faults that were then corrected in the branches: a title row with empty cells named the columns of a CSV file, CSV files in the Windows encoding of Excel failed, the title of a sheet or CSV file was missing beside its later rows, and a PDF
table with wrong tags moved values under other headings. So the 40 questions show what the branches do, but are no independent proof of it. The ten questions of `public-pdf` are still sealed.

## The branches

Built in this order, one at a time. "Lines" are those of the trial code, without tests. MB and packages are what leaves a user's computer (Linux x64, 164.7 MB in 91 packages today). In D it is what leaves the plugin.

| | Branch `claude/…` | What goes | MB | Packages | Lines | What the skill needs of it, and nothing more |
| ---: | --- | --- | ---: | ---: | ---: | --- |
| 0 | `readers-groundwork` | | | | | comparisons of two versions, the 40 questions, a folder for agent runs |
| | **A. More accurate, with today's libraries** | | | | | |
| 1 | `reader-gains-pdf` | nothing | | | 99 | minus signs and hyphens, rows of tagged tables, values of form fields |
| 2 | `reader-gains-office` | nothing | | | 123 | the right headings in Excel and Word, dates, comments, boxes, merged cells, uneven CSV, HTML tables, attachments |
| 3 | `reader-places` | nothing | | | 150 | the places of a PDF page that need recognition |
| | **B. More accurate, with readers of our own** | | | | | |
| 4 | `reader-zip-xml` | jszip, @xmldom/xmldom | 0.4 | 1 | 206 | read the parts of an archive; about ten functions on an XML tree; no writing, no document types |
| 5 | `reader-word` | mammoth, turndown-plugin-gfm | 5.0 | 24 | 373 | the Markdown that the skill cuts into passages, written directly instead of through HTML |
| 6 | `reader-drawings` | nothing: charts and drawings are not read today | | | 254 | the words of charts and of EMF and WMF drawings, not their shapes |
| 7 | `reader-old-office` | LibreOffice | | | 809 | text, tables, notes and pictures of `.doc`, `.rtf` and `.ppt`, pictures of `.xls` and `.xlsb` |
| | **C. Few megabytes, no npm** | | | | | |
| 8 | `reader-tokens` | tiktoken | 23.6 | 1 | 85 | count tokens and cut a text, with one of its six vocabularies |
| 9 | `reader-canvas` | @napi-rs/canvas; pdf.js moves into the plugin | 73.7 | 3 | 1,910 | PNG, JPEG, GIF, BMP and WebP as pixels; what pdf.js asks of a canvas: paths, clips, pictures, patterns, nine ways to combine layers |
| 10 | `reader-recognition` | onnxruntime-node, and npm | 62.0 | 62 | 1,170 | the operators of the nine models that the skill can use, no others |
| | **D. The last libraries: faster, not more accurate** | | | | | |
| 11 | `reader-markdown` | mdast-util-from-markdown | 0.09 | | 261 | where each block begins and ends; nothing inside a line |
| 12 | `reader-csv` | csv-parse | 0.03 | | 60 | rows with their line numbers |
| 13 | `reader-html` | turndown | 0.26 | | 267 | about twelve rules that turn a page into Markdown |
| 14 | `reader-ignore` | ignore | 0.01 | | 84 | one question: is this path ignored? |
| 15 | `reader-lock` | proper-lockfile | 0.02 | | 55 | one folder as a lock, renewed while it is held |
| 16 | `reader-yaml` | yaml | 0.12 | | 665 | key paths and values with their lines |
| 17 | `reader-excel` | xlsx (SheetJS) | 0.37 | | 1,570 | value, formula, format and shown text of each cell; no calculating, no writing |
| 18 | `reader-pdf` | pdf.js | 3.19 | | 3,470 | pieces of text with their places, and the page as a picture |

- **What needs what:** 5 needs 4. 6 needs 5. 7 needs 5 and 6. 10 needs 3, so that no kind of document gets slower, and 8 and 9, because their libraries cannot be packed. 17 needs 4. 18 needs 9. Everything else can change places or be left out.
- **Libraries share a branch** where the same code uses them: archives and their XML, Word and its tables, the canvas and pdf.js.
- **From branch 10 on the libraries that are left are files in the plugin:** pdf.js as it is, and seven others packed into one file each, 0.9 MB together. Each branch of D then deletes one of these files. Nobody notices but by the speed, so D can stop anywhere.

### Rules for a branch

1. It starts from the newest `claude/nifty-knuth-l0fz2b` and holds everything for its library: the reader, every caller, the tests, the guides, and the removal from `package.json`. npm writes `package-lock.json` anew; nobody merges it by hand.
2. What the library made necessary goes too: workarounds, loading code, lines in the guides. There is no switch between old and new, and no common interface for readers.
3. It is merged into `claude/nifty-knuth-l0fz2b` when its [gates](#gates-of-every-branch) hold and the findings of the review are fixed. The merge is one commit that can be taken back alone. `converterVersion` is raised in it if any text changes. Then the branch is deleted.
4. **If a gate fails and a repair does not help, the branch is not merged and the library stays.** The work goes on with the next branch. In A, where one rule fails, only that rule stays out.
5. What goes to `main`, every release and every agent run is the owner's word. A release should hold a whole group, because each one makes users rebuild their index, and those of B and C also change what has to be installed.

### As little code as possible

The rules of Ponytail, as they apply here. They hold whether or not the skill is installed; in Claude Code it comes with `/plugin marketplace add DietrichGebert/ponytail` and `/plugin install ponytail@ponytail`.

- Before a branch begins: list what the skill uses of the library. Only that is written.
- In this order: leave it out; code that the skill already has; what Node has (`zlib`, `TextDecoder`, `crypto`); the trial reader, cut down to what the gates need; new code.
- No options, no layers, nothing for later. A known limit is a comment: `// shortcut: <limit>, <when to upgrade>`.
- One test file for each reader, with small documents and with what was wrong in the comparisons.
- Never left out: limits for files from outside, errors that protect data, and anything a gate asks for.
- **Review before the merge:** an agent that did not write the code runs `/ponytail-review` on the branch. What it calls "must fix" and "should fix" is fixed, or the merge says why not. The merge names the lines added and removed.

## Goals

| Goal | Today (0.22.1) | After C | After D | Checked by |
| --- | --- | --- | --- | --- |
| npm packages to install | 91, of which 15 are named in `package.json` | 0 | 0 | `package.json` names none |
| Foreign code in the plugin | SheetJS | pdf.js, seven packed libraries, the decoder of libwebp | three compiled decoders: WebP, JPEG 2000, and JBIG2 with fax | the folder `vendor/` |
| Other programs | LibreOffice for `.doc`, `.ppt`, `.rtf` and pictures of `.xls` and `.xlsb`; Git | Git | Git | the tests pass without LibreOffice |
| On disk | 165 to 201 MB of packages, 3.5 MB plugin, 22.7 MB models | 6.2 MB plugin, 11.4 MB models | 3.3 MB plugin, 11.4 MB models | a test: the plugin folder stays under 7.0 MB, and under 4.0 MB after D |
| Setup | `doktimoi install`, with npm and a network | none; the models are fetched at the first picture, as today | the same | the tests run without `npm ci` |

What the plugin's megabytes are:

| MB | Today's own code and guides | Readers and engine | Vocabulary | WebAssembly, tables, letters | From pdf.js | Packed libraries | Together |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| After C | 1.0 | 0.1 | 0.8 | 0.2 | 3.2 | 0.9 | 6.2 |
| After D | 1.0 | 0.4 | 0.8 | 0.4 | 0.7 | | 3.3 |

## What becomes more accurate

Counted on the test documents.

| Format | Today | Afterwards | Branch |
| --- | --- | --- | ---: |
| PDF, minus signs and hyphens | lost in files whose program writes them as soft hyphens: in 6 of the 70 Finnish PDFs all 855 minus signs ("-772" reads "772"), ranges ("60-64" reads "6064") and hyphens ("ELYkeskuksen") | as the page shows them | 1 |
| PDF, tagged tables | of 1,002 rows with two or more filled cells only 519 stand on one line | whole rows of Markdown tables, 993 in 20 files | 1 |
| PDF, filled forms | what was filled in is read only if the page also has a picture | where it stands on the page | 1 |
| Excel, headings below a title | passages repeat the title, and 15,377 values have no name: `F244=18.8` | the headings are repeated; 4,130 values without a name | 2 |
| Excel, dates and comments | 5,692 cells read like `1/31/24`, whatever the workbook's language; comments are not read | `2024-01-31`; a comment stands with its cell | 2 |
| Word, boxes | gone, 86 in 4 of 113 files: "☒ Yes ☐ No" reads "Yes No" | `[x] Yes [ ] No` | 2 |
| Word, cells merged over rows | 36 rows in 6 files stand under the wrong headings | each value under its own | 2 |
| Word, headings in a template's own styles | in 11 files 71 of 400 passages name their chapter | 509 of 515 | 2 |
| CSV with rows of uneven length or a title | the whole file is refused, or the title names the columns | read, with a warning | 2 |
| HTML tables, attachments of e-mails, SmartArt and comments in PowerPoint, pictures in EPUB | a row of a long HTML table is shown without its headings; the others are not read | read. Tried mostly on handmade files, because the test documents have next to none | 2 |
| PDF, pages with pictures | recognition reads the whole page and also misreads what the page has as text ("öllisyyskatsaus") | only the places that need it, with the lines that cross their edges | 3 |
| PDF, letters drawn as shapes | read only if the page also has a picture or no text. 29 of 452 pages lose some: mostly logos, but also the months on the axes of charts and a whole seating plan | read, and a repeated one only once | 3 |
| Word, list and heading numbers | 1,389 of 1,609 numbered lines have the right number, 24 of 113 files lose some. "Section 4.2" does not lead to the right chapter | all 1,609 | 5 |
| Word, headers and footers | not read; in 11 files the headers and in 5 the footers hold text found nowhere else | read once per document | 5 |
| Word, comments | at the end of the document, far from their place | right after their paragraph | 5 |
| Word files with a fault in their XML | some are refused whole; 4 were left out of the tests for that reason | read up to the fault, with a warning | 5 |
| Charts in Word, Excel and PowerPoint | not read; 5 files have some | titles, labels and values as rows | 6 |
| Drawings in EMF and WMF | not read; 11 files have some | their words are read exactly: two tables and three diagrams with 373 words in two Finnish documents | 6 |
| `.doc`, `.ppt`, `.rtf` | nothing without LibreOffice | read on every computer: 145 of 145, 115 of 117 and 145 of 145 files that LibreOffice reads | 7 |

## The branches one by one

The [gates](#gates-of-every-branch) hold for each. Only what is special is named here.

### 0. Groundwork

Nothing changes for the user.

- **Comparison of texts:** `benchmarks/own-readers/compare-versions.mjs` runs `convert()` of two checkouts, four files at a time and with recognition on: the development branch as it was before the branch, and the branch. Only 13 of the 70 file types are among the test documents, so it also takes the
  Word, Excel and PowerPoint files as LibreOffice saves them (`.odt`, `.ods`, `.odp`, `.rtf`, `.doc`, `.xls`, `.ppt`) and the documents that the unit tests build. It lists lost and added words, numbers and marks, changed references, headings, records and warnings, and the time. Accepted
  differences stand in `expected-differences.json`, each with its reason.
- **Comparison of searches:** [`compare-search.mjs`](../benchmarks/own-readers/compare-search.mjs) is ready. It repeats the first calls of recorded runs nine times each, because in one replay any changed text moves a place or two by chance.
- **The folders that change most become visible to it:** the mark `sealed` goes out of `word-fi`, `business-office`, `ely-pdf` and `course-fi`, as it did for `sqlalchemy`, because their agent runs are finished. `replay.mjs` then meets runs whose recordings are on another machine: it names and skips
  them, and it names every folder that it leaves out.
- **Two keys of `open-records`** hold dates in the old form (`or-11`, `or-13`). They are cut to the part that stays: `F8=42812 [m/d/yy] display` and `F9=42699 [m/d/yy] display`.
- **Questions:** write the [40 questions](#the-40-questions) and measure 0.22.1 with them.
- **A folder for agent runs:** about ten new PDFs with ten questions, sealed until the first runs.

### 1. PDFs with today's pdf.js

Built in `pdftext.mjs` and `extraction.mjs`; [`pdf/gains.patch`](../benchmarks/own-readers/pdf/gains.patch) is the trial it began with.

- **Minus signs and hyphens:** some programs write every hyphen as a soft hyphen, and pdf.js leaves those out of its text. The operator list of the page, which the skill fetches anyway, still has them, so they are put back at their place.
- **Tables:** pdf.js gives the tags (`getStructTree`) and the text that belongs to them (`includeMarkedContent`). A tagged table becomes a Markdown table at its place on the page; everything else goes through `pageLines` as now. A merged cell leaves an empty cell for each further column or row that it
  covers, and a table whose rows still differ in width from its headings gets no heading line. A table stays lines if it has only one row or one column, form fields, or a cell of more than 500 characters: in 5 of the 142 tables the program put nearly the whole table into one cell.
- **Forms:** the values of the fields are put where the page shows them (`getAnnotations`), boxes as `[x]` and `[ ]`.

*Gate:* in the 9 test files with such hyphens the signed numbers and the ranges are those that our own PDF reader finds (877 and 831). Every row of the tables that become tables is whole. Cells merged both ways and a filled form are tests with small files, because no test document has either.
*Known limit:* a word that is cut at a hyphen at the end of a line loses it if the document does not write it elsewhere, as today: "man-in-themiddle".

### 2. The other formats with today's libraries

Built; [`office/gains.patch`](../benchmarks/own-readers/office/gains.patch) is the trial it began with. Each rule is small and stands alone, so one that failed stayed out without the others.

- **Excel:** the headings of a sheet are the first of its first 20 rows that holds only text, in at least two cells and in at least 60% as many as the rows below it. If there is none, the first row stays. What stands above them has no name. `dateNF: 'yyyy-mm-dd'` changes only the dates whose form
  depends on the computer's language. A comment follows its cell: `comment="Name: …"`.
- **Word:** boxes as `[x]` and `[ ]`. A cell merged over rows leaves an empty cell in each row below it. A style with an outline level, its own or that of the style it is based on, is a heading of that level, unless the paragraph has more than 200 characters.
- **CSV:** the separator is the one that cuts most of the first 50 rows into the same number of values. The first row with more than one value names the columns. Rows may have any length; a value beyond the columns has an empty name, and the warning names the first such line.
- **HTML, e-mail, EPUB:** a table whose first row has only heading cells, and which has no merged cells, becomes a pipe table as in Word, so that a found row is shown with its headings.
- **E-mail:** an attachment of a known type is read like a file of its own. E-mails inside e-mails and `.mbox` files stay as they are.
- **PowerPoint and EPUB:** the texts of SmartArt and the comments follow their slide. Pictures in books go to recognition like those in Word files.

*Gate:* a small test for each rule, and no cell or word lost: none of 280,980 cells in 92 workbooks was in the trial, and in 113 Word files only 161 wrong "1." in front of headings. Of the values in records only headings go, because they become the names of columns.
**Two rules have to earn their place,** because they cost the old questions a little, within chance: the headings of Excel sheets (−0.5 points in `business-office`) and those of Word templates (−0.8 in `word-fi`). Each stays only if the [new questions](#the-40-questions) written for it gain more needed
places than these old ones lose.

### 3. Recognition only where a page needs it

Built in `scripts/pdfplaces.mjs`; [`pdf/places.mjs`](../benchmarks/own-readers/pdf/places.mjs) is the trial it began with. It finds the places with today's pdf.js, before the page is drawn.

- **Places** are pictures, joined where they touch; rows of at least five shapes side by side that look like letters; and text in a font without a Unicode table. Such text is nonsense ("6HSWHPEHU" for "September") and has control characters in place of its spaces and digits. Once recognition has read
  the place, the nonsense is left out.
- **Size:** each place takes in the lines of text that cross its edge. Places under 20 × 8 points are skipped.
- **Repeated rows:** a row with the same shapes as one on an earlier page (128 of 386 in the tests) is not recognized again but takes its words from the first reading, because charts repeat their labels too. A page that has nothing but such rows, usually a logo, gets no passage.
- **They are cut from the drawn page,** so text and lines over a picture are in them. Letters have to be drawn for that: on 2 of 40 pages the text inside the PDF comes from an earlier recognition with mistakes ("OHS" for "DHS"), and only the drawn letters correct it.
- **Read whole, as today:** a page without text of its own, and every page with `DOKTIMOI_OCR=always`.
- **Agents see what they see now:** the lines of all places come into one passage, in reading order and with their positions on the page (`page:3:ocr-lines`), and the stored picture in `.doktimoi/visuals/` is the whole page in colour, at 180 dpi.

*Gate:* of the 40 mixed pages every word and number that only the whole page gives is a misreading or stands in the page's own text, as in the trial, and reading them takes at most half as long as today (44 s instead of 209 in the trial). `bod-20-01.pdf` still shows "September 2, 2020", and page 112 of
`Tilinpäätös 2020.pdf` the regions beside its chart. No page set of [`benchmarks/ocr/`](../benchmarks/ocr/2026-12-24/README.md) is more than 0.2 points below 0.22.1.

*One exception:* page 9 of `KS YRITYSRAHOITUKSEN SUUNTAAMINEN 2021 ja 2022_ (1).pdf` has a small blurred picture with spaced letters, and two of its words ("Lähitaloudesta", "vuorovaikutus") are read wrong when the picture is read alone.

### 4. ZIP and XML

For all who use them: `archive.mjs`, `office.mjs`, `opendocument.mjs`, `epub.mjs`, `drawio.mjs`, `svg.mjs`, `xmldoc.mjs`. The tree offers the functions that these modules call now, so they change little. Document types stay refused, and a part stays at most 64 MB. mammoth still needs its jszip, so that
package leaves only with branch 5.

- **Archives:** sizes and places come from the archive's list of contents, also in its 64-bit form, and bytes in front of the archive are allowed. The trial reads neither.
- **Faulty XML:** what is read today stays readable: a raw `&`, crossed end tags, control characters, unknown prefixes, text after the end. What is refused today is read up to the fault, with a warning. The trial is stricter.

*Gate:* the same tree for all 3,052 XML parts of the test documents. Small files with one typical fault each, and both kinds of archives, are read at least as well as today.

### 5. Word

`.docx`, `.docm`, `.dotx`, `.dotm`. The reader writes the Markdown that `chunkMarkdown` cuts, with pipe tables, `row: header="…" cell="…"`, code, bold, notes and marks for pictures as they look now, and with the gains of branch 2. A line that only looks like a heading or a list is escaped. The trial
lacks pictures, code (`code.mjs` has the rules), comments at their place, addresses of links, struck-out, raised and lowered text, merged cells, the boxes of old forms, and every warning.

*Gate:* all 1,609 numbers right, compared with LibreOffice's text.

### 6. Charts and drawings

For Word, Excel and PowerPoint. Charts are XML with the values stored beside them. EMF and WMF drawings hold their words as text, which is more exact than recognition. Their lines and shapes are not drawn, and the warning says so. Word draws some pairs of letters as shapes, such as "tt" in Calibri, and
these stay missing: "mu a" for "mutta".

*Gate:* the words that LibreOffice finds in the drawings of the tests and of Apache POI, apart from its own misreadings.

### 7. Old Office files

- **The first bytes of a file choose its reader, not its ending:** programs save RTF, web pages, new Word files and plain text as `.doc`. LibreOffice reads them all today, the trial none.
- **To add to the trial:** the code page of Word 95, ends of table rows and list numbers in `.doc`, footers in `.ppt`, and one reader for the pictures that these formats store alike.
- **LibreOffice is not used any more,** not even if it is there. Two ways to read one file would give two different results on two computers. `legacyOffice`, `findSoffice`, `officeCandidates`, `legacyHasDrawings`, `MISSING_CONVERTER` and `DOKTIMOI_SOFFICE` go, and its installation in
  `.github/workflows/test.yml`. That also ends tests that fail for no reason of ours: its installation was refused or hung in three of GitHub's Windows jobs on 2 January, and the `apt-get` in [`todo.md`](todo.md) hangs in the same step.
- **Not read:** presentations of PowerPoint 95 and older, and Word 95 files saved with "fast save". They get a clear error with the advice to save them anew.

*Gate:* of the words that LibreOffice finds, at least 99% are there in each format, and every missing one is explained. In the trials it was 99.4% (`.doc`), 98.4% (`.ppt`, where mostly footers are missing) and 99.8% (`.rtf`). At least 95% of the numbered lines are as LibreOffice shows them. As many
pictures go to recognition as through LibreOffice.
*If it fails:* a format below its gate is used only on computers without LibreOffice until the gate holds. This is the only exception to rules 2 and 4, because here the alternative is often nothing at all.

### 8. Token counter

Counts and cuts must be those of tiktoken, because budgets and recorded runs rest on them. So the full vocabulary o200k_base stays, as a ready table of 0.79 MB. It loads in 0.03 s instead of 0.12 to 0.17, in every call that no server answers. `benchmarks/offline-metric.mjs` uses it too. `NOTICE.md`
beside the plugin's `vendor/` begins here; the [list of licences](../benchmarks/own-readers/README.md#sources-and-licences) is made.

*Gate:* the same counts as tiktoken for all texts of the test documents and for 10,000 random strings with signs of many alphabets.

### 9. The canvas: pictures and pages

Two jobs of one library, each with its own gate. The branch is done when both hold.

- **Pictures** from files and Office documents, and the scaling, turning and cutting that recognition asks of the canvas now. JPEG and WebP are C code compiled to WebAssembly: our own for the first, libwebp's decoder for the second. *If a decoder fails,* the established one in C, such as
  libjpeg-turbo, is compiled by the same script.
- **Pages of PDFs:** the small canvas ([`pdf/canvas.mjs`](../benchmarks/own-readers/pdf/canvas.mjs)) answers what pdf.js asks of one. Text whose font is not in the PDF gets 931 letters from Liberation Sans 2.1.5, 31 kB, moved to the known width. A page takes 0.25 s instead of 0.1.
- **pdf.js comes into the plugin as it is:** its two scripts, and one archive with its character maps, fonts and three decoders, which it reads through `BinaryDataFactory`. Together 3.2 MB in three files. Its four Liberation fonts stay out, because they are under the GNU GPL 2; our letters take their
  place. Its warning at import that `@napi-rs/canvas` is missing is not passed on.

| Gate | Limit |
| --- | --- |
| Pictures | the pixels of today within the differences of the trial, and recognition finds as many words |
| Pages | of 290 compared ones at least 275 less than 0.5% different from today's and none more than 2%, as in the trial, and the others differ only in the look of letters whose font is not in the PDF |
| Recognition on our drawings | as many words as on today's, within 0.2% (4,474 and 4,477 in the trial), and no page set of `benchmarks/ocr/` more than 0.2 points below 0.22.1 |
| Time | drawing and reading the 40 mixed pages takes no longer than with 0.22.1 |

### 10. Recognition, and the end of npm

- **The engine** runs the nine models that `DOKTIMOI_OCR_LANGUAGES` can choose, which the trial does, and says so if a model needs an operator it lacks. It works in a process of its own, as today, with half of the processors, at most eight threads instead of four. To add to the trial: the pooling
  operator as a kernel, threads that prepare only their own rows, and the finder in two overlapping halves when memory is short.
- **Models are kept as 16-bit numbers,** which halves them. They come from the same pinned place, or from the files of an earlier version, are checked against the same SHA-256 and converted in memory. They are stored under a name and a fingerprint of their own, so that Claude Code and Codex with
  different versions of the plugin do not fetch each other's files by turns.
- **The libraries that are left become files of the plugin:** SheetJS, turndown, yaml, mdast-util-from-markdown, csv-parse, proper-lockfile and ignore, one file each in `vendor/`. In [a trial](../benchmarks/own-readers/pack.mjs) all tests passed with them. A library whose branch in B failed is packed
  too. The folder `packed/` beside the plugin names their versions and that of pdf.js, Dependabot watches it, and its script makes the files. CI makes them again and compares byte for byte.
- **Then npm goes:** empty the dependencies, delete `package-lock.json`, and take package handling out of `doktimoi.mjs`, `ocr-reader.mjs`, `extraction.mjs` and the hooks. `dependencies.mjs` stays for `doktimoi install semantic`; plain `doktimoi install` answers that nothing needs to be installed. CI no
  longer runs `npm ci` for the skill.
- **Guides:** README, `SKILL.md`, `references/index.md`, `plugin/commands/build.md` and `AGENTS.md` describe a skill that needs no installation. One line says which folders of earlier packages and models can be deleted by hand, and that a host with an older version then needs `doktimoi install` again.

| Gate | Limit |
| --- | --- |
| Text on the page sets of `benchmarks/ocr/` | no set more than 0.2 points below 0.22.1, and every known fact found |
| The seven other scripts | each model reads a page of its script as today (`recognition/compare-scripts.mjs`) |
| A whole scanned page | not slower than the trial engine on the same computer |
| The 40 mixed pages, drawing and reading | not slower than 0.22.1. Calculated from the trials: about 160 s against 220 |
| Memory while reading an ordinary scan | at most 1 GB, the limit that today's recognition was accepted with, or no more than 0.22.1 on the same computer |
| The packed libraries | all tests pass without an npm package |

*If it fails:* onnxruntime-node stays as the only package, 49.5 MB, and everything else of the plan stands.

**The release with group C reads every stored picture once more,** in the background: a picture is named by the hash of its PNG file, which our own writer makes differently.

### 11 to 17. Text formats, ignore rules, lock, Excel

No gain in accuracy is expected here, only speed: 1,206 Markdown files in 0.2 s instead of 7.2, 500 workbooks in 5.5 s instead of 11.1. So these branches have the strictest gate: **all recorded searches in folders of these formats stay the same to the byte**, apart from explained passages.

- **Markdown:** each of the 8 blocks of 129,750 that differ in the trial is explained.
- **CSV:** the rows of branch 2, from our own code.
- **HTML:** our tree replaces Turndown, and the rules of `html.mjs` stay. It serves `.html`, e-mail, EPUB and the labels of draw.io.
- **Ignore rules:** as Git decides, tested on 11,088 random rules.
- **Lock:** understands the locks of earlier versions and the other way round, because Claude Code and Codex can hold different versions of the plugin. It is removed when the program ends, also after Ctrl+C, a stop signal or an error, which the trial does not do. Only a killed program leaves it, and on
  Windows every stop from outside is such a kill. *Gate:* never two owners with eight processes, one of them killed, on all systems, and no lock left after an ordinary end.
- **YAML and JSON:** the same values at the same lines for all real files, and never a wrong value. A file that the reader does not understand is indexed as plain lines with a warning; today it is refused whole. The reader also serves `front-matter.mjs`, `context.mjs` and `ocr-reader.mjs`, where an error
  is reported as today. The trial follows more of the standard than that needs, so it gets shorter.
- **Excel:** `.xlsx`, `.xlsm`, `.xltx`, `.xltm`, `.xlsb`, `.xls`. The reader returns what the code after SheetJS reads now, so that code stays. `.ods` moves to `opendocument.mjs`, which already reads `.odt` and `.odp`. The trial lacks comments and the test file `Simple.xlsb`. An error reads `#N/A`, as
  the cell shows it, without its internal number. *Gate:* all values, formulas and formats of the 500 test workbooks equal today's, except where `expected-differences.json` says why; the `.xlsx` workbooks, saved as `.ods` by LibreOffice, give the same values and formulas.

### 18. PDF

The reader gives its pieces of text to `pageLines` and its tags to the table code of branch 1, and draws a page with the parts of the canvas that do the filling. About 200 lines of the canvas, which only speak to pdf.js, go. `.tif` files, which `tiff.mjs` wraps into a PDF, use it too.

- **Kept from pdf.js:** its two compiled decoders for JPEG 2000 and for JBIG2 with fax, 0.3 MB, which gave the same pixels as our own in all 172 pictures, up to seven times as fast; and its character maps for Chinese, Japanese and Korean, 0.4 MB, without which the trial drops such text.
- **Shrunk:** shadings become one flat colour with a warning, some 210 lines less. One of 1,307 test pages has one.
- **What it brings:** the text of 135 PDFs in 8 s instead of 42, 2.5 MB less, and a warning with its page for a picture that cannot be decoded, where pdf.js leaves it out without a word.
- **What speaks against it:** it is the largest branch, and PDF is the format with the most broken files in the world, of which pdf.js has met far more than we have. It brings no accuracy. **So it comes last, and the advice is to build it only if the owner wants no foreign library at all.**

What the test documents do not have gets small test files, made once with other tools: Type 1 and Type 3 fonts, files encrypted without a password, vertical writing, damaged cross-reference tables, and layers that are switched off, whose text is kept as today. The reader delivers the running header of
`nist-1500-101`, page 22, which the line code drops: if it is lost, the line code is repaired in this branch.

*Gate:* no unexplained word lost on the 1,305 test pages (21 in the trial, all explained), nor on the PDFs of pdf.js's own test folder, which holds the strange ones. Pages and recognition as in branch 9.

## Last: every part better than its original

The owner's task for the end, once the last library that is to go has gone. The gates of a branch ask that nothing gets worse. This asks for more: each part of our own that took the place of a library or of LibreOffice is examined in depth and made better than what it replaced.

For each part, one at a time:

1. **Read all of it** against the format's specification and the original's list of known faults, and look for what is missing, wrong, slow or unsafe.
2. **Compare it with the original** on the test documents, on files that no reader was built with, and on the original's own test files. The original comes from npm for the comparison only.
3. **Write down what better means before the work:** more of the document right, no kind of content that only the original reads, damaged files handled at least as well, and no more time or memory. What the skill does not use of a library is not counted.
4. **Improve it** until that holds, in a branch of its own, under the same gates and review.
5. **Record the result** part by part. Where the original stays better at something the skill needs, this says so, and the owner decides whether the library comes back.

## Gates of every branch

Each branch is compared with the development branch as it was before it, and each release with 0.22.1, on the same machine.

| Gate | Limit |
| --- | --- |
| Words and numbers | Every one in today's text is in the new text. A lost one is accepted only if the document itself, opened in LibreOffice or a PDF viewer, does not have it, or has it in another form that the new text shows. Differences of one kind are one entry in `expected-differences.json`, with their number and three examples |
| Meaning | Struck-out text, boxes and their ticks, addresses of links, raised and lowered signs, code and note numbers keep their marks. A value in a record keeps its heading. Every warning of today is still given |
| Form | Pipe tables, `row: header="…" cell="…"`, `A1="…"` and `page:3:extracted-lines:4-9` look as today, and passages are cut by the same rules |
| References | A passage whose text did not change keeps its reference, apart from line numbers below a changed place of the same page or document |
| Search, folders without a changed format | `validate-retrieval.mjs` 20 of 20, and all recorded calls (`replay.mjs first` and `later`) give the same bytes |
| Search, the other folders | With `compare-search.mjs` no folder loses more than 1.0 point of its needed places by question, all together not more than 0.5, and asked alone no question loses a place. A question that loses 10 points or more is looked at, and the text is repaired if it is at fault |
| Questions | None of the 40 that was answered is lost, and the branch's own group rises |
| Time and memory | Converting with recognition, searching and the hook take at most 5% longer, and peak memory is no higher on the largest test file of each format. What a branch reads newly is counted apart. Branches 9 and 10 have their own limits |
| Everything else | All tests pass on Linux, Windows and macOS with the Node versions of today's CI, [damaged files](#safety) included, and the [review](#as-little-code-as-possible) is done |

The limits for searches were set after a first measurement with the patches of branches 1 and 2 (−0.8 to +0.2 points, all within chance). Holding them shows that nothing got worse, not that something got better.

**Agent runs.** Where all recorded calls give the same bytes, the earlier measurements stand. Where they do not, five runs for each changed task before a release, with the owner's word, judged by the rules of `AGENTS.md`:

- `pdf-office`, `ely-pdf`, `word-fi` and `business-office`, as their formats change. The faults were found in these folders, and their questions have been read for this plan, so they can show a loss but confirm no gain.
- Two that no branch was made with: `receipts` of `benchmarks/finnish-dispatch`, with Word, Excel and pictures, and the new folder of ten PDFs.

## The 40 questions

They show whether better text reaches the answer. They are written in the groundwork, before any code is changed, and not changed afterwards.

- **Documents:** new ones, not in today's test folders, from the same public sources as [`benchmarks/corpora/`](../benchmarks/README.md), and for old formats, forms and fonts from the test files of Apache POI and pdf.js. `fetch-docs.mjs` fetches them by address and hash, so the repository does not hold
  them.
- **Who writes:** one agent that gets the documents and the table below, but neither this plan nor the readers. A second one checks every answer against the file as LibreOffice or a PDF viewer shows it.
- **What counts:** the first answer of `batch` at its usual budget shows, in one passage, the value **together with** what it belongs to, such as a number with the headers of its row and column. No agent is needed, so repeating it costs nothing.

| Group | Questions | Branch |
| --- | ---: | ---: |
| PDF: tagged tables, minus signs and ranges, filled forms | 8 | 1 |
| Excel: 3 on sheets with a title above the headings, 2 on dates and comments | 5 | 2 |
| Word: 3 on headings in a template's own styles, 2 on boxes and merged cells | 5 | 2 |
| CSV with uneven rows or a title | 3 | 2 |
| HTML tables and attachments of e-mails | 3 | 2 |
| PDF: letters drawn as shapes, fonts without a Unicode table | 2 | 3 |
| Word: list and heading numbers | 4 | 5 |
| Word: comments, headers and footers | 4 | 5 |
| Charts and drawings in Word, Excel and PowerPoint | 3 | 6 |
| `.doc`, `.ppt`, `.rtf` | 3 | 7 |

## How new text looks

| What | Form |
| --- | --- |
| Tagged table of a PDF | a pipe table. Cells marked as headers are used as headers, and none is guessed |
| Form field of a PDF | its value as text where it stands on the page; boxes as `[x]` and `[ ]` |
| Headings of an Excel sheet | the line `context: …` in front of every later passage of the sheet, as today, but with the true headings |
| Comment in Excel; in Word | `comment="Name: …"` after the value of its cell; its own paragraph after the place it belongs to: `[comment, Name: …]` |
| HTML table with a heading row | a pipe table instead of `row: header="…" cell="…"`, the one exception to the gate "Form" |
| Attachment of an e-mail | passages of its own with the place `mail.eml:attachment:1:extracted-lines:1-9` |
| Word list and heading numbers | in front of the line, as Word shows them: `4.2 Payment terms`, `b) …` |
| Headers and footers | one passage per document, headed "Header and footer", each text once, without page numbers |
| Chart | its title as a line, then a pipe table: categories in the first column, one column a series, values as stored in the file |
| Drawing in EMF or WMF | its words at `image:3:extracted-lines`, each box of a diagram by itself; bitmaps inside it are recognized |

**PDF text never depends on tags.** In the tagged files of the tests, tags reach all text on only 157 of 656 pages. Every piece of text therefore comes out exactly once: in a row of its tagged table, or in an ordinary line.

## Built for three systems

GitHub's computers ran the trial readers on Linux, Windows and macOS, each with two kinds of processors: all 400 results were [the same](../benchmarks/own-readers/README.md#the-same-on-every-system).

- **JavaScript, and a little C compiled to WebAssembly** where JavaScript alone is too slow. One file runs on every system and processor, and there is no native library that macOS or Windows could block or want signed. That is why it is not a program in Rust or C++. A reader is loaded only when a file of
  its format is converted, as the libraries are now.
- **The `.wasm` files are in the repository, and CI builds them again** with clang 18 and compares byte for byte. Nobody else needs a compiler. `.gitattributes` keeps line ends out of `*.wasm` and `*.bin`.
- **Node** 22.16 or later, 24, 26 or later, as today.
- **Paths** only through `path` and `fileURLToPath`. Files are read as bytes, and the readers handle line ends, never the system.
- **Windows** refuses to delete, rename or create a name that is in use or just being removed: the lock tries again for a moment on `EPERM` and `EBUSY` and then gives a clear message. Elsewhere a refusal means missing rights and is reported at once.
- **Code pages:** the one-byte pages of old Office files are in a table. The Chinese, Japanese and Korean ones come from Node's `TextDecoder`; a Node without them reads the rest and warns.
- **Recognition** may round the last digit differently on another processor, because fast multiplication is allowed to. The gate there is the text, not the bits.

## Safety

Documents come from anywhere, so a reader must survive every file. JavaScript and WebAssembly cannot write outside their own memory, which a native library can.

- **Limits that stay:** 64 MB for a part of an archive, 39.9 megapixels for a page, no document types in XML, limited nesting in HTML.
- **New for every reader:** a reference that leads back to itself ends, a list from a file is never spread into one function call, and nesting has a limit instead of overflowing the stack.
- **Damaged files are read as far as possible**, with a warning that says what is missing, instead of being refused whole.
- **`tests/damaged-files.test.mjs`** grows with each reader: of a small file of its format, 50 copies cut short and 150 with changed bytes, always the same ones. Each must end within 5 seconds and 1 GB in a text or a clear error.
- **Downloads:** only the models, as today, pinned and checked.

## Tests and CI

- **The tests end up without packages too.** Today 16 test files build or check their documents with the libraries that go: JSZip (9 files), SheetJS (7), the canvas (3), proper-lockfile (4) and yaml (2). In the branch that removes a library, what the library makes is made once more with it and kept in
  `tests/fixtures/readers/`, so our readers are never tested only with files of our own making. A ZIP writer of some 30 lines replaces JSZip where a test needs a changing archive.
- **Benchmarks:** `golden-parity.mjs` and `offline-metric.mjs` use the skill's own ZIP reader, and `ocr/olmocr-bench.mjs` its way to draw a page.
- To be rewritten: what names a package, its installation or LibreOffice in the tests `commands`, `extraction`, `hook`, `install-scripts`, `listing-safety`, `more-formats`, `new-formats`, `ocr`, `packages`, `retrieval` and `server`. None is removed without one that checks the same promise. With the patches
  of branches 1 and 2 three tests fail, and all three only describe the old form.
- Large outside collections (Apache POI, YAML test suite, CommonMark, SerenityOS) are fetched only for a comparison, at a fixed commit.
- After the last branch that the owner wants, the trial readers, their workflow and this plan are deleted. `compare-versions.mjs`, `compare-search.mjs` and the scripts that fetch the collections stay.

## Risks

- **Our own code has its own bugs.** The libraries have met millions of files, ours about 5,000. Hence the gates, the damaged copies and the review, and a rule: every file that a user reports becomes a test.
- **Packed libraries get no updates by themselves.** Users had them only through new versions of the plugin before too, because the lockfile fixes them. Dependabot watches `packed/package.json` instead of the skill's, and its pull request fails until the packed files are made anew.
- **New models.** A later PaddleOCR may need operators that the engine lacks. Then the engine grows, or the model stays.

## Not part of this plan

Tried or counted, and left out because it would bring little:

- Descriptions of pictures in PDFs: of 341 in the test documents most are file names, logos or empty. Headings from PDF tags: the line code marks most of them today, and many others are no headings. Notes, bookmarks and the addresses behind links in PDFs: hardly any, or the same menu on every page.
- Excel without format codes and empty cells: 31% fewer tokens, but `open-records` falls from 87.4% to 81.5% of the needed places. Cells merged over rows in Excel: 49 rows in 2 of 92 workbooks.
- TIFF and SVG inside Office files: not read, as today. AVIF there is read today, because the canvas happens to decode it, and will get a warning. None of the 372 pictures in the 314 Office documents of the tests is one of these.

Separate matters: search by meaning ([its own plan](hybrid-plan.md)), which is optional and keeps its own npm package; Git; the search algorithm; tables in PDFs without tags; new file formats.

## Start here

Read [`benchmarks/own-readers/README.md`](../benchmarks/own-readers/README.md), then build the groundwork and group A, which change no library. The trial readers of B to D are a starting point, not finished code: they give no warnings, have few limits and no tests of their own.
