Searches are finished and I have the evidence for the answers. The documents don't cover go-20 to go-24.

## go-01
Answer: No. Go has no ternary (`?:`) operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because it was often used to write hard-to-read expressions. The `if-else` form is longer but clearer, and a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." In other words, pass data between goroutines over channels instead of sharing variables.
Sources: doc/faq.md:1306-1310; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements of a map and zeroes all elements of a slice. The same release added `reflect.Value.Clear`, which does the same thing.
Sources: doc/go1.21.md:46-51, doc/go1.21.md:932-937

## go-04
Answer: Not since Go 1.22. Before that, the variables declared by a `for` loop were created once and updated on each iteration, so closures shared them. In Go 1.22, each iteration creates new variables to avoid accidental sharing bugs. For older code, the FAQ's fix is to pass the variable to the closure as an argument, for example `go func(u string){...}(v)`.
Sources: doc/go1.22.md:30-32; doc/faq.md:1481-1494

## go-05
Answer: From Go 1.25, on Linux the runtime checks the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. In Kubernetes this generally corresponds to the "CPU limit" option. The runtime ignores the "CPU requests" option. On all operating systems, the runtime also updates `GOMAXPROCS` periodically if the CPU count or cgroup limit changes. Both behaviours turn off if you set `GOMAXPROCS` yourself (environment variable or `runtime.GOMAXPROCS`). You can also turn them off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:94-121

## go-06
Answer: In Go 1.17, benchmarks showed about 5% better performance and about 2% smaller binaries. It was enabled on Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:373-381

## go-07
Answer: Use the prefix `0b` or `0B`, for example `0b1011` (added in Go 1.13). Yes, digits can be grouped with underscores, for example `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-44, doc/go1.13.md:51-57

## go-08
Answer: Since Go 1.24, which lets a type alias be parameterized like a defined type. In 1.24 you could still turn the feature off with `GOEXPERIMENT=noaliastypeparams`, but that setting is due to be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced the soft memory limit. It covers the Go heap and all other memory the runtime manages, and it applies even with `GOGC=off`. The 1.19 notes point to the GC guide for details. The environment variable that sets it (`GOMEMLIMIT`) does not appear in the passages I found, so I couldn't confirm it from the documents.
Sources: doc/go1.19.md:147-193

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which turns on automatic toolchain switching. A form like `go1.21.3+auto` sets the starting toolchain but still allows switching to a newer one. The `toolchain` directive in go.mod suggests a minimum toolchain, which may be newer than the strict `go` minimum. It only takes effect when the module is the main module and the default toolchain is older than the suggested one.
Sources: doc/toolchain.md:47-60; doc/go1.21.md:167-176; ref/mod.md:629-650

## go-11
Answer: Yes, from Go 1.21. `go build` defaults to `-pgo=auto` and uses a `default.pgo` file (a pprof CPU profile) in the main package's directory if one exists. `-pgo=off` turns PGO off, and `-pgo=<path>` uses a specific profile file. Before Go 1.21 the default was `-pgo=off`.
Sources: doc/pgo.md:55-71; doc/go1.21.md:260-268

## go-12
Answer: Two idle connections by default. You can change this with `DB.SetMaxIdleConns`. Raising it can reduce frequent reconnects in highly parallel programs.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders depend on the database and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/sql-injection.md:10-33; doc/database/prepared-statements.md:5-12

## go-14
Answer: No. A version with a pre-release suffix, such as `v1.5.0-beta`, is unstable and has no compatibility requirements. It may not be compatible with `v1.5.0`.
Sources: ref/mod.md:130-133; doc/modules/version-numbers.md:70-75

## go-15
Answer: According to the go.mod grammar, the directives are `module`, `go`, `tool`, `ignore`, `require`, `exclude`, `replace` and `retract`. The `toolchain` directive is documented separately and may also appear.
Sources: ref/mod.md:471-495; ref/mod.md:629-650

## go-16
Answer: The `go` command moves on to the next source in `GOPROXY`, depending on the separator. After a comma, it falls back only on a 404 (Not Found) or 410 (Gone) response. After a pipe (`|`), it falls back on any error, including timeouts. The list can also contain `direct` or `off`.
Sources: ref/mod.md:2895-2906

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of GC work (8 + 1 + 1). Yes, the root set counts: target heap = live heap + (live heap + GC roots) × GOGC/100. GOGC has included the root set only since Go 1.18; before that it counted only the live heap.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: Run `go test -fuzz=Fuzz` (in general, `go test -fuzz={FuzzTestName}`). Related options are `-fuzztime` and `-fuzzminimizetime`, and `go clean -fuzzcache` clears the fuzz cache.
Sources: doc/tutorial/fuzz.md:308-310; doc/security/fuzz/index.md:181-186; doc/go1.18.md:368-381

## go-20
Answer: NOT DOCUMENTED. The documents don't mention Django or Ruby on Rails; the only web-service tutorial uses Go with the Gin framework.
Sources: doc/tutorial/web-service-gin.md:6-16; doc/faq.md:1614-1633

## go-21
Answer: NOT DOCUMENTED. Terraform and Ansible don't appear anywhere in the documents.
Sources: doc/faq.md:202-219

## go-22
Answer: NOT DOCUMENTED. The documents don't cover machine-learning training or blockchain nodes.
Sources: doc/index.html:extracted-lines:273-277

## go-23
Answer: NOT DOCUMENTED. The GC guide says GOGC can be set with the `GOGC` environment variable or `debug.SetGCPercent`, that `GOGC=off` turns the GC off, and it gives examples with GOGC 100. However, no passage I read states the default value.
Sources: doc/gc-guide.html:extracted-lines:93-107, doc/gc-guide.html:extracted-lines:109-119

## go-24
Answer: NOT DOCUMENTED. The documents say the `go` command uses the Go module mirror (proxy.golang.org) for public modules by default, but they give no count of the modules it serves.
Sources: ref/mod.md:3491-3522; doc/go1.13.md:23-30