# Readers of our own

Trial code for [the plan to replace the libraries](../../docs/own-readers-plan.md): small readers in plain JavaScript and a little C, and
the comparisons that measure them against today's libraries. None of it is part of the plugin, and nothing in the plugin loads it. It shows
what is possible and where the limits are. The plan says how each part becomes product code.

Measured on 1 and 2 January 2027 on Linux x64, Node 22, four processors, against Doktimoi 0.22.1 with its packages. Times are of the same run and the
same machine, so compare them only within a row.

## Results

| Part | Instead of | Test | Result | Time today → own |
|---|---|---|---|---|
| `text/markdown.mjs` | mdast-util-from-markdown | 1,206 Markdown files, 129,750 blocks | 1,198 files the same, 8 blocks differ; 637 of 652 CommonMark examples | 7.2 → 0.2 s |
| `text/html.mjs` | turndown, domino | 38 HTML files of the tests | the same headings in 37, the same words in 22; 148 words only today, 37 only here | 304 → 52 ms |
| `text/xml.mjs`, `zip.mjs` | xmldom, jszip | 3,052 XML parts of Office files | 3,010 the same; 42 of two files are refused today and read here | 6.3 → 1.4 s |
| `text/yaml.mjs` | yaml | 1,655 YAML and JSON texts; the YAML test suite | 1,641 the same, all 19,543 values of real files at the same lines; 344 of 373 cases, the library 364 | |
| `text/csv.mjs` | csv-parse | files and 20,000 random texts | the same records; rows of uneven length are read instead of refused | 421 → 63 ms |
| `text/ignore.mjs` | ignore | 11,088 random rules and paths | the same as Git and the library | |
| `text/lock.mjs` | proper-lockfile | 480 steps by many processes, one of them killed | never two owners; understands locks of earlier versions | |
| `text/tokens.mjs` | tiktoken | 657 texts | the same counts | load 166 → 29 ms |
| `office/docx.mjs` | mammoth | 113 Word files | the right number on all 1,609 numbered lines, today on 1,389 | 5.7 → 3.1 s |
| `office/xlsx.mjs` | SheetJS | 90 workbooks, 280,968 cells | values and formulas the same; 111 shown texts differ | 2.3 → 1.8 s |
| `office/xls.mjs` (`.xls`, `.xlsb`) | SheetJS | 410 workbooks, 822,782 cells | values the same; 665 shown texts and 8,751 formulas are written otherwise | 8.8 → 3.7 s |
| `office/doc.mjs` (Word 2 to 2003) | LibreOffice | 145 files, all that LibreOffice reads | 110 with the same words; of 203,581 words 1,323 only there, 2,161 only here | 0.1 s here |
| `office/ppt.mjs` | LibreOffice | 117 files that LibreOffice reads | 115 read, the others are of PowerPoint 95 and 4; 90 with the same words; of 49,947 words 799 only there, 223 only here | 0.1 s here |
| `office/rtf.mjs` | LibreOffice | 145 files | 127 with the same words; of 202,911 words 392 only there, 114 only here | 1.4 s here |
| `office/metafile.mjs` (EMF, WMF) | nothing today | 41 drawings: 17 in the test documents, 24 of Apache POI | 23 with text; of the 1,137 words on LibreOffice's pages 39 only there, mostly split otherwise, and 465 only here | 0.1 s here |
| `pdf/pdf.mjs` | pdfjs-dist | 135 PDFs, 1,305 pages, 296,195 words | 1,103 pages the same; 21 words only today, 11 only here, 870 joined or split otherwise | 42.2 → 8.4 s |
| `pdf/tables.mjs` | nothing today | 143 tagged tables, 1,198 rows | every row whole; today 519 of the 1,002 rows with two or more filled cells are one whole line | |
| `pdf/page.mjs` and the files it uses | canvas | 290 whole pages in colour | 277 the same; 12 differ in the look of letters whose font is not in the file; on one today's drawing leaves out a white box | 33.4 → 48.9 s |
| the same, read by the recognizer | canvas | 36 pages, 5,406 words | 5,206 read from our drawing, 5,209 from today's | |
| `pdf/canvas.mjs`, with pdf.js as it is (`OWN_CANVAS=1`) | canvas only | 290 whole pages in colour; 36 pages read by the recognizer | 286 the same, 4 differ in the look of letters whose font is not in the file; 5,206 of 5,406 words read, 5,209 from today's | 28.5 → 71.9 s; the 36 pages 3.9 → 12.1 s |
| `pictures/jpeg` | canvas | 428 pictures | on average 0.03 to 0.12 grey levels apart | 2.5 → 7.0 s |
| `pictures/jpeg2000` | pdfjs-dist | 120 pictures | never more than one level from OpenJPEG | 2.8 (OpenJPEG) → 5.8 s |
| `pictures/pictures.mjs`, `fax.mjs` | canvas, pdfjs-dist | 51 generated and 143 real pictures, 24 fax pages | all but one of each the same; fax pages bit for bit | 0.3 → 1.4 s |
| `pictures/webp` (the decoder of libwebp 1.5.0, compiled by `build-wasm.mjs` to 103 kB) | canvas | 14 generated pictures, and 177 made from those in the Office test documents | all the same | 0.3 → 0.5 s |
| `pictures/jbig2.mjs` | pdfjs-dist | the 120 test files of SerenityOS | 119 give the picture they should, and the last one, which holds another picture, is right as well | |
| `recognition/engine.mjs` | onnxruntime-node | 14 scanned pages, 639 lines | 13 pages the same, 4 lines differ | 27.4 → 92.3 s with two threads |

