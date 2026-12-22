## go-01
Answer: No. Go has no ternary `?:` operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The FAQ says the designers left `?:` out because they had seen it used too often to build impenetrably complex expressions. The `if-else` form is longer but clearer.
Sources: doc/faq.md:1524-1540

## go-02
Answer: Do not communicate by sharing memory; instead, share memory by communicating.
Sources: doc/faq.md:1306-1310; doc/effective_go.html:extracted-lines:1557

## go-03
Answer: Go 1.21 added the built-in `clear`. On a map it deletes all elements. On a slice it zeroes all elements.
Sources: doc/go1.21.md:38-50

## go-04
Answer: Not since Go 1.22. Before Go 1.22, a for loop did not create a new variable for each iteration, so closures shared the loop variable; the usual workaround was `v := v` or passing the value as an argument. In Go 1.22, loop variables are created anew for each iteration. This applies to code that requires Go 1.22 or newer through its go.mod file or a per-file build constraint. `vet` no longer reports these captures in such files.
Sources: doc/faq.md:1444-1518; doc/go1.22.md:133-143

## go-05
Answer: On Linux, the runtime looks at the CPU bandwidth limit of the cgroup that contains the process. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. In Kubernetes this generally corresponds to the "CPU limit" option. The "CPU requests" option is not considered. On all OSes, the runtime also periodically updates `GOMAXPROCS` if the CPU count or the cgroup limit changes. Both behaviours are turned off if `GOMAXPROCS` is set manually, either with the environment variable or with `runtime.GOMAXPROCS`. They can also be turned off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`. This is described in the Go 1.25 release notes.
Sources: doc/go1.25.md:94-121

## go-06
Answer: Benchmarks showed about 5% better performance and about 2% smaller binaries (Go 1.17). The convention was enabled for Linux, macOS and Windows on 64-bit x86: `linux/amd64`, `darwin/amd64` and `windows/amd64`.
Sources: doc/go1.17.md:371-383

## go-07
Answer: Use the prefix `0b` or `0B`, for example `0b1011`; this arrived in Go 1.13. Yes, digits can be grouped with underscores, as in `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24, which fully supports generic (parameterized) type aliases. In Go 1.24 the feature can still be turned off with `GOEXPERIMENT=noaliastypeparams`, but the `aliastypeparams` setting will be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced the soft memory limit. The `GOMEMLIMIT` environment variable sets it; it can also be set from code (the doc's lines 152-157 weren't fully read). The limit covers the Go heap and all other memory managed by the runtime.
Sources: doc/go1.19.md:147-181

## go-10
Answer: The default is `GOTOOLCHAIN=auto`, which turns on automatic toolchain switching. The `toolchain` directive sets a suggested minimum toolchain, which may be newer than the strict minimum in the `go` line. It only takes effect when the module is the main module and the default toolchain is older than the suggested one.
Sources: doc/toolchain.md:20-60; doc/go1.21.md:167-176; ref/mod.md:629-650; doc/modules/gomod-ref.md:221-227

## go-11
Answer: Yes, from Go 1.21. PGO is on by default for binaries that have a `default.pgo` profile in the main package directory. It was a preview in Go 1.20. Most programs in a representative set improved by 2–7%.
Sources: doc/go1.21.md:258-279

## go-12
Answer: By default `sql.DB` keeps two idle connections at any given moment. You can change this with `DB.SetMaxIdleConns`. Unless `SetConnMaxIdleTime` is set, idle connections stay in the pool until they are needed again.
Sources: doc/database/manage-connections.md:45-67

## go-13
Answer: No. Placeholders depend on the DBMS and driver. For example, the pq driver for Postgres requires `$1` instead of `?`.
Sources: doc/database/querying.md:38-62

## go-14
Answer: No. A version with a pre-release suffix (for example `vx.x.x-beta.2`) is considered unstable and is not subject to compatibility requirements. For example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: ref/mod.md:130-133; doc/modules/version-numbers.md:35-83

## go-15
Answer: The lexical-elements section lists these keywords: `module`, `go`, `require`, `replace`, `exclude` and `retract`. The same reference also documents a `toolchain` directive in go.mod.
Sources: ref/mod.md:397-401; ref/mod.md:629-650

## go-16
Answer: For each `GOPROXY` entry, the go command asks for the latest version of every module path that could provide the package. If that proxy finds no modules, the go command tries the next entry in the `GOPROXY` list. If no entries are left, it reports an error. A proxy can signal that a module is unavailable with 404 or 410. If modules are found but none contains the package, an error is reported and the next entry is not tried.
Sources: ref/mod.md:303-311; ref/mod.md:4467-4473

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (8 MiB heap + 1 MiB stacks + 1 MiB globals). Yes, the root set counts: GOGC has included the root set since Go 1.18. Before that, only the live heap counted.
Sources: doc/gc-guide.html:extracted-lines:97-103

## go-18
Answer: `go mod init` with the module path; the tutorial uses `go mod init example/hello`.
Sources: doc/tutorial/getting-started.html:extracted-lines:50-60

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`. In the tutorial this is `go test` with the `-fuzz` flag set to the fuzz test, for example `-fuzz=Fuzz`. The default settings work for most cases.
Sources: doc/security/fuzz/index.md:181-186; doc/tutorial/fuzz.md:304-319

## go-20
Answer: NOT DOCUMENTED. Django and Ruby on Rails don't appear anywhere in the docs. The closest material is the GC guide's advice not to use the memory limit when deploying to an execution environment you don't control.
Sources: doc/faq.md:1370-1404; doc/gc-guide.html:extracted-lines:203

## go-21
Answer: NOT DOCUMENTED. Terraform and Ansible don't appear anywhere in the docs.
Sources: doc/faq.md:202-219

## go-22
Answer: NOT DOCUMENTED. The docs don't cover machine-learning training, and blockchain is not mentioned anywhere.
Sources: doc/faq.md:2046-2057

## go-23
Answer: NOT DOCUMENTED. The GC guide's examples use GOGC 100 (also 50 and 200), but no passage found states the default. The guide does say `GOGC=off` or `SetGCPercent(-1)` turns the GC off.
Sources: doc/gc-guide.html:extracted-lines:93-111, 157

## go-24
Answer: NOT DOCUMENTED. The docs describe `proxy.golang.org` as a public module proxy run by Google and the default first entry in `GOPROXY`, but give no module count.
Sources: ref/mod.md:3875-3887; ref/mod.md:3755-3759