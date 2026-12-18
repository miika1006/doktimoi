## go-01
Answer: No. Go has no ternary `?:` operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The FAQ says the designers had seen `?:` used too often to create impenetrably complex expressions, and that the longer `if-else` form is clearer.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating."
Sources: doc/faq.md:1306; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the built-in `clear`, one of three new built-ins in that release. `clear` deletes all elements from a map. On a slice it does not delete anything; it sets every element to its zero value.
Sources: doc/go1.21.md:38, 46-50

## go-04
Answer: Not since Go 1.22. Before 1.22, the variables declared by a `for` loop were created once and updated on each iteration, so closures shared them. In Go 1.22 each iteration creates new variables, which avoids accidental sharing. For files that require Go 1.22 or newer (through go.mod or a per-file build constraint), `vet` no longer reports loop variables captured in function literals. For older code, the FAQ suggests passing the variable to the closure as an argument, for example `go func(u string){...}(v)`.
Sources: doc/go1.22.md:24-31, 131-144; doc/faq.md:1476-1494

## go-05
Answer: Starting with Go 1.25, on Linux the runtime checks the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. Before 1.25 the default was `runtime.NumCPU`. On all operating systems, the runtime also updates `GOMAXPROCS` periodically if the number of logical CPUs or the cgroup limit changes. In Kubernetes, the cgroup limit usually corresponds to the "CPU limit" option. The "CPU requests" option is ignored.
Sources: doc/go1.25.md:100-112, 120-121

## go-06
Answer: Benchmarks showed about 5% better performance and about 2% smaller binaries. This was in Go 1.17, and only for 64-bit x86 on Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-381

## go-07
Answer: Use the prefix `0b` or `0B`, for example `0b1011` (added in Go 1.13). Digits can be grouped with underscores, for example `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:37-39, 54-57

## go-08
Answer: Since Go 1.24; a type alias may now be parameterized like a defined type. For now the feature can be disabled with `GOEXPERIMENT=noaliastypeparams`, but that setting is to be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced the soft memory limit. It is set with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit is respected even when `GOGC=off`.
Sources: doc/go1.19.md:150-163; doc/gc-guide.html:extracted-lines:129-157

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which turns on automatic toolchain switching. A form like `go1.21.3+auto` sets the starting default instead. The `toolchain` directive in go.mod (for example `toolchain go1.21.0`) sets a suggested minimum toolchain, which may be newer than the `go` line. It only takes effect when the module is the main module and the default toolchain is older than the suggested one.
Sources: doc/toolchain.md:50-60; doc/go1.21.md:167-176; ref/mod.md:629-650

## go-11
Answer: Yes, since Go 1.21: the `-pgo` build flag defaults to `-pgo=auto`. The go command looks for a file named `default.pgo` in the main package's directory and uses it for profile-guided optimization. In Go 1.20 PGO was only a preview.
Sources: doc/go1.21.md:180-186, 260-268

## go-12
Answer: Two. You can change this limit with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders depend on the database system and driver. For example, the pq driver for Postgres needs `$1` instead of `?`.
Sources: doc/database/prepared-statements.md:9-12

## go-14
Answer: No. A version with a pre-release suffix (for example `v1.5.0-beta`) is unstable and not subject to compatibility requirements, so `v1.5.0-beta` may not be compatible with `v1.5.0`. Versions with major version 0 are also unstable.
Sources: ref/mod.md:130-133; doc/modules/version-numbers.md:70-75

## go-15
Answer: The lexical-elements section lists the allowed keywords as `module`, `go`, `require`, `replace`, `exclude` and `retract`. The same reference also documents the directives `toolchain`, `godebug`, `tool` (since Go 1.24) and `ignore`.
Sources: ref/mod.md:397-398, 629-650, 654-677, 727-732, 756-782

## go-16
Answer: For each entry in `GOPROXY`, the go command requests the latest version of every module path that could provide the package. If no modules are found, it tries the next entry in the `GOPROXY` list, and reports an error if no entries are left. If modules are found but none contains the package, it reports an error. With comma separators, the next proxy is tried only if the current one returns HTTP 404 or 410.
Sources: ref/mod.md:303-311, 4470-4473; doc/modules/managing-dependencies.md:577-578

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (8 MiB live heap plus 2 MiB of roots). The formula is: target heap = live heap + (live heap + GC roots) × GOGC/100. Yes, the root set counts, but only as of Go 1.18; before that GOGC counted only the live heap.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`. Optional settings include `-fuzztime` (default: run indefinitely), `-fuzzminimizetime` (default 60s; `0` turns minimization off) and `-parallel` (default `$GOMAXPROCS`). Setting `-cpu` has no effect during fuzzing.
Sources: doc/security/fuzz/index.md:181-199

## go-20
Answer: NOT DOCUMENTED. The documents do not mention Django or Ruby on Rails.
Sources: none (searched "Django Ruby on Rails deploy"; no matches)

## go-21
Answer: NOT DOCUMENTED. Terraform, Ansible and provisioning do not appear in the documents.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The documents do not cover training machine learning models or running blockchain nodes.
Sources: none

## go-23
Answer: NOT DOCUMENTED. The GC guide works through examples with GOGC=100 and says GOGC can be turned off with `GOGC=off` or `SetGCPercent(-1)`, but it never states the default value.
Sources: doc/gc-guide.html:extracted-lines:93-119; doc/go1.9.md:281-305

## go-24
Answer: NOT DOCUMENTED. The documents only say that by default the go command uses the Go module mirror (proxy.golang.org) for public modules; they give no count of modules.
Sources: ref/mod.md:3491-3522; doc/go1.13.md:23-30