Here are the answers to all 24 questions. Five aren't covered by the documents: go-20, go-21, go-22, go-23 and go-24.

## go-01
Answer: No. Go has no ternary `?:` operator. Use an `if`/`else` instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because it was often used to write very hard-to-read expressions. The `if-else` form is longer but clearer.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating."
Sources: doc/effective_go.html:extracted-lines:1549-1561; doc/faq.md:1306

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map, and on a slice it zeroes all the elements. Go 1.21 also added the matching `reflect.Value.Clear` method.
Sources: doc/go1.21.md:38-50; doc/go1.21.md:932-937

## go-04
Answer: No, not since Go 1.22. Before that, the variables declared by a "for" loop were created once and updated on each iteration, so closures shared them. In Go 1.22 each iteration creates new variables, to avoid accidental sharing bugs. With the older behaviour, you had to pass the value into the closure as an argument, e.g. `go func(u string){...}(v)`.
Sources: doc/go1.22.md:30-32; doc/faq.md:1481-1494

## go-05
Answer: This is new in Go 1.25. On Linux, the runtime looks at the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. In Kubernetes this limit usually corresponds to the "CPU limit" option. The "CPU requests" option is not considered. On all operating systems, the runtime also periodically updates `GOMAXPROCS` when the CPU count or the cgroup limit changes. Both behaviours turn off automatically if you set `GOMAXPROCS` yourself, either with the environment variable or with `runtime.GOMAXPROCS`. You can also turn them off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:94-121

## go-06
Answer: Go 1.17 introduced it. Benchmarks showed about 5% better performance and binaries about 2% smaller. It was enabled for Linux, macOS and Windows on 64-bit x86: `linux/amd64`, `darwin/amd64` and `windows/amd64`.
Sources: doc/go1.17.md:373-381

## go-07
Answer: Use the prefix `0b` or `0B`, e.g. `0b1011`; this arrived in Go 1.13. Yes, digits can be grouped with underscores, e.g. `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24, which fully supports generic type aliases: a type alias can be parameterized like a defined type. For now you can turn the feature off with `GOEXPERIMENT=noaliastypeparams`, but that setting was to be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced the soft memory limit. It is set with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit is respected even when `GOGC=off`.
Sources: doc/go1.19.md:150-166; doc/gc-guide.html:extracted-lines:129-157

## go-10
Answer: The default `GOTOOLCHAIN` setting is `auto`, which turns on toolchain switching. The `toolchain` directive in go.mod sets a suggested minimum toolchain, which may be newer than the strict minimum in the `go` line. The `go` line declares the minimum required Go version.
Sources: doc/toolchain.md:47-60; doc/go1.21.md:167-176; doc/toolchain.md:127-132

## go-11
Answer: Yes, from Go 1.21, when PGO became ready for general use after being a preview in Go 1.20. It is on by default for binaries that have a `default.pgo` profile in the main package directory. Most programs in a representative set improved by 2–7%.
Sources: doc/go1.21.md:260-268

## go-12
Answer: Two. By default an `sql.DB` keeps two idle connections at any given moment. You can change this with `DB.SetMaxIdleConns`. Raising it can avoid frequent reconnects in programs with a lot of parallelism.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders depend on the database system and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/sql-injection.md:23-25; doc/database/querying.md:59-62

## go-14
Answer: No. A version with a pre-release suffix such as `-beta.2` is considered unstable, and unstable versions don't have to be compatible. For example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: ref/mod.md:130-133; doc/modules/version-numbers.md:70-75

## go-15
Answer: The lexical section lists `module`, `go`, `require`, `replace`, `exclude` and `retract`. The EBNF grammar's list of directives also includes `tool` and `ignore`.
Sources: ref/mod.md:397-401; ref/mod.md:471-495

## go-16
Answer: `GOPROXY` is a list of proxy URLs, and the go command tries them in order until one succeeds or returns a terminal error. A proxy answers 404 (Not Found) or 410 (Gone) when it doesn't have the module. If that proxy's URL is followed by a comma, the go command falls back to the next source only after a 404 or 410. If it is followed by a pipe (`|`), it falls back after any error, including timeouts. The list can also include the keywords `direct` or `off`.
Sources: ref/mod.md:2895-2906; ref/mod.md:4466-4473

## go-17
Answer: 5 MiB. The work is 8 + 1 + 1 = 10 MiB, and at GOGC 50 the new allocation is 50% of that. The formula is target heap = live heap + (live heap + GC roots) × GOGC/100. So yes, the root set (stacks and globals) counts, but only as of Go 1.18. Before that, only the live heap was counted.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init`, given the module path. The tutorial uses `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`, e.g. `-fuzz=Fuzz` in the tutorial. The default settings work for most cases. Go 1.18 added the `-fuzz`, `-fuzztime` and `-fuzzminimizetime` options to `go test`, and `go clean -fuzzcache` clears the fuzz cache.
Sources: doc/security/fuzz/index.md:181-189; doc/go1.18.md:368-381; doc/tutorial/fuzz.md:304-306

## go-20
Answer: NOT DOCUMENTED. Django, Ruby and Rails don't appear anywhere in the documents.
Sources: none

## go-21
Answer: NOT DOCUMENTED. Terraform and Ansible don't appear anywhere in the documents.
Sources: none

## go-22
Answer: NOT DOCUMENTED. Searches found no documentation on training machine learning models or running blockchain nodes in Go.
Sources: doc/faq.md:2048-2057

## go-23
Answer: NOT DOCUMENTED. The GC guide explains how GOGC works and uses 100 in examples, and says `GOGC=off` turns off the GC, but it never says what the default is.
Sources: doc/gc-guide.html:extracted-lines:93-119

## go-24
Answer: NOT DOCUMENTED. The documents say the go command downloads public modules from proxy.golang.org by default, but give no count of the modules it serves.
Sources: ref/mod.md:3491-3522; doc/modules/managing-dependencies.md:550-553