---
name: rga
description: Search text inside documents, including PDF and Office files, with ripgrep-all (rga).
---

# rga

rga is ripgrep with adapters: it searches plain text and also text extracted from PDF (poppler),
Word, OpenDocument, EPUB and HTML (pandoc), archives and SQLite. Usage, from the project README:

```sh
rga [RGA OPTIONS] [RG OPTIONS] PATTERN [PATH ...]
```

- All ripgrep options work: `-i` (ignore case), `-w` (whole words), `-F` (fixed string),
  `-l` (file names only), `-C N` (N lines of context), `-m N` (at most N matches per file),
  `-g GLOB` (limit files).
- Output is `path:line:text`. PDF lines start with `Page N:`, so cite the page for PDFs.
- Start broad with `-l` or `-m 3` to find the files, then search one file with `-C` for context.
