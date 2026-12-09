## go-01
Answer: No. Go has no `?:` ternary operator. Use an if-else statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left it out because they had seen it used too often to build hard-to-read expressions, and the if-else form is clearer.
Sources: doc/faq.md:1520-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." Pass shared values around on channels so that only one goroutine has access to a value at any given time. This approach can be taken too far, though. For example, a reference count may be best done with a mutex around an integer. For simple low-level tasks, use the sync and sync/atomic packages.
Sources: doc/effective_go.html:extracted-lines:1549-1561; doc/faq.md:1283-1312

## go-03
Answer: Go 1.21 added the `clear` built-in. It deletes all elements from a map and zeroes all elements of a slice. The same release added `reflect.Value.Clear`, which does the same thing.
Sources: doc/go1.21.md:36-50; doc/go1.21.md:923-948

## go-04
Answer: No, not since Go 1.22. Each loop iteration now creates new variables. Before Go 1.22, all iterations shared one variable, so closures saw the same value (for example `c, c, c`). The fix then was to pass the variable as an argument or to write `v := v`. For files that require Go 1.22 or newer, vet no longer reports these references.
Sources: doc/faq.md:1444-1518; doc/go1.22.md:24-36; doc/go1.22.md:129-143

## go-05
Answer: Since Go 1.25, on Linux, the runtime looks at the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, GOMAXPROCS defaults to the limit. On all operating systems, the runtime also updates GOMAXPROCS periodically when the CPU count or the cgroup limit changes. In Kubernetes, the cgroup limit generally corresponds to "CPU limit", and the "CPU requests" option is ignored. Both behaviours are turned off if GOMAXPROCS is set manually (with the environment variable or `runtime.GOMAXPROCS`). They can also be turned off with `GODEBUG containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:94-121

## go-06
Answer: Go 1.17 introduced the register-based calling convention. Benchmarks showed about 5% better performance and about 2% smaller binaries. It was enabled for Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-381

## go-07
Answer: Use the prefix `0b` or `0B`, for example `0b1011` (added in Go 1.13). Yes, digits can be grouped with underscores, for example `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the prefix and the first digit. The go.mod language version must be at least 1.13.
Sources: doc/go1.13.md:32-73

## go-08
Answer: Since Go 1.24. In that release the feature could still be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting was due to be removed in Go 1.25.
Sources: doc/go1.24.md:18-25

## go-09
Answer: Go 1.19 introduced the soft memory limit. It is set with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit is respected even when `GOGC=off`. Small limits (tens of MB or less) are less likely to be respected.
Sources: doc/go1.19.md:147-170

## go-10
Answer: The default is `GOTOOLCHAIN=auto`, which standard toolchains set in `$GOROOT/go.env`. Repackaged toolchains may change this, and if go.env is missing, `local` is assumed. The `toolchain` directive in go.mod suggests a toolchain, for example `toolchain go1.21.0`. It cannot be lower than the `go` version, and it only takes effect in the main module when the default toolchain is older.
Sources: doc/toolchain.md:40-64; doc/toolchain.md:191-214; ref/mod.md:627-650

## go-11
Answer: Yes, since Go 1.21: `-pgo` defaults to `-pgo=auto`. The go command looks for a file named `default.pgo` in the main package's directory and uses it if present. `-pgo=off` turns PGO off.
Sources: doc/go1.21.md:178-187; doc/go1.21.md:258-266; doc/go1.20.md:141-169

## go-12
Answer: By default it keeps two idle connections. You can change this with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:43-55

## go-13
Answer: No. Placeholders depend on the database system and the driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/prepared-statements.md:1-12; doc/database/sql-injection.md:1-25

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` is an alpha or beta milestone and carries no stability guarantees.
Sources: doc/modules/version-numbers.md:35-83; doc/modules/version-numbers.md:146-149

## go-15
Answer: The lexical-elements section lists `module`, `go`, `require`, `replace`, `exclude` and `retract`. Other parts of the same reference also describe a `toolchain` directive and a `tool` directive.
Sources: ref/mod.md:381-416; ref/mod.md:627-650; ref/mod.md:2144-2180

## go-16
Answer: If the first entry in GOPROXY finds no module for any prefix of the package path, the go command tries the next entry in the list. If no entries are left, it reports an error. If modules are found but none of them contain the package, it reports an error and does not move on. With a comma separator, it moves to the next proxy only after a 404 or 410 response. With a pipe separator, it moves on after any error. Any other error ends the search when commas are used.
Sources: ref/mod.md:301-330; doc/go1.15.md:98-111; doc/modules/managing-dependencies.md:548-590

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (live heap plus GC roots). Yes, the root set counts, but only as of Go 1.18. Before that, GOGC counted only the live heap.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init example.com/greetings`. It creates go.mod, which tracks the module's dependencies. Later in the tutorial, `go mod init example.com/hello` creates the go.mod for the caller module.
Sources: doc/tutorial/create-module.html:extracted-lines:24-65; doc/tutorial/call-module-code.html:extracted-lines:1-32

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`, for example `go test -fuzz FuzzFoo`. By default it runs until it finds a failing input or you cancel it. `-fuzztime` and `-fuzzminimizetime` control how long it runs, and `go clean -fuzzcache` clears the fuzz cache.
Sources: doc/security/fuzz/index.md:179-186; doc/security/fuzz/index.md:95-110; doc/go1.18.md:366-381

## go-20
Answer: NOT DOCUMENTED. Neither Django nor Ruby on Rails appears anywhere in the documentation.
Sources: none

## go-21
Answer: NOT DOCUMENTED. Neither Terraform nor Ansible appears anywhere in the documentation.
Sources: none

## go-22
Answer: NOT DOCUMENTED. "Blockchain" does not appear in the documentation, and searching for "machine learning" found nothing relevant.
Sources: none

## go-23
Answer: NOT DOCUMENTED. The GC guide uses GOGC=100 in an example but does not say that 100 is the default.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-24
Answer: NOT DOCUMENTED. The documentation says the default GOPROXY is `https://proxy.golang.org,direct`, a public proxy run by Google, but gives no count of the modules it serves.
Sources: ref/mod.md:3866-3890; doc/modules/managing-dependencies.md:548-570