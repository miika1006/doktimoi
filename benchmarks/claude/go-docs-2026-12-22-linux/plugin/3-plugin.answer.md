## go-01
Answer: No. Go has no ternary `?:` operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they had seen it used too often to build hard-to-read expressions. The `if`/`else` form is longer but clearer, and a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." In other words, pass data between goroutines over channels instead of sharing memory directly.
Sources: doc/faq.md:1306; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the built-in `clear`. On a map it deletes all elements; on a slice it sets all elements to their zero value. The same release added `reflect.Value.Clear`, which does the same thing.
Sources: doc/go1.21.md:46-51, doc/go1.21.md:932-937

## go-04
Answer: No, not since Go 1.22. Before 1.22, the variables declared by a `for` loop were created once and updated on each iteration, so closures shared them. From Go 1.22, each iteration creates new variables, which avoids accidental sharing bugs. The FAQ describes the older workaround: pass the variable to the closure as an argument, e.g. `go func(u string){...}(v)`.
Sources: doc/go1.22.md:30-32; doc/faq.md:1481-1494; doc/go1.24.md:134-141

## go-05
Answer: Since Go 1.25, on Linux the runtime checks the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. In Kubernetes this limit generally matches the "CPU limit" option. The "CPU requests" option is ignored. On all operating systems, the runtime also updates `GOMAXPROCS` periodically if the CPU count or the cgroup limit changes. Both behaviours turn off if you set `GOMAXPROCS` yourself, through the environment variable or `runtime.GOMAXPROCS`. You can also disable them with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:104-118

## go-06
Answer: About 5% faster in benchmarks, with binaries about 2% smaller. This was Go 1.17. It was enabled on Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:373-381

## go-07
Answer: Use the prefix `0b` or `0B`, e.g. `0b1011`. This arrived in Go 1.13. Yes, digits can be grouped with underscores, e.g. `0b_1010_0110` or `1_000_000`. An underscore may go between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:37-44, doc/go1.13.md:51-57

## go-08
Answer: Since Go 1.24, a type alias can be parameterized like a defined type. For now the feature can be turned off with `GOEXPERIMENT=noaliastypeparams`, but the `aliastypeparams` setting will be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced the soft memory limit. You set it with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit works together with GOGC and is respected even when `GOGC=off`.
Sources: doc/go1.19.md:150-162; doc/gc-guide.html:extracted-lines:129-157

## go-10
Answer: The default `GOTOOLCHAIN` setting is `auto`, which turns on toolchain switching. The alternative form `<name>+auto` (e.g. `go1.21.3+auto`) sets which default toolchain to start from. The `toolchain` directive in go.mod (new in Go 1.21) sets a suggested minimum toolchain, which may be newer than the strict minimum in the `go` line.
Sources: doc/toolchain.md:47-60; doc/go1.21.md:167-176

## go-11
Answer: Yes, since Go 1.21. The `-pgo` build flag defaults to `-pgo=auto`. If a file named `default.pgo` is in the main package's directory, the `go` command uses it for profile-guided optimization. (PGO was a preview in Go 1.20.)
Sources: doc/go1.21.md:180-186, doc/go1.21.md:260-268

## go-12
Answer: By default an `sql.DB` keeps two idle connections at any given moment. You can change this with `DB.SetMaxIdleConns`. A higher limit can avoid frequent reconnects in programs with a lot of parallelism.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Parameter placeholders depend on the DBMS and driver. For example, the pq driver for Postgres requires a placeholder like `$1` instead of `?`.
Sources: doc/database/prepared-statements.md:9-12; doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` marks an alpha or beta milestone and carries no stability guarantees.
Sources: doc/modules/version-numbers.md:73-79, doc/modules/version-numbers.md:146-149

## go-15
Answer: The go.mod lexical-elements section lists the allowed keywords as `module`, `go`, `require`, `replace`, `exclude` and `retract`. Separately, the Go 1.21 release notes describe a `toolchain` directive in go.mod, even though that keyword list does not include it.
Sources: ref/mod.md:383-401; doc/go1.21.md:167-176

## go-16
Answer: It depends on the separator after that proxy in `GOPROXY`. After a comma, the `go` command moves on to the next proxy only when it gets a 404 (Not Found) or 410 (Gone) response; all other errors are terminal. After a pipe (`|`), it moves on after any error, including timeouts. The default `GOPROXY` is `https://proxy.golang.org,direct`, which does not fall back to `direct` on errors. Pipe separators were added in Go 1.15.
Sources: ref/mod.md:4470-4481; doc/go1.15.md:102-111

## go-17
Answer: 5 MiB. The formula is new heap = (live heap + GC roots) × GOGC / 100 = (8 + 1 + 1) × 50 / 100. Yes, the root set (goroutine stacks and globals) counts, but only since Go 1.18; before that, only the live heap counted. At GOGC 100 the same program would allocate 10 MiB, for an 18 MiB total heap.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init` followed by the module path, e.g. `go mod init example/hello`. It prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: Run `go test -fuzz FuzzFoo` (support added in Go 1.18, along with the `-fuzztime` and `-fuzzminimizetime` options). By default it runs until it finds a failing input or you cancel it (e.g. with Ctrl^C). A failing input is saved under `testdata/fuzz/FuzzFoo/`. You can re-run it with `go test -run=FuzzFoo/<id>`, and plain `go test` then runs it by default as a regression test.
Sources: doc/security/fuzz/index.md:95-114, doc/security/fuzz/index.md:162-177; doc/go1.18.md:368-381

## go-20
Answer: NOT DOCUMENTED. Django and Ruby on Rails do not appear anywhere in the documents; the closest material is a tutorial on writing a RESTful web service with the Gin framework.
Sources: doc/tutorial/web-service-gin.md:6-35

## go-21
Answer: NOT DOCUMENTED. Terraform and Ansible are not mentioned anywhere in the indexed documents.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The documents cover neither machine learning training nor blockchain nodes; "blockchain" does not appear in any of them.
Sources: none

## go-23
Answer: NOT DOCUMENTED. The GC guide explains how GOGC works, how to set it (the `GOGC` environment variable or `SetGCPercent`) and gives a GOGC 100 example, but it never says that 100 is the default.
Sources: doc/gc-guide.html:extracted-lines:93-119

## go-24
Answer: NOT DOCUMENTED. The documents say the `go` command uses the Go module mirror (proxy.golang.org) for public modules by default, but they give no count of the modules it serves.
Sources: ref/mod.md:3507-3516; doc/go1.13.md:23-30