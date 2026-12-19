Searches are done. 20 of the 24 questions have answers in the docs. Go-20, go-21, go-22 and go-24 are NOT DOCUMENTED, and go-23 has only an indirect answer.

## go-01
Answer: No. Go has no ternary `?:` operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they had seen it used too often to build impenetrably complex expressions. The `if-else` form is longer but clearer, and a language needs only one conditional control flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating."
Sources: doc/faq.md:1306; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the `clear` built-in, alongside `min` and `max`. It deletes all elements from a map and zeroes all elements of a slice. The matching `reflect.Value.Clear` method was added in the same release.
Sources: doc/go1.21.md:36-50, doc/go1.21.md:932-938

## go-04
Answer: Not since Go 1.22. Loop variables are now created anew for each iteration, so a closure that outlives an iteration no longer sees the variable after the loop updates it. `vet` stops reporting these captures for files that require Go 1.22 or newer, whether through go.mod or a per-file build constraint. Before 1.22, the FAQ's workaround was to make a new variable each iteration, for example by passing `v` to the closure as an argument.
Sources: doc/go1.22.md:129-143; doc/faq.md:1481-1494

## go-05
Answer: On Linux, the runtime looks at the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower value. In Kubernetes this limit generally corresponds to the "CPU limit" option. The "CPU requests" option is ignored. On all OSes the runtime also updates `GOMAXPROCS` periodically when the CPU count or cgroup limit changes. Both behaviours turn off if you set `GOMAXPROCS` yourself, through the environment variable or `runtime.GOMAXPROCS`. You can also turn them off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`. (This is from the Go 1.25 notes.)
Sources: doc/go1.25.md:104-118

## go-06
Answer: Go 1.17 passes function arguments and results in registers. Benchmarks showed about 5% better performance and binaries about 2% smaller. It was enabled on 64-bit x86 for Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`). Calling assembly through a `func` value, or calling Go from assembly, may add a very small overhead because of adapter functions.
Sources: doc/go1.17.md:373-403

## go-07
Answer: Use the prefix `0b` or `0B`, for example `0b1011` (added in Go 1.13). Yes, digits can be grouped with underscores, for example `1_000_000` or `0b_1010_0110`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:37-44, doc/go1.13.md:51-57

## go-08
Answer: Since Go 1.24, where a type alias can be parameterized like a defined type. For now you can turn the feature off with `GOEXPERIMENT=noaliastypeparams`, but that setting is due to be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced the soft memory limit. You set it with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. It covers the Go heap and all other memory the runtime manages, and it applies even when `GOGC=off`. Small limits, around tens of MB or less, are less likely to be respected.
Sources: doc/go1.19.md:147-171

## go-10
Answer: The default is `GOTOOLCHAIN=auto`, which turns on automatic toolchain switching. Standard toolchains set this in `$GOROOT/go.env`, though repackaged toolchains may change it. The `toolchain` directive in go.mod (or go.work) sets a suggested minimum toolchain, which may be newer than the strict minimum in the `go` line.
Sources: doc/toolchain.md:47-60, doc/toolchain.md:208-209; doc/go1.21.md:167-176

## go-11
Answer: Yes, since Go 1.21. The `-pgo` flag defaults to `-pgo=auto`. If a file named `default.pgo` is in the main package's directory, the go command uses it to build that program with PGO.
Sources: doc/go1.21.md:180-186, doc/go1.21.md:260-268

## go-12
Answer: By default an `sql.DB` keeps two idle connections at any given moment. You can change this with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders depend on the DBMS and driver. Many examples use `?`, but the pq driver for Postgres uses `$1` instead.
Sources: doc/database/sql-injection.md:10-25; doc/database/querying.md:59-62

## go-14
Answer: No. A pre-release such as `vx.x.x-beta.2` carries no stability guarantees. Versions with a pre-release suffix count as unstable and are not subject to compatibility requirements, so `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: doc/modules/version-numbers.md:73-78; ref/mod.md:130-133

## go-15
Answer: The go.mod lexical rules list `module`, `go`, `require`, `replace`, `exclude` and `retract`. Release notes add two more: the `toolchain` directive (Go 1.21) and the `tool` directive (Go 1.24).
Sources: ref/mod.md:397-398; doc/go1.21.md:174-176; doc/go1.24.md:33-38

## go-16
Answer: It depends on the separator in `GOPROXY`. If the URL is followed by a comma, the go command moves to the next source only after a 404 (Not Found) or 410 (Gone) response. If it is followed by a pipe, it moves on after any error, including timeouts. With the default `GOPROXY="https://proxy.golang.org,direct"`, a 404 or 410 from the proxy makes the go command download directly from the module's repository.
Sources: ref/mod.md:2895-2906, ref/mod.md:3713-3740; doc/modules/managing-dependencies.md:560-568

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (8 MiB heap + 1 MiB stacks + 1 MiB globals). Yes, the root set counts, but only as of Go 1.18. Before that, GOGC counted only the live heap. The formula is target heap = live heap + (live heap + GC roots) × GOGC/100.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init`, for example `go mod init example.com/hello`, which prints "go: creating new go.mod: module example.com/hello".
Sources: doc/tutorial/call-module-code.html:extracted-lines:1-32

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`. The tutorial uses `go test -fuzz=Fuzz`. By default it runs until it finds a failing input or you cancel it. Useful flags:
- `-fuzztime`: how long or how many iterations to run (default: indefinitely).
- `-fuzzminimizetime`: time per minimization attempt (default 60s; `0` turns minimization off).
- `-parallel`: number of fuzzing processes (default `$GOMAXPROCS`).
Sources: doc/security/fuzz/index.md:97-100, doc/security/fuzz/index.md:181-199; doc/tutorial/fuzz.md:304-310

## go-20
Answer: NOT DOCUMENTED. Django and Ruby on Rails do not appear anywhere in the docs.
Sources: none

## go-21
Answer: NOT DOCUMENTED. Terraform, Ansible and provisioning do not appear anywhere in the docs.
Sources: none

## go-22
Answer: NOT DOCUMENTED. Machine learning and blockchain do not come up in the docs.
Sources: none

## go-23
Answer: NOT DOCUMENTED. The docs never name a default. The GC guide says GOGC is set through the `GOGC` environment variable or `SetGCPercent`, that `GOGC=off` turns the GC off, and its examples use a GOGC value of 100.
Sources: doc/gc-guide.html:extracted-lines:93-119, doc/gc-guide.html:extracted-lines:129-157

## go-24
Answer: NOT DOCUMENTED. The docs say the default `GOPROXY` points first to a public Google-run proxy (`https://proxy.golang.org`) and then to direct download, but they give no count of modules.
Sources: doc/modules/managing-dependencies.md:560-568; ref/mod.md:3713-3740