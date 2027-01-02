# Plan: readers of our own, no npm packages

Asked for by the owner on 1 January 2027: take the libraries out and replace them with code that is made for this skill and serves it better. It has to work on Linux, macOS and Windows, take fewer megabytes, and make the results more accurate. On 2 January the owner added:
each replaced library, or several that fit together, gets a branch of its own; accuracy must not get worse; the readers may be made for this skill alone; and the work follows the rules of [Ponytail](https://github.com/DietrichGebert/ponytail).

**Nothing here is built yet. Building needs the owner's word.**

The plan has no open questions. What nobody could know was tried first: working trial code for every library, with its figures, is in [`benchmarks/own-readers/`](../benchmarks/own-readers/README.md). Where a decision rests on something that is not built yet, the text names the
check and what happens if it fails.

## In short

- **A groundwork and 17 branches.** Each is a working version, is merged only when nothing got worse, and can be the last one.
- **The largest gains in accuracy come first and need no new reader:** whole rows of PDF tables, readable Excel dates and uneven CSV files take a little code on top of today's libraries (branch 1).
- **Own readers add what the libraries cannot give:** numbering, headers and comments in Word, charts and drawings, old Office files without LibreOffice, and Finnish words divided at a line end in PDFs (branches 4 to 8).
- **Size on a user's computer: 168 MB on Linux, 192 MB on Windows and 205 MB on a Mac → 2.6 MB everywhere.** At the end there is no npm and no setup step: the skill works as soon as the plugin is installed.
- **One thing gets slower:** reading a whole scanned page, 2.6 to 2.7 times as long on Windows x64, 1.8 to 2 times on a Mac with an Apple processor and 4.2 to 5 times on Linux x64 servers. It happens once, in the background. PDFs with pictures among their text get faster,
  because only the pictures are read.
- **The price is code that we maintain:** the trial readers have 11,000 lines, half of them for PDF and pictures.

## The branches

Built in this order, one at a time. "Lines" are those of the trial reader, without tests. MB and packages are what leaves a user's computer (Linux x64, 164.8 MB in 91 packages today).

| | Branch `claude/…` | What goes | MB | Packages | Lines | What the skill needs of it, and nothing more |
| ---: | --- | --- | ---: | ---: | ---: | --- |
| 0 | `readers-groundwork` | | | | | the comparison of two versions, and the 40 questions |
| 1 | `reader-gains` | nothing: gains with today's libraries | | | | rows of tagged PDF tables, dates and comments of Excel, uneven CSV rows |
| 2 | `reader-tokens` | tiktoken | 23.6 | 1 | 85 | count tokens and cut a text, with one of its six vocabularies |
| 3 | `reader-zip-xml` | jszip, @xmldom/xmldom | 0.4 | 1 | 206 | read the parts of an archive; about ten functions on an XML tree; no writing, no document types |
| 4 | `reader-word` | mammoth, turndown-plugin-gfm | 5.0 | 24 | 373 | the Markdown that the skill cuts into passages, written directly instead of through HTML |
| 5 | `reader-excel` | xlsx (SheetJS) with `vendor/`, 2.4 MB in the plugin | 8.1 | 1 | 1,640 | value, formula, format and shown text of each cell; no calculating, no writing |
| 6 | `reader-drawings` | nothing: charts and drawings are not read today | | | 254 | the words of charts and of EMF and WMF drawings, not their shapes |
| 7 | `reader-old-office` | LibreOffice | | | 739 | text, tables, notes and pictures of `.doc`, `.rtf` and `.ppt`, pictures of `.xls` and `.xlsb` |
| 8 | `reader-pdf-text` | nothing yet: pdf.js still draws pages | | | 1,577 | pieces of text with their places, and tags |
| 9 | `reader-csv` | csv-parse | 1.6 | 1 | 60 | rows with their line numbers |
| 10 | `reader-html` | turndown | 0.8 | 2 | 267 | about twelve rules that turn a page into Markdown |
| 11 | `reader-markdown` | mdast-util-from-markdown | 1.2 | 35 | 261 | where each block begins and ends; nothing inside a line |
| 12 | `reader-yaml` | yaml | 0.7 | 1 | 665 | key paths and values with their lines |
| 13 | `reader-ignore` | ignore | 0.1 | 1 | 84 | one question: is this path ignored? |
| 14 | `reader-lock` | proper-lockfile | 0.1 | 4 | 55 | one folder as a lock, renewed while it is held |
| 15 | `reader-pictures` | nothing yet: the canvas still draws pages | | | 1,612 | pictures of every kind as pixels, scaled, turned and cut for recognition |
| 16 | `reader-pages` | pdfjs-dist, @napi-rs/canvas | 73.7 | 3 | 2,361 | a page as a picture, and the places on it that need recognition |
| 17 | `reader-recognition` | onnxruntime-node | 49.4 | 17 | 758 | the operators of the two models in use, no others |

- **What needs what:** 4, 5 and 6 need 3. 7 needs 4, 5 and 6. 10 needs 4. 16 needs 8 and 15. 17 comes after 16, so that no kind of document gets slower in between. Everything else can change places or be left out.
- **Libraries share a branch** where the same code uses them. pdf.js and the canvas can only leave together, and with their parts they are half of all the code. So they have three branches (8, 15 and 16), and the packages go with the last one.
- **What the parts bring:** 1 to 8 bring accuracy and 37 MB. 9 to 14 bring speed and 44 packages. 15 to 17 bring 123 MB and the end of npm, for more than two fifths of the code.

### Rules for a branch

1. It starts from the newest `claude/nifty-knuth-l0fz2b` and holds everything for its library: the reader, every caller, the tests, the guides, and the removal from `package.json`. npm writes `package-lock.json` anew; nobody merges it by hand.
2. What the library made necessary goes too: workarounds, loading code, lines in the guides. There is no switch between old and new, and no common interface for readers.
3. It is merged into `claude/nifty-knuth-l0fz2b` when its [gates](#gates-of-every-branch) hold and the findings of the review are fixed. The merge is one commit that can be taken back alone. `converterVersion` is raised in it if any text changes. Then the branch is deleted.
4. **If a gate fails and a repair does not help, the branch is not merged and the library stays.** The work goes on with the next branch. If at the end only libraries in pure JavaScript are left, each is packed into one file in the plugin, so that nobody needs npm for them (tried: yaml
   116 kB, jszip 127 kB, mammoth 354 kB, pdf.js 1.8 MB).
5. What goes to `main`, every release and every agent run is the owner's word. A release should hold several branches, because each one makes users rebuild their index and run `doktimoi install` once. Good places are after 1, after 8 and after 17.

### As little code as possible

The rules of Ponytail, as they apply here. They hold whether or not the skill is installed; in Claude Code it comes with `/plugin marketplace add DietrichGebert/ponytail` and `/plugin install ponytail@ponytail`.

- Before a branch begins: list what the skill uses of the library. Only that is written.
- In this order: leave it out; code that the skill already has; what Node has (`zlib`, `TextDecoder`, `crypto`); the trial reader, cut down to what the gates need; new code.
- No options, no layers, nothing for later. A known limit is a comment: `// shortcut: <limit>, <when to upgrade>`.
- One test file for each reader, with small documents and with what was wrong in the comparisons.
- Never left out: limits for files from outside, errors that protect data, and anything a gate asks for.
- **Review before the merge:** an agent that did not write the code runs `/ponytail-review` on the branch. What it calls "must fix" and "should fix" is fixed, or the merge says why not. The merge names the lines added and removed.

## Goals

| Goal | Today (0.22.1) | At the end | Checked by |
| --- | --- | --- | --- |
| npm packages | 91, of which 15 are named in `package.json` | 0 | `package.json` names none |
| Other programs | LibreOffice for `.doc`, `.ppt`, `.rtf` and pictures of `.xls` and `.xlsb`; Git | Git | the tests pass without LibreOffice |
| On disk | 165 to 201 MB of packages, 3.5 MB plugin, 22.7 MB models | 2.6 MB plugin, 11.4 MB models | a test: the plugin folder stays under 3.0 MB |
| Setup | `doktimoi install`, with npm and a network | none; the models are fetched at the first picture, as today | the tests run without `npm ci` |
| Systems | native libraries for each system and processor | the same files on all | the tests on Linux, macOS and Windows |
| Accuracy | the left column of the next table | the right column, and nothing lost | the [gates](#gates-of-every-branch) and the [40 questions](#the-40-questions) |

## What becomes more accurate

Counted on the test documents.

| Format | Today | Afterwards | Branch |
| --- | --- | --- | ---: |
| PDF, tagged tables | of 1,002 rows with two or more filled cells only 519 stand on one line | every row whole, as a row of a Markdown table | 1 |
| Excel, dates | 5,692 cells read like `1/31/24`, whatever the workbook's language | `2024-01-31` | 1 |
| Excel, comments on cells | not read (the test documents have none) | in the row of their cell | 1 |
| CSV with rows of uneven length | the whole file is refused at the first such row | read, with a warning | 1 |
| Office files with a small fault in one part | refused whole: 2 Word files of the tests, and 4 more were left out of the tests for that reason | the 2 are read | 3 |
| Word, list and heading numbers | 1,389 of 1,609 numbered lines have the right number, 24 of 113 files lose some. "Section 4.2" does not lead to the right chapter | all 1,609 | 4 |
| Word, headers and footers | not read; in 11 files the headers and in 5 the footers hold text found nowhere else | read once per document | 4 |
| Word, comments | at the end of the document, far from their place | right after their paragraph | 4 |
| Charts in Word, Excel and PowerPoint | not read; 5 files have some | titles, labels and values as rows | 6 |
| Drawings in EMF and WMF | not read; 11 files have some | their words are read exactly: two tables and three diagrams with 373 words in two Finnish documents | 6 |
| `.doc`, `.ppt`, `.rtf` | nothing without LibreOffice | read on every computer: 145 of 145, 115 of 117 and 145 of 145 files that LibreOffice reads | 7 |
| PDF, divided words | "ELYkeskuksen", "EteläSavossa": 154 places in 6 files | "ELY-keskuksen", "Etelä-Savossa" | 8 |
| PDF, letters drawn as shapes, such as logos | read only if the page also has a picture; 15 of 327 pages lose them | read | 16 |

Better conversion helps a search only if the question touches such a place. So the gain is measured with new questions, not claimed from this table.

## The branches one by one

The [gates](#gates-of-every-branch) hold for each. Only what is special is named here.

### 0. Groundwork

Nothing changes for the user.

- **Comparison:** `benchmarks/own-readers/compare-versions.mjs` runs `convert()` of two checkouts over all test documents, four at a time: the development branch as it was before the branch, and the branch. It lists lost and added words and numbers, changed references, headings and
  records, and the time. Accepted differences stand in `expected-differences.json`, each with its reason.
- **Questions:** write the [40 questions](#the-40-questions) and measure 0.22.1 with them.

### 1. Gains with today's libraries

- **PDF tables:** pdf.js gives the tags (`getStructTree`) and the text that belongs to them (`includeMarkedContent`). In the trial it gave 1,005 of 1,007 rows exactly as our reader does. A tagged table becomes a Markdown table at its place on the page; everything else goes through
  `pageLines` as now. A table stays lines if it has only one row or one column, or a cell of more than 500 characters: in 5 of the 142 tables the program that made the PDF put nearly the whole table into one cell.
- **Excel:** `dateNF: 'yyyy-mm-dd'` changes only the dates whose form depends on the computer's language. A comment follows the value of its cell: `comment="Name: …"`.
- **CSV:** `relax_column_count`. A row is read by position, a value beyond the header has no label, and the warning names the first such line.

*Gate:* every row of the tables that become tables is whole. Each of the three has a small test.

### 2. Token counter

Counts and cuts must be those of tiktoken, because budgets and recorded runs rest on them. So the full vocabulary o200k_base stays, as a ready table of 0.79 MB, the largest file of the plugin. It loads in 0.03 s instead of 0.12 to 0.17, in every call that no server answers.
`benchmarks/offline-metric.mjs` uses it too.

*Gate:* the same counts as tiktoken for all texts of the test documents and for 10,000 random strings with signs of many alphabets.

### 3. ZIP and XML

For all who use them: `archive.mjs`, `office.mjs`, `opendocument.mjs`, `epub.mjs`, `drawio.mjs`, `svg.mjs`, `xmldoc.mjs`. The tree offers the functions that these modules call now, so they change little. Document types stay refused, and a part stays at most 64 MB. mammoth still
needs its jszip, so that package leaves only with branch 4.

*Gate:* the same tree for all 3,052 XML parts of the test documents, apart from the 42 that are refused today.

### 4. Word

`.docx`, `.docm`, `.dotx`, `.dotm`. The reader writes the Markdown that `chunkMarkdown` cuts, with pipe tables, `row: header="…" cell="…"`, code, bold, notes and marks for pictures as they look now. A line that only looks like a heading or a list is escaped. The trial lacks
pictures, code (`code.mjs` has the rules) and comments at their place.

*Gate:* all 1,609 numbers right, compared with LibreOffice's text.

### 5. Excel

`.xlsx`, `.xlsm`, `.xltx`, `.xltm`, `.xlsb`, `.xls`. The reader returns what the code after SheetJS reads now, so that code stays. `.ods` moves to `opendocument.mjs`, which already reads `.odt` and `.odp`. The trial lacks comments and the test file `Simple.xlsb`. An error reads
`#N/A`, as the cell shows it, without its internal number.

*Gate:* all values, formulas and formats of the 500 test workbooks equal today's, except where `expected-differences.json` says why; the `.xlsx` workbooks, saved as `.ods` by LibreOffice, give the same values and formulas. The plugin folder is under 3.0 MB, tested from here on.

### 6. Charts and drawings

For Word, Excel and PowerPoint. Charts are XML with the values stored beside them. EMF and WMF drawings hold their words as text, which is more exact than recognition. Their lines and shapes are not drawn, and the warning says so. Word draws some pairs of letters as shapes, such as
"tt" in Calibri, and these stay missing: "mu a" for "mutta".

*Gate:* the words that LibreOffice finds in the drawings of the tests and of Apache POI, apart from its own misreadings.

### 7. Old Office files

- **To add to the trial:** the code page of Word 95, ends of table rows and list numbers in `.doc`, footers in `.ppt`, and one reader for the pictures that these formats store alike.
- **LibreOffice is not used any more,** not even if it is there. Two ways to read one file would give two different results on two computers. `legacyOffice`, `findSoffice`, `officeCandidates`, `legacyHasDrawings`, `MISSING_CONVERTER` and `DOKTIMOI_SOFFICE` go, and its installation in
  `.github/workflows/test.yml`. That also ends the hanging `apt-get` listed in [`todo.md`](todo.md).
- **Not read:** presentations of PowerPoint 95 and older, and Word 95 files saved with "fast save". They get a clear error with the advice to save them anew.

*Gate:* of the words that LibreOffice finds, at least 99% are there in each format, and every missing one is explained. In the trials it was 99.4% (`.doc`), 98.4% (`.ppt`, where mostly footers are missing) and 99.8% (`.rtf`). At least 95% of the numbered lines are as LibreOffice
shows them. As many pictures go to recognition as through LibreOffice.
*If it fails:* a format below its gate is used only on computers without LibreOffice until the gate holds. This is the only exception to rules 2 and 4, because here the alternative is often nothing at all.

### 8. PDF text

The reader gives its pieces to `pageLines` in `pdftext.mjs`, which stays, and its tags to the table code of branch 1. pdf.js is loaded only for pages that have to be drawn. To check: the running header of `nist-1500-101`, page 22, which the reader delivers and the line code drops.
What the test documents do not have gets small test files, made once with other tools: Type 1 and Type 3 fonts, files encrypted without a password, vertical writing, damaged cross-reference tables, and layers that are switched off, whose text is kept as today.

*Gate:* no unexplained word lost on the 1,305 test pages (21 in the trial, all explained).

### 9 to 14. Text formats, ignore rules, lock

No gain in accuracy is expected here, only fewer packages and faster indexing (1,206 Markdown files in 0.2 s instead of 7.2). So these branches have the strictest gate: **all recorded searches in folders of Markdown, HTML and CSV stay the same to the byte**, apart from explained passages.

- **CSV:** the rows of branch 1, from our own code.
- **HTML:** our tree replaces Turndown, and the rules of `html.mjs` stay. It serves `.html`, e-mail, EPUB and the labels of draw.io.
- **Markdown:** each of the 8 blocks of 129,750 that differ in the trial is explained.
- **YAML and JSON:** the same values at the same lines for all real files, and never a wrong value. A file that the reader does not understand is indexed as plain lines with a warning; today it is refused whole. The trial follows more of the standard than that needs, so it gets shorter.
- **Ignore rules:** as Git decides, tested on 11,088 random rules.
- **Lock:** understands the locks of earlier versions and the other way round, because Claude Code and Codex can hold different versions of the plugin. *Gate:* never two owners with eight processes, one of them killed, on all systems.

### 15. Pictures

PNG, JPEG, GIF, BMP and WebP from files and Office documents; JPEG 2000, JBIG2 and fax from PDFs. JPEG, JPEG 2000 and WebP are C code compiled to WebAssembly: our own for the first two, libwebp's decoder for the third. JBIG2 is the longest reader and serves 2 of 135 test PDFs, but it is
what many office scanners write, and without it such a page is lost whole.

*Gate:* the pixels of today within the differences of the trial, and recognition finds as many words.
*If a decoder fails,* the established one in C (libjpeg-turbo, OpenJPEG) is compiled by the same script.

### 16. PDF pages

- **The stored picture of a page stays what it is:** the whole page in colour, at 180 dpi, in `.doktimoi/visuals/`, for pages on which something is recognized. Nothing changes for an agent that opens it.
- **Only places that need it are recognized:** pictures, joined where they touch, and rows of at least five shapes side by side that look like letters. They are cut from the drawn page, so text and lines over a picture are in them. Places under 20 × 8 points are skipped. A page
  without text of its own is read whole, as today, and so is every page with `DOKTIMOI_OCR=always`. The lines of all places of a page come into one passage, in reading order and with their positions, as `page:3:ocr-lines` has them now. On 40 random pages this read a third of
  the pixels and lost nothing: every word that only today's way found was a misreading or stands in the page's own text.
- **Letters have to be drawn,** although only pictures are read. On 2 of the 40 pages the text inside the PDF comes from an earlier recognition with mistakes ("OHS" for "DHS"), and only the drawn letters correct it. PDFs that name Arial or Times without holding them get 931 letters
  from Liberation Sans 2.1.5 in 31 kB, moved to the known width.
- **Fonts without Unicode:** their places are recognized like pictures.
- A picture that cannot be decoded gets a warning with its page; pdf.js leaves it out without a word.

*Gate:* each of the 290 compared pages less than 0.5% different from today's, or explained. Recognition finds as many words on our drawings as on today's, within 0.2% (5,206 and 5,209 in the trial), and no page set of [`benchmarks/ocr/`](../benchmarks/ocr/2026-12-24/README.md) more than
0.2 points below 0.22.1.

### 17. Recognition

- **The engine** runs the two models that are used now and says so if a model needs an operator it lacks. It works in a process of its own, as today, with half of the processors, at most eight threads instead of four. To add to the trial: the pooling operator as a kernel, threads
  that prepare only their own rows, and the finder in two overlapping halves when memory is short.
- **Models are kept as 16-bit numbers,** which halves them. They come from the same pinned place, are checked against the same SHA-256 and then converted.
- **Then npm goes:** empty the dependencies, delete `package-lock.json`, and take package handling out of `doktimoi.mjs`, `ocr-reader.mjs`, `extraction.mjs` and the hooks. `dependencies.mjs` stays for `doktimoi install semantic`; plain `doktimoi install` answers that nothing needs to be
  installed. CI no longer runs `npm ci` for the skill, and Dependabot watches `semantic/` instead.
- **Guides:** README, `references/index.md`, `plugin/commands/build.md` and `AGENTS.md` describe a skill that needs no installation. One line says which folder of earlier packages can be deleted by hand, and that a host with an older version then needs `doktimoi install` again.

| Gate | Limit |
| --- | --- |
| Text on the page sets of `benchmarks/ocr/` | no set more than 0.2 points below 0.22.1, and every known fact found |
| A whole scanned page | not slower than the trial engine on the same computer |
| The 40 mixed pages of the trial, drawing and reading | not slower than 0.22.1. Calculated from the trial: 137 s against 178 s |
| Memory while reading an ordinary scan | at most 1 GB, the limit that today's recognition was accepted with, or no more than 0.22.1 on the same computer |

*If it fails:* onnxruntime-node stays as the only package, 49.5 MB, and everything else of the plan stands.

**The release with branches 15 to 17 reads every stored picture once more,** in the background: a picture is named by the hash of its PNG file, which our own writer makes differently.

## Gates of every branch

Each branch is compared with the development branch as it was before it, and each release with 0.22.1, on the same machine.

| Gate | Limit |
| --- | --- |
| Words and numbers | Every one in today's text is in the new text. A lost one is accepted only if the document itself, opened in LibreOffice or a PDF viewer, does not have it, or has it in another form that the new text shows. Each is listed in `expected-differences.json` |
| References | A passage whose text did not change keeps its reference |
| Form | Pipe tables, `row: header="…" cell="…"`, `A1="…"` and `page:3:extracted-lines:4-9` look as today, and passages are cut by the same rules |
| Search | `validate-retrieval.mjs` 20 of 20. All recorded calls replayed (`replay.mjs first` and `later`): the same to the byte in folders without a changed format, and elsewhere no folder with fewer needed places |
| Questions | None of the 40 that was answered is lost, and the branch's own group rises |
| Time and memory | Converting with recognition, searching and the hook take at most 5% longer, and peak memory is no higher on the largest test file of each format. Branch 17 has its own limits |
| Systems | All tests pass on Linux, Windows and macOS with the Node versions of today's CI |
| Damaged files | See [safety](#safety) |
| Review | See [as little code as possible](#as-little-code-as-possible) |

**Agent runs.** Where all recorded calls give the same bytes, the earlier measurements stand. Where they do not, five runs for each changed task before a release, with the owner's word: `pdf-office`, `ely-pdf`, `word-fi` and `business-office`, as their formats change. The rules of
`AGENTS.md` decide.

## The 40 questions

They show whether better conversion reaches the answer. They are written in the groundwork, before any code is changed, and not changed afterwards.

- **Documents:** new ones, not in today's test folders, from the same public sources as [`benchmarks/corpora/`](../benchmarks/README.md), and for old formats from the test files of Apache POI. `fetch-docs.mjs` fetches them by address and hash, so the repository does not hold them.
- **Who writes:** one agent that sees the documents but neither this plan nor the readers. A second one checks every answer against the file as LibreOffice or a PDF viewer shows it.
- **What counts:** the first answer of `batch` at its usual budget shows, in one passage, the value **together with** what it belongs to, such as a number with the headers of its row and column. No agent is needed, so repeating it costs nothing.

| Group | Questions | Branch |
| --- | ---: | ---: |
| PDF: tagged tables | 8 | 1 |
| Excel: dates and comments | 3 | 1 |
| CSV with uneven rows | 4 | 1 |
| Word: list and heading numbers | 6 | 4 |
| Word: comments; headers and footers | 4 + 4 | 4 |
| Charts and drawings in Word, Excel and PowerPoint | 4 | 6 |
| `.doc`, `.ppt`, `.rtf` | 4 | 7 |
| PDF: divided Finnish words | 3 | 8 |

## How new text looks

| What | Form |
| --- | --- |
| Tagged table of a PDF | a pipe table. Cells marked as headers are used as headers, and none is guessed |
| Word list and heading numbers | in front of the line, as Word shows them: `4.2 Payment terms`, `b) …` |
| Comment in Word | its own paragraph after the place it belongs to: `[comment, Name: …]` |
| Headers and footers | one passage per document, headed "Header and footer", each text once, without page numbers |
| Chart | its title as a line, then a pipe table: categories in the first column, one column a series, values as stored in the file |
| Drawing in EMF or WMF | its words at `image:3:extracted-lines`, each box of a diagram by itself; bitmaps inside it are recognized |

**PDF text never depends on tags.** In the tagged files of the tests, tags reach all text on only 157 of 656 pages. Every piece of text therefore comes out exactly once: in a row of its tagged table, or in an ordinary line.

## What was measured

| Time on the machine of the trials (Linux x64) | Today | Own |
| --- | ---: | ---: |
| 1,206 Markdown files | 7.2 s | 0.2 s |
| 113 Word files | 5.7 s | 3.1 s |
| 90 `.xlsx` and 410 `.xls` and `.xlsb` workbooks | 11.1 s | 5.5 s |
| Text of 135 PDFs | 42.2 s | 8.4 s |
| Drawing and reading 40 pages with pictures, still with today's recognition | 178 s | 51 s |
| 14 whole scanned pages | 27 s | 92 s |

**The same on every system.** GitHub's computers ran the trial readers on Linux, Windows and macOS, each with two kinds of processors. All 400 results were the same as on Linux x64, whole drawn pages pixel by pixel, and both recognition engines read 218 lines alike. The
[table](../benchmarks/own-readers/README.md#the-same-on-every-system) has the times. The check earned its place at once: on Windows the first trial lock gave up under load, because Windows refuses a name for a moment while its folder is being removed.

**Size at the end, 2.6 MB:** 1.0 MB of today's code and guides, 0.4 MB of readers, 0.8 MB for the vocabulary, 0.2 MB of WebAssembly and 0.2 MB of tables and letters.

## Built for three systems

- **JavaScript, and a little C compiled to WebAssembly** where JavaScript alone is too slow. One file runs on every system and processor, and there is no native library that macOS or Windows could block or want signed. That is why it is not a program in Rust or C++. A reader is loaded
  only when a file of its format is converted, as the libraries are now.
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
- **Downloads:** only the two models, as today, pinned and checked.

## Tests and CI

- **The tests end up without packages too.** Today 16 test files build or check their documents with the libraries that go: JSZip (9 files), SheetJS (7), the canvas (3), proper-lockfile (4) and yaml (2). In the branch that removes a library, what the library makes is made once more with
  it and kept in `tests/fixtures/readers/`, so our readers are never tested only with files of our own making. A ZIP writer of some 30 lines replaces JSZip where a test needs a changing archive.
- `benchmarks/golden-parity.mjs` uses the skill's own ZIP reader.
- To be rewritten: what names a package, its installation or LibreOffice in the tests `commands`, `extraction`, `install-scripts`, `listing-safety`, `more-formats`, `new-formats`, `ocr`, `packages` and `retrieval`. None is removed without one that checks the same promise.
- Large outside collections (Apache POI, YAML test suite, CommonMark, SerenityOS) are fetched only for a comparison, at a fixed commit.
- After branch 17 the trial readers, their workflow and this plan are deleted. `compare-versions.mjs` and the scripts that fetch the collections stay.

## Licences

No code is copied from the libraries; the readers follow the published specifications. Data and compiled code keep their licences in `NOTICE.md` beside them.

| Part | From | Licence |
| --- | --- | --- |
| Vocabulary o200k_base | tiktoken | MIT |
| WebP decoder | libwebp 1.5.0 | BSD 3-Clause |
| Letters, as `letters.bin`, because a changed version must take another name | Liberation Sans 2.1.5 | SIL Open Font License 1.1 |
| Glyph names | Adobe Glyph List | BSD 3-Clause |
| Widths of the standard fonts | Adobe's published metrics | free use with notice |
| Encodings and standard names of PDF fonts | pdf.js | Apache 2.0 |
| Names of Excel functions | SheetJS | Apache 2.0 |
| Named characters | HTML Standard | facts from the standard |

## Risks

- **Our own code has its own bugs.** The libraries have met millions of files, ours about 5,000. Hence the gates, the damaged copies and the review, and a rule: every file that a user reports becomes a test.
- **Scans.** On the machine of the trials a folder of 100 scanned pages needs about 11 minutes instead of 3 at its first index. Searching works meanwhile, as today.
- **New models.** A later PaddleOCR may need operators that the engine lacks. Then the engine grows, or the model stays.
- **Size of the work.** Branches 15 to 17 bring megabytes, hardly accuracy. Everything before them is worth it without them.

## Not part of this plan

Tried or counted, and left out because it would bring little:

- Descriptions of pictures in PDFs: of 341 in the test documents most are file names, logos or empty. Headings from PDF tags: the line code marks most of them today, and many others are no headings.
- SmartArt, notes and filled form fields of PDFs, bookmarks: none or hardly any in the test documents. They are not read, as today.
- TIFF and SVG inside Office files: not read, as today. AVIF there is read today, because the canvas happens to decode it, and will get a warning. None of the 372 pictures in the 314 Office documents of the tests is one of these.

Separate matters: search by meaning ([its own plan](hybrid-plan.md)), which is optional and keeps its own npm package; Git; the search algorithm; tables in PDFs without tags; new file formats.

## Start here

Read [`benchmarks/own-readers/README.md`](../benchmarks/own-readers/README.md), then build the groundwork and branch 1. The trial code is a starting point, not finished code: it gives no warnings, has few limits and no tests of its own.
