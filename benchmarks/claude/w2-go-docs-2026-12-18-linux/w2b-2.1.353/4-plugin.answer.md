Here are the 24 answers. 19 are documented. Four (go-20, go-21, go-22, go-24) are not covered by the documents. For go-23, the documents never say what the default GOGC is.

## go-01
Answer: No. Go has no ternary (`?:`) operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they had seen it used too often to build hard-to-read expressions. The `if-else` form is longer but clearer, and a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." For higher-level coordination, use goroutines and channels and structure the program so that only one goroutine at a time is responsible for a given piece of data. The low-level `sync` and `sync/atomic` packages are fine for simple tasks such as reference counts or small-scale mutual exclusion. Large programs often use both approaches.
Sources: doc/faq.md:1287-1312; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the `clear` built-in. It deletes all elements from a map, and on a slice it zeroes all the elements. The matching `reflect.Value.Clear` method also arrived in Go 1.21.
Sources: doc/go1.21.md:38, 46-50, 925-938

## go-04
Answer: No, not since Go 1.22. Before 1.22, a "for" loop's variables were created once and updated on each iteration. Since 1.22, each iteration creates new variables, which avoids accidental sharing. `vet` no longer reports this capture for files that require Go 1.22 or newer (through go.mod or a build constraint). In older code, the fix was to pass the variable to the closure as an argument.
Sources: doc/go1.22.md:24-34, 133-143; doc/faq.md:1481-1494

## go-05
Answer: Since Go 1.25, on Linux, the runtime checks the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, GOMAXPROCS defaults to the limit. On all operating systems, the runtime also updates GOMAXPROCS periodically if the CPU count or the cgroup limit changes. In Kubernetes, the cgroup limit usually corresponds to the "CPU limit" option. The "CPU requests" option is ignored. Both behaviors turn off if GOMAXPROCS is set manually (through the environment variable or `runtime.GOMAXPROCS`). They can also be turned off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:100-121

## go-06
Answer: It arrived in Go 1.17. Benchmarks showed about 5% better performance and binaries about 2% smaller. It was enabled on 64-bit x86 for Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-381

## go-07
Answer: Use the prefix `0b` or `0B`, for example `0b1011` (since Go 1.13). Yes, digits can be grouped with underscores, for example `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24, a type alias can have type parameters like a defined type. In 1.24 you can still turn the feature off with `GOEXPERIMENT=noaliastypeparams`, but that setting is removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced the soft memory limit. You set it with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit covers the Go heap and all other memory the runtime manages, and it applies even with `GOGC=off`. Small limits (tens of MB or less) are less likely to be respected.
Sources: doc/go1.19.md:149-170; doc/gc-guide.html:extracted-lines:129-157

## go-10
Answer: The default `GOTOOLCHAIN` setting is `auto`, which turns on toolchain switching. The `toolchain` directive in go.mod (new in Go 1.21) suggests a minimum toolchain, which may be newer than the strict `go` minimum. If the `toolchain` line is missing, it is treated as `toolchain goV`, where V is the version from the `go` line.
Sources: doc/toolchain.md:40-64, 124-147; doc/go1.21.md:167-176

## go-11
Answer: Yes, since Go 1.21. The `-pgo` flag defaults to `-pgo=auto`, which uses a file named `default.pgo` in the main package's directory if one is there. In Go 1.20, `-pgo=auto` required a single main package on the command line; 1.21 removed that restriction. `-pgo=off` turns PGO off.
Sources: doc/go1.21.md:180-189, 260-268; doc/go1.20.md:153-162

## go-12
Answer: By default, `sql.DB` keeps two idle connections at any given moment. You can change this with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders depend on the database system and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/prepared-statements.md:5-12; doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` marks an alpha or beta milestone and carries no stability guarantees. Versions with a pre-release suffix (or major version 0) are unstable and have no compatibility requirements. For example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: doc/modules/version-numbers.md:73-79; ref/mod.md:130-133

## go-15
Answer: The allowed directives are `module`, `go`, `tool`, `ignore`, `require`, `exclude`, `replace` and `retract`. The `toolchain` line is also documented as a go.mod line (see go-10), although it is not in this grammar rule.
Sources: ref/mod.md:471-485; doc/toolchain.md:135-147

## go-16
Answer: If no module is found at a `GOPROXY` entry, the go command tries the next entry. If none are left, it reports an error. If modules are found but none contains the package, it reports an error and does not move on. The separator after each entry matters: after a comma, the next proxy is tried only on an HTTP 404 or 410; after a pipe (`|`), it is tried after any error. The default is `https://proxy.golang.org,direct`.
Sources: ref/mod.md:304-322; doc/go1.15.md:102-111; doc/modules/managing-dependencies.md:577-578

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (live heap plus roots). The formula is target heap = live heap + (live heap + GC roots) × GOGC/100. Yes, the root set counts, but only since Go 1.18. Before that, GOGC counted only the live heap.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init example.com/greetings`, run in the `greetings` directory. It prints "go: creating new go.mod: module example.com/greetings". In the next part of the tutorial, `go mod init example.com/hello` does the same for the caller module.
Sources: doc/tutorial/create-module.html:extracted-lines:24-65; doc/tutorial/call-module-code.html:extracted-lines:1-32

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`, for example `go test -fuzz FuzzFoo`. The default settings work for most cases. Other options include `-fuzztime` and `-fuzzminimizetime` (see `go help testflag`), and `go clean -fuzzcache` clears the fuzz cache.
Sources: doc/security/fuzz/index.md:104-117, 181-189; doc/go1.18.md:368-381

## go-20
Answer: NOT DOCUMENTED. The documents don't mention Django or Ruby on Rails, and they don't describe deploying a Go service with them.
Sources: searched the whole index (no matches for django or rails)

## go-21
Answer: NOT DOCUMENTED. The documents don't mention Terraform, Ansible or provisioning infrastructure.
Sources: searched the whole index (no matches for terraform, ansible or provision)

## go-22
Answer: NOT DOCUMENTED. The documents have nothing about training machine learning models or running blockchain nodes in Go.
Sources: searched the whole index (no relevant matches)

## go-23
Answer: NOT DOCUMENTED. The GC guide explains how GOGC is set (`GOGC` environment variable or `debug.SetGCPercent`), that `GOGC=off` turns the GC off, and gives examples at GOGC 100, 50 and 200, but it never says which value is the default.
Sources: doc/gc-guide.html:extracted-lines:93-119

## go-24
Answer: NOT DOCUMENTED. The documents describe proxy.golang.org as the default public, Google-run module mirror, but give no number of modules it serves.
Sources: doc/modules/managing-dependencies.md:550-553; ref/mod.md:3507-3516