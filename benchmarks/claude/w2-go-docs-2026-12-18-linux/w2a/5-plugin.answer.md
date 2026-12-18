## go-01
Answer: No. Go has no ternary `?:` operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The FAQ says the designers left `?:` out because they had seen it used too often to build impenetrably complex expressions. The `if-else` form is longer but clearer, and a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." In other words, pass data between goroutines over channels rather than sharing memory directly.
Sources: doc/faq.md:1306; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map and zeroes all elements of a slice. The same release added `reflect.Value.Clear`, which does the same thing through reflection.
Sources: doc/go1.21.md:36-50; doc/go1.21.md:932-938

## go-04
Answer: No, not since Go 1.22. Before 1.22, the variables declared by a "for" loop were created once and updated on each iteration. From Go 1.22, each iteration creates new variables, so closures no longer share one variable by accident. For files that require Go 1.22 or newer (through go.mod or a build constraint), `vet` no longer reports these references. For older code, the FAQ's workaround is to pass the variable to the closure as an argument.
Sources: doc/go1.22.md:26-34; doc/go1.22.md:129-143; doc/faq.md:1476-1494

## go-05
Answer: Starting with Go 1.25, on Linux, the runtime checks the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower value. On all operating systems, the runtime also updates `GOMAXPROCS` periodically if the CPU count or the cgroup limit changes. In Kubernetes, the cgroup limit generally corresponds to the "CPU limit" option. The "CPU requests" option is ignored. Before 1.25, the default was the number of logical CPUs at startup (`runtime.NumCPU`).
Sources: doc/go1.25.md:100-112, 120-121

## go-06
Answer: Go 1.17 introduced the register-based calling convention. Benchmarks showed about 5% better performance and about 2% smaller binaries. It was enabled on 64-bit x86 for Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-381

## go-07
Answer: Use the prefix `0b` or `0B`, for example `0b1011` (Go 1.13). Yes, digits can be grouped with underscores, as in `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:37-44, 51-57

## go-08
Answer: Since Go 1.24, which fully supports generic type aliases (a type alias may be parameterized like a defined type). In 1.24 you could still disable the feature with `GOEXPERIMENT=noaliastypeparams`, but that setting was to be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced the soft memory limit. You set it with the `GOMEMLIMIT` environment variable, or with `runtime/debug.SetMemoryLimit`. The limit covers the Go heap and all other memory the runtime manages. It works together with `GOGC`, and it is respected even when `GOGC=off`.
Sources: doc/go1.19.md:147-166

## go-10
Answer: The default `GOTOOLCHAIN` setting is `auto`, which turns on automatic toolchain switching. The `toolchain` line in `go.mod` or `go.work` suggests a preferred toolchain. When choosing a toolchain, it takes precedence over the `go` line, which sets the minimum required Go version.
Sources: doc/toolchain.md:20-48, 52-60

## go-11
Answer: Yes, since Go 1.21. The `-pgo` flag defaults to `-pgo=auto`, so PGO is on for any binary whose main package directory contains a `default.pgo` file. The go command uses that file to build the program. PGO was a preview in Go 1.20.
Sources: doc/go1.21.md:180-186, 260-268

## go-12
Answer: Two. By default an `sql.DB` keeps two idle connections at any time. You can change the limit with `DB.SetMaxIdleConns`. An idle connection stays in the pool until it is needed again, unless you also set `DB.SetConnMaxIdleTime`.
Sources: doc/database/manage-connections.md:45-54, 63-67

## go-13
Answer: No. Parameter placeholders depend on the DBMS and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/sql-injection.md:10-25; doc/database/prepared-statements.md:5-12

## go-14
Answer: No. A version with a pre-release suffix, such as `vx.x.x-beta.2`, counts as unstable and has no compatibility requirements. For example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: ref/mod.md:130-133; doc/modules/version-numbers.md:70-75

## go-15
Answer: The allowed keywords are `module`, `go`, `require`, `replace`, `exclude` and `retract`.
Sources: ref/mod.md:397-398

## go-16
Answer: It depends on the separator after the proxy URL in `GOPROXY`. After a comma, the go command tries the next proxy only on a 404 or 410 response, and treats any other error as final. After a pipe (`|`), it moves to the next source after any error, including timeouts. The default `GOPROXY` is `https://proxy.golang.org,direct`.
Sources: ref/mod.md:4475-4481; doc/go1.15.md:102-111; ref/mod.md:3931-3935

## go-17
Answer: 5 MiB. The work is 8 + 1 + 1 = 10 MiB, and GOGC 50 means 50% of it. Yes, the root set (stacks and globals) counts, but only as of Go 1.18. Before that, only the live heap counted. The formula is: target heap = live heap + (live heap + GC roots) × GOGC/100.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`, for example `go test -fuzz FuzzFoo`. By default it runs until it finds a failing input or you cancel it (e.g. Ctrl^C). Optional flags:
- `-fuzztime`: total time or number of iterations; the default is to run indefinitely.
- `-fuzzminimizetime`: time per minimization attempt; the default is 60 seconds, and 0 turns minimization off.
- `-parallel`: number of fuzzing processes; the default is `$GOMAXPROCS`.
Setting `-cpu` has no effect while fuzzing.
Sources: doc/security/fuzz/index.md:97-140, 181-199

## go-20
Answer: NOT DOCUMENTED. The documents don't mention Django or Ruby on Rails. The closest material is a tutorial on writing a RESTful web service in Go with the Gin framework.
Sources: doc/tutorial/web-service-gin.md:6-35

## go-21
Answer: NOT DOCUMENTED. The documents don't mention Terraform or Ansible. The FAQ only notes that Docker and Kubernetes are cloud infrastructure projects written in Go.
Sources: doc/faq.md:202-219

## go-22
Answer: NOT DOCUMENTED. Neither machine-learning training nor blockchain nodes are covered. The FAQ only points to company lists and success stories about Go usage.
Sources: doc/faq.md:202-219

## go-23
Answer: NOT DOCUMENTED. The GC guide never states the default directly. It explains the GOGC formula with examples at 100, 50 and 200, and says GOGC is set through the `GOGC` environment variable or `debug.SetGCPercent`, and that `GOGC=off` turns the GC off.
Sources: doc/gc-guide.html:extracted-lines:93-119

## go-24
Answer: NOT DOCUMENTED. The documents give no module count. They only say that proxy.golang.org is the default, Google-run public module mirror, used by default since Go 1.13.
Sources: doc/go1.13.md:18-30; doc/modules/managing-dependencies.md:550-553; ref/mod.md:3507-3516