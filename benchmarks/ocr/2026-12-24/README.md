# Text recognition: PaddleOCR's models against Tesseract

24 and 25 December 2026, Linux x64 container with 4 processors, Node 22.23.5. Every page went through Doktimoi's own code
with default settings.

- **Earlier reader:** commit `e3770d6`, tesseract.js 7.0.0, `eng+fin`.
- **Present reader:** commit `3548c82`, PP-OCRv6 *tiny* finder and *small* reader on onnxruntime-node 1.31.1, `eng+fin`. The
  models read the pages with commit `60d27e1`. The last change only orders the pieces that they found, so it was run on the
  kept pieces. 50 of the pages, some of every kind, were read again from the start and gave the same text.

The rules were written down before the results, see [the plan](../../../docs/better-ocr-plan.md#rules-fixed-before-the-results).
The reader [changed four times after the first ones](#changed-after-the-first-results), and three versions failed a rule on
the way. The made pages below were made after the third change, which the fourth left as they were, or after the
fourth. The numbers of each page are in [scores.txt](scores.txt).

## Results

| Rule | What is counted | Earlier | Present | Holds |
| --- | --- | ---: | ---: | --- |
| 1. Made scans, 26 ordinary pages | words right | 96.6% | **99.8%** | yes |
| | words with a digit right (at least 99%) | 88.5% | **99.9%** | yes |
| the same pages as poor scans | words right | 85.7% | **95.1%** | yes |
| | words with a digit right | 44.2% | **87.2%** | yes |
| 2. Four recorded pictures | exact strings of 40, whole rows of 12 | 38, 10 | **40, 12** | yes |
| 3. Three receipts | label and value pairs of 12 | 12 | 12 | yes |
| 4. Layouts, 131 pages: two columns | printed lines that follow each other | 97.9% | 100% | yes |
| three narrow columns | same | 97.8% | **99.7%** | yes |
| two columns with hardly a gap | same | 98.5% | 100% | yes |
| lists of references in two columns | same | 97.8% | **99.5%** | yes |
| forms | rows with label and value on one line | 28.5% | **100%** | yes |
| simple tables | whole rows | 30.0% | **100%** | yes |
| random tables with narrow gaps and empty cells | whole rows | 53.4% | **98.5%** | yes |
| | rows with every value in its own column | 2.2% | **95.4%** | yes |
| page on its right side | lines that follow each other | 98.9% | 100% | yes |
| page upside down, on its left side | same | 0% | **100%** | yes |
| page turned by 2–3° | same | 100% | 100% | yes |
| Not in the rules: 67 lines of signs, code, numbers and names in five fonts, under a letter-spaced heading | exact lines of 355 | 232 | **318** | |
| 5. Real pages, 300 | public checks passed, of 1,623 [in four groups](#real-pages) | 766 | **953** | yes |
| 6. Time | ordinary scan, median of the pages after the first | 3.8 s | **2.8 s** | yes |
| Memory | at most, ordinary scan (limit 1 GB) | 0.45 GB | 0.68 GB | yes |
| | at most, scan of 28 million pixels (limit 1 GB) | 1.07 GB | 1.06 GB | **no** |
| 7. Platforms | GitHub's Linux, Windows and macOS machines read a picture, native and WebAssembly | | | yes |
| 8. Languages | codes of the earlier reader that are read | 102 | 65 | yes, the others are refused with a message |

- **What is left on ordinary scans:** 14 of 8,161 words. Six have an `I` and an `l` mixed up (`llmatieteen` for `Ilmatieteen`,
  `situationld` for `situationId`), four a sign added at their end, two are a `0` alone in a table's cell.
- **What is left on poor scans,** which are coarse (110 dpi, blurred, noisy): 398 words. 175 have a point for a
  comma or the other way round; with both counted as right, 98.3% of the words with a digit are right (46.8% before). 137 have
  an accent lost or changed.
- **Table cells with hardly a gap between them** are the main fault left in the random tables: `13` and `456` came out as one
  number. A single `0` can come out as `O`.
- **Signs, code, numbers and names:** the present reader is worse in two of the 68 different lines. It cuts the letter-spaced
  heading in two (`PÖYTÄKIR JA`) on 11 of 20 pages, the earlier one misread it on 4, and it lost one of five asterisks. On
  336 other letter-spaced headings both were alike: 260 and 273 whole headings, 604 and 589 of 696 words. Neither ever got
  `Ø 12 mm` or `200 l` right (`200 I`).
- **Rule 8 costs languages.** 37 codes are no longer read, among them Arabic, Hebrew, Vietnamese, Bengali and Georgian.
  PaddleOCR has no reader for most of them, and its Arabic one leaves out numbers written with 0-9. On one made page per
  script the present reader got every letter in Russian, Ukrainian, Greek, Korean, Hindi, Telugu, Thai, Japanese, Chinese,
  Polish, Turkish, Czech and French, and 95% in Tamil.
- **Pictures inside documents:** the first recorded picture inside a Word, PDF, PowerPoint and Excel file (`ui.*`) was found by
  a search for each of its ten facts in each file.
- **What a search shows:** with the new readings, the first answers of 20 recorded agent runs on the PDF and Office folder,
  which holds scanned directives, show 57.6% of the places that their questions need (55.6% before) with as many tokens (7,051
  and 7,137 a run). The questions were replayed without an agent. The other 153 recorded runs have no scans and get the same
  answers as before, byte for byte.

### Real pages

300 pages of [olmOCR-bench](https://huggingface.co/datasets/allenai/olmOCR-bench) (ODC-BY 1.0), which stay out of this
repository: all 98 old scans and 62 pages of tiny print, and every third page of those with several columns (77) and with
tables (63). The checks are the benchmark's own, but for tables
([how](../olmocr-bench.mjs)). They are strict: at most three letters
of a passage may be wrong, and on the old scans mostly none.

| Pages | Check | Earlier | Before the last change | Present |
| --- | --- | ---: | ---: | ---: |
| Old scans | a passage is there | 36 of 279 | 43 | **50** |
| | two passages are in the right order | 19 of 177 | 25 | **29** |
| | a header, page number or stamp is left out | **54** of 70 | 44 | 44 |
| Tiny print | a passage is there | 260 of 442 | 273 | **338** |
| Several columns | two passages are in the right order | 144 of 288 | 165 | **179** |
| Tables | a cell is on one line with its neighbour or heading | 105 of 171 | 138 | **138** |
| | a cell is there | 148 of 196 | 175 | **175** |

The last change was chosen on these pages, so it was checked on the next third of the last two groups, 140 pages that nobody
had looked at. Its rule was written down first: no check may get worse, against either reader.

| 140 unseen pages | Check | Earlier | Before the last change | Present |
| --- | --- | ---: | ---: | ---: |
| Several columns | two passages are in the right order | 178 of 311 | 193 | **206** |
| Tables | a cell is on one line with its neighbour or heading | 95 of 165 | 139 | **139** |
| | a cell is there | 145 of 185 | 171 | **171** |

- **Worse in one row:** the present reader keeps more of what the benchmark wants left out. In all 15 checks that only the
  earlier reader passes, the page number, archive number or stamp does stand on the page. A search should find it, so this
  was not changed.
- **What only the earlier reader passes:** 40 other checks, against 242 that only the present one passes (21 against 119 on
  the unseen pages). In 24 of the 40 a few letters or signs are misread, in 16 the lines of neighbouring columns or boxes are
  mixed or a table row is broken. Columns are still mixed on pages with a figure inside a column, with line numbers between
  the columns (patents), and in lists with many narrow columns (television programmes).
- **Old scans** are mostly typed or handwritten letters of the last two centuries. Neither reader is good at them.
- **Overlooked lines:** on 30 modern pages the finder missed none of 4,082 lines, on 16 old scans one short line of a
  letterhead (`TELEPHONE 478`).

### Time and memory

Nine ordinary A4 scans, a file each, in two rounds on an idle machine. The first page includes loading the models.

| | Earlier | Present |
| --- | ---: | ---: |
| First page | 7.0 and 4.8 s | 4.7 and 4.4 s |
| Later pages, median | 3.8 and 3.8 s | 2.9 and 2.8 s |
| Slowest later page | 6.4 and 6.3 s | 4.9 and 5.0 s |
| Three old scans of 26–28 million pixels | 4.9, 5.6, 6.3 s | 4.0, 3.8, 4.3 s |
| Most memory, ordinary scans | 0.45 GB | 0.68 GB in the reading process, 0.26 GB in the main one |
| Most memory, the three old scans | 1.07 GB | 1.06 GB and 0.39 GB |

The reading process took up to 1.29 GB on the largest of the 300 real pages. It ends with the build, and the memory returns to
the system. Packages take 206 MB on disk (177 MB before) and the models 23 MB.

## Changed after the first results

Each time new pages, or a second look, showed a fault, and a general fix followed. The made pages above and the unseen real
ones were not used to choose any limit.

1. **Rule 4 failed.** On 29 new pages, three narrow columns came out in order in only 77.9% of the lines (95.2% before): the
   finder cuts stretched lines into words, and the columns were mixed. Words whose spaces do not stand above each other are
   joined now.
2. **Tables and signs.** Numbers of neighbouring cells were joined, empty cells vanished, single digits close above each other
   were lost and the large letters of a photographed sign were read in part. The random tables were added to the layouts then.
   The version before these fixes got 74% of their rows whole.
3. **Poor print, and what only the earlier reader got right.** On poor scans 82% of the words with a digit were right. On doubt,
   ä and å now win over a and ã, and inside a number a comma over a point. Then two columns came out with 98.7% of the lines in
   order against 99.1% before, so rule 4 failed again, by three lines: the reader had missed a wide space between two words. It
   also read `API` as `APl`, `mg/l` as `mg/I` and letter-spaced headings as single letters. The earlier reader did not.

4. **Real columns.** The 300 real pages passed rule 5, but the checks that only the earlier reader passed showed one common
   fault: scanned books and reference lists were read straight across both columns. The gap between such columns is often
   narrower than a word space, and few lines of a list start in lower case. The made pages had wider gaps and never showed it.
   The first repair helped on the real pages and **failed on new made ones**: of the lines of close columns 44% were in order
   and of the lists 2% (98% with the earlier reader), and long tables with long cells lost their rows. The second one looks at
   the words instead of the finder's pieces, and at whether a line's first word had room on the line before. It passed on
   [140 real pages](#real-pages) and 49 made ones that nobody had looked at; on those, the reader before the change got 40% and
   3% of the lines of close columns and lists. In tables of 6 to 40 rows put together from real cells it keeps 82–100% of the
   rows whole (75–98% before the change).

## Repeat it

```sh
node benchmarks/ocr/make-pages.mjs scans pages/scans 20261401
node benchmarks/ocr/make-pages.mjs layouts pages/layouts 20261402    # and 20261403, 20261406
node benchmarks/ocr/make-pages.mjs signs pages/signs
git worktree add ../doktimoi-earlier e3770d6                         # then install its packages
node benchmarks/ocr/read-pages.mjs ../doktimoi-earlier pages/scans/office/earlier pages/scans/office/pages
node benchmarks/ocr/read-pages.mjs . pages/scans/office/present pages/scans/office/pages
node benchmarks/ocr/score-pages.mjs pages/scans/office pages/scans/office/earlier pages/scans/office/present
node benchmarks/ocr/score-pages.mjs benchmarks/ocr/2026-12-24/known.json <results of the four pictures and three receipts>
node benchmarks/ocr/olmocr-bench.mjs fetch pages/olmocr              # `fetch pages/unseen 1` for the unseen pages
```

The same commands work in PowerShell. `make-pages.mjs` needs Playwright with Chromium; a new number at the end makes new
pages. The receipts are `L-49.png` to `L-51.png` in the [finnish-dispatch corpus](../../finnish-dispatch/README.md).

## Limits

- The scans are printed and worsened by a program, in five fonts. Handwriting, stamps, creased paper and phone photos were not
  measured. The real pages are English.
- The made pages that were looked at while building are not in these results. The last rule for reading order was chosen on
  the 300 real pages. For old scans and tiny print no other pages were left to check it on.
- A table whose cells hold several lines loses the relation of its rows in a scan. Checkboxes, charts and the meaning of a
  drawing are not read, as before.
- The recorded agent runs with scans were made with the earlier reader. No agent was run with the present one.
- `normal.png`, `small.png`, `skew.png` and `rotated.png` were made on macOS in November 2026 for the comparison that this one
  replaces (in the Git history at `e3770d6`).