Measurements that the plan rests on and that replace nothing:

- Halving the numbers of the recognition models costs nothing that shows: on the 14 scanned pages 4 of 639 lines differ from today's with full numbers, and 4 with 16-bit ones (`HALF_WEIGHTS=1`).
- **Only some places of a page need recognition, and today's pdf.js knows them.** `pdf/places.mjs` finds the pictures, and the shapes side by side like letters, in the operator list that the product fetches anyway. On 349 of 353 pages these are the places that our own page drawing finds, on the
  other 4 they are a little larger. A place takes in the lines of text that cross its edge. `pdf/compare-pictures.mjs` reads 40 random pages both ways with today's libraries: 132 → 47 megapixels, 209 → 44 seconds of reading. Every word and number that only the whole page gave is a
  misreading or stands in the page's own text, and headings beside pictures come out right more often ("työllisyyskatsaus" instead of "llisyyskatsaus").
- Letters drawn as shapes: 29 of 452 pages have some but no picture, so nobody reads them today. Mostly it is the same logo on every page of a document. Three documents have content there: the months on the axes of charts, and a seating plan whose whole text is drawn. On 1,307 pages there are 386 such rows,
  and 128 of them have the same shapes as one on an earlier page, so they need no second reading. The place alone is no good sign: two rows stand where an earlier one stood and say something else.
- The same pages with `drawPage(…, { text: false })`, so without the page's own letters: of 1,539 recognized words 1,215 are no longer read, and 1,173 of these stand in the page's own text. But on 2 of the 40 pages the text inside the
  PDF comes from an earlier recognition with mistakes ("OHS" for "DHS", "0MB No" for "OMB No."), and only the drawn letters correct it. So the outlines of letters have to be drawn.
- **The native canvas can go without a PDF reader of our own.** `pdf/canvas.mjs` answers what pdf.js asks of a canvas. With the parts of `draw.mjs`, `page.mjs` and `letters.mjs` that it uses it is some 800 lines, where our own page drawing and PDF reader take about 4,700 with their decoders. pdf.js then needs no
  npm either: `pdf.min.mjs`, its worker under the name `pdf.worker.mjs`, and one archive with three WebAssembly files, the character maps and the standard fonts, read through `BinaryDataFactory`. Together they are 3.2 MB in three files, and drew 15 pages from a bare folder. At import
  pdf.js writes a warning that `@napi-rs/canvas` is missing.
- **Four of pdf.js's fonts can stay out of it.** They are Liberation Sans 1, under the GNU GPL 2. Without them our canvas draws their text with the letters of `letters.bin`: 69 of 290 pages change, 275 instead of 286 stay within 0.5% of today's, and the worst is 1.8% away, mostly because bold text looks
  lighter. The recognizer reads as many words: on 33 pages one of 4,674 less.
