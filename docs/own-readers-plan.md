# Plan: readers of our own, no npm packages

Asked for by the owner on 1 January 2027: take the libraries out and replace them with code that is made for this skill and serves it better. It has to work on Linux, macOS and Windows, take fewer megabytes, and make the results more accurate.
**Nothing here is built yet. Building needs the owner's word.**

The plan has no open questions. What nobody could know was tried first: working trial code for every library, with its figures, is in [`benchmarks/own-readers/`](../benchmarks/own-readers/README.md). Where a decision rests on something
that is not built yet, the text names the check and what happens if it fails.

## In short

- **Every library can go.** The trial readers read the test documents as well as today's libraries, and in many places better. They give the same results on Linux, Windows and macOS.
- **Size on a user's computer: 168 MB on Linux, 192 MB on Windows and 205 MB on a Mac → 2.5 MB everywhere**, and the recognition models 23 → 11 MB. No npm and no setup step: the skill works as soon as the plugin is installed.
- **More accurate:** whole table rows in PDFs, Finnish words divided at a line end, numbering, headers and comments in Word, charts and drawings, uneven CSV files, and old Word, PowerPoint and RTF files without LibreOffice.
- **One thing gets slower:** reading a whole scanned page. In the trials it took 2.6 to 2.7 times as long on Windows x64, 1.8 to 2 times on a Mac with an Apple processor and 4.2 to 5 times on Linux x64 servers. It happens once, in the background. PDFs with pictures among their text
  get faster, because only the pictures are read.
- **The price is code:** some 12,000 to 16,000 short lines, about 0.5 MB, beside the 0.8 MB we maintain today.
- Six steps. Each ends in a working version and can be the last one.

## Goals

