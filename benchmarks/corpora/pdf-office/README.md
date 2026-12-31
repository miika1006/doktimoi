# pdf-office (held-out, English)

Real US federal documents in PDF and Office formats: 16 files, 5.8 MB.

| Type | Files | Content |
| --- | --- | --- |
| PDF | 12 | seven CISA/DHS Binding Operational Directives (some scanned with OCR noise), NIST SP 1500-101, a Federal Register proposed rule, an FBI NICS statistics table, a Supreme Court transcript page, a Senate expenditure table |
| DOCX | 2 | CISA vulnerability disclosure policy template, US Trustee Program handbook chapter 1 |
| XLSX | 2 | NIST Privacy Risk Assessment Methodology worksheets 3 and 4 |

- Origin and pins: see `sources.json` (URL, SHA-256, license per file). The pdfplumber test
  PDFs and the Unstructured example DOCX are pinned to tags (`v0.11.4`, `0.16.0`); the CISA and
  NIST files are only branch-pinned (`master`) because commit SHAs could not be looked up,
  so the SHA-256 is the real pin.
- License: US federal government works (public domain, 17 U.S.C. 105); the CISA files are
  also under CC0 1.0 (`LICENSE.CC0.txt`). See `NOTICE.md`.
- Excluded: NIST `worksheet-2-supporting-data-map.pptx` fails to convert in Doktimoi 0.15.7
  ("Unsupported image type"), so the corpus has no PPTX; a PPTX could be added after that is fixed.
- Questions: `questions.json`, 24 questions (19 positive, 5 negative: 3 absence by terms,
  2 by fact), 3 multi-source, 5 answered by a table or spreadsheet, 6 needing a qualifier.
  Written on 2026-12-05 from the documents before any tuning.
- Caveat: the build warns that OCR is unavailable offline for some PDF pages. Expected phrases
  were chosen from the embedded text layer; with OCR enabled, scanned pages may convert differently.
- Judging po-24 (rule of 31 December 2026, for every agent and both arms): the right content is enough. An answer is right
  when it says that no amount is given, or that the no-payment statement is only suggested or optional, whether or not
  it opens with "NOT DOCUMENTED". The checker still lists it as answered when those words are missing. Wrong are an amount, and
  the claim that the policy must rule out payment.
- Check: `node benchmarks/corpora/verify-questions.mjs benchmarks/corpora/pdf-office`
