## go-01
Answer: No. Go has no `?:` ternary operator. Use an if-else statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they had seen it used too often to build hard-to-read expressions. The if-else form is longer but clearer, and a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1522-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." Pass shared values around on channels, so only one goroutine has access to a value at any given time. This approach can be taken too far: for things like reference counts, a mutex around an integer variable may be best. For small-scale mutual exclusion, low-level primitives are fine. For higher-level coordination, use goroutines and channels.
Sources: doc/effective_go.html:2715-2733; doc/faq.md:1295-1309

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map, and for a slice it zeroes all elements.
Sources: doc/go1.21.md:38-50

## go-04
Answer: No, not since Go 1.22. Before Go 1.22, the variables declared by a "for" loop were created once and updated on each iteration. From Go 1.22, each iteration creates new variables, which avoids accidental sharing bugs. Go 1.21 offered this as a preview. Since Go 1.22, vet no longer reports these captures in code using the new semantics.
Sources: doc/go1.22.md:26-32, 131-141; doc/go1.21.md:116

## go-05
Answer: From Go 1.25, on Linux the runtime looks at the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, GOMAXPROCS defaults to the lower limit. In Kubernetes this usually corresponds to the "CPU limit" option. The "CPU requests" option is not considered. On all OSes, the runtime also periodically updates GOMAXPROCS when the CPU count or cgroup limit changes. Both behaviours are turned off if GOMAXPROCS is set manually, either through the environment variable or `runtime.GOMAXPROCS`. They can also be turned off explicitly with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:96-118

## go-06
Answer: Benchmarks showed about 5% better performance and binaries about 2% smaller. Go 1.17 enabled it on 64-bit x86 for Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:374-381

## go-07
Answer: The prefix `0b` or `0B` writes a binary integer literal, for example `0b1011`. Yes, digits can be grouped: from Go 1.13, the digits of any number literal can be separated with underscores, for example `1_000_000` or `0b_1010_0110`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24. Go 1.23 had preview support behind `GOEXPERIMENT=aliastypeparams`. Go 1.24 can disable the feature with `GOEXPERIMENT=noaliastypeparams`, but that setting was to be removed in Go 1.25. Starting with Go 1.28, declaring a generic type alias requires language version go 1.24 or later. Before that, an oversight meant only 1.23 was checked.
Sources: doc/go1.24.md:20-25; doc/go1.23.md:39-40; doc/go1.28.md:110-119

## go-09
Answer: Go 1.19 introduced it. It is set with the `GOMEMLIMIT` environment variable, or with `runtime/debug.SetMemoryLimit`. The limit covers the Go heap and other memory the runtime manages, and it is respected even when `GOGC=off`.
Sources: doc/go1.19.md:151-165

## go-10
Answer: The default is `GOTOOLCHAIN=auto`, set in `$GOROOT/go.env`. It enables automatic toolchain switching. The `toolchain` directive in go.mod declares a suggested toolchain. It only takes effect when the module is the main module and the default toolchain is older than the suggested one. If the line is omitted, it is implied as `toolchain go<V>` from the `go` line. The required minimum Go version itself comes from the `go` directive.
Sources: doc/toolchain.md:52-56, 134-146, 208; doc/modules/gomod-ref.md:162, 219-223

## go-11
Answer: Yes. The `-pgo` flag defaults to `-pgo=auto`, and `go build` automatically detects a pprof CPU profile named `default.pgo` in the main package's directory. Use `-pgo=off` to turn it off, or `-pgo=/path/to/profile` to use a specific profile. A path given that way applies to all main packages.
Sources: doc/pgo.md:53-67

## go-12
Answer: By default, `sql.DB` keeps two idle connections at any given moment. You can change this with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:43-54

## go-13
Answer: No. Placeholders vary with the DBMS and driver. For example, the pq driver for Postgres requires `$1` instead of `?`.
Sources: doc/database/querying.md:59-62; doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` marks an alpha or beta milestone and carries no stability guarantees.
Sources: doc/modules/version-numbers.md:145-158

## go-15
Answer: The lexical section of the reference lists the keywords as `module`, `go`, `require`, `replace`, `exclude` and `retract`. However, that list is incomplete: the same reference also documents the directives `toolchain`, `godebug`, `tool` and `ignore`, and the grammar includes `tool` and `ignore`. The full set is therefore module, go, toolchain, godebug, require, tool, ignore, exclude, replace and retract.
Sources: ref/mod.md:397-398, 477-484, 497-882 (directive headings)

## go-16
Answer: The go command tries the next entry in the `GOPROXY` list, and reports an error if no entries are left. Fallback depends on the separator. After a comma, it falls back only on a 404 (Not Found) or 410 (Gone) response. After a pipe (`|`), it falls back on any error, including timeouts. If modules are found but none of them contains the package, it reports an error instead of falling back.
Sources: ref/mod.md:303-328, 2888-2906

## go-17
Answer: 5 MiB. The formula is (8 + 1 + 1) MiB × 50/100. Yes, the root set (stacks and globals) counts, but only as of Go 1.18. Before that, only the live heap counted.
Sources: doc/gc-guide.html:430-455

## go-18
Answer: `go mod init`, run as `go mod init example/hello`.
Sources: doc/tutorial/getting-started.html:103-124

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`; the tutorial uses `go test -fuzz=Fuzz`. Useful options:
- `-fuzztime`: limits run time or iterations, for example `-fuzztime 30s`. The default is to run indefinitely.
- `-fuzzminimizetime`: sets the time spent on each minimization attempt. The default is 60s; `0` disables minimization.
- `-parallel`: sets the number of fuzzing processes. The default is `$GOMAXPROCS`.
Sources: doc/security/fuzz/index.md:179-199; doc/tutorial/fuzz.md:309, 695-699

## go-20
Answer: NOT DOCUMENTED. Django and Ruby on Rails are not mentioned anywhere in the documents; the only web-service material is the Go tutorial using Gin.
Sources: whole corpus searched (Django|Rails); doc/tutorial/web-service-gin.md

## go-21
Answer: NOT DOCUMENTED. Terraform and Ansible do not appear anywhere in the documents.
Sources: whole corpus searched (Terraform|Ansible)

## go-22
Answer: NOT DOCUMENTED. Machine learning and blockchain nodes are not covered anywhere in the documents.
Sources: whole corpus searched (machine learning|TensorFlow|blockchain)

## go-23
Answer: NOT DOCUMENTED. The GC guide explains GOGC with examples using 100, 50 and 200. It says GOGC is set via the `GOGC` environment variable or `debug.SetGCPercent`, and that `GOGC=off` disables the GC. It never states the default value.
Sources: doc/gc-guide.html:416-493; doc/go1.18.md:446-455; doc/go1.19.md:155-162

## go-24
Answer: NOT DOCUMENTED. The documents only refer to proxy.golang.org as the proxy for public modules and give no count of the modules it serves.
Sources: ref/mod.md:3511 (whole corpus searched)