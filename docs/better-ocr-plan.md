# More accurate text recognition

Written on 24 December 2026, before the new reader was built. The [rules](#rules-fixed-before-the-results) stand as they
were fixed before its results; the [results](#results) are at the end. The design below is described as it was built.

## Why

Doktimoi reads scanned PDF pages and pictures with Tesseract (`tesseract.js`). On 26 made pages printed and scanned like
an ordinary office scan, it got 96.2 % of the words and only 89.7 % of the words that hold a digit. The mistakes are the
kind nobody notices in a search result: `7 §:n` became `7 8:n`, `10°` became `10"`, two of 52 amounts lost their minus
sign and `25,5` became `255`. The open PaddleOCR models (PP-OCRv6) got 99.6 % of the same words with digits, in Node as
well as in a Rust trial.

**Expected benefit:** amounts, dates, section numbers and signs in scans are right far more often. **Possible
regressions:** rows of a table or form no longer joined, columns read in the wrong order, turned pages, a language lost,
a larger install, a platform without the new runtime, slower indexing, more memory. Each has a rule below.

## What changes, and what does not

"Today" is the reader of commit `e3770d6`.

| | Today | New |
| --- | --- | --- |
| Reader | Tesseract 5, `eng+fin` | PP-OCRv6: *tiny* finder (1.8 MB) finds the lines, *small* reader (21 MB) reads them |
| Runs on | WebAssembly in a worker thread | ONNX Runtime, native, in a process of its own; its WebAssembly build where the native one does not load |
| Data | downloaded at the first picture from `cdn.jsdelivr.net` | downloaded at the first picture from the model makers' own `huggingface.co/PaddlePaddle`, pinned to a commit and checked by SHA-256 |
| Letters | those of the chosen languages | Latin letters, Chinese and Japanese in one model; the chosen languages decide between look-alikes |

Unchanged: which pages and pictures are read, the 180 dpi of a PDF page, what a search result shows and cites, the cache of
readings in the index, `DOKTIMOI_OCR`, and that everything runs on the user's computer. The search is not touched.

### Decisions

- **Own small reader in JavaScript** (`scripts/ocr-reader.mjs`) instead of a package around the models. The packages bring
  OpenCV builds, their own downloads and their own reading order. The steps are few and published: scale the picture, run
  the finder, take each connected area's smallest rectangle, cut the line out level, run the reader, pick the best letter at
  each step. All settings are the ones in the models' own configuration files.
- **Models:** tiny finder with small reader. The small finder is no more accurate and takes 2.4 times as long, the tiny
  reader misses three times as many words. *Indra OCR* (Datalab) would be a candidate too, but its licence excludes
  companies with more than USD 5 million of revenue, so it cannot be a default.
- **A process of its own.** The recognizer needs about 0.7 GB while it works, up to 1.3 GB for the largest scans. The memory
  returns to the system when it ends, searches in the background server keep their pace, and a crash in native code costs one
  picture instead of the build.
- **Fallback runtime.** The native library has no build for Intel Macs and musl Linux, and on Windows it needs the Microsoft
  Visual C++ runtime, which a fresh Windows does not have. `doktimoi install` tries it, and where it does not load or crashes
  while loading, the WebAssembly build takes its place. Same models, same text, about three times slower.
- **No install scripts.** `onnxruntime-node` has one that can download GPU libraries; it is not needed and does not run.
  Files for other platforms are deleted after the install.
- **No usage reports.** The official builds of ONNX Runtime send some to Microsoft by default. Left alone, the native one
  asked for `mobile.events.data.microsoft.com` three times in 30 seconds and stored a device number; a report held the
  system, the processor and the library's version, no file name and no text. Every process that loads it gets
  `ORT_DISABLE_TELEMETRY=1`; with that it asked for nothing and stored nothing. The WebAssembly build has none.
- **Languages.** A letter outside the chosen languages must be clearly better than one inside them to win. That turns `ā`
  back into `ä` on a poor scan and still reads `Dvořák` on a good one. Where poor print leaves a doubt, `ä` also wins over
  a plain `a`, and inside a number a comma over a point, from a tenth of the other's probability on. Cyrillic, Greek, Korean,
  Devanagari, Tamil, Telugu and Thai each use a reader of the same family next to the main one. Other languages are refused
  with a message. So is Arabic script: the family's reader for it leaves out numbers written with 0-9.
- **Look-alikes and spaces.** In many typefaces `I` and `l`, or `§` and `S`, look the same, so the word around them decides:
  `API` (but `HCl`), `mg/l`, `7 §:n`. Two letters further apart than one and a half times the height of the line are of two
  words, and the letters of a letter-spaced heading are joined.
- **Order.** Boxes on the same height make one line, so a label stays with its value and a table row stays whole. Only
  regions where both sides are running text are read column by column. Text goes on from line to line: lines start in lower
  case, and their first word had no room on the line before. In the cells of a table that is chance. A long list, such as
  references, counts too when the lines that end early end with a full stop.
- **Close columns.** In an encyclopedia the gap between two columns can be narrower than a word space, and the finder then
  takes two lines for one. So places where words start one above the other are tried too, if at least twelve rows part there.
- **Cells.** The finder takes two cells for one box when they are closer than about a letter and a half, and cuts the stretched
  lines of a narrow justified column into words. So a line is cut at every wide space first. A cut stays where the gap goes on
  through the rows nearby, as between cells and columns; word spaces fall elsewhere on every line and are joined again. Three or
  more cells in a row are separated by ` | `, two numbers always, and an empty cell keeps its place: `Travel |  | 15 | 15`.
- **Tall and large areas.** Short cells close above each other, such as a column of single digits, come from the finder as one
  tall area. It is read as upright text and cut at the lines beside it, and the reading that says most counts. Letters that
  are too large for the finder, as on a photographed sign, are found in a copy of the picture a quarter as large.
- **Turned pages** are recognized by the shape of the lines (a quarter turn) and by how well a few lines read (upside down).
- **Certainty.** A line is as sure as its least sure word. An answer about a value asks for a look at the picture when the
  value's line or its page is below 95, or a line of the same passage below 80.
- **Ticks in boxes** are lost now and then, as before. The warning of a scan says so now, and a line that holds a box sign never
  answers a question about a value by itself.
- **Very large sheets.** A page over 40 megapixels at 180 dpi is drawn smaller. It used to fail the whole file.

## Rules, fixed before the results

The new reader replaces Tesseract only if all of these hold. "Today" is commit `e3770d6` on the same machine.

1. **Made scans** (26 ordinary, 26 poor; through the PDF path): words and words with digits at least as good as today in
   both groups, and at least 99 % of the words with digits on the ordinary ones.
2. **The four recorded pictures** ([pictures](../benchmarks/ocr/2026-12-24/README.md)): no picture with fewer exact
   strings or fewer joined rows than today.
3. **Receipts** of the finnish-dispatch corpus: no fewer correct label and value pairs than today.
4. **Layouts** made after the reader is finished: two and three columns, forms, tables, pages turned by 90, 180 and 270
   degrees, skewed pages. No group worse than today.
5. **Real scans:** pages of the public [olmOCR-bench](https://huggingface.co/datasets/allenai/olmOCR-bench) that were not
   looked at while building (old scans, tiny print, several columns, tables). No group with a lower pass rate than today.
6. **Time and memory** with default settings on an idle machine: a page takes no longer than today, and the process stays
   under 1 GB.
7. **Platforms:** GitHub's Linux, Windows and macOS machines read a picture with the native runtime and with the fallback.
8. **Languages:** every language that works today is read, or refused with a message that says so.

A rule that fails is reported here as failed. A general fix may follow; a setting chosen to pass one test set may not.

## Results

Measured on 24 and 25 December 2026; the figures, the pages and what is left are in the
[record](../benchmarks/ocr/2026-12-24/README.md). "Before" is commit `e3770d6`.

| Rule | Holds | |
| --- | --- | --- |
| 1. Made scans | yes | Words with a digit on ordinary scans: 99.9 % right (88.5 % before); on poor ones 87.2 % (44.2 %) |
| 2. Recorded pictures | yes | 40 of 40 strings and 12 of 12 rows (38 and 10) |
| 3. Receipts | yes | 12 of 12 pairs, as before |
| 4. Layouts | **not at first** | On the first new pages three narrow columns were in order in 77.9 % of the lines (95.2 % before). A later change lost three lines in two columns. Both are fixed, and on new pages no group is worse than before |
| 5. Real scans | yes | 953 of 1,623 public checks pass (766 before), more in each of the four groups. One kind of check in the old scans is worse: page numbers and stamps that the benchmark wants left out are kept more often |
| 6. Time and memory | **memory not for very large scans** | An ordinary page takes 2.8 s (3.8 s before) and at most 0.68 GB. A scan of 28 million pixels takes 1.06 GB (1.07 GB before), the largest real page took 1.29 GB |
| 7. Platforms | yes | Native and WebAssembly on GitHub's Linux, Windows and macOS machines |
| 8. Languages | yes | 65 of 102 codes are read; the other 37 are refused with a message, Arabic, Hebrew and Vietnamese among them |

Two faults were found beside the rules. The recognition library sent usage reports to its maker by default, which is turned off
([decisions](#decisions)). And books and reference lists with close columns were read across both columns, although rule 5
held. The first repair of that failed on new made pages; the second one passed on pages that nobody had looked at.

No agent was run with the new reader: whether an assistant's answers get better was not measured. Replayed without an agent, the
first answers of recorded runs show slightly more of what their questions need in the one folder with scans (57.6 %, 55.6 %
before) and are the same in all others.
