# Vendored packages

`xlsx-0.20.3.tgz` is SheetJS Community Edition 0.20.3 (Apache-2.0; its LICENSE is inside the
tarball), downloaded unchanged from https://cdn.sheetjs.com/xlsx-0.20.3/xlsx-0.20.3.tgz.
SheetJS publishes current versions only on its own CDN, which restricted networks often block,
so `package.json` installs it from this file.

SHA-256: `8dc73fc3b00203e72d176e85b50938627c7b086e607c682e8d3c22c02bb99fe8`
(npm integrity, also in `package-lock.json`: sha512-oLDq3jw7AcLqKWH2AhCpVTZl8mf6X2YReP+Neh0SJUzV/BdZYjth94tG5toiMB1PPrYtxOCfaoUCkvtuH+3AJA==)

To update: download the new tarball from the same CDN, check it against the SheetJS release
notes, replace the file, point `package.json` and `package-lock.json` at it and update this note.