- **The libraries in plain JavaScript work packed into one file each.** `pack.mjs` makes eleven files, 1.48 MB together, which load without npm. With them in place of the packages all tests of the product passed (775 passed, 18 skipped as usual). The files come out the same, byte for byte, when the
  packages are in another folder.
- `pdf/compare-tags.mjs`: today's pdf.js knows the tags too. It gives 1,005 of the 1,007 tagged rows with two or more filled cells exactly as our reader does, so whole table rows need no new reader, only the code that uses the tags.
- **Today's index loses minus signs.** Some programs write every hyphen and minus sign as a soft hyphen, and pdf.js leaves those out of its text. In 6 of the 70 Finnish PDFs of `ely-pdf` all 855 minus signs are gone ("-772" reads "772"), as are ranges ("60-64"
  reads "6064") and hyphens ("ELYkeskuksen"). The glyphs of the page's operator list, which the product fetches anyway, still have them.
- `pdf/gains.patch` puts both right with today's pdf.js, in some 75 lines of `pdftext.mjs`, and `pdf/compare-gains.mjs` tries it on all 136 PDFs. Signed numbers: 1,217 before, 2,072 after, and in the 9 files with such hyphens exactly those of our own reader. Tables: in 20 files
  993 rows with two or more filled cells come out as one line each, and words cut in two inside a cell are whole ("keskimää-", "räinen"). 30 files change, 106 do not. The product's tests that touch PDFs pass with the patch. Two words come out worse, because the document does not
  write them elsewhere: "man-in-themiddle" and "opscanprecinct".
- Two more gains need only an option of today's libraries. With `dateNF: 'yyyy-mm-dd'` SheetJS shows 5,692 of the 5,835 dates of the test workbooks that now read like `1/31/24` as `2024-01-31` and changes no other cell of 362,021. With
  `relax_column_count` csv-parse reads rows of uneven length and names them.
- Two expected gains turned out to be none. The 341 descriptions of pictures in 24 PDFs are mostly file names, logos, empty or written by a program; only two files have useful ones. Of 544 headings that tags name in 33 PDFs, today's line code already
  marks 296, and many of the others are no headings: whole paragraphs, page headers, links.
- `pdf/tag-cover.mjs` shows that tags reach all text on only 157 of 656 pages of tagged documents, so text may never depend on them.

## The same on every system

`check-systems.mjs` runs the readers on documents that are in the repository and compares 400 results with `systems.json`, which was made on Linux x64. It also
holds the lock with eight processes, three times, and with `--recognition` reads eight pages with today's engine and with ours. GitHub runs it on six systems when this
folder changes ([workflow](../../.github/workflows/own-readers.yml)). On 2 January 2027, Node 24, all 400 results and all 218 recognized lines were the same everywhere:

| System | Processor | Reading with two threads, today → own | Times as long | Most memory, MB |
|---|---|---:|---:|---:|
| Linux x64 | Xeon 8573C; EPYC 9V45; Xeon 8370C; EPYC 9V45 | 8.2 → 33.9; 6.8 → 31.4; 10.1 → 43.4; 9.1 → 45.2 s | 4.2; 4.6; 4.3; 5.0 | 642 → 791 |
| Linux ARM | not named, four runs | 18.9 → 23.8; 19.3 → 35.9; 18.8 → 23.9; 18.8 → 23.8 s | 1.3; 1.9; 1.3; 1.3 | 630 → 802 |
| Windows x64 | EPYC 7763; EPYC 9V74; EPYC 7763; Xeon 8573C | 18.2 → 47.8; 14.7 → 38.4; 17.7 → 47.9; 18.2 → 46.9 s | 2.6; 2.6; 2.7; 2.6 | 429 → 629 |
| Windows ARM | Cobalt 200; Cobalt 100, three runs | 20.2 → 23.7; 20.6 → 35.7; 21.1 → 36.5; 21.4 → 36.3 s | 1.2; 1.7; 1.7; 1.7 | 447 → 635 |
| macOS ARM | Apple M1, virtual, two runs | 15.7 → 27.8; 17.0 → 34.1 s | 1.8; 2.0 | 1,092 → 1,074 |
| macOS x64 | Core i7-8700B, two runs | 75.8 → 53.2; 100.0 → 76.0 s | 0.7; 0.8 | 728 → 659 |

