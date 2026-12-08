---
name: rgx
description: Search text inside documents, including PDF and Office files, with rgx.
---

# rgx

rgx is a ripgrep-compatible search tool with built-in adapters for PDF, Office documents,
archives, email and more. Usage, from the project README and manual:

```sh
rgx PATTERN [PATHS]
```

- ripgrep's options work as they are: `-i`, `-w`, `-F`, `-l`, `-c`, `-C N`, `-m N`, `-g GLOB`.
- `--chunk` prints a paragraph-sized window around each match as `path:line` plus text.
- `--json` gives ripgrep-compatible JSON; matched files also name the adapter used.
- Output is `path:line:text`. Start broad with `-l` or `-m 3`, then search one file with
  `-C` or `--chunk` for context.
