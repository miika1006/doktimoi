## go-01
Answer: No. Go has no ternary `?:` operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The FAQ says the designers left `?:` out because they had seen it used too often to build hard-to-read expressions. The `if-else` form is longer but clearer.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating."
Sources: doc/effective_go.html:extracted-lines:1557; doc/faq.md:1306

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map and zeroes all elements of a slice. In the same release, `reflect.Value.Clear` does the same thing through reflection.
Sources: doc/go1.21.md:38-50; doc/go1.21.md:932-937

## go-04
Answer: No, not since Go 1.22. Before 1.22, a "for" loop's variables were created once and updated on each iteration, so closures (for example, goroutines) could share them. Starting in Go 1.22, each iteration creates new variables. Because of this, `vet` no longer reports such captures in files that require Go 1.22 or newer (through go.mod or a build constraint).
Sources: doc/go1.22.md:26-33; doc/go1.22.md:133-143; doc/faq.md:1446-1454, 1515-1518

## go-05
Answer: Starting in Go 1.25, on Linux the runtime looks at the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. On all operating systems, the runtime also updates `GOMAXPROCS` from time to time when the CPU count or the cgroup limit changes. In Kubernetes, the cgroup limit usually matches the "CPU limit" option; the "CPU requests" option is not considered. Both behaviours turn off if `GOMAXPROCS` is set by the environment variable or by calling `runtime.GOMAXPROCS`. They can also be turned off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:94-121

## go-06
Answer: In Go 1.17, benchmarks showed about 5% better performance and binaries about 2% smaller. At that time it was enabled only on 64-bit x86 for Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-381

## go-07
Answer: The prefix is `0b` or `0B` (for example, `0b1011`). Yes, digits can be grouped with underscores (for example, `0b_1010_0110` or `1_000_000`). An underscore may appear between any two digits, or between the prefix and the first digit. Both features arrived in Go 1.13.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24. A type alias can now take type parameters like a defined type. For now, the feature can be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting will be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced the soft memory limit. It is set with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. It covers the Go heap and all other memory the runtime manages. It works together with GOGC and is still respected when `GOGC=off`.
Sources: doc/go1.19.md:150-166

## go-10
Answer: The default `GOTOOLCHAIN` setting is `auto`, which turns on automatic toolchain switching. The `toolchain` directive in go.mod declares a suggested toolchain. It only takes effect when the module is the main module and the default toolchain is older than the suggested one. The `go` line sets the minimum required Go version.
Sources: doc/toolchain.md:20-33, 47-60; doc/modules/gomod-ref.md:221-227

## go-11
Answer: Yes, since Go 1.21. `-pgo` now defaults to `-pgo=auto`. If a file named `default.pgo` is in the main package's directory, the go command uses it for profile-guided optimization. PGO was a preview in Go 1.20. Most programs gain 2–7%.
Sources: doc/go1.21.md:178-187; doc/go1.21.md:260-268

## go-12
Answer: Two idle connections by default. You can change this with `DB.SetMaxIdleConns`. Raising it can avoid frequent reconnects in programs with a lot of parallel work.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Parameter placeholders depend on the database system and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/querying.md:59-62; doc/database/sql-injection.md:23-25

## go-14
Answer: No. A version with a pre-release suffix (or major version 0) counts as unstable and has no compatibility requirements. For example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: ref/mod.md:130-133; doc/modules/version-numbers.md:28-33, 73-75

## go-15
Answer: The lexical-elements section of the Go Modules Reference lists the allowed keywords as `module`, `go`, `require`, `replace`, `exclude` and `retract`. The same documentation also describes `toolchain`, `godebug` and `ignore` directives for go.mod, so that keyword list is not complete.
Sources: ref/mod.md:383-416; ref/mod.md:654-677, 756-782; doc/modules/gomod-ref.md:221-227, 673-677

## go-16
Answer: If no module is found at a `GOPROXY` entry, the go command tries the next entry in the list. A proxy signals that it doesn't have a module with a 404 (Not Found) or 410 (Gone) response. The go command keeps going down the list until it gets a successful response or a terminal error. If no entries are left, it reports an error. If modules are found but none of them contains the package, it reports an error.
Sources: ref/mod.md:303-311, 323-328; ref/mod.md:4470-4473

## go-17
Answer: 5 MiB. That is 50% of the 10 MiB of work (8 MiB live heap + 1 MiB stacks + 1 MiB globals). Yes, the root set counts: the formula is Target heap = Live heap + (Live heap + GC roots) × GOGC/100. GOGC has included the root set only since Go 1.18; before that, it counted only the live heap.
Sources: doc/gc-guide.html:extracted-lines:93-103

## go-18
Answer: `go mod init` followed by the module path, for example `go mod init example/hello`. It prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:48-59

## go-19
Answer: Run `go test -fuzz={FuzzTestName}` (in the tutorial, `go test -fuzz=Fuzz`). The default settings work for most cases. Other options are `-fuzztime` and `-fuzzminimizetime` (see `go help testflag`), and `go clean -fuzzcache` clears the fuzz cache.
Sources: doc/security/fuzz/index.md:181-186; doc/tutorial/fuzz.md:308-310; doc/go1.18.md:368-381

## go-20
Answer: NOT DOCUMENTED. The documents don't mention Django or Ruby on Rails; the only deployment-related text found was unrelated (for example, advice on using a memory limit when deploying).
Sources: doc/faq.md:1370-1404; doc/gc-guide.html:extracted-lines:203; doc/jsonv2-migration.md:248-255

## go-21
Answer: NOT DOCUMENTED. No document mentions Terraform, Ansible or provisioning.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The documents don't cover training machine-learning models or running blockchain nodes in Go.
Sources: doc/faq.md:2046-2057; doc/security/threat-model.md:1-5

## go-23
Answer: NOT DOCUMENTED. The GC guide explains GOGC, uses GOGC=100 in its examples, and says GOGC can be set through the `GOGC` environment variable or `SetGCPercent`, but none of the passages I found states what the default value is.
Sources: doc/gc-guide.html:extracted-lines:93-119, 157

## go-24
Answer: NOT DOCUMENTED. The documents only say that Go tools download modules from proxy.golang.org (a public module mirror run by Google) or directly from the repository by default; no number of modules is given.
Sources: doc/modules/managing-dependencies.md:550-553; ref/mod.md:3680-3715