On an Intel Mac today's library has no native version and runs as WebAssembly as well. In the first run three of the eight processes gave up on Windows x64: the
lock counted every earlier wait as a refusal. The corrected lock held in every round since, on all six systems.

On Linux x64, Node 22.16 and 26.0 gave the same as 24. Run the check once at a time in a checkout, because its processes count in one file.
After a wanted change of a reader, `node check-systems.mjs --write` renews `systems.json`.

## Run a comparison

```sh
npm ci --prefix plugin/skills/doktimoi          # today's libraries, the other side of every comparison
node benchmarks/corpora/fetch-docs.mjs          # the test documents that are not in the repository
cd benchmarks/own-readers
node text/compare-markdown.mjs
```

Each comparison says in its first lines what it compares and which arguments it takes. Most take a part such as `0/4`, so that four can run at
once. They write only to `work/`, which Git ignores. A few need input first:

| Comparison | Input |
|---|---|
| `text/compare-commonmark.mjs` | `work/text/spec.txt`, from `https://raw.githubusercontent.com/commonmark/commonmark-spec/0.31.2/spec.txt` |
| `text/compare-yaml-suite.mjs` | `git clone --depth 1 --branch data https://github.com/yaml/yaml-test-suite.git work/text/yaml-test-suite` |
| `text/compare-tokens.mjs` | `node text/make-token-table.mjs` |
| `office/compare-old-excel.mjs` | `git clone --depth 1 https://github.com/apache/poi work/office/poi` (only `test-data` is used) |
| `office/compare-old-office.mjs`, `compare-rtf.mjs` | the same, then `node office/prepare-old-office.mjs` and LibreOffice, see below |
| `office/compare-drawings.mjs` | LibreOffice; Apache POI's drawings as arguments: `work/office/poi/test-data/*/*.emf work/office/poi/test-data/*/*.wmf` |
| `office/compare-word.py` | `node office/compare-word.mjs`, then LibreOffice, see below |
| `pdf/sum-text.mjs`, `pick-pages.mjs` | `pdf/compare-text.mjs`; `pick-pages.mjs` then makes the list for `pdf/compare-pictures.mjs` |
| `pictures/compare-jbig2.mjs` | the sparse clone named in its first lines |
| `pictures/compare-jpeg2000.mjs` | `pictures/extract-jpeg2000.mjs`, `make-jpeg2000.py` and `reference-jpeg2000.py` |
| `pictures/compare-fax.py` | `pictures/extract-fax.mjs` |
| `pictures/compare-pictures.mjs` | `pictures/make-pictures.py` |
| `recognition/compare.mjs` | `recognition/make-pages.mjs`; then `recognition/diff.mjs` compares two outputs |

LibreOffice gives the reference for Word files and the old formats. In `work/office`:

```sh
soffice --headless --convert-to "txt:Text (encoded):UTF8" --outdir word/lo word/in/*.docx
soffice --headless --convert-to docx --outdir ref/doc in/doc/*.doc
soffice --headless --convert-to pptx --outdir ref/ppt in/ppt/*.ppt
soffice --headless --convert-to rtf --outdir rtf in/doc/*.doc
```

The Python scripts need Pillow and NumPy. `node build-wasm.mjs` compiles the C files with clang 18 and wasm-ld 18, and `--check` only compares:
the three `.wasm` files are byte for byte what the sources give.

## Sources and licences

- `pdf/tables.json` holds the standard encodings of PDF and the standard names of compact fonts (from pdf.js, Apache-2.0), the glyph names of the
  [Adobe Glyph List](https://github.com/adobe-type-tools/agl-aglfn) (BSD-3-Clause) and the letter widths of the 14 standard fonts (Adobe's published metrics).
- `pdf/letters.bin` holds letters taken from Liberation Sans 2.1.5 for text whose font is not in the PDF. Their licence, the SIL Open Font
  License 1.1, is in `pdf/letters-OFL.txt`.
- `text/named-characters.json` lists the named characters of the HTML Standard.
- `text/make-token-table.mjs` packs the o200k_base vocabulary from tiktoken (MIT). The table is not kept here.
- `office/xls-formula.mjs` takes the function names from SheetJS (Apache-2.0) when it runs.
- The codings of pictures, fonts and files follow their published specifications. No code was copied from the libraries that are compared.
