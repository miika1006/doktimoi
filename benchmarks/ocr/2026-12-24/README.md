# Text recognition: PaddleOCR's models against Tesseract

24 December 2026, Linux x64 container with 4 processors, Node 22.23.5. Every page went through Doktimoi's own code with
default settings.

- **Earlier reader:** commit `e3770d6`, tesseract.js 7.0.0, `eng+fin`.
- **Present reader:** commit `60d27e1` (the one after it only turns off usage reports), PP-OCRv6 *tiny* finder and *small* reader on onnxruntime-node 1.31.1, `eng+fin`.

The rules were written down before the results, see [the plan](../../../docs/better-ocr-plan.md#rules-fixed-before-the-results).
The reader [changed after the first ones](#changed-after-the-first-results). The made pages below are new ones, made when the
final version was finished. The numbers of each page are in [scores.txt](scores.txt).

## Results

| Rule | What is counted | Earlier | Present | Holds |
| --- | --- | ---: | ---: | --- |
| 1. Made scans, 26 ordinary pages | words right | 96.6% | **99.8%** | yes |
| | words with a digit right (at least 99%) | 88.5% | **99.9%** | yes |
| the same pages as poor scans | words right | 85.7% | **95.1%** | yes |
| | words with a digit right | 44.2% | **87.2%** | yes |
| 2. Four recorded pictures | exact strings of 40, whole rows of 12 | 38, 10 | **40, 12** | yes |
| 3. Three receipts | label and value pairs of 12 | 12 | 12 | yes |
| 4. Layouts, 82 pages: two columns | printed lines that follow each other | 97.6% | 100% | yes |
| three narrow columns | same | 98.2% | 100% | yes |
| forms | rows with label and value on one line | 21.9% | **100%** | yes |
| simple tables | whole rows | 30.0% | **100%** | yes |
| random tables with narrow gaps and empty cells | whole rows | 53.4% | **98.7%** | yes |
| | rows with every value in its own column | 2.4% | **96.2%** | yes |
| page on its right side | lines that follow each other | 99.2% | 100% | yes |
| page upside down, on its left side | same | 0% | **100%** | yes |
| page turned by 2–3° | same | 100% | 100% | yes |
| Not in the rules: 67 lines of signs, code, numbers and names in five fonts, under a letter-spaced heading | exact lines of 355 | 232 | **318** | |
| 5. Real pages, 300 | [see below](#real-pages) | | | open |
| 6. Time and memory | [see below](#time-and-memory) | | | open |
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

### Real pages

Not measured yet with the final version.

### Time and memory

Not measured yet with the final version.

## Changed after the first results

The reader was finished three times before the pages above were made. Each time new pages, or a second look, showed a fault,
and a general fix followed. No limit was chosen on the pages above.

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

## Repeat it

```sh
node benchmarks/ocr/make-pages.mjs scans pages/scans 20261401
node benchmarks/ocr/make-pages.mjs layouts pages/layouts 20261402    # and 20261403
node benchmarks/ocr/make-pages.mjs signs pages/signs
git worktree add ../doktimoi-earlier e3770d6                         # then install its packages
node benchmarks/ocr/read-pages.mjs ../doktimoi-earlier pages/scans/office/earlier pages/scans/office/pages
node benchmarks/ocr/read-pages.mjs . pages/scans/office/present pages/scans/office/pages
node benchmarks/ocr/score-pages.mjs pages/scans/office pages/scans/office/earlier pages/scans/office/present
node benchmarks/ocr/score-pages.mjs benchmarks/ocr/2026-12-24/known.json <results of the four pictures and three receipts>
node benchmarks/ocr/olmocr-bench.mjs fetch pages/olmocr
```

The same commands work in PowerShell. `make-pages.mjs` needs Playwright with Chromium; a new number at the end makes new
pages. The receipts are `L-49.png` to `L-51.png` in the [finnish-dispatch corpus](../../finnish-dispatch/README.md).

## Limits

- The scans are printed and worsened by a program, in five fonts. Handwriting, stamps, creased paper and phone photos were not
  measured. The real pages are English.
- The pages that were looked at while building are not in these results. The rules for reading order were chosen on them.
- A table whose cells hold several lines loses the relation of its rows in a scan. Checkboxes, charts and the meaning of a
  drawing are not read, as before.
- The recorded agent runs with scans were made with the earlier reader. No agent was run with the present one.
- `normal.png`, `small.png`, `skew.png` and `rotated.png` were made on macOS in November 2026 for the comparison that this one
  replaces (in the Git history at `e3770d6`).
