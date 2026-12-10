---
name: recoll
description: Search an indexed document folder, including PDF and Office files, with Recoll's command-line query tool (recollq).
---

# recoll

Recoll is a full-text search tool with a Xapian index: ranked results, stemming, and text
extracted from Markdown, HTML, PDF and Office files. The index is already built. Usage, from the
recollq manual page:

```sh
recollq [OPTIONS] "query words"
```

- Words are combined with AND by default; `-o` matches any word, `-f` matches file names only.
  The query language also has `"exact phrase"`, `OR`, `-excluded`, `ext:pdf` and `dir:name`.
- `-s LANG` sets the stemming language for the query: `english` (default) or `finnish`.
- `-n N` limits the results (default 10); `-A` prints an abstract of each result.
- With `-A`, `-p N` prints up to N snippets with page numbers (PDF) and `-g N` prints up to N
  snippets with line numbers (other formats).
- `-d` prints the full extracted text of the results; combine it with `-n 1` and a
  `filename:NAME` query to read one document.
- Each result line shows the MIME type, the file path in brackets, the title and the size.
  Snippets are short: read the file or use `-d` before answering from a snippet.
