# Scale test

`node benchmarks/scale.mjs --sizes 1000,10000 --output FILE` builds synthetic Markdown corpora
(about 2 KB per file, Finnish and English filler, a table in every fifth file) with 20 planted facts
whose terms occur in one file each, then measures the build, searches and a one-file update.
Synthetic text measures cost and whether planted facts stay findable, not ranking quality.

[2026-12-09, Linux container, 4 vCPU, Node 22](2026-12-09-linux.json):

| Files | Corpus | Index | Build | One-file update | Search, one-off process (median) | Search, background server (median) | Peak memory | Planted facts in top 3 |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1,000 | 2 MB | 4.1 MB | 1.4 s | 0.13 s | 113 ms | 1.9 ms | 202 MB | 20/20 |
| 10,000 | 20 MB | 39.8 MB | 12.2 s | 1.2 s | 1,063 ms | 13.9 ms | 478 MB | 20/20 |

Build, update and one-off searches grow linearly with the file count: a process that opens the
index checks every source's timestamp before it searches. The background server that the CLI
starts watches the folder and skips that pass, so agents see the served times after the first call.
100,000 files were not run here (about 200 MB of corpus and 400 MB of index past this container's
disk allowance); run it on a workstation with `--sizes 100000`.