| Goal | Today (0.22.1) | At the end | Checked by |
| --- | --- | --- | --- |
| npm packages | 91, of which 15 are named in `package.json` | 0 | `package.json` names none |
| Other programs | LibreOffice for `.doc`, `.ppt`, `.rtf` and pictures of `.xls` and `.xlsb`; Git | Git | the tests pass without LibreOffice |
| On disk | 165 to 201 MB of packages, 3.5 MB plugin, 22.7 MB models | 2.5 MB plugin, 11.4 MB models | `tests/plugin-size.test.mjs` |
| Setup | `doktimoi install`, with npm and a network | none; the models are fetched at the first picture, as today | the tests run without `npm ci` |
| Systems | native libraries for each system and processor | the same files on all | the tests on Linux, macOS and Windows |
| Accuracy | the left column of the next table | the right column, and nothing lost | the [gates](#gates-of-every-step) and the [40 questions](#the-40-questions) |

## What becomes more accurate

Counted on the test documents. "Step" is the step that brings it.

| Format | Today | With our own reader | Step |
| --- | --- | --- | ---: |
| Word, list and heading numbers | 1,389 of 1,609 numbered lines have the right number, 24 of 113 files lose some. "Section 4.2" does not lead to the right chapter | all 1,609 | 1 |
| Word, headers and footers | not read; in 11 files the headers and in 5 the footers hold text found nowhere else | read once per document | 1 |
| Word, Excel, PowerPoint: charts and SmartArt | not read | titles, labels and values as rows | 1 |
| Word, Excel, PowerPoint: drawings in EMF and WMF | not read; they are 23 of the 372 pictures in the test documents | their text is read exactly: two tables and three diagrams with 373 words in two Finnish documents | 1 |
| Word, comments | at the end of the document, far from their place | right after their paragraph | 1 |
| Excel, dates | 5,774 cells read like `1/31/24`, whatever the workbook's language | `2024-01-31` | 1 |
| Excel, comments on cells | not read | in the row of their cell | 1 |
| Office files with a small fault in one part | refused whole: 2 Word files of the tests, and 4 more were left out of the tests for that reason | the 2 are read | 1 |
| `.doc`, `.ppt`, `.rtf` | nothing without LibreOffice | read on every computer: 145 of 145, 115 of 117 and 145 of 145 files that LibreOffice reads | 2 |
| CSV with rows of uneven length | the whole file is refused at the first such row | read, with a warning | 3 |
| PDF, tagged tables | of 1,002 rows with two or more filled cells only 519 stand on one line | every row whole, with its header cells | 4 |
| PDF, divided words | "ELYkeskuksen", "EteläSavossa" | "ELY-keskuksen", "Etelä-Savossa" | 4 |
| PDF, letters drawn as shapes, such as logos | read only if the page also has a picture; 15 of 327 pages lose them | read | 4 |
| PDF, headings, bookmarks, descriptions of pictures | not used | about 1,107 headings, bookmarks of 20 files, 341 descriptions | 4 |
| PDF, notes and filled form fields | not read (the test documents have none) | read | 4 |

Better conversion helps a search only if the question touches such a place. So the gain is measured with new questions, not claimed from this table.

## What is known

| Packages | MB | Packages | Leave in step |
| --- | ---: | ---: | ---: |
| Office: jszip, @xmldom/xmldom, mammoth, xlsx | 13.5 | 25 | 1 |
| Text formats and token counter: mdast-util-from-markdown, turndown, turndown-plugin-gfm, yaml, csv-parse, ignore, proper-lockfile, tiktoken | 28.1 | 46 | 3 |
| PDF: pdfjs-dist, @napi-rs/canvas | 73.7 | 3 | 4 |
| Recognition: onnxruntime-node | 49.4 | 17 | 5 |
| **Together** (Linux x64, after `doktimoi install` has removed the files of other systems) | **164.8** | **91** | |

On Windows x64 the packages take 188 MB and on a Mac with an Apple processor 201 MB, because the native files are larger there.

| After step | npm packages, MB | Plugin, MB | Limit of the size test, MB |
| --- | ---: | ---: | ---: |
| today | 164.8 | 3.5 | |
| 1 and 2 | 151.3 | 1.2 | 1.5 |
| 3 | 123.2 | 2.1 | 2.4 |
| 4 | 49.5 | 2.5 | 3.0 |
| 5 | **0** | **2.5** | 3.0 |

Of the 2.5 MB, 0.79 are the vocabulary of the token counter, 0.03 letters for PDFs that lack their fonts, 0.03 tables for PDF fonts and about 0.12 WebAssembly. The rest is source text, old and new.

| Time on the machine of the trials (Linux x64) | Today | Own |
| --- | ---: | ---: |
| 1,206 Markdown files | 7.2 s | 0.2 s |
| 113 Word files | 5.7 s | 3.1 s |
| 90 `.xlsx` and 410 `.xls` and `.xlsb` workbooks | 11.1 s | 5.5 s |
| Text of 135 PDFs | 42.2 s | 8.4 s |
| Drawing and reading 40 pages with pictures (step 4, still today's recognition) | 178 s | 51 s |
| 14 whole scanned pages (step 5) | 27 s | 92 s |
| Loading the token counter, in every call that no server answers | 0.12–0.17 s | about 0.03 s |

### The same on every system

[`check-systems.mjs`](../benchmarks/own-readers/check-systems.mjs) ran the trial readers on GitHub's computers on 2 January 2027 and compared 400 results with those made on Linux x64: text, tables, token counts and whole drawn pages. All are the same, the pages pixel by pixel. Then eight
processes shared the lock 480 times, and both recognition engines read 8 pages with 218 lines, with the same text everywhere. Node was 24.24 there; on Linux x64, Node 22.16 and 26.0 gave the same.

| System | The 400 results | Lock | Reading 8 pages with two threads, today → own | Times as long |
| --- | --- | --- | ---: | ---: |
| Linux x64, server processors | same | holds | 7–10 → 31–45 s | 4.2–5.0 |
| Linux ARM | same | holds | 19 → 24–36 s | 1.3–1.9 |
| Windows x64 | same | holds | 15–18 → 38–48 s | 2.6–2.7 |
| Windows ARM | same | holds | 20–21 → 24–37 s | 1.2–1.7 |
| macOS, Apple processor | same | holds | 16–17 → 28–34 s | 1.8–2.0 |
| macOS, Intel | same | holds | 76–100 → 53–76 s | **0.7–0.8** |

The ratio depends mostly on today's library: it is fastest on Linux servers, whose processors have wide instructions that WebAssembly cannot use. It has no native version for Intel Macs, so there our engine is the faster one.

The check earned its place at once: on Windows the first version of the trial lock gave up under load, because Windows refuses a name for a moment while its folder is being removed. The table shows the corrected one.

## The finished state

```text
plugin/skills/doktimoi/scripts/
  blocks.mjs                     cuts the blocks of any format into passages
  readers/
    zip, xml, ole                containers of Office files
    docx, doc, rtf               Word
    xlsx, xls, formula, numbers  Excel; xls also reads .xlsb
    ppt, charts, art, metafile   old PowerPoint; charts, pictures and drawings of all Office formats
    markdown, html, yaml, csv    text formats
    ignore, lock, tokens         ignore rules, file lock, token counter
    pdf/                         objects, fonts, text, tags, page, colour, shapes, outlines, letters
    pictures/                    png, jpeg, jpeg2000, webp, gif, bmp, tiff, jbig2, fax, pixels
    recognition/                 onnx, engine
    *.bin, *.wasm                tokens, letters, tables; jpeg, jpeg2000, webp, kernels
  office.mjs, opendocument.mjs, html.mjs, structured.mjs, ...   stay, on the new readers
plugin/skills/doktimoi/NOTICE.md  origin and licences of the tables and letters
native/                           C sources of the .wasm files and build.mjs
data/readers/                     scripts that make the .bin files, as data/kotus/ does for its table
```

**Goes away:** `vendor/`, `package-lock.json`, the dependencies in `package.json`, the LibreOffice route in `extraction.mjs` with `DOKTIMOI_SOFFICE`, `DOKTIMOI_OCR_RUNTIME`, and everything that installs or looks for packages except for search by meaning.

**Stays:** Node's own SQLite, `zlib`, `crypto` and worker threads. Git for listing files. The recognition models of PaddleOCR. Search by meaning, which is optional and keeps its own npm package.

## Decisions

### How it is built

1. **JavaScript, and a little C compiled to WebAssembly** where JavaScript alone is too slow: JPEG, JPEG 2000, WebP and recognition. One file runs on every system and processor, and there is no native library that macOS or Windows could block or want signed. That is why it is not
   a program in Rust or C++: that needs a build for each system and processor, signed on two of them. A reader is loaded only when a file of its format is converted, as the libraries are now.
2. **The `.wasm` files are in the repository, and CI builds them again** with clang 18 and compares byte for byte. Nobody else needs a compiler. The trial's three files pass this.
3. **No switch between old and new.** A replaced library is deleted in the same release, so there are never two behaviours to support. If a format fails its gates, **its library stays and the rest of the step goes on**. This is the fallback wherever no other is named.
4. **A picture decoder that fails its gate** is replaced by the established open-source decoder in C (libjpeg-turbo, OpenJPEG, libwebp), compiled by our own build script. Still no npm package.
5. **No code is copied from the libraries.** The readers follow the published specifications. Tables that are data, such as letter widths, keep their licences in `NOTICE.md`.
6. **Supported Node versions stay:** 22.16 or later, 24, 26 or later.

### How text comes out

7. **Blocks instead of a detour.** Today a Word file becomes HTML, then a page tree, then Markdown, and is then parsed again. A reader will instead write the extracted text once and say where each block begins and ends:
   `{ text, blocks, segments, warnings, skippedImages, unextracted }`, each block as `{ type, depth, part, children, position: { start: { line, offset }, end: { line, offset } } }`. `type` is `heading`, `paragraph`, `list`, `listItem`, `table`, `code`, `html` or `frontMatter`, the
   names that `chunkMarkdown` uses now. A paragraph that starts with "1." or "#" can then never be mistaken for a list or a heading.
8. **The form of the text does not change:** pipe tables, `row: header="…" cell="…"`, `A1="…"` and references such as `page:3:extracted-lines:4-9`. The rules for cutting passages do not change either. Agents see what they know, and only what was missing or wrong is different.
9. **New text has one fixed form each:**

   | What | Form |
   | --- | --- |
   | Word list and heading numbers | in front of the line, as Word shows them: `4.2 Payment terms`, `b) …` |
   | Comment in Word, note in a PDF | its own paragraph after the place it belongs to: `[comment, Name: …]` |
   | Headers and footers | one passage per document, headed "Header and footer", each text once, without page numbers |
   | Hidden text | kept, as `[hidden: …]`; today it stands unmarked. Deleted tracked text stays out, as today |
   | Chart | its title as a line, then a pipe table: categories in the first column, one column a series, values as stored in the file |
   | SmartArt | its texts as a list |
   | Drawing in EMF or WMF | its text at `image:3:extracted-lines`, each box of a diagram by itself; bitmaps inside it are recognized. Its lines and shapes are not drawn, and the warning says so |
   | Excel date in a format that depends on the computer's language | `2024-01-31`, with the time if it has one |
   | Excel comment | `comment="Name: …"` after the value of its cell |
   | Excel error | `#N/A` and so on, as the cell shows it, without its internal number |
   | Description of a PDF picture | `[picture: …]` at its place |
   | Filled form field of a PDF | `[field Name: value]` at its place |

10. **PDF text never depends on tags.** In the tagged files of the tests, tags reach all text on only 157 of 656 pages. Every piece of text therefore comes out exactly once: in a row of its tagged table, or in an ordinary line. Tags only add structure. Cells marked as headers are used
    as headers, and none is guessed.
11. **Tables of PDFs without tags stay lines**, as today. Finding them by their geometry is another project.
12. **Damaged files are read as far as possible**, with a warning that says what is missing, instead of being refused whole. A picture in a PDF that cannot be decoded gets a warning with its page; pdf.js leaves it out without a word.

### Pictures and recognition

13. **The stored picture of a page stays what it is:** the whole page in colour, at 180 dpi, in `.doktimoi/visuals/`, for pages on which something is recognized. Nothing changes for an agent that opens it.
14. **Only places that need it are recognized:** pictures, joined where they touch, and rows of at least five shapes side by side that look like letters. They are cut from the drawn page, so text and lines over a picture are in them. Places under 20 × 8 points are skipped. A page
    without text of its own is read whole, as today, and so is every page with `DOKTIMOI_OCR=always`. The lines of all places of a page come into one passage, in reading order and with their positions, as `page:3:ocr-lines` has them now. On 40 random
    pages this read a third of the pixels and lost nothing: every word that only today's way found was a misreading or stands in the page's own text.
15. **Letters for missing fonts.** Many PDFs name Arial or Times without holding them. Their text is not affected, but a page picture needs letters: 931 from Liberation Sans 2.1.5 in 31 kB, moved together or apart to the known width. Its licence asks a changed version to take
    another name, so the file is called `letters.bin`.
16. **Our own engine runs the two models that are used now.** It knows the operators of these models and no others, and says so if a model needs more. It works in a process of its own, as today, so a fault costs one picture and the memory is given back at the end.
17. **Models are kept as 16-bit numbers,** which halves them. They come from the same pinned place, are checked against the same SHA-256 and then converted. If a page set reads worse than with full numbers, the full ones stay (22.7 MB).
18. **Threads:** half of the processors, at most eight instead of four.
19. **Pictures are read once more in step 4, and not in step 5.** A stored picture is named by the hash of its PNG file, which our own writer makes differently, and its text is stored under that name. In step 5 the names stay, so only new or changed pictures go to the new engine.
20. **Picture formats.** All that are read today stay, with one exception: AVIF inside Office files, which today's canvas happens to decode. None of the 372 pictures in the 314 Office documents of the tests is one. It gets a warning, and if a user needs it, the decoder dav1d is
    added as in decision 4. TIFF inside Office files, refused today, becomes readable, and an SVG there is read as text by `svg.mjs`. HEIC is not read, as today.

### Around it

21. **LibreOffice is not used any more,** not even if it is there. Two ways to read one file would give two different results on two computers.
22. **Old package folders are removed only when the user says so.** A new command, `doktimoi clean`, lists the folders of earlier versions and the recognition files of Tesseract with their sizes, and deletes them with `--yes`. It is never automatic, because Claude Code and Codex can
    hold different versions that share the folder, and the hook never approves it. It says that a host with an older version then needs `doktimoi install` again.
23. **`doktimoi install semantic` stays** for search by meaning. After step 5 plain `doktimoi install` answers that nothing needs to be installed. Steps 1, 3 and 4 change the lockfile, so after these updates users run it once, as they have done until now. From step 5 on nobody has to.
24. **One index rebuild for each release** that changes a format (`converterVersion`).
25. **Each step is a minor version of its own,** from 0.23.0 on, built in the development branch. What goes to `main`, and when, is the owner's word each time, and so are agent runs. Changes to the search itself are kept out of these releases, so that an effect has one cause.

## Steps

Every step has the same order: copy the trial reader, add what it lacks, connect it, compare it with 0.22.1, write tests, measure, update the guides, have it reviewed, release. The [gates](#gates-of-every-step) hold for each one. Only what is special is named here.

### 0. Groundwork

Nothing changes for the user except the new `clean` command.

- **Blocks:** split `chunkMarkdown` in `sources.mjs` into `markdownBlocks(text)` and `chunkBlocks(text, blocks, source, locationKind, headings)` in `blocks.mjs`. `epub.mjs` and `notebook.mjs` use it too. *Gate:* the passages of all test documents stay the same to the byte, without a new
  `converterVersion`.
- **Reference:** a script puts 0.22.1 (`ad242c3`) with its packages into `benchmarks/own-readers/work/today` as a Git worktree. All later comparisons run against it, so they still work when the libraries are gone.
- **Comparison:** `benchmarks/own-readers/compare-versions.mjs` runs `convert()` of both versions over all test documents, four at a time, and lists lost and added words, changed references, headings and records. Accepted differences are listed in `expected-differences.json`, each with its reason.
- **Tests:** `tests/plugin-size.test.mjs`, and `tests/damaged-files.test.mjs` as under [safety](#safety).
- **Questions:** write the [40 questions](#the-40-questions) and measure 0.22.1 with them.
- **`doktimoi clean`.**
- **`.gitattributes`:** `*.wasm` and `*.bin` without line-end conversion.

### 1. Office files

Out: jszip, @xmldom/xmldom, mammoth, xlsx and `vendor/`.

- **ZIP and XML** for all who use them: `archive.mjs`, `office.mjs`, `opendocument.mjs`, `epub.mjs`, `drawio.mjs`, `svg.mjs`, `xmldoc.mjs`. The XML tree offers the few functions that these modules call now, so they change little. Document types stay refused, and a part stays at most 64 MB.
- **Word** (`.docx`, `.docm`, `.dotx`, `.dotm`). The trial lacks pictures, code detection (`code.mjs` has the rules), SmartArt and comments at their place.
- **Excel** (`.xlsx`, `.xlsm`, `.xltx`, `.xltm`, `.xlsb`, `.xls`). The trial lacks comments, charts, page headers and the test file `Simple.xlsb`.
- **OpenDocument:** `.ods` moves from SheetJS to `opendocument.mjs`, which already reads `.odt` and `.odp`. Formulas are shown as now (`SUM(A1:A3)`). *Gate:* the `.xlsx` workbooks of the tests, saved as `.ods` by LibreOffice, give the same values and formulas.
- **PowerPoint** (`.pptx` and its relatives) keeps its code on the new XML, and gains charts and SmartArt.
- **Drawings** in EMF and WMF, for all three. Word draws some pairs of letters as shapes, such as "tt" in Calibri, and these stay missing: "mu a" for "mutta". *Gate:* the words that LibreOffice finds in the drawings of the tests and of Apache POI, apart from its own misreadings.

*Extra gates:* all values, formulas and formats of the 500 test workbooks equal today's, except where `expected-differences.json` says why. All 1,609 Word numbers are right, compared with LibreOffice's text.

### 2. Old Office files without LibreOffice

- **`.doc`** (Word 2 to 2003). To add: the code page of Word 95 from its font table, fast-saved Word 95 files, ends of table rows, and list numbers with the counter of step 1. *Gate:* at least 95% of the numbered lines as LibreOffice shows them.
- **`.ppt`.** To add: texts of footers, and the two files that the trial cannot read, one of PowerPoint 95 and one of PowerPoint 4. Both keep their text in simple records with the length in front, which the trial has located. If less than 99% of their words come out, these two versions are
  reported as not readable, with the advice to save the file as `.pptx`.
- **`.rtf`.** Almost complete in the trial.
- **Pictures** in `.doc`, `.ppt`, `.rtf`, `.xls` and `.xlsb`: one reader for the picture store that these formats share (`art.mjs`), and the drawings of step 1. *Gate:* as many pictures go to recognition as through LibreOffice.
- Remove `legacyOffice`, `findSoffice`, `officeCandidates`, `legacyHasDrawings` and `MISSING_CONVERTER`, the LibreOffice lines in the guides, and its installation in `.github/workflows/test.yml`. That also ends the hanging `apt-get` listed in [`todo.md`](todo.md).

*Extra gate:* of the words that LibreOffice finds, at least 99% are there in each format, and every missing one is explained. In the trials it was 99.4% (`.doc`), 98.4% (`.ppt`, where mostly footers are missing) and 99.8% (`.rtf`).
*If it fails:* a format below its gate is released all the same for computers without LibreOffice, and uses LibreOffice first where it is installed, until the gate holds. This is the only exception to decisions 3 and 21, because here the alternative is often nothing at all.

### 3. Text formats and the token counter

Out: mdast-util-from-markdown, turndown, turndown-plugin-gfm, yaml, csv-parse, ignore, proper-lockfile, tiktoken.

- **Markdown:** 8 of 129,750 blocks differ in the trial. *Gate:* each is explained, and so are the 15 of 652 CommonMark examples that differ.
- **HTML:** our tree replaces Turndown, and the rules of `html.mjs` stay. It serves `.html`, e-mail, EPUB and the labels of draw.io.
- **YAML and JSON:** the trial reads 344 of the 373 cases of the YAML test suite, the library 364. *Gate:* at least 364, and what it cannot read ends in an error, never in a wrong value.
- **CSV:** a row of uneven length is read by position, and the warning names the first such line.
- **Ignore rules:** as Git decides, tested on 11,088 random rules.
- **Lock:** understands the locks of earlier versions and the other way round, because Claude Code and Codex can hold different versions of the plugin.
- **Token counter:** the full o200k_base vocabulary, 0.79 MB and the largest file of the plugin. An estimate would be smaller, but every budget would then cut elsewhere, and recorded runs could no longer be compared.

*Extra gates:* all recorded searches in folders of Markdown, HTML and CSV stay the same to the byte, apart from explained passages. Token counts equal those of tiktoken on all test documents. The first call without a server starts sooner than today.

### 4. PDF and pictures

Out: pdfjs-dist, @napi-rs/canvas. The largest step.

- **Text:** the reader gives its pieces to `pageLines` in `pdftext.mjs`, which stays. To check there: the running header of `nist-1500-101`, page 22, which the reader delivers and the line code drops.
- **Tags:** tables, headings, bookmarks and picture descriptions, by decision 10.
- **Pages:** drawn in colour, cut into places by decision 14, stored as PNG by our own writer.
- **Pictures** of all formats, for PDF, Office and single files. WebP is the only one not tried yet: written from its specification, tested with the files of libwebp, otherwise decision 4.
- **Scaling, turning and cutting** for recognition (`pixels.mjs`), which the canvas does today.
- **Fonts without Unicode:** their places are recognized like pictures.
- **What the test documents do not have** gets small test files, made once with other tools and kept in `tests/fixtures/readers/`: notes and filled form fields, Type 1 and Type 3 fonts, files encrypted without a password, vertical writing, damaged cross-reference tables, and layers that are
  switched off. The text of such a layer is kept, as today, and not drawn.

*Extra gates:*

- No unexplained word lost on the 1,305 test pages (21 in the trial, all explained), and all tagged rows whole.
- Each of the 290 compared page drawings less than 0.5% different from today's, or explained.
- Recognition finds as many words on our drawings as on today's, within 0.2% (5,206 and 5,209 in the trial), and no page set of [`benchmarks/ocr/`](../benchmarks/ocr/2026-12-24/README.md) more than 0.2 points below 0.22.1.
- Converting all PDFs of the tests takes less time than today.

### 5. Recognition

Out: onnxruntime-node, and with it npm.

- **To add to the trial engine:** the pooling operator as a kernel, threads that prepare only their own rows, and the finder in two overlapping halves when memory is short.
- **Then:** empty the dependencies, delete `package-lock.json`, and take package handling out of `doktimoi.mjs` (`install`, `cliHint`, `textRecognitionLoads`, `dropOtherPlatforms`), `ocr-reader.mjs`, `extraction.mjs`, `plugin/hooks/common.mjs` and `sync.mjs` (`hasDependencies`) and
  `pretooluse.mjs` (its message). `dependencies.mjs` stays for `semantic/`. CI no longer runs `npm ci` and `npm audit` for the skill, and Dependabot watches `semantic/` instead.
- **Guides:** README, `references/index.md`, `plugin/commands/build.md` and `AGENTS.md` describe a skill that needs no installation.

| Extra gate | Limit |
| --- | --- |
| Text on the page sets of `benchmarks/ocr/` | no set more than 0.2 points below 0.22.1, and every known fact found |
| A whole scanned page | not slower than the trial engine on the same computer |
| The 40 mixed pages of the trial, drawing and reading | not slower than 0.22.1. Calculated from the trial: 137 s against 178 s |
| Memory while reading an ordinary scan | at most 1 GB, the limit that today's recognition was accepted with, or no more than 0.22.1 on the same computer. In the check today's took 0.4 to 1.09 GB and the trial 0.6 to 1.07 GB, both most on the Mac with an Apple processor |

*If it fails:* onnxruntime-node stays as the only package, 49.5 MB, and everything else of the plan stands.

## Gates of every step

| Gate | Limit |
| --- | --- |
| Words | Every word of 0.22.1 is in the new text, or its loss is explained in `expected-differences.json` |
| References | A passage whose text did not change keeps its reference |
| Search | `validate-retrieval.mjs` 20 of 20. All recorded calls replayed (`replay.mjs first` and `later`): the same to the byte in folders without a changed format, and elsewhere no folder with fewer needed places |
| Questions | None of the 40 that was answered is lost, and the step's own group rises |
| Time | Converting and searching no slower than 0.22.1 on the same machine, and the hook neither, for which Codex first hashes every file of the plugin. Step 5 has its own limits |
| Memory | Peak no higher than 0.22.1's on the largest test file of each format. Step 5 has its own limit |
| Size | Under the limit of the step |
| Systems | All tests pass on Linux, Windows and macOS with the Node versions of today's CI |
| Damaged files | See [safety](#safety) |
| Review | An agent that did not write the code reviews the step, and its findings are fixed |

**Agent runs.** Where all recorded calls give the same bytes, the earlier measurements stand. Where they do not, five runs for each changed task, with the owner's word: `word-fi` and `business-office` after step 1, `ely-pdf` and `pdf-office` after step 4. The rules of `AGENTS.md` decide.

## The 40 questions

They show whether better conversion reaches the answer. They are written in step 0, before any reader is built, and not changed afterwards.

- **Documents:** new ones, not in today's test folders, from the same public sources as [`benchmarks/corpora/`](../benchmarks/README.md), and for old formats from the test files of Apache POI. `fetch-docs.mjs` fetches them by address and hash, so the repository does not hold them.
- **Who writes:** one agent that sees the documents but neither this plan nor the readers. A second one checks every answer against the file as LibreOffice or a PDF viewer shows it.
- **What counts:** the first answer of `batch` at its usual budget shows, in one passage, the value **together with** what it belongs to, such as a number with the headers of its row and column. No agent is needed, so repeating it costs nothing.

| Group | Questions | Step |
| --- | ---: | ---: |
| Word: list and heading numbers | 6 | 1 |
| Word: comments; headers and footers | 4 + 4 | 1 |
| Charts and drawings in Word, Excel and PowerPoint | 4 | 1 |
| Excel: dates and comments | 3 | 1 |
| `.doc`, `.ppt`, `.rtf` | 4 | 2 |
| CSV with uneven rows | 4 | 3 |
| PDF: tagged tables | 8 | 4 |
| PDF: divided Finnish words | 3 | 4 |

## Linux, macOS and Windows

Rules for the product code:

- **No native library**, so nothing for Gatekeeper or an antivirus program to block, and nothing to build for a processor.
- **Paths** only through `path` and `fileURLToPath`. Files are read as bytes, and the readers handle line ends, never the system.
- **Windows** refuses to delete, rename or create a name that is in use or just being removed: the lock and `clean` try again for a moment on `EPERM` and `EBUSY` and then give a clear message. Elsewhere a refusal means missing rights and is reported at once.
- **Code pages:** the one-byte pages of old Office files are in `tables.bin`. The Chinese, Japanese and Korean ones come from Node's `TextDecoder`; a Node without them reads the rest and warns.
- **Recognition** may round the last digit differently on another processor, because fast multiplication is allowed to. The gate there is the text, not the bits.
- **The cross-system check grows with the steps** and becomes part of `tests/`: every reader, the lock with many processes, and a page through recognition.

## Safety

Documents come from anywhere, so a reader must survive every file. JavaScript and WebAssembly cannot write outside their own memory, which a native library can.

- **Limits that stay:** 64 MB for a part of an archive, 39.9 megapixels for a page, no document types in XML, limited nesting in HTML.
- **New for every reader:** a reference that leads back to itself ends, a list from a file is never spread into one function call, and nesting has a limit instead of overflowing the stack.
- **`tests/damaged-files.test.mjs`:** of a small file of each format, 50 copies cut short and 150 with changed bytes, always the same ones. Each must end within 5 seconds and 1 GB in a text or a clear error.
- **WebAssembly** has no access to files or the network.
- **Downloads:** only the two models, as today, pinned and checked.

## Tests and CI

- Each reader gets a test file of its own, with small documents that the test builds itself or that stand in `tests/fixtures/readers/` with their origin.
- **The tests end up without packages too.** Today 16 test files build or check their documents with the libraries that go: JSZip (9 files), SheetJS (7), the canvas (3), proper-lockfile (4) and yaml (2). In the step that removes a library:
  - JSZip is replaced by a ZIP writer of some 30 lines in `tests/zip-writer.mjs`.
  - What SheetJS and the canvas make is made once with them and kept in `tests/fixtures/readers/`. So our readers are never tested only with files of our own making.
  - The lock of an earlier version is a folder whose time the test renews.
- `benchmarks/offline-metric.mjs` and `golden-parity.mjs` use the skill's own ZIP reader and token counter.
- To be rewritten: what names a package, its installation or LibreOffice in the tests `commands`, `extraction`, `install-scripts`, `listing-safety`, `more-formats`, `new-formats`, `ocr`, `packages` and `retrieval`. None is removed without one that checks the same promise.
- Large outside collections (Apache POI, YAML test suite, CommonMark, SerenityOS) are fetched only for a comparison, at a fixed commit.
- After step 5 the trial readers, their workflow and this plan are deleted. `compare-versions.mjs` and the scripts that fetch the collections stay.

## Licences

`NOTICE.md` names them, and the licence texts travel with the files.

| Data | From | Licence |
| --- | --- | --- |
| Vocabulary o200k_base | tiktoken | MIT |
| Letters | Liberation Sans 2.1.5 | SIL Open Font License 1.1 |
| Glyph names | Adobe Glyph List | BSD 3-Clause |
| Widths of the standard fonts | Adobe's published metrics | free use with notice |
| Encodings and standard names of PDF fonts | pdf.js | Apache 2.0 |
| Names of Excel functions | SheetJS | Apache 2.0 |
| Named characters | HTML Standard | facts from the standard |

## Risks

- **Our own code has its own bugs.** The libraries have met millions of files, ours about 5,000. Hence the gates, the damaged copies and the review, and a rule: every file that a user reports becomes a test.
- **Someone may miss old behaviour.** A difference that the comparison shows is explained or repaired, never passed over.
- **Scans.** On the machine of the trials a folder of 100 scanned pages needs about 11 minutes instead of 3 at its first index. Searching works meanwhile, as today.
- **New models.** A later PaddleOCR may need operators that the engine lacks. Then the engine grows, or the model stays.
- **Size of the work.** Step 4 is as large as the others together. Steps 1 to 3 are worth it without it.

## Not part of this plan

Search by meaning ([its own plan](hybrid-plan.md)), Git, the search algorithm, tables in PDFs without tags, calculating formulas, drawing the shapes of EMF and WMF, and new file formats. Two things become easy afterwards and are then tasks of their own. Outlook's `.msg` files are stored like old Office files. Following references such as "see section 4.2" becomes possible in Word once the numbers are in the text.

## Start here

Read [`benchmarks/own-readers/README.md`](../benchmarks/own-readers/README.md), then build step 0. The trial code is a starting point, not finished code: it gives no warnings, has few limits and no tests of its own.
