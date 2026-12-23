## go-01
Answer: No. Go has no `?:` ternary operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left it out because they had seen it used too often to build impenetrably complex expressions. The `if-else` form is longer but clearer.
Sources: doc/faq.md:1520-1540

## go-02
Answer: "Do not communicate by sharing memory. Instead, share memory by communicating." Use goroutines and channels, and structure the program so that only one goroutine at a time is responsible for a particular piece of data.
Sources: doc/faq.md:1297-1306

## go-03
Answer: Go 1.21 added the `clear` built-in. It deletes all elements from a map, and on a slice it zeroes all the elements. The same release added `reflect.Value.Clear` to match.
Sources: doc/go1.21.md:36-50, doc/go1.21.md:923-937

## go-04
Answer: Not since Go 1.22. Before 1.22, a "for" loop's variables were created once and updated on each iteration, so closures shared them. From Go 1.22, each iteration creates new variables, which avoids accidental sharing. This applies to files that require Go 1.22 or newer through go.mod or a build constraint, and `vet` no longer reports such references there. Go 1.21 had only a preview of this change (LoopvarExperiment). With older semantics, you can pass the variable as an argument to the closure or write `v := v`.
Sources: doc/go1.22.md:30-38, doc/go1.22.md:129-143, doc/faq.md:1444-1518, doc/go1.21.md:115-119

## go-05
Answer: Starting with Go 1.25 on Linux, the runtime looks at the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. In Kubernetes this limit generally corresponds to the "CPU limit" option. The "CPU requests" option is not considered. On all operating systems, the runtime also periodically updates `GOMAXPROCS` if the CPU count or the cgroup limit changes. Before 1.25, the default was the number of logical CPUs at startup.
Sources: doc/go1.25.md:95-112

## go-06
Answer: Go 1.17 introduced it. Benchmarks showed about 5% better performance and binaries about 2% smaller. It was enabled on 64-bit x86 for Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:372-383

## go-07
Answer: Use the prefix `0b` or `0B` (for example `0b1011`), added in Go 1.13. Yes, digits can be grouped with underscores, such as `0b_1010_0110` or `1_000_000`.
Sources: doc/go1.13.md:33-56

## go-08
Answer: Since Go 1.24. Go 1.23 had only preview support through `GOEXPERIMENT=aliastypeparams`, and not across package boundaries. In 1.24, the feature could still be disabled with `GOEXPERIMENT=noaliastypeparams`, but that setting was to be removed in Go 1.25. Because of a compiler oversight, the language version was checked against 1.23. Starting with Go 1.28, declaring a generic type alias requires language version Go 1.24 or later.
Sources: doc/go1.24.md:18-25, doc/go1.23.md:38-41, doc/go1.28.md:110-120

## go-09
Answer: Go 1.19 introduced the soft memory limit. It is set with the `GOMEMLIMIT` environment variable, or with `runtime/debug.SetMemoryLimit`. The limit covers the Go heap and all other memory the runtime manages. It excludes external memory such as the binary's mappings, memory managed in other languages, and memory the OS holds for the program.
Sources: doc/go1.19.md:147-158, doc/gc-guide.html:extracted-lines:139-143

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which turns on automatic toolchain switching. The `go` line in go.mod sets the minimum required Go version. The `toolchain` line sets a preferred toolchain and takes precedence over the `go` line when the go command picks a toolchain. If you want the toolchain switching for minimums, that is the `go` line; if you mean the suggested toolchain, it is the `toolchain` line.
Sources: doc/toolchain.md:13-50, doc/toolchain.md:52-60

## go-11
Answer: Yes, since Go 1.21. The `-pgo` flag defaults to `-pgo=auto`, and the go command uses a file named `default.pgo` in the main package's directory if one is there. Go 1.20 had PGO as a preview, where `-pgo=auto` required a single main package.
Sources: doc/go1.21.md:178-189, doc/go1.21.md:259-267, doc/go1.20.md:151-161

## go-12
Answer: By default, `sql.DB` keeps two idle connections. You can change the limit with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:43-54

## go-13
Answer: No. Parameter placeholders depend on the DBMS and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/querying.md:59-62, doc/database/sql-injection.md:22-25

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` marks an alpha or beta milestone and carries no stability guarantees.
Sources: doc/modules/version-numbers.md:70-80

## go-15
Answer: The allowed keywords are `module`, `go`, `require`, `replace`, `exclude` and `retract`.
Sources: ref/mod.md:395-401

## go-16
Answer: It depends on the separator after the proxy URL in `GOPROXY`. After a comma, the go command moves on to the next source only on a 404 (Not Found) or 410 (Gone) response. After a pipe, it moves on after any error, including timeouts. The default `https://proxy.golang.org,direct` tries proxy.golang.org first, then a direct connection on 404 or 410.
Sources: ref/mod.md:2895-2906, ref/mod.md:3755-3760

## go-17
Answer: 5 MiB (50% of the 10 MiB of GC work, which is heap plus stacks plus globals). Yes, the root set counts: target heap = live heap + (live heap + GC roots) × GOGC/100. This applies only as of Go 1.18; before that, only the live heap counted.
Sources: doc/gc-guide.html:extracted-lines:93-103

## go-18
Answer: `go mod init` with the module path. In the tutorial it is `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:48-60

## go-19
Answer: Run `go test -fuzz=Fuzz` in the package directory. Without fuzzing, `go test` or `go test -run=FuzzReverse` only runs the seed inputs. Fuzzing runs until it finds a failing input unless you pass `-fuzztime`, and you can stop it with Ctrl-C. A failing input is written to `testdata/fuzz/...` and can be re-run with `go test -run=FuzzReverse/<id>`.
Sources: doc/tutorial/fuzz.md:291-310, doc/tutorial/fuzz.md:666-679, doc/tutorial/fuzz.md:719-727

## go-20
Answer: NOT DOCUMENTED. The documents never mention Django or Rails; the server-project layout guide only says that server projects vary widely (deployments, containerization and so on) and covers just the Go parts.
Sources: doc/modules/layout.md:253-259

## go-21
Answer: NOT DOCUMENTED. Terraform and Ansible do not appear in the documents; the only related text is about moving from the old makefile-based build infrastructure to the go command.
Sources: doc/go1.md:1542-1546

## go-22
Answer: NOT DOCUMENTED. Searches found no passage on training machine learning models, and "blockchain" does not appear in the documents.
Sources: none

## go-23
Answer: NOT DOCUMENTED. The GC guide explains GOGC, uses 100, 50 and 200 as examples, and says it can be set with the `GOGC` variable, with `SetGCPercent`, or turned off with `GOGC=off`, but never names a default value.
Sources: doc/gc-guide.html:extracted-lines:93-111

## go-24
Answer: NOT DOCUMENTED. The documents describe proxy.golang.org as the public, Google-run module mirror and the default `GOPROXY`, but give no count of modules served.
Sources: ref/mod.md:3507-3513, doc/modules/managing-dependencies.md:548-558