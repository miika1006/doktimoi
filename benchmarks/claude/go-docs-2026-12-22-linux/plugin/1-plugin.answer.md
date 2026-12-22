## go-01
Answer: No. Go has no ternary (`?:`) operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because it was often used to build hard-to-read expressions. The `if-else` form is longer but clearer, and a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating."
Sources: doc/effective_go.html:extracted-lines:1549-1561; doc/faq.md:1306

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map and zeroes all elements of a slice. The same release added `reflect.Value.Clear`, which matches it.
Sources: doc/go1.21.md:36-50; doc/go1.21.md:932-937

## go-04
Answer: No, not since Go 1.22. Before that, the variables declared by a `for` loop were created once and updated on each iteration. In Go 1.22 each iteration creates new variables, which avoids accidental sharing bugs. Before 1.22 the workaround was to pass the variable to the closure as an argument, which gives a new variable on each iteration.
Sources: doc/go1.22.md:30-32; doc/faq.md:1481-1494

## go-05
Answer: Since Go 1.25, on Linux the runtime looks at the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower value. In Kubernetes this limit usually matches the "CPU limit" option; the runtime ignores the "CPU requests" option. On all operating systems, the runtime also updates `GOMAXPROCS` periodically when the CPU count or the cgroup limit changes. Both behaviours are turned off if `GOMAXPROCS` is set manually (through the environment variable or `runtime.GOMAXPROCS`). They can also be turned off explicitly with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:94-121

## go-06
Answer: Go 1.17 introduced it. Benchmarks showed about 5% better performance and binaries about 2% smaller. It was enabled on Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-383

## go-07
Answer: Use the prefix `0b` or `0B`, for example `0b1011` (since Go 1.13). Yes, digits can be grouped with underscores, for example `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the literal prefix and the first digit.
Sources: doc/go1.13.md:32-57

## go-08
Answer: Since Go 1.24. A type alias may now be parameterized like a defined type. For now the feature can be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting is to be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced it. It is set with the `GOMEMLIMIT` environment variable, or with `runtime/debug.SetMemoryLimit`. The limit is respected even when `GOGC=off`.
Sources: doc/go1.19.md:147-166; doc/gc-guide.html:extracted-lines:129-157

## go-10
Answer: The default `GOTOOLCHAIN` setting is `auto`, which turns on toolchain switching. The `toolchain` directive in go.mod sets a suggested minimum toolchain, which may be newer than the strict `go` minimum. If a go.mod has `go 1.21.0` and no `toolchain` line, it is treated as if it said `toolchain go1.21.0`.
Sources: doc/toolchain.md:47-60; doc/go1.21.md:167-176; doc/toolchain.md:145-149

## go-11
Answer: Yes, since Go 1.21, but only for binaries that have a profile. The go command looks for a pprof CPU profile named `default.pgo` in the main package directory, and `go build` detects it automatically to enable PGO.
Sources: doc/go1.21.md:260-268; doc/pgo.md:53-56

## go-12
Answer: By default, an `sql.DB` keeps two idle connections at any time. You can change this with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders depend on the database system and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/sql-injection.md:23-25; doc/database/querying.md:59-62

## go-14
Answer: No. A pre-release such as `vx.x.x-beta.2` carries no stability guarantees. Versions with a pre-release suffix are unstable and have no compatibility requirements, so `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: doc/modules/version-numbers.md:73-79; ref/mod.md:130-133; doc/modules/release-workflow.md:99-101

## go-15
Answer: The go.mod grammar lists these directives: `module`, `go`, `tool`, `ignore`, `require`, `exclude`, `replace` and `retract`. A leading keyword can be factored out of adjacent lines to form a block. Elsewhere the documents also describe a `toolchain` line in go.mod, but it is not in this grammar list.
Sources: ref/mod.md:471-495; ref/mod.md:343-356; doc/toolchain.md:145-149

## go-16
Answer: For each entry in `GOPROXY`, the go command asks for each module path that might provide the package. If no modules are found, it tries the next entry in the list, and reports an error when no entries are left. Whether it falls back depends on the separator:
- After a comma, it falls back to later sources only on a 404 (Not Found) or 410 (Gone) response.
- After a pipe (`|`), it falls back on any error, including timeouts.
Sources: ref/mod.md:303-316; ref/mod.md:2879-2906

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (live heap plus GC roots). The root set counts only as of Go 1.18; before that, GOGC counted only the live heap. Formula: target heap = live heap + (live heap + GC roots) × GOGC/100.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init <module path>`, for example `go mod init example.com/hello`, which prints "go: creating new go.mod: module example.com/hello".
Sources: doc/tutorial/call-module-code.html:extracted-lines:1-32; doc/tutorial/database-access.md:81-84

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`. Since Go 1.18, `go test` also accepts `-fuzztime` and `-fuzzminimizetime`, and `go clean -fuzzcache` clears the fuzz cache.
Sources: doc/security/fuzz/index.md:179-186; doc/go1.18.md:368-381

## go-20
Answer: NOT DOCUMENTED. The documents never mention Django or Ruby on Rails, and no search turned up a matching deployment guide.
Sources: none

## go-21
Answer: NOT DOCUMENTED. The documents never mention Terraform or Ansible.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The documents do not cover training machine learning models or running blockchain nodes in Go.
Sources: none

## go-23
Answer: NOT DOCUMENTED. The GC guide uses GOGC=100 in its worked example and gives the formula (target heap = live heap + (live heap + GC roots) × GOGC/100), but no document I read calls 100 the default.
Sources: doc/gc-guide.html:extracted-lines:93-107; doc/gc-guide.html:extracted-lines:527-565

## go-24
Answer: NOT DOCUMENTED. The documents say only that the default `GOPROXY` points first to a public module proxy run by Google (`https://proxy.golang.org,direct`); they give no count of modules served.
Sources: doc/modules/managing-dependencies.md:560-568; ref/mod.md:4736-4739