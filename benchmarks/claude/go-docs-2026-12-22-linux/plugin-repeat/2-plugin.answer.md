## go-01
Answer: No. Go has no ternary `?:` operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The FAQ says the designers left it out because it was too often used to build impenetrably complex expressions, and the `if-else` form, though longer, is clearer.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating."
Sources: doc/effective_go.html:extracted-lines:1557; doc/faq.md:1306

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map, and on a slice it zeroes all elements rather than removing them. The same release added `reflect.Value.Clear`, which does the same thing.
Sources: doc/go1.21.md:38-50; doc/go1.21.md:932-937

## go-04
Answer: No, not since Go 1.22. Before Go 1.22, the variables declared by a `for` loop were created once and updated on each iteration, so closures shared them. Programs worked around this by passing the variable as an argument or writing `v := v`. From Go 1.22, each iteration creates new variables, which avoids accidental sharing. `vet` no longer reports these captures in files that require Go 1.22 or newer (through go.mod or a build constraint).
Sources: doc/go1.22.md:30-32; doc/go1.22.md:133-143; doc/faq.md:1446-1454; doc/faq.md:1481-1518

## go-05
Answer: From Go 1.25, on Linux the runtime looks at the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. In Kubernetes this generally corresponds to the "CPU limit" option. The "CPU requests" option is not considered. On all operating systems, the runtime also periodically updates `GOMAXPROCS` when the CPU count or cgroup limit changes. Both behaviours are turned off if you set `GOMAXPROCS` manually (environment variable or `runtime.GOMAXPROCS`). You can also turn them off with `GODEBUG` `containermaxprocs=0` and `updatemaxprocs=0`. Before Go 1.25, the default was the number of logical CPUs at startup.
Sources: doc/go1.25.md:94-121

## go-06
Answer: Go 1.17 introduced it. Benchmarks showed about 5% better performance and binaries about 2% smaller. It was enabled for Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-383

## go-07
Answer: The prefix is `0b` or `0B`, for example `0b1011`. Yes, digits can be grouped with underscores, for example `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the prefix and the first digit. Both features arrived in Go 1.13.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24, where a type alias can be parameterized like a defined type. For now it can be disabled with `GOEXPERIMENT=noaliastypeparams`, but that setting will be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced the soft memory limit. It is set with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit covers the Go heap and all other memory the runtime manages, and it is respected even with `GOGC=off`.
Sources: doc/go1.19.md:150-166; doc/gc-guide.html:extracted-lines:139

## go-10
Answer: The default is `GOTOOLCHAIN=auto`, which turns on automatic toolchain switching. The `toolchain` directive sets a suggested minimum toolchain, which may be newer than the strict minimum set by the `go` line.
Sources: doc/toolchain.md:47-60; doc/go1.21.md:167-176

## go-11
Answer: Yes, with a condition. Since Go 1.21, PGO is on by default for binaries that have a `default.pgo` profile in the main package directory. Most programs in a representative set improved by 2–7%.
Sources: doc/go1.21.md:260-268

## go-12
Answer: Two idle connections by default. You can change this with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Parameter placeholders depend on the DBMS and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/querying.md:59-62; doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` is an alpha or beta milestone and carries no stability guarantees. Versions with a pre-release suffix are unstable and not subject to compatibility requirements, so `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: doc/modules/version-numbers.md:70-83; ref/mod.md:130-133

## go-15
Answer: The allowed keywords are `module`, `go`, `require`, `replace`, `exclude` and `retract`.
Sources: ref/mod.md:397-401

## go-16
Answer: It tries the next entry in the `GOPROXY` list, and reports an error when no entries are left. If a module is found but doesn't contain the package, it reports an error instead. A proxy shows that a module is unavailable by answering 404 or 410. Any other error status is terminal and stops the fallback to later entries.
Sources: ref/mod.md:303-311; ref/mod.md:4467-4473; ref/mod.md:3713-3740

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (live heap plus roots). Yes, the root set counts: target heap = live heap + (live heap + GC roots) × GOGC/100. GOGC has included the root set only since Go 1.18; before that it counted only the live heap.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init`, given the module path. The tutorial runs `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:48-59

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`; the tutorial uses `go test -fuzz=Fuzz`. Go 1.18 added the related options `-fuzztime` and `-fuzzminimizetime`, plus `go clean -fuzzcache`.
Sources: doc/security/fuzz/index.md:181-186; doc/tutorial/fuzz.md:308-310; doc/go1.18.md:368-381

## go-20
Answer: NOT DOCUMENTED. The documentation doesn't mention Django or Ruby on Rails.
Sources: none

## go-21
Answer: NOT DOCUMENTED. The documentation doesn't mention Terraform, Ansible or infrastructure provisioning.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The documentation doesn't cover machine learning model training or blockchain nodes.
Sources: none

## go-23
Answer: NOT DOCUMENTED. The GC guide explains GOGC, uses examples with GOGC 100, and says it can be set with the `GOGC` environment variable or `SetGCPercent` (or turned off with `GOGC=off`). It never states a default value.
Sources: doc/gc-guide.html:extracted-lines:93-157

## go-24
Answer: NOT DOCUMENTED. The documentation says Go tools download modules by default from proxy.golang.org, a public mirror run by Google, but it gives no count of modules served.
Sources: doc/modules/managing-dependencies.md:550-553; ref/mod.md:4736-4739