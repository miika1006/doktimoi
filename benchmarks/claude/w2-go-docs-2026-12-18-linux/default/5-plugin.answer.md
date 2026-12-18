## go-01
Answer: No. Go has no ternary `?:` operator. Use an if-else statement instead: `if expr { n = trueVal } else { n = falseVal }`. The FAQ says the language designers saw `?:` used too often to build impenetrably complex expressions, and that the longer if-else form is clearer.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." Use goroutines and channels, and structure the program so that only one goroutine at a time is responsible for a given piece of data. For simple tasks, such as incrementing reference counts or small-scale mutual exclusion, the low-level `sync` and `sync/atomic` packages are good choices. Large programs often use both approaches.
Sources: doc/faq.md:1287-1312; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map and zeroes all elements of a slice. The matching new `reflect` method is `Value.Clear`.
Sources: doc/go1.21.md:38-55; doc/go1.21.md:925-946

## go-04
Answer: No, not from Go 1.22 on. Loop variables are now created anew for each iteration, so closures no longer share one variable. This applies to files that require Go 1.22 or newer, set by go.mod or a per-file build constraint. Under those rules `vet` no longer reports loop-variable capture in function literals. Under the older semantics you had to bind the current value yourself, for example by passing the variable as an argument to the closure: `go func(u string){...}(v)`.
Sources: doc/go1.22.md:133-143; doc/faq.md:1481-1494

## go-05
Answer: Starting with Go 1.25 on Linux, the runtime checks the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the limit. In Kubernetes this limit generally corresponds to the "CPU limit" option. The runtime ignores the "CPU requests" option. On all OSes the runtime also updates `GOMAXPROCS` periodically if the CPU count or the cgroup limit changes. Both behaviours turn off if you set `GOMAXPROCS` yourself, either with the environment variable or with `runtime.GOMAXPROCS`. You can also disable them with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:100-121

## go-06
Answer: In Go 1.17, benchmarks showed about 5% better performance and binaries about 2% smaller. It was enabled for Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:373-414

## go-07
Answer: Use the prefix `0b` or `0B`, for example `0b1011` (added in Go 1.13). Yes, digits can be grouped with underscores, as in `0b_1010_0110` or `1_000_000`. An underscore may go between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24, which lets a type alias be parameterized like a defined type. In 1.24 you can still disable this with `GOEXPERIMENT=noaliastypeparams`, but that setting is planned for removal in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced it. You set it with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit is respected even when `GOGC=off`. Small limits (tens of MB or less) are less likely to be respected. Limits of hundreds of MB or more are stable and production-ready.
Sources: doc/go1.19.md:149-170; doc/gc-guide.html:extracted-lines:129-157

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which enables toolchain switching. The form `<name>+auto`, for example `go1.21.3+auto`, sets the starting default toolchain. The `toolchain` directive in go.mod suggests a minimum toolchain, which can be newer than the strict `go` minimum. If the `toolchain` line is missing, it is treated as `toolchain goV`, where V is the version on the `go` line.
Sources: doc/toolchain.md:40-64; doc/toolchain.md:127-146; doc/go1.21.md:167-176

## go-11
Answer: Yes, from Go 1.21 on. The `-pgo` flag defaults to `-pgo=auto`. The go command then uses a file named `default.pgo` in the main package's directory, if one exists. In Go 1.20, PGO was a preview, `-pgo=auto` had to be given explicitly and required a single main package. `-pgo=off` turns PGO off.
Sources: doc/go1.21.md:180-189; doc/go1.21.md:260-268; doc/go1.20.md:141-169

## go-12
Answer: By default an `sql.DB` keeps two idle connections. You can change this with `DB.SetMaxIdleConns`. Raising the limit can avoid frequent reconnects in programs with a lot of parallelism.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders depend on the DBMS and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/prepared-statements.md:5-12; doc/database/sql-injection.md:5-33

## go-14
Answer: No. A pre-release version such as `v1.5.0-beta` is unstable. It is not subject to compatibility requirements and is not assumed to be compatible with other versions. It sorts before the matching release version.
Sources: ref/mod.md:130-133; ref/mod.md:4772-4778

## go-15
Answer: `module`, `go`, `tool`, `ignore`, `require`, `exclude`, `replace` and `retract`, according to the go.mod grammar. The toolchain documentation also describes a `toolchain` line.
Sources: ref/mod.md:471-495; doc/toolchain.md:127-146

## go-16
Answer: `GOPROXY` is a list of proxy URLs, and the go command tries them in order until it gets a successful response or a terminal error. A proxy answers 404 (Not Found) or 410 (Gone) when it doesn't have the module. If the URL is followed by a comma, the go command falls back to the next source only after a 404 or 410. If it is followed by a pipe (`|`), it falls back after any error, including timeouts. The list can also contain `direct` or `off`.
Sources: ref/mod.md:2895-2906; ref/mod.md:4466-4472

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (8 + 1 + 1). Yes, the root set counts. The formula is new heap memory = (live heap + GC roots) × GOGC/100. GOGC has included the root set only since Go 1.18; before that it counted only the live heap.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`. The `-fuzz` flag takes a regex that must match a single fuzz test. By default, the package's other tests run before fuzzing starts. Without `-fuzz`, `go test` (or `go test -run=FuzzName`) runs only the seed corpus, like a unit test. Fuzz tests must be in `*_test.go` files. Fuzzing can run indefinitely if it finds no errors, so you decide how long to run it.
Sources: doc/security/fuzz/index.md:77-89; doc/security/fuzz/index.md:184-189; doc/tutorial/fuzz.md:293-302

## go-20
Answer: NOT DOCUMENTED. Django and Rails are not mentioned anywhere in the documents.
Sources: none

## go-21
Answer: NOT DOCUMENTED. Terraform and Ansible are not mentioned anywhere in the documents.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The documents have nothing on machine learning or blockchain nodes.
Sources: none

## go-23
Answer: NOT DOCUMENTED. The GC guide explains GOGC with worked values (50, 100, 200) and says `GOGC=off` disables the GC, but it never states a default value.
Sources: doc/gc-guide.html:extracted-lines:93-119

## go-24
Answer: NOT DOCUMENTED. The documents say the go command uses the Go module mirror, proxy.golang.org, for public modules by default (since Go 1.13), but they give no count of the modules it serves.
Sources: ref/mod.md:3491-3522; doc/modules/managing-dependencies.md:550-558; doc/go1.13.md:18-30